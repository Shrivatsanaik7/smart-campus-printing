from fastapi import status


def test_list_colleges(client, sample_college, sample_shop):
    """Test public listing of colleges and their associated print shops."""
    response = client.get("/api/v1/colleges/")
    assert response.status_code == status.HTTP_200_OK
    colleges = response.json()
    assert len(colleges) >= 1
    assert any(c["code"] == "TEI-TEST" for c in colleges)


def test_admin_can_create_college(client, admin_auth_headers):
    """Test that users with role 'admin' can create a college."""
    response = client.post(
        "/api/v1/colleges/",
        headers=admin_auth_headers,
        json={
            "name": "State Technical University",
            "code": "STU-MAIN",
            "address": "South Campus Tech Park",
            "domain": "stu.edu",
            "is_active": True,
        },
    )
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["code"] == "STU-MAIN"


def test_student_cannot_create_college(client, student_auth_headers):
    """Test RBAC: standard student cannot create a college (HTTP 403 Forbidden)."""
    response = client.post(
        "/api/v1/colleges/",
        headers=student_auth_headers,
        json={
            "name": "Illegal Campus",
            "code": "ILLEGAL",
            "domain": "illegal.edu",
        },
    )
    assert response.status_code == status.HTTP_403_FORBIDDEN


def test_health_check(client):
    """Test system health check endpoint."""
    response = client.get("/api/v1/health")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["status"] == "ok"
    assert data["database"] == "healthy"
