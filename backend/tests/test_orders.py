import io
from fastapi import status
from app.core.security import hash_password, create_access_token
from app.models.user import User, UserRole


def test_order_creation_and_operator_queue_flow(client, db, sample_shop, student_user, student_auth_headers):
    """
    Test complete lifecycle with auto_pay:
    1. Student uploads document
    2. Student places print order
    3. Order appears in Operator Queue
    4. Operator marks ready for pickup
    5. Operator verifies student's OTP to complete collection
    """
    # 1. Student uploads a doc
    file_bytes = b"%PDF-1.4 Mock Assignment file for printing queue test"
    files = [("files", ("physics_lab.pdf", io.BytesIO(file_bytes), "application/pdf"))]
    upload_res = client.post("/api/v1/documents/upload", headers=student_auth_headers, files=files)
    assert upload_res.status_code == status.HTTP_201_CREATED
    doc_id = upload_res.json()["documents"][0]["id"]

    # 2. Student places order with auto_pay=True
    order_res = client.post(
        "/api/v1/orders/create",
        headers=student_auth_headers,
        json={
            "document_id": doc_id,
            "shop_id": sample_shop.id,
            "copies": 2,
            "pages_to_print": "all",
            "color_mode": "bw",
            "duplex": "simplex",
            "paper_size": "A4",
            "notes": "Please staple on top-left",
            "auto_pay": True
        }
    )
    assert order_res.status_code == status.HTTP_201_CREATED
    order_data = order_res.json()
    assert order_data["status"] == "queued"
    assert order_data["pickup_otp"] is not None
    assert len(order_data["pickup_otp"]) == 4
    assert order_data["total_amount"] > 0
    order_id = order_data["id"]
    pickup_otp = order_data["pickup_otp"]

    # 3. Create operator user and check queue
    operator = User(
        email="test_op@tei.edu",
        full_name="Shop Operator Test",
        hashed_password=hash_password("OpPass123!"),
        role=UserRole.OPERATOR,
        shop_id=sample_shop.id,
        is_active=True
    )
    db.add(operator)
    db.commit()
    db.refresh(operator)
    op_token = create_access_token(subject=operator.id, role=operator.role)
    op_headers = {"Authorization": f"Bearer {op_token}"}

    queue_res = client.get("/api/v1/orders/queue", headers=op_headers)
    assert queue_res.status_code == status.HTTP_200_OK
    queue = queue_res.json()
    assert any(o["id"] == order_id for o in queue)
    queued_order = next(o for o in queue if o["id"] == order_id)
    assert queued_order["student_name"] == student_user.full_name
    assert queued_order["items"][0]["original_name"] == "physics_lab.pdf"
    assert queued_order["items"][0]["copies"] == 2

    # 4. Operator advances status to ready_for_pickup
    status_res = client.post(
        f"/api/v1/orders/{order_id}/status",
        headers=op_headers,
        json={"status": "ready_for_pickup"}
    )
    assert status_res.status_code == status.HTTP_200_OK
    assert status_res.json()["status"] == "ready_for_pickup"

    # 5. Operator enters student's OTP to mark as collected
    otp_res = client.post(
        "/api/v1/orders/verify-otp",
        headers=op_headers,
        json={"otp": pickup_otp}
    )
    assert otp_res.status_code == status.HTTP_200_OK
    assert otp_res.json()["status"] == "collected"
    assert otp_res.json()["is_collected"] is True


def test_order_upi_payment_gate_prevents_premature_queue(client, db, sample_shop, student_user, student_auth_headers):
    """
    Test that an unpaid order stays in 'awaiting_payment' and NEVER appears in the operator queue
    until payment is confirmed!
    """
    # 1. Upload doc
    files = [("files", ("thesis_draft.pdf", io.BytesIO(b"%PDF-1.4 Thesis"), "application/pdf"))]
    upload_res = client.post("/api/v1/documents/upload", headers=student_auth_headers, files=files)
    doc_id = upload_res.json()["documents"][0]["id"]

    # 2. Place order with auto_pay=False (Default)
    order_res = client.post(
        "/api/v1/orders/create",
        headers=student_auth_headers,
        json={
            "document_id": doc_id,
            "shop_id": sample_shop.id,
            "copies": 1,
            "color_mode": "bw",
            "duplex": "simplex",
            "paper_size": "A4",
            "auto_pay": False
        }
    )
    assert order_res.status_code == status.HTTP_201_CREATED
    order = order_res.json()
    assert order["status"] == "awaiting_payment"
    assert order["pickup_otp"] is None
    order_id = order["id"]

    # 3. Operator queue must NOT contain this unpaid job
    operator = db.query(User).filter(User.role == UserRole.OPERATOR).first()
    if not operator:
        operator = User(
            email="test_op2@tei.edu",
            full_name="Operator 2",
            hashed_password=hash_password("Pass123!"),
            role=UserRole.OPERATOR,
            shop_id=sample_shop.id,
            is_active=True
        )
        db.add(operator)
        db.commit()
    op_token = create_access_token(subject=operator.id, role=operator.role)
    op_headers = {"Authorization": f"Bearer {op_token}"}

    queue_before = client.get("/api/v1/orders/queue", headers=op_headers).json()
    assert not any(o["id"] == order_id for o in queue_before), "Unpaid order must NOT appear in operator queue!"

    # 4. Student confirms payment
    pay_res = client.post(
        f"/api/v1/orders/{order_id}/pay",
        headers=student_auth_headers,
        json={"payment_method": "upi", "transaction_id": "UPI-TXN-12345"}
    )
    assert pay_res.status_code == status.HTTP_200_OK
    paid_order = pay_res.json()
    assert paid_order["status"] == "queued"
    assert paid_order["pickup_otp"] is not None

    # 5. NOW the order appears in the operator's queue!
    queue_after = client.get("/api/v1/orders/queue", headers=op_headers).json()
    assert any(o["id"] == order_id for o in queue_after), "Paid order must now appear in operator queue!"

    # 6. Autonomous Auto-Print: Zero-touch physical spooling without prompts
    autoprint_res = client.post(
        f"/api/v1/orders/{order_id}/auto-print",
        headers=op_headers
    )
    assert autoprint_res.status_code == status.HTTP_200_OK
    autoprinted_order = autoprint_res.json()
    assert autoprinted_order["status"] == "ready_for_pickup"

