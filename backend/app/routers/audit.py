from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.database import get_db
from app.models import AuditLog, User
from app.schemas import AuditLogOut
from app.services.audit import log_audit

router = APIRouter(prefix="/api/audit", tags=["Audit"])


class BlindTogglePayload(BaseModel):
    enabled: bool


@router.get("", response_model=List[AuditLogOut])
def list_audit_logs(
    action: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    query = db.query(AuditLog)
    if action:
        query = query.filter(AuditLog.action == action)
    return query.order_by(AuditLog.created_at.desc(), AuditLog.id.desc()).limit(limit).all()


@router.post("/blind-toggle", response_model=AuditLogOut)
def log_blind_mode_toggle(
    payload: BlindTogglePayload,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    action = "BLIND_MODE_ENABLED" if payload.enabled else "BLIND_MODE_UNMASKED"
    details = (
        "Admin enabled Blind Screening Mode."
        if payload.enabled
        else "Admin unmasked applicant identities (Blind Mode disabled)."
    )
    entry = log_audit(db, admin, action, "System", None, details)
    db.commit()
    db.refresh(entry)
    return entry
