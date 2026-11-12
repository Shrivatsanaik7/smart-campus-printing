from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password, verify_password, create_access_token
from app.core.database import get_db
from app.models.user import User, UserRole
from app.models.college import College
from app.schemas.user import UserCreate, UserOut, LoginRequest, Token
from app.api.deps import get_current_active_user

router = APIRouter()


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new student, operator, or admin account.
    Validates email uniqueness and links to college.
    """
    # Check if email is already taken
    existing_user = db.query(User).filter(User.email == user_in.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )

    # Check phone uniqueness if provided
    if user_in.phone:
        existing_phone = db.query(User).filter(User.phone == user_in.phone).first()
        if existing_phone:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user with this phone number already exists."
            )

    # Verify college_id if provided
    if user_in.college_id:
        college = db.query(College).filter(College.id == user_in.college_id).first()
        if not college:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected college not found."
            )

    # Allow student role by default, validate other roles
    role = user_in.role if user_in.role in [UserRole.STUDENT, UserRole.OPERATOR, UserRole.ADMIN] else UserRole.STUDENT

    new_user = User(
        email=user_in.email.lower(),
        phone=user_in.phone,
        full_name=user_in.full_name,
        hashed_password=hash_password(user_in.password),
        role=role,
        college_id=user_in.college_id,
        shop_id=user_in.shop_id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.post("/login", response_model=Token)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    """
    Authenticate user with email and password, returning a signed JWT access token.
    """
    user = db.query(User).filter(User.email == login_data.email.lower()).first()
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated."
        )

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    token = create_access_token(
        subject=user.id,
        role=user.role,
        expires_delta=access_token_expires,
        extra_claims={
            "email": user.email,
            "full_name": user.full_name,
            "college_id": user.college_id,
            "shop_id": user.shop_id
        }
    )

    return Token(
        access_token=token,
        token_type="bearer",
        user=UserOut.model_validate(user)
    )


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_active_user)):
    """
    Returns authenticated user's profile details.
    """
    return current_user
