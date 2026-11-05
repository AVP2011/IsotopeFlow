# IsotopeFlow — Repository Inspection & Phase 1 Implementation Plan

---

## 1. Current Repository Structure

```
d:\Projrcts\MedSynAI\
│
├── .git/                                   ← Git repository initialized ✅
├── ARCHITECTURE.md                         ← 851-line architecture design doc ✅
├── Readme.md                               ← Research matrix + literature review ✅
├── Systematic_Literature_Review_and_System_Architecture.md ← duplicate of Readme ✅
│
├── isotope-dashboard/                      ← EXISTING FRONTEND (Vite + React)
│   ├── src/
│   │   ├── App.tsx                         ← 692-line single-file research demo ✅
│   │   ├── App.css, index.css, main.tsx
│   │   └── assets/
│   ├── package.json                        ← React 19, Recharts, TailwindCSS v4
│   ├── vite.config.ts
│   └── dist/                              ← Built output present
│
├── aryan/                                  ← Research PDFs (literature references)
│   ├── 01_OECD_NEA/, 02_IAEA/
│   ├── Current Trends in the Supply...pdf
│   ├── Data Mining in Healthcare.pdf
│   ├── Leveraging AI to Build Agile...pdf
│   ├── Production Review of Accelerator...pdf
│   └── Technetium-99m Supply Chain.pdf
│
├── chetan/                                 ← Additional research PDFs
│   ├── Predicting hospital outpatient.pdf
│   └── The ethical requirement of explainability...pdf
│
├── BE project template.pptx               ← Presentation template
├── BE_project_template_IsotopeFlow.pptx
├── slides_dump.txt / slides_dump_utf8.txt
└── update_ppt.py                          ← Python PPT update script
```

---

## 2. Existing Code & Components

### 2.1 isotope-dashboard (Vite + React — Research Demo)

**What it is:** A single-page research visualization dashboard built as a Vite + React + TailwindCSS v4 app. It is a **presentation/demo artifact**, not a production system.

**What it contains:**
- `App.tsx` — 692 lines, single component, 7 tabs:
  - System Control / Overview
  - Research Gap Matrix (literature comparison table)
  - ML Demand AI tab
  - Physics Production tab
  - Decay Logistics tab (bar chart: static vs dynamic decay loss)
  - XAI Decision Support tab (SHAP feature bars)
  - Literature Gaps tab
- Uses mock/hardcoded data arrays
- No backend connection
- No authentication
- No real decay calculations
- No database

**Tech stack:**
- React 19, TypeScript, TailwindCSS v4, Recharts v3, Lucide React, Vite 8, oxlint

**Assessment:** This is a **research demo dashboard** used for faculty presentations. It is well-designed and visually correct for the research phase. It is **NOT the production platform** — it has no backend, no real data, and no business logic.

### 2.2 ARCHITECTURE.md

A comprehensive 851-line architecture design document. Covers:
- System overview, high-level diagrams
- Tech stack table
- Proposed directory structure
- Four intelligence engines design
- SQL schema fragments
- API route list
- Security architecture
- Phased roadmap

**Assessment:** Excellent reference document. However it describes the **target architecture** — none of this code exists yet. Some components listed (Keycloak, Kafka, TimescaleDB, Kubernetes, Kong, MinIO, Flink) are appropriate for a large enterprise system but are **over-engineered for a BE major project prototype**. We need a pragmatic subset.

---

## 3. What Is Missing (Everything That Needs To Be Built)

| Component | Status |
|---|---|
| FastAPI backend | ❌ Not started |
| PostgreSQL database | ❌ Not started |
| Alembic migrations | ❌ Not started |
| Authentication / JWT / RBAC | ❌ Not started |
| Isotope knowledge base (DB) | ❌ Not started |
| Hospital management module | ❌ Not started |
| Radiopharmacy module | ❌ Not started |
| Production module | ❌ Not started |
| Order management | ❌ Not started |
| Inventory management | ❌ Not started |
| Decay engine (real math) | ❌ Not started |
| Decay-aware logistics module | ❌ Not started |
| Demand forecasting module | ❌ Not started |
| Waste intelligence module | ❌ Not started |
| Recovery knowledge base | ❌ Not started |
| Decision support engine | ❌ Not started |
| Role-based dashboards (production Next.js) | ❌ Not started |
| Docker / Docker Compose | ❌ Not started |
| Pytest test suite | ❌ Not started |
| Real decay calculations | ❌ Not started (mock data only) |
| Synthetic data generator | ❌ Not started |

