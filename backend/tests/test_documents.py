import io
import os
from fastapi import status
from app.core.security import hash_password, create_access_token
from app.models.user import User, UserRole


def test_upload_single_pdf_document(client, student_user, student_auth_headers):
    """Test uploading a single PDF document."""
    file_content = b"%PDF-1.4 Mock PDF Content for Testing Smart Campus Printing"
    files = [
        ("files", ("lecture_notes.pdf", io.BytesIO(file_content), "application/pdf"))
    ]

    response = client.post("/api/v1/documents/upload", headers=student_auth_headers, files=files)
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert len(data["documents"]) == 1
    doc = data["documents"][0]
    assert doc["original_name"] == "lecture_notes.pdf"
    assert doc["mime_type"] == "application/pdf"
    assert doc["file_size"] == len(file_content)
    assert doc["status"] == "uploaded"


def test_upload_unsupported_file_fails(client, student_auth_headers):
    """Test that uploading unauthorized file extensions (.exe) is rejected."""
    file_content = b"Binary executable content"
    files = [
        ("files", ("malware.exe", io.BytesIO(file_content), "application/octet-stream"))
    ]

    response = client.post("/api/v1/documents/upload", headers=student_auth_headers, files=files)
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "Unsupported file format" in response.json()["detail"]


def test_upload_multiple_documents(client, student_auth_headers):
    """Test batch uploading multiple documents at once."""
    files = [
        ("files", ("assignment1.pdf", io.BytesIO(b"%PDF-1.4 Assign1"), "application/pdf")),
        ("files", ("diagram.png", io.BytesIO(b"\x89PNG\r\n\x1a\nMockImage"), "image/png")),
    ]

    response = client.post("/api/v1/documents/upload", headers=student_auth_headers, files=files)
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert len(data["documents"]) == 2
    names = [d["original_name"] for d in data["documents"]]
    assert "assignment1.pdf" in names
    assert "diagram.png" in names


def test_list_and_delete_documents(client, student_auth_headers):
    """Test listing uploaded documents and deleting a specific document."""
    # 1. Upload a doc
    files = [("files", ("to_delete.pdf", io.BytesIO(b"%PDF-1.4 Delete me"), "application/pdf"))]
    upload_res = client.post("/api/v1/documents/upload", headers=student_auth_headers, files=files)
    doc_id = upload_res.json()["documents"][0]["id"]

    # 2. List documents
    list_res = client.get("/api/v1/documents/", headers=student_auth_headers)
    assert list_res.status_code == status.HTTP_200_OK
    assert any(d["id"] == doc_id for d in list_res.json())

    # 3. Delete document
    del_res = client.delete(f"/api/v1/documents/{doc_id}", headers=student_auth_headers)
    assert del_res.status_code == status.HTTP_200_OK

    # 4. Confirm it is gone
    get_res = client.get(f"/api/v1/documents/{doc_id}", headers=student_auth_headers)
    assert get_res.status_code == status.HTTP_404_NOT_FOUND


def test_document_cross_user_isolation(client, db, sample_college, student_auth_headers):
    """Test that another student cannot access or delete private uploaded documents."""
    # Create second student
    other_user = User(
        email="other_student@tei.edu",
        full_name="Other Student",
        hashed_password=hash_password("Pass123!"),
        role=UserRole.STUDENT,
        college_id=sample_college.id,
        is_active=True
    )
    db.add(other_user)
    db.commit()
    db.refresh(other_user)
    other_token = create_access_token(subject=other_user.id, role=other_user.role)
    other_headers = {"Authorization": f"Bearer {other_token}"}

    # First student uploads doc
    files = [("files", ("confidential.pdf", io.BytesIO(b"%PDF-1.4 Secret"), "application/pdf"))]
    upload_res = client.post("/api/v1/documents/upload", headers=student_auth_headers, files=files)
    doc_id = upload_res.json()["documents"][0]["id"]

    # Other student tries to access it -> HTTP 403 Forbidden
    res = client.get(f"/api/v1/documents/{doc_id}", headers=other_headers)
    assert res.status_code == status.HTTP_403_FORBIDDEN

    # Other student tries to delete it -> HTTP 403 Forbidden
    del_res = client.delete(f"/api/v1/documents/{doc_id}", headers=other_headers)
    assert del_res.status_code == status.HTTP_403_FORBIDDEN


def test_create_photo_grid_sheet(client, student_auth_headers):
    """Test generating a Canva-style multi-photo A4 sheet layout."""
    from PIL import Image

    # Create a small valid test PNG image
    img_byte_arr = io.BytesIO()
    img = Image.new("RGB", (100, 100), color="blue")
    img.save(img_byte_arr, format="PNG")
    img_byte_arr.seek(0)

    files = [
        ("files", ("avatar.png", img_byte_arr, "image/png"))
    ]
    upload_res = client.post("/api/v1/documents/upload", headers=student_auth_headers, files=files)
    assert upload_res.status_code == status.HTTP_201_CREATED
    uploaded_doc_id = upload_res.json()["documents"][0]["id"]

    # Request Canva photo grid layout (4 photos per A4 page, repeat to fill)
    grid_payload = {
        "document_ids": [uploaded_doc_id],
        "layout": "4",
        "margin_type": "compact",
        "show_cut_lines": True,
        "orientation": "portrait",
        "repeat_to_fill": True,
        "output_title": "Custom_Grid.pdf"
    }

    grid_res = client.post("/api/v1/documents/create-photo-grid", headers=student_auth_headers, json=grid_payload)
    assert grid_res.status_code == status.HTTP_201_CREATED
    grid_data = grid_res.json()
    assert grid_data["original_name"] == "Custom_Grid.pdf"
    assert grid_data["mime_type"] == "application/pdf"
    assert grid_data["total_pages"] == 1
    assert grid_data["file_size"] > 0
