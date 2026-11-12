from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class ShopBase(BaseModel):
    name: str
    location: str
    contact_phone: Optional[str] = None
    is_active: bool = True
    auto_print_enabled: bool = True


class ShopCreate(ShopBase):
    college_id: str


class ShopOut(ShopBase):
    id: str
    college_id: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class CollegeBase(BaseModel):
    name: str
    code: str
    address: Optional[str] = None
    domain: Optional[str] = None
    is_active: bool = True


class CollegeCreate(CollegeBase):
    pass


class CollegeOut(CollegeBase):
    id: str
    created_at: datetime
    shops: List[ShopOut] = []
    model_config = ConfigDict(from_attributes=True)
