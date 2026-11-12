from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.models.college import College, Shop
from app.models.pricing import Pricing
from app.models.user import UserRole
from app.schemas.college import CollegeCreate, CollegeOut, ShopCreate, ShopOut
from app.api.deps import require_role

router = APIRouter()


@router.get("/", response_model=List[CollegeOut])
def list_colleges(db: Session = Depends(get_db)):
    """List all active colleges along with their associated print shops."""
    colleges = db.query(College).options(joinedload(College.shops)).filter(College.is_active == True).all()
    return colleges


@router.post("/", response_model=CollegeOut, status_code=status.HTTP_201_CREATED)
def create_college(
    college_in: CollegeCreate,
    db: Session = Depends(get_db),
    _current_user=Depends(require_role([UserRole.ADMIN]))
):
    """Create a new college (Admin only)."""
    existing = db.query(College).filter(
        (College.name == college_in.name) | (College.code == college_in.code.upper())
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A college with this name or code already exists."
        )

    college = College(
        name=college_in.name,
        code=college_in.code.upper(),
        address=college_in.address,
        domain=college_in.domain,
        is_active=college_in.is_active
    )
    db.add(college)
    db.commit()
    db.refresh(college)
    return college


@router.get("/{college_id}/shops", response_model=List[ShopOut])
def list_college_shops(college_id: str, db: Session = Depends(get_db)):
    """Retrieve all active print shops located at a given college."""
    shops = db.query(Shop).filter(
        Shop.college_id == college_id,
        Shop.is_active == True
    ).all()
    return shops


@router.post("/shops", response_model=ShopOut, status_code=status.HTTP_201_CREATED)
def create_shop(
    shop_in: ShopCreate,
    db: Session = Depends(get_db),
    _current_user=Depends(require_role([UserRole.ADMIN, UserRole.OPERATOR]))
):
    """Add a new print shop to a college with default pricing template."""
    college = db.query(College).filter(College.id == shop_in.college_id).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found.")

    shop = Shop(
        college_id=shop_in.college_id,
        name=shop_in.name,
        location=shop_in.location,
        contact_phone=shop_in.contact_phone,
        is_active=shop_in.is_active,
        auto_print_enabled=shop_in.auto_print_enabled
    )
    db.add(shop)
    db.flush()

    # Seed default pricing for A4 paper size
    default_pricing = Pricing(
        shop_id=shop.id,
        paper_size="A4",
        bw_single_rate=2.00,
        bw_duplex_rate=1.50,
        color_single_rate=10.00,
        color_duplex_rate=8.00,
        is_active=True
    )
    db.add(default_pricing)
    db.commit()
    db.refresh(shop)
    return shop