The existing `isotope-dashboard` is kept as-is (research demo). All production code will go in a new top-level directory.

---

## 4. Recommended Production-Grade Architecture

### 4.1 Scaled-Down vs ARCHITECTURE.md

The ARCHITECTURE.md describes a full enterprise microservices system with Kafka, Flink, Keycloak, Kong, Kubernetes, TimescaleDB, and MinIO. For the BE major project, we implement the **same conceptual architecture** using simpler, equally production-correct technology choices that can be built, tested, and demonstrated within the project timeline.

| Architecture Component | ARCHITECTURE.md (Enterprise) | IsotopeFlow BE Project (Pragmatic) |
|---|---|---|
| API Framework | FastAPI | **FastAPI** ✅ same |
| Auth | Keycloak + OAuth2 | **FastAPI + JWT (python-jose) + bcrypt** |
| Event Bus | Kafka + Flink | **PostgreSQL + async background tasks (BackgroundTasks / APScheduler)** |
| Databases | PostgreSQL + TimescaleDB + Redis + MinIO | **PostgreSQL + Redis (optional cache)** |
| Containerization | Kubernetes | **Docker + Docker Compose** ✅ right for prototype |
| API Gateway | Kong | **Nginx reverse proxy** in Docker Compose |
| ML Models | MLflow registry | **joblib model persistence + versioned files** |
| Frontend | Next.js | **Next.js 14 (App Router)** ✅ same |
| Monitoring | Prometheus + Grafana | **Structured logging + health endpoints** |

This approach:
- Is build-able in the project timeline
- Demonstrates identical software engineering concepts
- Can swap in Redis / more complex messaging later with minimal changes
- Is production-correct (real JWT, real Alembic migrations, real RBAC, real ML models)

### 4.2 Final Project Directory Structure

```
d:\Projrcts\MedSynAI\
│
├── isotope-dashboard/          ← KEEP AS-IS (research demo, do not modify)
├── aryan/, chetan/             ← KEEP AS-IS (research PDFs)
│
└── isotopeflow/                ← NEW: Production platform root
    │
    ├── backend/
    │   ├── app/
    │   │   ├── __init__.py
    │   │   ├── main.py                 ← FastAPI app factory
    │   │   ├── config.py               ← Settings (pydantic-settings, .env)
    │   │   ├── database.py             ← SQLAlchemy engine + session
    │   │   │
    │   │   ├── models/                 ← SQLAlchemy ORM models
    │   │   │   ├── __init__.py
    │   │   │   ├── user.py
    │   │   │   ├── organization.py
    │   │   │   ├── isotope.py
    │   │   │   ├── order.py
    │   │   │   ├── inventory.py
    │   │   │   ├── shipment.py
    │   │   │   ├── waste.py
    │   │   │   └── forecast.py
    │   │   │
    │   │   ├── schemas/                ← Pydantic v2 request/response schemas
    │   │   │   ├── auth.py
    │   │   │   ├── isotope.py
    │   │   │   ├── order.py
    │   │   │   ├── inventory.py
    │   │   │   ├── waste.py
    │   │   │   └── forecast.py
    │   │   │
    │   │   ├── routers/                ← FastAPI APIRouter modules
    │   │   │   ├── auth.py
    │   │   │   ├── isotopes.py
    │   │   │   ├── organizations.py
    │   │   │   ├── orders.py
    │   │   │   ├── inventory.py
    │   │   │   ├── production.py
    │   │   │   ├── shipments.py
    │   │   │   ├── forecast.py
    │   │   │   ├── waste.py
    │   │   │   └── dashboard.py
    │   │   │
    │   │   ├── core/
    │   │   │   ├── security.py         ← JWT creation, hashing, RBAC deps
    │   │   │   ├── dependencies.py     ← get_current_user, get_db
    │   │   │   └── exceptions.py       ← HTTPException handlers
    │   │   │
    │   │   └── services/               ← Business logic layer
    │   │       ├── decay_engine.py     ← A(t) = A0 * exp(-lambda*t)
    │   │       ├── demand_forecast.py  ← ML forecasting pipeline
    │   │       ├── waste_classifier.py ← Rule-based pathway classifier
    │   │       ├── decision_support.py ← Combined recommendation engine
    │   │       └── synthetic_data.py   ← Seed data generator
    │   │
    │   ├── alembic/                    ← DB migration history
    │   │   ├── env.py
    │   │   ├── versions/
    │   │   └── alembic.ini
    │   │
    │   ├── tests/
    │   │   ├── conftest.py
    │   │   ├── test_auth.py
    │   │   ├── test_decay_engine.py
    │   │   ├── test_isotopes.py
    │   │   ├── test_orders.py
    │   │   ├── test_waste.py
    │   │   └── test_forecast.py
    │   │
    │   ├── .env.example
    │   ├── requirements.txt
    │   ├── Dockerfile
    │   └── pyproject.toml              ← Ruff + mypy config
    │
    ├── frontend/                       ← Next.js 14 App Router
    │   ├── app/
    │   │   ├── layout.tsx
    │   │   ├── page.tsx                ← Login / redirect
    │   │   ├── (auth)/login/page.tsx
    │   │   └── (dashboard)/
    │   │       ├── layout.tsx          ← Sidebar + auth guard
    │   │       ├── hospital/page.tsx
    │   │       ├── radiopharmacy/page.tsx
    │   │       ├── production/page.tsx
    │   │       ├── logistics/page.tsx
    │   │       ├── waste/page.tsx
    │   │       ├── analyst/page.tsx
    │   │       └── admin/page.tsx
    │   ├── components/
    │   │   ├── ui/                     ← Reusable design system components
    │   │   ├── charts/                 ← Decay curves, bar charts
    │   │   ├── tables/                 ← Data tables with filters
    │   │   └── layout/                 ← Sidebar, topbar, breadcrumbs
    │   ├── lib/
    │   │   ├── api.ts                  ← Typed API client
    │   │   ├── auth.ts                 ← Auth context + token management
    │   │   └── decay.ts                ← Client-side decay preview calc
    │   ├── types/                      ← Shared TypeScript interfaces
    │   ├── .env.local.example
    │   ├── package.json
    │   ├── tsconfig.json
    │   ├── next.config.ts
    │   └── Dockerfile
    │
    ├── docker-compose.yml              ← Full stack: postgres + backend + frontend
    ├── docker-compose.dev.yml          ← Dev override (hot reload)
    └── README.md                       ← How to run the project
```

