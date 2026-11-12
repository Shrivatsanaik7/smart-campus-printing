# Smart Campus Printing — Production Platform

A secure, high-throughput, automated online printing solution for college printing shops. Students upload documents, configure print settings, pay online, and receive printouts with zero queues. Verified orders are automatically dispatched to the college print shop's desktop agent and printed on physical printers with **zero manual clicks** by the shop owner.

---

## 🏛 System Architecture Overview

```
[ Student Web App ] ────────┐
(React + Vite + Tailwind)   │
                            ▼
                    [ FastAPI Gateway ] ◄──► [ PostgreSQL / SQLite ]
                    (JWT + RBAC + REST)         (Relational Data)
                            │
               ┌────────────┴────────────┐
               ▼                         ▼
      [ Razorpay Gateway ]      [ Encrypted Storage ]
       (HMAC Verification)       (Private S3 / Local)
               │
               ▼ (On Payment Success)
        [ Print Queue ]
               │
               ▼ (Secure Mutual Auth)
    [ Python Desktop Agent ] (Runs on Shop PC)
               │
               ▼ (CUPS / Windows Spooler API)
     [ Physical Printer ] ──► Printed Paper Ready for Student Pickup!
```

---

## 📁 Repository Structure

```
├── backend/                   # FastAPI Backend
│   ├── app/
│   │   ├── api/v1/            # API Endpoints (Auth, Colleges, Orders, etc.)
│   │   ├── core/              # Config, Security, Database session
│   │   ├── db/                # DB Seeders and Migrations
│   │   ├── models/            # SQLAlchemy Database Models
│   │   └── schemas/           # Pydantic Schemas & DTOs
│   ├── tests/                 # Automated Pytest Suite
│   ├── requirements.txt       # Python Dependencies
│   └── Dockerfile             # Production Backend Container
├── frontend/                  # React + Vite + TypeScript + Tailwind
├── printer-agent/             # Python Desktop Auto-Print Agent
├── docs/                      # Architecture & Specifications
│   └── architecture.md
├── docker-compose.yml         # Container Orchestration
├── .env.example               # Environment Variables Template
└── README.md
```

---

## 🚀 Quickstart — Phase 1: Setup, Database & Authentication

### 1. Prerequisites
- Python 3.10+ (Tested on Python 3.13)
- Node.js 18+ & npm
- Git

### 2. Backend Setup

```powershell
# Navigate to backend directory
cd backend

# Create and activate virtual environment
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On Linux/macOS:
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment variables
cp .env.example .env
```

### 3. Database Seeding

Populate the database with demo college, printing shop, pricing tiers, printer, desktop agent credentials, and demo users:

```powershell
# From the backend directory with venv activated:
python app/db/seed.py
```

**Default Demo Credentials:**
| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@campusprint.edu` | `AdminPassword123!` |
| **Operator** | `operator@campusprint.edu` | `OperatorPassword123!` |
| **Student** | `student@iie.edu` | `StudentPassword123!` |

### 4. Running Automated Tests

Run the test suite verifying authentication, JWT issuance, duplicate prevention, and RBAC:

```powershell
pytest -v
```

### 5. Running the Backend Server

```powershell
uvicorn app.main:app --reload --port 8000
```

- **Interactive API Swagger UI**: [http://localhost:8000/api/docs](http://localhost:8000/api/docs)
- **ReDoc Documentation**: [http://localhost:8000/api/redoc](http://localhost:8000/api/redoc)
- **Health Check**: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)

---

## 🔒 Security & Access Model

- **Authentication**: Stateless RFC-7519 JSON Web Tokens (JWT) signed with HMAC-SHA256. Passwords hashed using standard `bcrypt` with cost factor 12.
- **RBAC Roles**:
  - `student`: Can upload files, configure print options, submit payments, and track orders.
  - `operator`: Can view live queue, toggle queue pause/resume, and verify pickup OTP.
  - `admin`: Full administrative control over colleges, shops, pricing, and system audits.
- **Agent API Security**: Cryptographically generated API keys (`camp_agent_...`). Stored as SHA-256 hashes in database.

---

## 📅 Development Roadmap

- [x] **Phase 1**: Architecture, Project Structure, Database Schema, and Authentication.
- [ ] **Phase 2**: Student Frontend and Document Uploads (React + Vite + Tailwind).
- [ ] **Phase 3**: PDF Analysis, Page Calculation, Colour Detection & Pricing Engine.
- [ ] **Phase 4**: Orders, Print Job Creation & Verified Razorpay Payments.
- [ ] **Phase 5**: Admin Dashboard, Live Queue & Pickup OTP Verification.
- [ ] **Phase 6**: Python Desktop Agent (Local State, Polling, Secure Sync).
- [ ] **Phase 7**: Physical Printer Integration (CUPS / Windows Spooler APIs) & End-to-End Automatic Printing.
- [ ] **Phase 8**: Real-time Notifications, Rate Limiting, Audit Logging & Deployment.
