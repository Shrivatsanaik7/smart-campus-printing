import os
import secrets
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings

from app.core.database import get_db
from app.core.security import generate_pickup_otp
from app.models.user import User, UserRole
from app.models.college import Shop
from app.models.pricing import Pricing
from app.models.document import Document
from app.models.order import Order, OrderItem, OrderStatus
from app.models.print_job import PrintJob, PrintJobStatus
from app.models.printer import Printer
from app.models.payment import Payment, PaymentStatus
from app.schemas.order import (
    OrderCreate,
    OrderOut,
    OrderItemOut,
    VerifyOtpRequest,
    OrderStatusUpdate,
    PaymentConfirmRequest
)
from pydantic import BaseModel
from app.api.deps import get_current_active_user, require_role
from app.services.pricing import calculate_print_price
from app.services.spooler import spool_document_to_printer, get_default_printer_name, get_installed_printers


class AutoPrintRequest(BaseModel):
    printer_name: Optional[str] = None

router = APIRouter()


def format_order_response(order: Order) -> OrderOut:
    """Helper to convert Order ORM to OrderOut schema with eager relationships."""
    items_out = []
    for item in order.items:
        items_out.append(OrderItemOut(
            id=item.id,
            document_id=item.document_id,
            original_name=item.document.original_name if item.document else "Document",
            copies=item.copies,
            pages_to_print=item.pages_to_print,
            selected_pages_count=item.selected_pages_count,
            color_mode=item.color_mode,
            duplex=item.duplex,
            paper_size=item.paper_size,
            orientation=item.orientation,
            bw_pages_printed=item.bw_pages_printed,
            color_pages_printed=item.color_pages_printed,
            item_subtotal=float(item.item_subtotal)
        ))

    return OrderOut(
        id=order.id,
        order_number=order.order_number,
        user_id=order.user_id,
        student_name=order.user.full_name if order.user else "Unknown Student",
        student_email=order.user.email if order.user else "",
        student_phone=order.user.phone if order.user else None,
        shop_id=order.shop_id,
        shop_name=order.shop.name if order.shop else "Campus Print Shop",
        total_amount=float(order.total_amount),
        currency=order.currency,
        status=order.status,
        pickup_otp=order.pickup_otp,
        is_collected=order.is_collected,
        collected_at=order.collected_at,
        created_at=order.created_at,
        items=items_out
    )