---

## 5. Database ERD Proposal

### Core Tables

```
organizations
  id UUID PK
  name VARCHAR(200)
  org_type ENUM(HOSPITAL, RADIOPHARMACY, PRODUCTION, LOGISTICS, WASTE_MANAGEMENT, ADMIN)
  address TEXT
  contact_email VARCHAR(200)
  is_active BOOLEAN
  created_at TIMESTAMPTZ
  updated_at TIMESTAMPTZ

users
  id UUID PK
  organization_id UUID FK→organizations.id
  email VARCHAR(200) UNIQUE
  hashed_password VARCHAR
  full_name VARCHAR(200)
  role ENUM(ADMIN, PRODUCTION_MANAGER, RADIOPHARMACY, HOSPITAL, LOGISTICS, WASTE_MANAGER, ANALYST)
  is_active BOOLEAN
  last_login TIMESTAMPTZ
  created_at TIMESTAMPTZ
  updated_at TIMESTAMPTZ

isotopes
  id UUID PK
  symbol VARCHAR(20) UNIQUE        ← e.g. "Tc-99m", "F-18"
  name VARCHAR(100)
  atomic_number INTEGER
  mass_number INTEGER
  half_life_seconds FLOAT          ← always in seconds internally
  half_life_display VARCHAR(50)    ← human-readable "6.01 h"
  decay_mode VARCHAR(50)           ← gamma, beta+, beta-, alpha
  production_method VARCHAR(50)    ← GENERATOR_ELUTION, CYCLOTRON, REACTOR
  parent_isotope_id UUID FK→isotopes.id NULL
  daughter_isotope_id UUID FK→isotopes.id NULL
  clinical_use TEXT
  typical_form VARCHAR(100)
  transport_sensitivity VARCHAR(50) ← HIGH, MEDIUM, LOW
  waste_category VARCHAR(50)
  clearance_activity_mbq FLOAT     ← IAEA/AERB clearance threshold
  clinical_min_activity_mbq FLOAT  ← min usable dose at administration
  regulatory_notes TEXT
  source_reference TEXT            ← IAEA/AERB/NNDC citation
  is_active BOOLEAN
  created_at TIMESTAMPTZ

production_batches
  id UUID PK
  organization_id UUID FK→organizations.id
  isotope_id UUID FK→isotopes.id
  batch_reference VARCHAR(100)
  production_method VARCHAR(50)
  initial_activity_mbq FLOAT
  produced_at TIMESTAMPTZ          ← reference time for decay calc
  qc_passed BOOLEAN NULL           ← null = pending
  qc_passed_at TIMESTAMPTZ NULL
  available_from TIMESTAMPTZ       ← after QC clearance
  notes TEXT
  data_source ENUM(REAL, SYNTHETIC)
  created_at TIMESTAMPTZ
  updated_at TIMESTAMPTZ

inventory
  id UUID PK
  organization_id UUID FK→organizations.id
  isotope_id UUID FK→isotopes.id
  batch_id UUID FK→production_batches.id NULL
  initial_activity_mbq FLOAT
  reference_time TIMESTAMPTZ       ← time at which initial_activity was measured
  current_status ENUM(AVAILABLE, ALLOCATED, IN_TRANSIT, ADMINISTERED, EXPIRED, WASTE)
  location_description VARCHAR(200)
  expiry_estimate TIMESTAMPTZ      ← when activity drops below clinical_min
  data_source ENUM(REAL, SYNTHETIC)
  created_at TIMESTAMPTZ
  updated_at TIMESTAMPTZ

orders
  id UUID PK
  ordering_organization_id UUID FK→organizations.id
  fulfilling_organization_id UUID FK→organizations.id NULL
  isotope_id UUID FK→isotopes.id
  required_activity_mbq FLOAT      ← activity required AT administration
  required_by TIMESTAMPTZ          ← when patient needs it
  patient_session_ref VARCHAR(200) ← anonymized session reference
  priority ENUM(ROUTINE, URGENT, EMERGENCY)
  status ENUM(PENDING, ACCEPTED, ALLOCATED, DISPATCHED, DELIVERED, ADMINISTERED, CANCELLED, EXPIRED)
  notes TEXT
  data_source ENUM(REAL, SYNTHETIC)
  created_at TIMESTAMPTZ
  updated_at TIMESTAMPTZ

order_items
  id UUID PK
  order_id UUID FK→orders.id
  inventory_id UUID FK→inventory.id NULL
  allocated_activity_mbq FLOAT
  created_at TIMESTAMPTZ

shipments
  id UUID PK
  order_id UUID FK→orders.id
  logistics_organization_id UUID FK→organizations.id NULL
  isotope_id UUID FK→isotopes.id
  initial_activity_mbq FLOAT
  dispatch_time TIMESTAMPTZ
  estimated_transit_seconds INTEGER
  estimated_arrival TIMESTAMPTZ
  actual_arrival TIMESTAMPTZ NULL
  status ENUM(PREPARING, IN_TRANSIT, DELIVERED, FAILED)
  route_description TEXT
  created_at TIMESTAMPTZ
  updated_at TIMESTAMPTZ

shipment_events
  id UUID PK
  shipment_id UUID FK→shipments.id
  event_type VARCHAR(100)          ← DISPATCHED, CHECKPOINT, DELAY, DELIVERED
  event_time TIMESTAMPTZ
  location_description VARCHAR(200)
  activity_mbq_estimated FLOAT     ← decay-calculated at this timestamp
  notes TEXT

hospital_utilization
  id UUID PK
  organization_id UUID FK→organizations.id
  order_id UUID FK→orders.id
  isotope_id UUID FK→isotopes.id
  administered_activity_mbq FLOAT NULL
  administration_time TIMESTAMPTZ NULL
  patient_attended BOOLEAN
  unused_activity_mbq FLOAT NULL   ← residual after administration
  waste_record_id UUID FK→waste_records.id NULL
  notes TEXT
  created_at TIMESTAMPTZ

waste_records
  id UUID PK
  organization_id UUID FK→organizations.id
  isotope_id UUID FK→isotopes.id
  order_id UUID FK→orders.id NULL
  batch_id UUID FK→production_batches.id NULL
  material_type VARCHAR(100)       ← VIAL, SYRINGE, GENERATOR_CORE, PATIENT_EXCRETA, etc.
  activity_at_generation_mbq FLOAT
  generation_time TIMESTAMPTZ
  production_route_notes TEXT      ← e.g. Lu-177m impurity flag
  contamination_flag BOOLEAN
  current_status ENUM(PENDING_CLASSIFICATION, PATHWAY_A, PATHWAY_B, PATHWAY_C, CLEARED, ARCHIVED)
  storage_location VARCHAR(200)
  data_source ENUM(REAL, SYNTHETIC)
  created_at TIMESTAMPTZ
  updated_at TIMESTAMPTZ

waste_assessments
  id UUID PK
  waste_record_id UUID FK→waste_records.id
  assessed_by_user_id UUID FK→users.id NULL
  assessed_at TIMESTAMPTZ
  pathway_recommendation ENUM(PATHWAY_A, PATHWAY_B, PATHWAY_C)
  reasoning TEXT                   ← structured explanation
  confidence_score FLOAT           ← 0.0–1.0
  estimated_clearance_time TIMESTAMPTZ
  supporting_factors JSONB         ← list of contributing factors
  warnings JSONB                   ← list of warnings
  human_review_required BOOLEAN
  human_review_completed BOOLEAN
  human_reviewer_id UUID FK→users.id NULL
  final_pathway ENUM(PATHWAY_A, PATHWAY_B, PATHWAY_C) NULL
  source_references JSONB          ← e.g. ["IAEA TRS 456 §3.2", "AERB §4.1"]
  created_at TIMESTAMPTZ

recovery_knowledge
  id UUID PK
  isotope_id UUID FK→isotopes.id
  material_type VARCHAR(100)
  pathway_type ENUM(REUSE, RECYCLING, RADIONUCLIDE_RECOVERY)
  description TEXT
  technical_requirements TEXT
  technical_limitations TEXT
  regulatory_requirements TEXT
  evidence_source TEXT             ← IAEA, BARC, peer-reviewed citation
  confidence ENUM(HIGH, MEDIUM, LOW, INSUFFICIENT)
  review_status ENUM(VERIFIED, PENDING_REVIEW, REJECTED)
  created_at TIMESTAMPTZ
  updated_at TIMESTAMPTZ

forecast_runs
  id UUID PK
  isotope_id UUID FK→isotopes.id
  run_by_user_id UUID FK→users.id NULL
  model_name VARCHAR(100)
  model_version VARCHAR(50)
  forecast_horizon_hours INTEGER
  training_data_from TIMESTAMPTZ
  training_data_to TIMESTAMPTZ
  mae FLOAT NULL
  rmse FLOAT NULL
  data_source VARCHAR(100)
  created_at TIMESTAMPTZ

forecast_results
  id UUID PK
  forecast_run_id UUID FK→forecast_runs.id
  organization_id UUID FK→organizations.id
  isotope_id UUID FK→isotopes.id
  forecast_for TIMESTAMPTZ         ← the moment being predicted
  predicted_dose_count FLOAT
  predicted_activity_required_mbq FLOAT
  confidence_lower FLOAT NULL
  confidence_upper FLOAT NULL
  created_at TIMESTAMPTZ

audit_logs
  id UUID PK                       ← append-only, NEVER updated/deleted
  user_id UUID NULL
  organization_id UUID NULL
  action VARCHAR(200)
  resource_type VARCHAR(100)
  resource_id UUID NULL
  request_data JSONB NULL
  response_summary TEXT NULL
  ip_address VARCHAR(50)
  timestamp TIMESTAMPTZ
```

