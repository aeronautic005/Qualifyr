from typing import Optional
from sqlalchemy.orm import Session

from app.models import AuditLog, User


def log_audit(
    db: Session,
    user: Optional[User],
    action: str,
    entity_type: str,
    entity_id: Optional[int],
    details: str,
) -> AuditLog:
    entry = AuditLog(
        user_id=user.id if user else None,
        user_name=user.full_name if user else "System",
        user_role=user.role if user else "system",
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
    )
    db.add(entry)
    return entry
