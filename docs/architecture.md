# Smart Campus Printing — Architecture & Specification Document

## 1. System Overview

**Smart Campus Printing** is an automated, secure, and production-grade online printing platform designed for campus copy shops. It eliminates physical shop queues by streamlining the entire workflow from student document upload to automatic physical printing and OTP-verified pickup.

```mermaid
flowchart TD
    subgraph Students["Student Layer"]
        SW["Student Web App<br/>(React + Vite + Tailwind)"]
    end

    subgraph Operators["Campus Shop Operator Layer"]
        AD["Admin Dashboard<br/>(React + Vite + Tailwind)"]
    end

    subgraph Cloud["Backend Cloud Layer (FastAPI)"]
        API["FastAPI REST & WebSocket Gateway"]
        AUTH["Auth & RBAC Service (JWT + Bcrypt)"]
        DOCS["Document Analysis Engine (PyMuPDF)"]
        PAY["Razorpay Payment Engine (HMAC Verification)"]
        QUEUE["Print Queue Engine & State Machine"]
        DB[(PostgreSQL / SQLite Database)]
        STORAGE[("Encrypted Document Storage<br/>(Private S3 / Local Secure Path)")]
    end

    subgraph ShopPremises["Shop On-Premises Layer"]
        AGENT["Python Desktop Agent<br/>(Daemon / Windows Service / CUPS)"]
        PRINTER["Physical Campus Printer<br/>(Laser / Multi-function / Duplex)"]
    end

    SW -->|Uploads File, Configures Print| API
    API --> AUTH
    API --> DOCS
    DOCS --> STORAGE
    SW -->|Initiates Payment| PAY
    PAY -->|Webhook / Signature Verification| API
    API --> QUEUE
    QUEUE --> DB
    
    AGENT -->|Secure Mutual Auth / WS Polling| API
    AGENT -->|Download Document via Token| STORAGE
    AGENT -->|Automated OS Print Commands| PRINTER
    PRINTER -->|Status: Spooled / Printed| AGENT
    AGENT -->|Report Completion / Failure| API

    AD -->|Manage Queue, Verify Pickup OTP, View Analytics| API
    API -->|Live Queue Updates via WebSockets| AD
    API -->|Pickup Notification + OTP| SW
```

---

## 2. Core Entities & Relational Data Model

The database is built on relational integrity with foreign key cascades, unique constraints, and indexed lookups.

```mermaid
erDiagram
    COLLEGES ||--o{ SHOPS : operates
    COLLEGES ||--o{ USERS : enrolls
    SHOPS ||--o{ PRINTERS : contains
    SHOPS ||--o{ AGENTS : authenticates
    SHOPS ||--o{ PRICINGS : configures
    SHOPS ||--o{ ORDERS : processes
    USERS ||--o{ DOCUMENTS : uploads
    USERS ||--o{ ORDERS : places
    USERS ||--o{ NOTIFICATIONS : receives
    ORDERS ||--|{ ORDER_ITEMS : contains
    DOCUMENTS ||--o{ ORDER_ITEMS : references
    ORDERS ||--o| PAYMENTS : verified_by
    ORDERS ||--o{ PRINT_JOBS : executes
    PRINTERS ||--o{ PRINT_JOBS : prints_on
    AGENTS ||--o{ PRINT_JOBS : dispatched_to
    USERS ||--o{ AUDIT_LOGS : triggers

    COLLEGES {
        uuid id PK
        string name
        string code
        string address
        boolean is_active
        timestamp created_at
    }

    SHOPS {
        uuid id PK
        uuid college_id FK
        string name
        string location
        boolean is_active
        boolean auto_print_enabled
        timestamp created_at
    }

    USERS {
        uuid id PK
        uuid college_id FK
        string email UK
        string phone
        string full_name
        string hashed_password
        string role "student | admin | operator"
        boolean is_active
        timestamp created_at
    }

    PRICINGS {
        uuid id PK
        uuid shop_id FK
        string paper_size "A4 | A3"
        decimal bw_single_rate
        decimal bw_duplex_rate
        decimal color_single_rate
        decimal color_duplex_rate
        boolean is_active
        timestamp updated_at
    }

    DOCUMENTS {
        uuid id PK
        uuid user_id FK
        string original_name
        string stored_name
        string file_path
        int file_size
        string mime_type
        int total_pages
        int bw_pages_count
        int color_pages_count
        json page_details
        string status "uploaded | processing | analyzed | error"
        timestamp created_at
    }

    ORDERS {
        uuid id PK
        string order_number UK
        uuid user_id FK
        uuid shop_id FK
        decimal total_amount
        string currency
        string status "uploaded | awaiting_payment | paid | queued | printing | printed | ready_for_pickup | collected | failed | cancelled"
        string pickup_otp
        timestamp pickup_otp_expires_at
        boolean is_collected
        timestamp created_at
        timestamp updated_at
    }

    PAYMENTS {
        uuid id PK
        uuid order_id FK
        string razorpay_order_id UK
        string razorpay_payment_id UK
        string razorpay_signature
        decimal amount
        string currency
        string status "created | authorized | captured | failed"
        json raw_response
        timestamp created_at
    }

    PRINT_JOBS {
        uuid id PK
        uuid order_id FK
        uuid shop_id FK
        uuid printer_id FK
        uuid agent_id FK
        string status "queued | sent_to_agent | downloading | printing | printed | failed | cancelled"
        int queue_position
        int retry_count
        int max_retries
        string error_message
        timestamp submitted_at
        timestamp printed_at
        timestamp created_at
    }
```

