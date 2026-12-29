# Qualifyr — Scholarship Application & Screening Platform

Qualifyr is a full-stack scholarship management, screening, and allocation platform built with **FastAPI**, **SQLite (SQLAlchemy 2.0)**, and **React + TypeScript + Tailwind CSS**.

## Key Features
- **Multi-Scholarship & Weighted Rubric Engine** — Configure multiple scholarship programs with custom grading scales (`0–100%`, `1.0–4.0 GPA`, `1.0–5.0 GWA`), GPA cutoffs, required document checklists, and weighted scoring rubrics.
- **Selection Pipeline & Semi-Automated Budget/Slot Allocation** — Manage candidates across stages (`Applied → Screened → Interview → Finalist → Awarded / Waitlisted / Rejected`) with live slot & budget utilization and one-click Auto-Allocate.
- **Blind Screening & Fairness Mode** — Reviewers evaluate applicants under anonymized codes (`BLIND-XXX`) with Admin-controlled unmasking and a complete **Audit Log**.
- **Document Verification & Optional Uploads** — Checklist-based verification per scholarship with optional local PDF/image uploads and inline preview.
- **Analytics, Exports & Decision Notices** — Live KPI dashboard, Top 3 rankings podium, CSV/print-PDF exports, and ready-to-send Award/Waitlist/Rejection notice previews.

## Demo Accounts (Pre-Seeded)
- **Admin**: `admin@qualifyr.edu` / `admin123`
- **Reviewer**: `reviewer@qualifyr.edu` / `review123`

## Local Setup

### Backend (FastAPI + SQLite)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```