---

## 6. API Module Proposal

All endpoints under `/api/v1/`. Documented via FastAPI's built-in OpenAPI (/docs).

```
AUTH
  POST   /auth/login                        → { access_token, token_type, user }
  POST   /auth/refresh                      → { access_token }
  POST   /auth/logout

ISOTOPES (ADMIN or ANALYST read; ADMIN write)
  GET    /isotopes                          → list all active isotopes
  GET    /isotopes/{id}                     → isotope detail + decay constants
  POST   /isotopes                          → create (ADMIN only)
  PUT    /isotopes/{id}                     → update (ADMIN only)

ORGANIZATIONS
  GET    /organizations                     → RBAC filtered list
  GET    /organizations/{id}
  POST   /organizations                     → ADMIN only
  PUT    /organizations/{id}                → ADMIN only

USERS
  GET    /users/me                          → current user profile
  PUT    /users/me                          → update own profile
  GET    /users                             → ADMIN only
  POST   /users                             → ADMIN only

PRODUCTION BATCHES
  GET    /batches                           → RBAC filtered
  GET    /batches/{id}
  POST   /batches                           → PRODUCTION_MANAGER
  PUT    /batches/{id}/qc                   → PRODUCTION_MANAGER (set qc_passed)

INVENTORY
  GET    /inventory                         → RBAC filtered by org
  GET    /inventory/{id}
  GET    /inventory/{id}/decay              → A(t) trace (list of {t, activity})
  POST   /inventory                         → RADIOPHARMACY / PRODUCTION_MANAGER
  PUT    /inventory/{id}/status

ORDERS
  GET    /orders                            → RBAC filtered
  GET    /orders/{id}
  POST   /orders                            → HOSPITAL creates
  PUT    /orders/{id}/status                → RADIOPHARMACY accepts/rejects
  PUT    /orders/{id}/allocate              → RADIOPHARMACY allocates inventory
  POST   /orders/{id}/cancel

SHIPMENTS
  GET    /shipments                         → RBAC filtered
  GET    /shipments/{id}
  POST   /shipments                         → RADIOPHARMACY / LOGISTICS
  POST   /shipments/{id}/events             → LOGISTICS adds checkpoint
  PUT    /shipments/{id}/deliver

UTILIZATION
  POST   /utilization                       → HOSPITAL records administered dose
  GET    /utilization                       → RBAC filtered history

WASTE
  POST   /waste                             → any org (logs waste record)
  GET    /waste                             → RBAC filtered
  GET    /waste/{id}
  POST   /waste/{id}/assess                 → WASTE_MANAGER or ANALYST triggers assessment
  GET    /waste/{id}/assessment             → get latest assessment result
  PUT    /waste/{id}/assessment/review      → WASTE_MANAGER records human review decision

RECOVERY KNOWLEDGE
  GET    /recovery-knowledge                → search by isotope, material_type
  GET    /recovery-knowledge/{id}
  POST   /recovery-knowledge                → ADMIN / ANALYST

FORECASTING
  GET    /forecasts                         → list recent forecast runs
  GET    /forecasts/{id}/results            → forecast result rows
  POST   /forecasts/run                     → trigger new forecast (ANALYST, PRODUCTION_MANAGER)

DASHBOARD (aggregated per role)
  GET    /dashboard/summary                 → role-specific KPI summary

HEALTH
  GET    /health                            → { status: ok, db: ok }
```

