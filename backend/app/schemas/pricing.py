from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict


class PricingBase(BaseModel):
    paper_size: str = "A4"
    bw_single_rate: Decimal = Decimal("2.00")
    bw_duplex_rate: Decimal = Decimal("1.50")
    color_single_rate: Decimal = Decimal("10.00")
    color_duplex_rate: Decimal = Decimal("8.00")
    is_active: bool = True


class PricingCreate(PricingBase):
    shop_id: str


class PricingUpdate(BaseModel):
    bw_single_rate: Decimal
    bw_duplex_rate: Decimal
    color_single_rate: Decimal
    color_duplex_rate: Decimal
    is_active: bool = True


class PricingOut(PricingBase):
    id: str
    shop_id: str
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)
