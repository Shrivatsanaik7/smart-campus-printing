from fastapi import APIRouter
from app.api.v1.endpoints import auth, colleges, health, documents, orders

api_router = APIRouter()

api_router.include_router(health.router, tags=["System"])
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(colleges.router, prefix="/colleges", tags=["Colleges & Shops"])
api_router.include_router(documents.router, prefix="/documents", tags=["Documents"])
api_router.include_router(orders.router, prefix="/orders", tags=["Orders & Print Queue"])