---

## 7. Development Phases

> Each phase ends with: tests passing, migrations applied, API contract verified, documentation updated.

### Phase 1 — Foundation (CURRENT TASK)
- Repository scaffold under `isotopeflow/`
- Docker Compose: PostgreSQL + FastAPI backend + Next.js frontend
- SQLAlchemy models + Alembic migrations (core tables)
- FastAPI app with health endpoint
- JWT authentication + password hashing + RBAC dependency
- User + Organization + Role CRUD (ADMIN only)
- `.env.example`, `pyproject.toml` (Ruff + mypy)
- Basic Next.js App Router scaffold with login page
- pytest: auth tests, health check

### Phase 2 — Isotope Knowledge Base + Organization Model
- `isotopes` table seeded with IAEA-verified data for Tc-99m, Mo-99, F-18, I-131, Lu-177, Ga-68
- Isotope CRUD endpoints
- Recovery knowledge base schema + seed entries (IAEA/BARC citations)
- Hospital + Radiopharmacy + Production facility organization types
- Organization-level data isolation verified in tests

### Phase 3 — Orders + Inventory + Production
- Production batch creation, QC gate
- Inventory management
- Hospital order creation + radiopharmacy allocation workflow
- Order status lifecycle
- Synthetic data generator (6 months simulated orders across 3 hospitals, 2 isotopes)

