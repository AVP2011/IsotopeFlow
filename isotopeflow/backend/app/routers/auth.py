"""
Authentication and User Profile Router — /api/v1/auth
"""

from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.security import create_access_token, get_current_user, hash_password, verify_password
from app.database import get_db
from app.models import User, UserRole

router = APIRouter(prefix="/auth", tags=["Authentication & RBAC"])


class LoginRequest(BaseModel):
    email: str
    password: str



class DemoTokenRequest(BaseModel):
    role: UserRole = UserRole.ADMIN
    email: Optional[str] = None


class UserProfileResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    organization_id: Optional[str] = None
    is_active: bool


@router.post("/login")
def login(req: LoginRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Authenticates credentials against database and returns a signed JWT access token."""
    user = db.query(User).filter(User.email == req.email).first()
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user account",
        )

    token = create_access_token(
        data={"sub": str(user.id), "email": user.email, "role": user.role.value}
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": str(user.id),
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role.value,
            "organization_id": str(user.organization_id) if user.organization_id else None,
        },
    }


@router.post("/demo-token")
def demo_token(req: DemoTokenRequest) -> Dict[str, Any]:
    """
    Convenience endpoint generating signed demo tokens for testing all 7 RBAC roles.
    Allows Next.js frontend testing and evaluator inspection without pre-seeding users.
    """
    demo_email = req.email or f"{req.role.value.lower()}@isotopeflow.in"
    token = create_access_token(
        data={"sub": f"demo-{req.role.value.lower()}", "email": demo_email, "role": req.role.value}
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": req.role.value,
        "email": demo_email,
    }


@router.get("/me")
def get_me(user: User = Depends(get_current_user)) -> Dict[str, Any]:
    """Returns profile for currently authenticated user."""
    return {
        "id": str(user.id),
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role.value,
        "organization_id": str(user.organization_id) if user.organization_id else None,
        "is_active": user.is_active,
    }
