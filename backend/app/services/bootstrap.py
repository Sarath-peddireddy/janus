from sqlalchemy.orm import Session

from app.auth.security import hash_password
from app.models.enums import RoleEnum
from app.models.user import User

SEED_USERS = [
    {"name": "HR Demo", "email": "hr@rbacrag.com", "password": "password123", "role": RoleEnum.HR},
    {"name": "Employee Demo", "email": "employee@rbacrag.com", "password": "password123", "role": RoleEnum.EMPLOYEE},
    {"name": "Manager Demo", "email": "manager@rbacrag.com", "password": "password123", "role": RoleEnum.MANAGER},
    {"name": "Admin Demo", "email": "admin@rbacrag.com", "password": "password123", "role": RoleEnum.ADMIN},
]


def seed_demo_users_if_empty(db: Session) -> list[str]:
    """Idempotent: only seeds when the users table is completely empty.
    Called on every app startup so an ephemeral disk (e.g. a free-tier host
    that resets storage on redeploy) always has working demo logins,
    without touching a real, already-populated user base."""
    if db.query(User).first() is not None:
        return []

    created = []
    for entry in SEED_USERS:
        db.add(
            User(
                name=entry["name"],
                email=entry["email"],
                hashed_password=hash_password(entry["password"]),
                role=entry["role"],
            )
        )
        created.append(entry["email"])
    db.commit()
    return created