### Phase 4 — Decay Engine
- `decay_engine.py` service: `compute_activity(A0, half_life_s, elapsed_s)`
- Generator ingrowth equation for Mo-99/Tc-99m
- `time_to_clearance()` and `time_to_clinical_minimum()`
- Inventory decay projection endpoint
- Physics unit tests: verified against IAEA reference values

### Phase 5 — Shipments + Decay-Aware Logistics
- Shipment creation with dispatch/estimated-arrival timestamps
- Activity projection at ETA using decay engine
- Shipment event logging (checkpoints)
- Logistics alert: if `A(ETA) < clinical_minimum` → flag order

### Phase 6 — Demand Forecasting
- Feature engineering from synthetic orders
- Baseline models: moving average, exponential smoothing
- XGBoost model training + joblib persistence
- Forecast run + results storage
- Model evaluation metrics (MAE, RMSE) persisted
- Forecast result endpoint with confidence intervals

### Phase 7 — Waste Intelligence
- Waste record intake
- Decay clearance calculator
- Rule-based pathway classifier (Pathway A / B / C)
- Recovery knowledge base lookup
- Waste assessment generation (structured reasoning)
- Human review workflow
- Decision Support Engine combining all signals

### Phase 8 — Frontend Dashboards (Next.js)
- Design system (dark, professional, information-dense)
- Shared layout: sidebar with role-based navigation
- All 7 dashboards (ADMIN, HOSPITAL, RADIOPHARMACY, PRODUCTION, LOGISTICS, WASTE, ANALYST)
- Decay curve chart component
- Order management tables
- Waste assessment display with reasoning

