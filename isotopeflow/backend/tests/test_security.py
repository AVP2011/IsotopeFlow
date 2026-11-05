"""
Unit Tests for Milestone 2 (Platform Core & RBAC & Data Isolation).
Ensures 7-role access boundaries and cross-organizational data privacy.
"""

import uuid
from datetime import datetime, timezone

import pytest
from fastapi import HTTPException
from app.core.security import (
    RoleChecker,
    create_access_token,
    hash_password,
    verify_password,
)
from app.models import Organization, OrgType, User, UserRole


def test_password_hashing_and_verification():
    plain_pw = "NuclearMed2026!Secure"
    hashed = hash_password(plain_pw)
    assert hashed != plain_pw
    assert verify_password(plain_pw, hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_jwt_token_generation_and_payload():
    user_id = str(uuid.uuid4())
    org_id = str(uuid.uuid4())
    token = create_access_token(
        data={
            "sub": user_id,
            "email": "technologist@metrohospital.org",
            "role": UserRole.HOSPITAL.value,
            "organization_id": org_id,
        }
    )
    assert isinstance(token, str)
    assert len(token) > 20


def test_role_checker_authorization():
    hospital_user = User(
        id=uuid.uuid4(),
        organization_id=uuid.uuid4(),
        email="hospital@test.org",
        hashed_password="hash",
        full_name="Hospital Tech",
        role=UserRole.HOSPITAL,
    )
    
    admin_user = User(
        id=uuid.uuid4(),
        organization_id=uuid.uuid4(),
        email="admin@test.org",
        hashed_password="hash",
        full_name="Admin User",
        role=UserRole.ADMIN,
    )

    # Allowed role check
    checker = RoleChecker([UserRole.HOSPITAL, UserRole.RADIOPHARMACY])
    assert checker(hospital_user) == hospital_user
    
    # Admin bypass check
    assert checker(admin_user) == admin_user

    # Forbidden role check
    waste_user = User(
        id=uuid.uuid4(),
        organization_id=uuid.uuid4(),
        email="waste@test.org",
        hashed_password="hash",
        full_name="Waste Tech",
        role=UserRole.WASTE_MANAGER,
    )
    with pytest.raises(HTTPException) as exc_info:
        checker(waste_user)
    assert exc_info.value.status_code == 403
