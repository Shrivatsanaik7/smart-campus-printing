import secrets
import hashlib
from datetime import datetime, timedelta, timezone
from typing import Optional, Any, Union
import bcrypt
import jwt

from app.core.config import settings


def hash_password(password: str) -> str:
    """Hashes a password using bcrypt with salt."""
    pwd_bytes = password.encode("utf-8")
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(pwd_bytes, salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies a plain password against the stored bcrypt hash."""
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8")
        )
    except Exception:
        return False


def create_access_token(
    subject: Union[str, Any],
    role: str,
    expires_delta: Optional[timedelta] = None,
    extra_claims: Optional[dict] = None
) -> str:
    """Creates a signed JWT access token containing subject (user_id) and role."""
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode = {
        "sub": str(subject),
        "role": role,
        "iat": now,
        "exp": expire,
        "type": "access",
    }
    if extra_claims:
        to_encode.update(extra_claims)

    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> Optional[dict]:
    """Decodes and validates a JWT access token."""
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        return payload
    except (jwt.PyJWTError, Exception):
        return None


def generate_agent_api_key() -> tuple[str, str]:
    """
    Generates a secure API key for the shop desktop agent.
    Returns (raw_key, hashed_key). The raw key is shown only once to the shop admin.
    The hashed_key is stored in the database.
    """
    raw_key = f"camp_agent_{secrets.token_urlsafe(32)}"
    hashed_key = hash_agent_key(raw_key)
    return raw_key, hashed_key


def hash_agent_key(raw_key: str) -> str:
    """SHA-256 hash of agent API key."""
    return hashlib.sha256(raw_key.encode("utf-8")).hexdigest()


def verify_agent_key(raw_key: str, hashed_key: str) -> bool:
    """Constant-time verification of agent API key."""
    computed_hash = hash_agent_key(raw_key)
    return secrets.compare_digest(computed_hash, hashed_key)


def generate_pickup_otp(length: int = 4) -> str:
    """Generates a cryptographically secure random numeric OTP for order pickup."""
    digits = "0123456789"
    return "".join(secrets.choice(digits) for _ in range(length))