### Phase 9 — Testing + Documentation + Deployment
- Full pytest suite (auth, RBAC, decay physics, orders, waste)
- API edge case tests
- Docker Compose production config
- README with setup instructions
- Architecture documentation final update

---

## 8. Risks & Assumptions

### Technical Risks

| Risk | Mitigation |
|---|---|
| Real institutional data unavailable | All development uses clearly-labeled synthetic data; system designed to accept real data with no code changes |
| Lu-177m impurity data scarce | Implement as a configurable flag in the isotope record; don't hardcode impurity constants |
| Demand forecasting with synthetic data may have low real-world MAE | Clearly document as prototype; evaluate on synthetic held-out test set |
| RBAC complexity | Implement role + organization isolation from day 1 as a dependency; enforce at DB query level |

### Assumptions

| Assumption | Documentation |
|---|---|
| `half_life_seconds` is the canonical unit internally | Display conversion handled in API response |
| Decay calculations use simple exponential model | A(t) = A0 * exp(-λt); no neutron capture or chain decay modeled at system level |
| Lu-177m treated as a configurable impurity flag | Not a separate decay chain calculation in prototype |
| Initial isotope data sourced only from IAEA/AERB/NNDC | All values include `source_reference` field |
| Recovery knowledge base is human-curated, not ML-generated | ML does not invent nuclear chemistry |
| Waste classification is advisory only | Every assessment output includes `human_review_required` field |
| Next.js frontend calls backend via REST; no WebSocket in Phase 1 | WebSockets added in later phase if justified |

---

## 9. Phase 1 Implementation Plan (DETAILED)

Phase 1 creates the complete project foundation: repository structure, Docker environment, database, authentication, and basic organization/user management.

### Step 1.1 — Create `isotopeflow/` project root

Create the full directory scaffold under `d:\Projrcts\MedSynAI\isotopeflow\`.

**Files to create:**
- `isotopeflow/backend/app/main.py`
- `isotopeflow/backend/app/config.py`
- `isotopeflow/backend/app/database.py`
- `isotopeflow/backend/app/models/__init__.py` (and each model file)
- `isotopeflow/backend/app/schemas/__init__.py` (and each schema file)
- `isotopeflow/backend/app/routers/auth.py`
- `isotopeflow/backend/app/core/security.py`
- `isotopeflow/backend/app/core/dependencies.py`
- `isotopeflow/backend/app/core/exceptions.py`
- `isotopeflow/backend/requirements.txt`
- `isotopeflow/backend/.env.example`
- `isotopeflow/backend/pyproject.toml`
- `isotopeflow/backend/Dockerfile`
- `isotopeflow/backend/alembic/` (initialized)
- `isotopeflow/backend/tests/conftest.py`
- `isotopeflow/backend/tests/test_auth.py`
- `isotopeflow/docker-compose.yml`
- `isotopeflow/frontend/` (Next.js init)
- `isotopeflow/README.md`

### Step 1.2 — Python Backend Requirements

```
fastapi==0.115.0
uvicorn[standard]==0.30.6
pydantic[email]==2.8.2
pydantic-settings==2.4.0
sqlalchemy==2.0.35
alembic==1.13.2
psycopg2-binary==2.9.9
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
python-multipart==0.0.9
httpx==0.27.2
pytest==8.3.3
pytest-asyncio==0.24.0
pytest-cov==5.0.0
ruff==0.6.8
mypy==1.11.2
```

### Step 1.3 — Database Models (Phase 1 scope)

Models needed in Phase 1:
- `Organization` model (org_type enum, contact, is_active)
- `User` model (FK to org, role enum, hashed_password)
- `AuditLog` model (append-only)

### Step 1.4 — Auth Endpoints

```
POST /api/v1/auth/login
  Input: { email, password }
  Output: { access_token, token_type, expires_in, user: { id, email, role, org_id } }

POST /api/v1/auth/logout
  (client-side token discard + audit log entry)

GET /api/v1/users/me
  Protected. Returns current user profile.

