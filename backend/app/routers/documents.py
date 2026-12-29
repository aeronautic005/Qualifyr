import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import BASE_DIR, get_db
from app.models import Applicant, ApplicantDocument, User
from app.routers.applicants import _should_mask, serialize_applicant
from app.schemas import ApplicantOut, DocumentStatusUpdate
from app.services.audit import log_audit
from app.services.scoring import recalculate_applicant

router = APIRouter(tags=["Documents"])

UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp"}


@router.patch("/api/applicants/{applicant_id}/documents/{doc_id}", response_model=ApplicantOut)
def update_document_status(
    applicant_id: int,
    doc_id: int,
    payload: DocumentStatusUpdate,
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found.")

    doc = (
        db.query(ApplicantDocument)
        .filter(ApplicantDocument.id == doc_id, ApplicantDocument.applicant_id == applicant_id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document record not found.")

    old_status = doc.status
    doc.status = payload.status
    recalculate_applicant(db, applicant)

    doc_name = doc.required_document.name if doc.required_document else f"Doc #{doc_id}"
    log_audit(
        db,
        current_user,
        "DOCUMENT_STATUS_UPDATED",
        "Applicant",
        applicant.id,
        f"Updated '{doc_name}' for {applicant.blind_code}: {old_status} -> {payload.status}.",
    )
    db.commit()
    db.refresh(applicant)
    return serialize_applicant(applicant, _should_mask(current_user, blind_mode))


@router.post("/api/applicants/{applicant_id}/documents/{doc_id}/upload", response_model=ApplicantOut)
async def upload_document_file(
    applicant_id: int,
    doc_id: int,
    file: UploadFile = File(...),
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found.")

    doc = (
        db.query(ApplicantDocument)
        .filter(ApplicantDocument.id == doc_id, ApplicantDocument.applicant_id == applicant_id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document record not found.")

    original_name = file.filename or "attachment"
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Allowed formats: PDF, PNG, JPG, JPEG, WEBP.",
        )

    safe_filename = f"{applicant.blind_code.lower()}_{doc_id}_{uuid.uuid4().hex[:8]}{ext}"
    dest = UPLOAD_DIR / safe_filename

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size exceeds 10 MB limit.")

    dest.write_bytes(content)

    doc.file_path = safe_filename
    doc.file_name = original_name
    if doc.status == "Missing":
        doc.status = "Submitted"

    recalculate_applicant(db, applicant)
    doc_name = doc.required_document.name if doc.required_document else f"Doc #{doc_id}"
    log_audit(
        db,
        current_user,
        "DOCUMENT_UPLOADED",
        "Applicant",
        applicant.id,
        f"Uploaded file '{original_name}' for '{doc_name}' ({applicant.blind_code}).",
    )
    db.commit()
    db.refresh(applicant)
    return serialize_applicant(applicant, _should_mask(current_user, blind_mode))


@router.get("/api/uploads/{filename}")
def serve_uploaded_file(filename: str):
    # Prevent path traversal
    safe_name = Path(filename).name
    target = UPLOAD_DIR / safe_name
    if not target.exists() or not target.is_file():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(path=target)