---

## 3. Order & Print Job State Machine

State transitions are strictly forward-progressing and enforced by backend invariant checks:

```mermaid
stateDiagram-v2
    [*] --> UPLOADED: File uploaded & analyzed
    UPLOADED --> AWAITING_PAYMENT: Print options configured & order created
    AWAITING_PAYMENT --> PAID: Razorpay payment signature verified
    AWAITING_PAYMENT --> CANCELLED: Payment expired or cancelled
    PAID --> QUEUED: Print job dispatched to shop queue
    QUEUED --> SENT_TO_AGENT: Agent claims job with shop API key
    SENT_TO_AGENT --> PRINTING: Document downloaded & spooled to printer
    PRINTING --> PRINTED: Printer hardware reports successful output
    PRINTING --> FAILED: Paper jam / out of paper / printer offline
    FAILED --> QUEUED: Operator approves retry
    PRINTED --> READY_FOR_PICKUP: OTP generated & notification sent
    READY_FOR_PICKUP --> COLLECTED: Shop operator validates student OTP
    COLLECTED --> [*]
    FAILED --> CANCELLED: Job cancelled & refunded
```

---

## 4. Automatic Physical Printing Guarantee

To fulfill the primary requirement — **zero manual clicks by the shop owner** — the system enforces the following guarantees:

1. **Idempotency & Duplicate Prevention**:
   - Each verified order creates strictly one `PrintJob` with a unique hash token.
   - The desktop agent tracks acknowledged jobs in a local SQLite SQLite/WAL database (`agent_state.db`).
   - If network reconnects, already spooled jobs are never submitted a second time.

2. **Hardware Status Verification**:
   - On Windows: Queries `Win32_PrintJob` and `EnumJobs` / `GetJob` through Windows Spooler API to confirm job status `JOB_STATUS_PRINTED` or job clearance without error.
   - On Linux: Queries CUPS via `lpstat -W completed` and IPP status codes.
   - Differentiates between *Spool Submission* and *Physical Completion*.

3. **Autonomous Recovery**:
   - Desktop agent reconnects with exponential backoff on network loss.
   - Agent reports printer paper out, offline, or toner alerts to the Admin Dashboard immediately.

---

## 5. Security & Access Control

- **Authentication**: Stateless JWT tokens with 60-minute access validity and long-lived secure HTTP-only refresh tokens. Passwords hashed using standard `bcrypt` with work factor 12.
- **Role-Based Access Control (RBAC)**:
  - `student`: Can upload files, configure prints, pay, track orders, and view pickup OTP.
  - `operator`: Can view live queue, verify pickup OTPs, view connected printers, and pause/resume shop queue.
  - `admin`: Full administrative control over colleges, pricing tiers, printer configurations, and audit logs.
- **Agent Credentials**: Each shop desktop agent is issued a high-entropy API key (`sk_live_agent_...`). Only the cryptographic SHA-256 hash is stored in the database.
- **Document Access**: Storage paths are non-enumerable UUIDs. Document download URLs are short-lived signed tokens valid only for 5 minutes and restricted to the assigned Agent or the owning Student.
- **Payment Security**: Payment verification uses HMAC-SHA256 signature calculation over `razorpay_order_id + "|" + razorpay_payment_id` against the server-side Razorpay secret key.
