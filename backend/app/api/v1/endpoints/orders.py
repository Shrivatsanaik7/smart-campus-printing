import secrets
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import generate_pickup_otp
from app.models.user import User, UserRole
from app.models.college import Shop
from app.models.pricing import Pricing
from app.models.document import Document
from app.models.order import Order, OrderItem, OrderStatus
from app.models.print_job import PrintJob, PrintJobStatus
from app.models.printer import Printer
from app.schemas.order import OrderCreate, OrderOut, OrderItemOut, VerifyOtpRequest, OrderStatusUpdate
from app.api.deps import get_current_active_user, require_role
from app.services.pricing import calculate_print_price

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
    Calculates dynamic price, queues job for operator/agent, and generates pickup OTP.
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
        # Fallback to default pricing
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

    # Generate sequential unique order number and pickup OTP
    timestamp_str = datetime.now(timezone.utc).strftime("%Y%m%d%H%M")
    rand_suffix = secrets.token_hex(2).upper()
    order_num = f"PRN-{timestamp_str}-{rand_suffix}"
    pickup_otp = generate_pickup_otp(4)

    # Create Order record (Directly queued for operator)
    order = Order(
        order_number=order_num,
        user_id=current_user.id,
        shop_id=shop.id,
        total_amount=price_calc["total_price"],
        currency="INR",
        status=OrderStatus.QUEUED,
        pickup_otp=pickup_otp,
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

    # Assign default printer if available
    default_printer = db.query(Printer).filter(
        Printer.shop_id == shop.id,
        Printer.is_default == True
    ).first()

    # Create PrintJob record in queue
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


@router.get("/queue", response_model=List[OrderOut])
def get_operator_queue(
    shop_id: Optional[str] = None,
    current_user: User = Depends(require_role([UserRole.OPERATOR, UserRole.ADMIN])),
    db: Session = Depends(get_db)
):
    """
    Operator/Admin endpoint to retrieve all active printing jobs in the shop queue.
    Shows student details, uploaded files, and exact printing configurations.
    """
    query = db.query(Order).options(
        joinedload(Order.user),
        joinedload(Order.shop),
        joinedload(Order.items).joinedload(OrderItem.document)
    ).filter(
        Order.status.in_([
            OrderStatus.QUEUED,
            OrderStatus.PRINTING,
            OrderStatus.PRINTED,
            OrderStatus.READY_FOR_PICKUP
        ])
    )

    # If operator has an assigned shop, filter by shop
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
    """
    Operator advances print status:
    - 'printing': Document is spooling/printing
    - 'ready_for_pickup': Document printed and waiting at counter
    """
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

    # Also update associated print job status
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