GET /api/v1/health
  Public. Returns { status: ok, db: ok, version: "0.1.0" }
```

### Step 1.5 — RBAC Dependency

```python
# dependencies.py
async def get_current_user(token: str = Depends(oauth2_scheme), db = Depends(get_db)) -> User:
    ...

def require_roles(*roles: UserRole):
    async def checker(user: User = Depends(get_current_user)):
        if user.role not in roles:
            raise HTTPException(403)
    return checker
```

Every protected route uses `Depends(require_roles(UserRole.ADMIN, UserRole.HOSPITAL))`.

### Step 1.6 — Docker Compose (Phase 1)

```yaml
services:
  db:
    image: postgres:16-alpine
    environment: [POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD]
    volumes: [postgres_data:/var/lib/postgresql/data]
    ports: ["5432:5432"]

  backend:
    build: ./backend
    environment: [DATABASE_URL, SECRET_KEY, ...]
    depends_on: [db]
    ports: ["8000:8000"]
    volumes: [./backend:/app]  # hot reload in dev

  frontend:
    build: ./frontend
    ports: ["3000:3000"]
    depends_on: [backend]
```

### Step 1.7 — Next.js Scaffold (Phase 1)

- `npx create-next-app@latest . --typescript --tailwind --app --no-src-dir`
- Login page (`app/(auth)/login/page.tsx`)
- Auth context with JWT token storage
- API client (`lib/api.ts`) with base URL from env
- Basic protected layout shell (redirect to login if no token)
- No dashboards yet — just the shell

### Step 1.8 — Alembic

- `alembic init alembic`
- Configure `env.py` to use SQLAlchemy metadata from models
- Create initial migration: `alembic revision --autogenerate -m "initial_schema"`
- Apply: `alembic upgrade head`

### Step 1.9 — Phase 1 Tests

```
tests/
  test_auth.py
    ✓ POST /auth/login with valid credentials → 200 + token
    ✓ POST /auth/login with wrong password → 401
    ✓ POST /auth/login with unknown email → 401
    ✓ GET /users/me with valid Bearer token → 200
    ✓ GET /users/me with no token → 401
    ✓ GET /users/me with expired token → 401
    ✓ Hospital user cannot access ADMIN-only route → 403
    ✓ Admin user can access all routes

  test_health.py
    ✓ GET /health → 200 { status: ok }
```

### Step 1.10 — Security Conventions (enforced from Day 1)

- Secret key from environment variable only; never hardcoded
- `.env.example` committed; `.env` in `.gitignore`
- Passwords hashed with bcrypt (passlib)
- JWT: HS256, configurable expiry (default 30 minutes)
- All sensitive fields excluded from API response schemas
- Organization isolation: every DB query filtered by `organization_id` from token claims

---

## User Review Required

> [!IMPORTANT]
> The `isotope-dashboard/` (existing Vite research demo) will be left completely untouched. All production platform code will be created under a new `isotopeflow/` directory.

> [!IMPORTANT]
> The ARCHITECTURE.md describes Kafka, Keycloak, TimescaleDB, Kubernetes, Kong, and MLflow. These are **not being built in the prototype**. The same architectural concepts are implemented with FastAPI, PostgreSQL, Docker Compose, and joblib — which are production-correct for a BE project and fully demonstrate all the required engineering principles.

> [!WARNING]
> The existing `isotope-dashboard/` uses TailwindCSS v4 and Vite 8. The new `frontend/` inside `isotopeflow/` will use **Next.js 14 with TailwindCSS v3** (stable, production-grade, standard for Next.js projects). These are two separate apps and do not interfere.

## Open Questions

No blocking questions. The following minor decisions were made with the smallest reasonable assumption and documented here:

1. **Half-life storage** — stored in seconds internally, converted for display. Avoids unit confusion across isotopes with hours/minutes/days.
2. **Decay chain** — prototype implements the standard exponential decay equation only. Mo-99→Tc-99m generator ingrowth is a known important case and is handled explicitly. Full chain decay is not implemented.
3. **Lu-177m** — treated as a configurable boolean flag on the production batch ("impurity_flag"), not as a second nuclide with its own decay tracking. This is the correct scope for a software prototype.
4. **Frontend auth** — JWT stored in `httpOnly` cookie (not localStorage) for security. Refresh token flow implemented.
5. **Synthetic data** — all seed data records have `data_source = SYNTHETIC` and are generated with randomized but physically plausible values based on published isotope parameters.
