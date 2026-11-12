import os
import pytest
from typing import Generator
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.database import Base, get_db
from app.core.security import hash_password, create_access_token
from app.models.user import User, UserRole
from app.models.college import College, Shop
from app.models.pricing import Pricing
from app.main import app

TEST_DB_FILE = "./test_campus_printing.db"
SQLALCHEMY_DATABASE_URL = f"sqlite:///{TEST_DB_FILE}"

test_engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    """Create all tables before test session and clean up after."""
    if os.path.exists(TEST_DB_FILE):
        os.remove(TEST_DB_FILE)
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)
    if os.path.exists(TEST_DB_FILE):
        try:
            os.remove(TEST_DB_FILE)
        except Exception:
            pass


@pytest.fixture(scope="function")
def db() -> Generator:
    """Provides a fresh database session per test function."""
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture(scope="function")
def client(db) -> Generator:
    """Provides FastAPI TestClient with database dependency overridden to test DB."""
    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def sample_college(db) -> College:
    college = db.query(College).filter(College.code == "TEI-TEST").first()
    if not college:
        college = College(
            name="Test Engineering Institute",
            code="TEI-TEST",
            address="Test Campus Gate 1",
            domain="tei.edu",
            is_active=True
        )
        db.add(college)
        db.commit()
        db.refresh(college)
    return college


@pytest.fixture
def sample_shop(db, sample_college) -> Shop:
    shop = db.query(Shop).filter(Shop.college_id == sample_college.id, Shop.name == "Library Printing Hub").first()
    if not shop:
        shop = Shop(
            college_id=sample_college.id,
            name="Library Printing Hub",
            location="Floor 1",
            is_active=True,
            auto_print_enabled=True
        )
        db.add(shop)
        db.flush()

        pricing = Pricing(
            shop_id=shop.id,
            paper_size="A4",
            bw_single_rate=2.00,
            bw_duplex_rate=1.50,
            color_single_rate=10.00,
            color_duplex_rate=8.00,
            is_active=True
        )
        db.add(pricing)
        db.commit()
        db.refresh(shop)
    return shop


@pytest.fixture
def student_user(db, sample_college) -> User:
    user = db.query(User).filter(User.email == "test_student@tei.edu").first()
    if not user:
        user = User(
            email="test_student@tei.edu",
            full_name="Test Student",
            hashed_password=hash_password("StudentPass123!"),
            role=UserRole.STUDENT,
            college_id=sample_college.id,
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


@pytest.fixture
def admin_user(db, sample_college) -> User:
    user = db.query(User).filter(User.email == "test_admin@tei.edu").first()
    if not user:
        user = User(
            email="test_admin@tei.edu",
            full_name="Test Admin",
            hashed_password=hash_password("AdminPass123!"),
            role=UserRole.ADMIN,
            college_id=sample_college.id,
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


@pytest.fixture
def student_auth_headers(student_user) -> dict:
    token = create_access_token(subject=student_user.id, role=student_user.role)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin_auth_headers(admin_user) -> dict:
    token = create_access_token(subject=admin_user.id, role=admin_user.role)
    return {"Authorization": f"Bearer {token}"}
