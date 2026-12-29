import io
import os
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

# Use isolated test DB before importing app
TEST_DB = Path(__file__).resolve().parent / "test_qualifyr.db"
if TEST_DB.exists():
    TEST_DB.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c
    if TEST_DB.exists():
        try:
            TEST_DB.unlink()
        except PermissionError:
            pass


def _auth_headers(client: TestClient, email: str, password: str) -> dict:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_and_seeded_login(client: TestClient):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    admin_headers = _auth_headers(client, "admin@qualifyr.edu", "admin123")
    reviewer_headers = _auth_headers(client, "reviewer@qualifyr.edu", "review123")

    me_admin = client.get("/api/auth/me", headers=admin_headers).json()
    me_rev = client.get("/api/auth/me", headers=reviewer_headers).json()
    assert me_admin["role"] == "admin"
    assert me_rev["role"] == "reviewer"


def test_scholarships_and_blind_mode_rbac(client: TestClient):
    admin_headers = _auth_headers(client, "admin@qualifyr.edu", "admin123")
    reviewer_headers = _auth_headers(client, "reviewer@qualifyr.edu", "review123")

    # Seeded 3 scholarships
    s_res = client.get("/api/scholarships", headers=admin_headers)
    assert s_res.status_code == 200
    scholarships = s_res.json()
    assert len(scholarships) == 3

    # Reviewer cannot create scholarship
    forbidden = client.post(
        "/api/scholarships",
        headers=reviewer_headers,
        json={"name": "Unauthorized", "total_budget": 10000, "award_amount": 5000, "max_slots": 2},
    )
    assert forbidden.status_code == 403

    # Reviewer ALWAYS sees blind-masked identities even if blind_mode=false
    rev_apps = client.get("/api/applicants?blind_mode=false", headers=reviewer_headers).json()
    assert len(rev_apps) == 15
    assert all(a["is_masked"] is True for a in rev_apps)
    assert all(a["full_name"].startswith("Candidate BLIND-") for a in rev_apps)

    # Admin sees real names when blind_mode=false and masked when blind_mode=true
    adm_unmasked = client.get("/api/applicants?blind_mode=false", headers=admin_headers).json()
    assert all(a["is_masked"] is False for a in adm_unmasked)
    adm_masked = client.get("/api/applicants?blind_mode=true", headers=admin_headers).json()
    assert all(a["is_masked"] is True for a in adm_masked)


def test_scoring_documents_allocation_and_reports(client: TestClient):
    admin_headers = _auth_headers(client, "admin@qualifyr.edu", "admin123")
    reviewer_headers = _auth_headers(client, "reviewer@qualifyr.edu", "review123")

    # Create a new applicant in Scholarship 1 (0-100 scale, min_gpa 90)
    s1 = client.get("/api/scholarships", headers=admin_headers).json()[0]
    create_res = client.post(
        "/api/applicants",
        headers=admin_headers,
        json={
            "scholarship_id": s1["id"],
            "student_id": "2026-999",
            "full_name": "Elena Test Scholar",
            "email": "elena.test@student.edu",
            "gpa": 95.0,
            "stage": "Finalist",
        },
    )
    assert create_res.status_code == 201, create_res.text
    app_data = create_res.json()
    assert app_data["eligibility_status"] == "Pending Docs"

    # Reviewer scores non-GPA criteria
    non_gpa_scores = [
        {"criterion_id": sc["criterion_id"], "raw_score": 92.0}
        for sc in app_data["scores"]
        if not sc["is_gpa_linked"]
    ]
    score_res = client.put(
        f"/api/applicants/{app_data['id']}/scores",
        headers=reviewer_headers,
        json={"scores": non_gpa_scores},
    )
    assert score_res.status_code == 200
    assert score_res.json()["weighted_score"] > 90.0

    # Upload a sample PNG to first document and verify all documents
    first_doc = app_data["documents"][0]
    upload_res = client.post(
        f"/api/applicants/{app_data['id']}/documents/{first_doc['id']}/upload",
        headers=reviewer_headers,
        files={"file": ("transcript.pdf", io.BytesIO(b"%PDF-1.4 sample"), "application/pdf")},
    )
    assert upload_res.status_code == 200
    assert upload_res.json()["documents"][0]["file_name"] == "transcript.pdf"

    for doc in app_data["documents"]:
        v_res = client.patch(
            f"/api/applicants/{app_data['id']}/documents/{doc['id']}",
            headers=reviewer_headers,
            json={"status": "Verified"},
        )
        assert v_res.status_code == 200

    # Now applicant should be Qualified
    refreshed = client.get(f"/api/applicants/{app_data['id']}", headers=admin_headers).json()
    assert refreshed["eligibility_status"] == "Qualified"

    # Reviewer cannot set stage to Awarded
    rev_award = client.patch(
        f"/api/applicants/{app_data['id']}/stage",
        headers=reviewer_headers,
        json={"stage": "Awarded"},
    )
    assert rev_award.status_code == 403

    # Admin runs Auto-Allocate on Scholarship 1
    alloc = client.post(
        "/api/applicants/auto-allocate",
        headers=admin_headers,
        json={"scholarship_id": s1["id"]},
    )
    assert alloc.status_code == 200
    alloc_data = alloc.json()
    assert alloc_data["awarded_count"] <= alloc_data["effective_slots"]

    # Dashboard, Rankings, CSV Export, Decision Notice & Audit Log
    assert client.get("/api/reports/dashboard", headers=admin_headers).status_code == 200
    assert client.get("/api/reports/rankings", headers=admin_headers).status_code == 200
    csv_res = client.get("/api/reports/export/csv", headers=admin_headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]

    notice_res = client.get(f"/api/reports/decision-notice/{app_data['id']}", headers=admin_headers)
    assert notice_res.status_code == 200
    assert "subject" in notice_res.json()

    audit_res = client.get("/api/audit", headers=admin_headers)
    assert audit_res.status_code == 200
    assert len(audit_res.json()) > 0
