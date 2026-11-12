from app.schemas.document import (
    DocumentBase,
    DocumentOut,
    DocumentUploadResponse
)
from app.schemas.user import (
    UserBase,
    UserCreate,
    UserUpdate,
    UserOut,
    LoginRequest,
    Token,
    TokenPayload
)
from app.schemas.college import (
    CollegeBase,
    CollegeCreate,
    CollegeOut,
    ShopBase,
    ShopCreate,
    ShopOut
)
from app.schemas.pricing import (
    PricingBase,
    PricingCreate,
    PricingUpdate,
    PricingOut
)
from app.schemas.printer import (
    PrinterBase,
    PrinterCreate,
    PrinterOut,
    AgentBase,
    AgentCreate,
    AgentOut,
    AgentRegisterResponse,
    AgentHeartbeat
)

__all__ = [
    "UserBase",
    "UserCreate",
    "UserUpdate",
    "UserOut",
    "LoginRequest",
    "Token",
    "TokenPayload",
    "CollegeBase",
    "CollegeCreate",
    "CollegeOut",
    "ShopBase",
    "ShopCreate",
    "ShopOut",
    "PricingBase",
    "PricingCreate",
    "PricingUpdate",
    "PricingOut",
    "PrinterBase",
    "PrinterCreate",
    "PrinterOut",
    "AgentBase",
    "AgentCreate",
    "AgentOut",
    "AgentRegisterResponse",
    "AgentHeartbeat"
]
