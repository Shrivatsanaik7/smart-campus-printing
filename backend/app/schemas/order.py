from typing import Optional, List, Any
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class OrderCreate(BaseModel):
    document_id: str
    shop_id: str
    copies: int = 1
    pages_to_print: str = "all"
    color_mode: str = "bw"  # "bw", "color", "auto_detect"
    duplex: str = "simplex"  # "simplex", "duplex_long", "duplex_short"
    paper_size: str = "A4"
    orientation: str = "auto"
    notes: Optional[str] = None
    auto_pay: bool = False  # Set true to bypass payment in automated tests


class PaymentConfirmRequest(BaseModel):
    payment_method: str = "upi"
    transaction_id: Optional[str] = None


class OrderItemOut(BaseModel):
    id: str
    document_id: str
    original_name: Optional[str] = None
    copies: int
    pages_to_print: str
    selected_pages_count: int
    color_mode: str
    duplex: str
    paper_size: str
    orientation: str
    bw_pages_printed: int
    color_pages_printed: int
    item_subtotal: float
    model_config = ConfigDict(from_attributes=True)


class OrderOut(BaseModel):
    id: str
    order_number: str
    user_id: str
    student_name: Optional[str] = None
    student_email: Optional[str] = None
    student_phone: Optional[str] = None
    shop_id: str
    shop_name: Optional[str] = None
    total_amount: float
    currency: str
    status: str
    pickup_otp: Optional[str] = None
    is_collected: bool
    collected_at: Optional[datetime] = None
    created_at: datetime
    items: List[OrderItemOut] = []
    model_config = ConfigDict(from_attributes=True)


class VerifyOtpRequest(BaseModel):
    otp: str


class OrderStatusUpdate(BaseModel):
    status: str
