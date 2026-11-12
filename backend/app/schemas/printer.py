from typing import Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class PrinterBase(BaseModel):
    name: str
    system_name: str
    connection_type: str = "usb"
    status: str = "online"
    capabilities: Optional[Dict[str, Any]] = None
    is_default: bool = False
    is_active: bool = True


class PrinterCreate(PrinterBase):
    shop_id: str


class PrinterOut(PrinterBase):
    id: str
    shop_id: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class AgentBase(BaseModel):
    name: str
    os_type: Optional[str] = None
    version: str = "1.0.0"


class AgentCreate(AgentBase):
    shop_id: str


class AgentOut(AgentBase):
    id: str
    shop_id: str
    status: str
    last_heartbeat: Optional[datetime] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class AgentRegisterResponse(AgentOut):
    api_key: str  # Only returned once on creation


class AgentHeartbeat(BaseModel):
    status: str = "connected"
    system_info: Optional[Dict[str, Any]] = None
    printers: Optional[list] = None