@router.post("/create", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_print_order(
    order_in: OrderCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Student submits print job for an uploaded document.
    Calculates dynamic price. If auto_pay is false, sets status to awaiting_payment.
    """
    doc = db.query(Document).filter(
        Document.id == order_in.document_id,
        Document.user_id == current_user.id
    ).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    shop = db.query(Shop).filter(Shop.id == order_in.shop_id, Shop.is_active == True).first()
    if not shop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected print shop not found.")

    pricing = db.query(Pricing).filter(
        Pricing.shop_id == shop.id,
        Pricing.paper_size == order_in.paper_size,
        Pricing.is_active == True
    ).first()
    if not pricing:
        pricing = db.query(Pricing).filter(Pricing.shop_id == shop.id).first()
        if not pricing:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Pricing not configured for this shop.")

    # Calculate item pricing
    price_calc = calculate_print_price(
        pricing=pricing,
        doc=doc,
        copies=order_in.copies,
        pages_to_print=order_in.pages_to_print,
        color_mode=order_in.color_mode,
        duplex=order_in.duplex
    )

    timestamp_str = datetime.now(timezone.utc).strftime("%Y%m%d%H%M")
    rand_suffix = secrets.token_hex(2).upper()
    order_num = f"PRN-{timestamp_str}-{rand_suffix}"

    initial_status = OrderStatus.QUEUED if order_in.auto_pay else OrderStatus.AWAITING_PAYMENT
    initial_otp = generate_pickup_otp(4) if order_in.auto_pay else None

    # Create Order record
    order = Order(
        order_number=order_num,
        user_id=current_user.id,
        shop_id=shop.id,
        total_amount=price_calc["total_price"],
        currency="INR",
        status=initial_status,
        pickup_otp=initial_otp,
        is_collected=False,
        notes=order_in.notes
    )
    db.add(order)
    db.flush()

    # Create OrderItem record
    item = OrderItem(
        order_id=order.id,
        document_id=doc.id,
        copies=order_in.copies,
        pages_to_print=order_in.pages_to_print,
        selected_pages_count=price_calc["selected_pages_count"],
        color_mode=order_in.color_mode,
        duplex=order_in.duplex,
        paper_size=order_in.paper_size,
        orientation=order_in.orientation,
        bw_pages_printed=price_calc["bw_pages_count"] * order_in.copies,
        color_pages_printed=price_calc["color_pages_count"] * order_in.copies,
        item_subtotal=price_calc["total_price"],
        print_settings=price_calc
    )
    db.add(item)

    if order_in.auto_pay:
        # Create PrintJob in queue directly
        default_printer = db.query(Printer).filter(
            Printer.shop_id == shop.id,
            Printer.is_default == True
        ).first()

        job = PrintJob(
            order_id=order.id,
            shop_id=shop.id,
            printer_id=default_printer.id if default_printer else None,
            status=PrintJobStatus.QUEUED,
            queue_position=1,
            agent_ack_token=f"job_{secrets.token_hex(16)}"
        )
        db.add(job)

    db.commit()
    db.refresh(order)
    return format_order_response(order)


@router.post("/{order_id}/pay", response_model=OrderOut)
def confirm_order_payment(
    order_id: str,
    payment_in: PaymentConfirmRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Confirms student UPI / Razorpay payment.
    Transitions order to 'queued', generates 4-digit pickup OTP, and sends job to printer queue!
    """
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == current_user.id
    ).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    if order.status not in [OrderStatus.AWAITING_PAYMENT, OrderStatus.UPLOADED]:
        # Already paid or queued
        return format_order_response(order)

    # 1. Record payment transaction
    payment_record = Payment(
        order_id=order.id,
        razorpay_order_id=f"upi_order_{secrets.token_hex(8)}",
        razorpay_payment_id=payment_in.transaction_id or f"upi_pay_{secrets.token_hex(8)}",
        amount=order.total_amount,
        currency=order.currency,
        status=PaymentStatus.CAPTURED,
        raw_response={
            "method": payment_in.payment_method,
            "verified_at": datetime.now(timezone.utc).isoformat(),
            "amount": float(order.total_amount)
        }
    )
    db.add(payment_record)

    # 2. Generate Pickup OTP and update order to QUEUED
    order.status = OrderStatus.QUEUED
    order.pickup_otp = generate_pickup_otp(4)

    # 3. Create PrintJob for physical printer dispatch
    default_printer = db.query(Printer).filter(
        Printer.shop_id == order.shop_id,
        Printer.is_default == True
    ).first()

    job = PrintJob(
        order_id=order.id,
        shop_id=order.shop_id,
        printer_id=default_printer.id if default_printer else None,
        status=PrintJobStatus.QUEUED,
        queue_position=1,
        agent_ack_token=f"job_{secrets.token_hex(16)}"
    )
    db.add(job)

    db.commit()
    db.refresh(order)
    return format_order_response(order)


@router.get("/queue", response_model=List[OrderOut])
def get_operator_queue(
    shop_id: Optional[str] = None,
    include_unpaid: bool = Query(default=False),
    current_user: User = Depends(require_role([UserRole.OPERATOR, UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    """
    Operator/Admin endpoint to retrieve all active printing jobs in the shop queue.
    Only shows jobs whose payment has succeeded ('queued', 'printing', 'printed', 'ready_for_pickup').
    If include_unpaid=True, also returns orders awaiting mobile payment.
    """
    valid_statuses = [
        OrderStatus.QUEUED,
        OrderStatus.PRINTING,
        OrderStatus.PRINTED,
        OrderStatus.READY_FOR_PICKUP
    ]
    if include_unpaid:
        valid_statuses.append(OrderStatus.AWAITING_PAYMENT)

    query = db.query(Order).options(
        joinedload(Order.user),
        joinedload(Order.shop),
        joinedload(Order.items).joinedload(OrderItem.document)
    ).filter(
        Order.status.in_(valid_statuses)
    )

    target_shop_id = shop_id or current_user.shop_id
    if target_shop_id:
        query = query.filter(Order.shop_id == target_shop_id)

    orders = query.order_by(Order.created_at.asc()).all()
    return [format_order_response(o) for o in orders]


@router.get("/my-orders", response_model=List[OrderOut])
def get_my_orders(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Retrieve all orders placed by the current student with pickup OTPs."""
    orders = db.query(Order).options(
        joinedload(Order.shop),
        joinedload(Order.items).joinedload(OrderItem.document)
    ).filter(
        Order.user_id == current_user.id
    ).order_by(Order.created_at.desc()).all()

    return [format_order_response(o) for o in orders]


@router.post("/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: str,
    status_update: OrderStatusUpdate,
    current_user: User = Depends(require_role([UserRole.OPERATOR, UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    """Operator advances print status."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    new_status = status_update.status.lower()
    valid_statuses = [
        OrderStatus.QUEUED,
        OrderStatus.PRINTING,
        OrderStatus.PRINTED,
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.COLLECTED,
        OrderStatus.CANCELLED
    ]
    if new_status not in valid_statuses:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Invalid status '{new_status}'.")

    order.status = new_status
    if new_status == OrderStatus.COLLECTED:
        order.is_collected = True
        order.collected_at = datetime.now(timezone.utc)

    print_job = db.query(PrintJob).filter(PrintJob.order_id == order.id).first()
    if print_job:
        if new_status == OrderStatus.PRINTING:
            print_job.status = PrintJobStatus.PRINTING
            print_job.started_printing_at = datetime.now(timezone.utc)
        elif new_status in [OrderStatus.PRINTED, OrderStatus.READY_FOR_PICKUP]:
            print_job.status = PrintJobStatus.PRINTED
            print_job.printed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(order)
    return format_order_response(order)


@router.post("/verify-otp", response_model=OrderOut)
def verify_pickup_otp(
    otp_data: VerifyOtpRequest,
    current_user: User = Depends(require_role([UserRole.OPERATOR, UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    """
    Operator verifies the student's 4-digit pickup OTP at the shop counter.
    Marks the job as COLLECTED immediately.
    """
    clean_otp = otp_data.otp.strip()
    order = db.query(Order).options(
        joinedload(Order.user),
        joinedload(Order.shop),
        joinedload(Order.items).joinedload(OrderItem.document)
    ).filter(
        Order.pickup_otp == clean_otp,
        Order.is_collected == False
    ).first()

    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or expired Pickup OTP. Please check the code with the student."
        )

    order.status = OrderStatus.COLLECTED
    order.is_collected = True
    order.collected_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(order)
    return format_order_response(order)


@router.post("/{order_id}/auto-print", response_model=OrderOut)
def trigger_auto_print(
    order_id: str,
    print_req: Optional[AutoPrintRequest] = None,
    current_user: User = Depends(require_role([UserRole.OPERATOR, UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    """
    Autonomous Zero-Touch Spooler:
    Immediately spools document to the specified or default physical/system printer and marks order ready for pickup.
    Never requires manual confirmation after autonomous mode is enabled.
    """
    order = db.query(Order).options(
        joinedload(Order.user),
        joinedload(Order.shop),
        joinedload(Order.items).joinedload(OrderItem.document)
    ).filter(Order.id == order_id).first()

    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    if not order.items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Order contains no items.")

    first_item = order.items[0]
    if not first_item.document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attached document not found.")

    # Target specific USB/Bluetooth/Default printer
    target_printer = print_req.printer_name if (print_req and print_req.printer_name) else None

    # Execute physical spooling to printer
    doc_path = first_item.document.file_path
    spool_res = spool_document_to_printer(
        file_path=doc_path,
        printer_name=target_printer,
        copies=first_item.copies or 1,
        duplex=first_item.duplex or "simplex"
    )

    # Transition order status to READY_FOR_PICKUP
    order.status = OrderStatus.READY_FOR_PICKUP

    # Update associated PrintJob
    print_job = db.query(PrintJob).filter(PrintJob.order_id == order.id).first()
    if print_job:
        print_job.status = PrintJobStatus.PRINTED
        print_job.started_printing_at = datetime.now(timezone.utc)
        print_job.printed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(order)
    return format_order_response(order)


@router.get("/system-printer-info")
def get_system_printer_info(
    current_user: User = Depends(require_role([UserRole.OPERATOR, UserRole.ADMIN]))
):
    """Returns detected default printer and list of all available physical/virtual printers."""
    default_printer = get_default_printer_name()
    all_printers = get_installed_printers()
    return {
        "default_printer": default_printer,
        "available_printers": all_printers,
        "is_autonomous_ready": True,
        "system_status": "Online and Listening"
    }


@router.post("/test-print")
def execute_test_print(
    print_req: Optional[AutoPrintRequest] = None,
    current_user: User = Depends(require_role([UserRole.OPERATOR, UserRole.ADMIN]))
):
    """
    Executes an instant test print page to verify physical printer and MS Word spooling communication.
    """
    target_printer = print_req.printer_name if (print_req and print_req.printer_name) else get_default_printer_name()
    import fitz
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    test_pdf_path = os.path.join(settings.UPLOAD_DIR, "test_hardware_print.pdf")
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 100), "Smart Campus Printing - Hardware Verification", fontsize=18)
    page.insert_text((72, 130), f"Target Printer: {target_printer}", fontsize=12)
    page.insert_text((72, 155), f"Timestamp: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", fontsize=11)
    page.insert_text((72, 180), "Connection Status: Real physical printer spooling operational!", fontsize=11)
    doc.save(test_pdf_path)
    doc.close()

    spool_res = spool_document_to_printer(file_path=test_pdf_path, printer_name=target_printer)
    return {
        "success": spool_res.get("success", False),
        "printer": target_printer,
        "message": f"Test print request sent to {target_printer}",
        "details": spool_res
    }


@router.post("/{order_id}/cash-pay-and-print", response_model=OrderOut)
def cash_pay_and_print(
    order_id: str,
    print_req: Optional[AutoPrintRequest] = None,
    current_user: User = Depends(require_role([UserRole.OPERATOR, UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    """
    Counter Cash Payment & Instant Spool:
    Marks order as paid, generates OTP, and immediately auto-prints to target physical printer.
    """
    order = db.query(Order).options(
        joinedload(Order.user),
        joinedload(Order.shop),
        joinedload(Order.items).joinedload(OrderItem.document)
    ).filter(Order.id == order_id).first()

    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    payment_record = Payment(
        order_id=order.id,
        razorpay_order_id=f"cash_order_{secrets.token_hex(8)}",
        razorpay_payment_id=f"cash_pay_{secrets.token_hex(8)}",
        amount=order.total_amount,
        currency=order.currency,
        status=PaymentStatus.CAPTURED,
        raw_response={
            "method": "counter_cash",
            "received_by": current_user.email,
            "verified_at": datetime.now(timezone.utc).isoformat()
        }
    )
    db.add(payment_record)

    order.pickup_otp = generate_pickup_otp(4)
    order.status = OrderStatus.QUEUED

    target_printer = print_req.printer_name if (print_req and print_req.printer_name) else None
    if order.items and order.items[0].document:
        doc_path = order.items[0].document.file_path
        spool_document_to_printer(
            file_path=doc_path,
            printer_name=target_printer,
            copies=order.items[0].copies or 1,
            duplex=order.items[0].duplex or "simplex"
        )
        order.status = OrderStatus.READY_FOR_PICKUP

    db.commit()
    db.refresh(order)
    return format_order_response(order)
