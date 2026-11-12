from fastapi import status
from app.core.security import verify_password


def test_user_registration(client, sample_college):
    """Test standard student registration flow."""
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "newstudent@tei.edu",
            "phone": "+919876543299",
            "full_name": "Rohan Verma",
            "password": "Password123!",
            "role": "student",
            "college_id": sample_college.id,
        },
    )
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["email"] == "newstudent@tei.edu"
    assert data["full_name"] == "Rohan Verma"
    assert data["role"] == "student"
    assert "id" in data
    assert "password" not in data  # Ensure hashed password is never returned


def test_duplicate_email_registration_fails(client, student_user, sample_college):
    """Test that duplicate registration with the same email is rejected with HTTP 400."""
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": student_user.email,
            "full_name": "Another Name",
            "password": "Password123!",
            "college_id": sample_college.id,
        },
    )
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "already exists" in response.json()["detail"]


def test_user_login_success(client, student_user):
    """Test successful login returning a JWT bearer token."""
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": student_user.email,
            "password": "StudentPass123!",
        },
    )
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == student_user.email


def test_user_login_invalid_password(client, student_user):
    """Test login rejection when password does not match."""
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": student_user.email,
            "password": "WrongPassword999!",
        },
    )
    assert response.status_code == status.HTTP_401_UNAUTHORIZED


def test_get_current_user_me(client, student_user, student_auth_headers):
    """Test /auth/me returns profile when valid Bearer token is provided."""
    response = client.get("/api/v1/auth/me", headers=student_auth_headers)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["id"] == student_user.id
    assert data["email"] == student_user.email


def test_auth_me_unauthorized_without_token(client):
    """Test /auth/me returns HTTP 401 when missing authentication header."""
    response = client.get("/api/v1/auth/me")
    assert response.status_code == status.HTTP_401_UNAUTHORIZED
