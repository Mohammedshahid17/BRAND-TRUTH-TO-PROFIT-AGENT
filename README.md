# Brand Truth-to-Profit Agent

**Team: TRUSTHACKERS**

An AI-powered business investigation SaaS platform that compares what a brand promises its customers against real consumer experiences, uncovers recurring Truth Gaps, evaluates business impact, and drafts actionable departmental resolution emails.

---

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm

---

### Option 1: One-Click Windows Launcher
Double-click `start.bat` in the project root to start both servers automatically:
- Backend API: `http://localhost:8000`
- Frontend UI: `http://localhost:5173`

### Option 2: Manual Setup

#### Backend Setup
```bash
cd backend

# Copy env file and optionally add your Gemini API key
copy .env.example .env

# Install Python dependencies
pip install -r requirements.txt

# Start the backend
python -m uvicorn main:app --reload --port 8000
```

#### Frontend Setup
Open a **new terminal**:
```bash
cd frontend

# Install dependencies
npm install

# Start the frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

### Gemini API Key (Optional)
The application works out of the box without an API key using a built-in keyword heuristic engine.

To enable Gemini AI analysis and email drafting:
1. Get an API key at https://aistudio.google.com/app/apikey
2. Edit `backend/.env`
3. Set: `GEMINI_API_KEY=your_key_here`

---

## Project Structure

```
Hackathon/
├── backend/
│   ├── main.py              # FastAPI app & REST routes
│   ├── database.py          # SQLite persistence (profiles, reports, emails, settings)
│   ├── analysis.py          # Keyword engine & severity/confidence scoring
│   ├── gemini_client.py     # Gemini API integration (with keyword fallback)
│   ├── email_generator.py   # AI departmental action email generator
│   ├── email_sender.py      # Gmail SMTP dispatcher & transparent Demo Mode
│   ├── sample_data.py       # Sunrise Bakery illustrative sample data
│   ├── privacy.py           # Personal data redaction safeguards
│   ├── storage.py           # Legacy JSON history helper
│   ├── requirements.txt
│   ├── .env.example
│   └── tests/
│       ├── test_analysis.py
│       └── test_upgrades.py
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # 6-page application shell & routing
│   │   ├── api.js           # FastAPI HTTP client
│   │   ├── index.css        # Deep Navy & Emerald SaaS design system
│   │   ├── components/
│   │   │   ├── Sidebar.jsx
│   │   │   ├── TrustGapCard.jsx
│   │   │   ├── ThemeBar.jsx
│   │   │   └── ConfidenceBadge.jsx
│   │   └── pages/
│   │       ├── Dashboard.jsx
│   │       ├── BrandProfile.jsx
│   │       ├── ConsumerFeedback.jsx
│   │       ├── TruthGapReports.jsx
│   │       ├── ActionEmails.jsx
│   │       └── Settings.jsx
│   ├── package.json
│   └── vite.config.js
├── start.bat                # Windows launcher for backend + frontend
└── README.md
```

---

## Running Tests

```bash
cd backend
python -m pytest tests/ -v
```

---

## Key Features

- **Dashboard** — Executive KPIs, recent reports, saved brand profiles, and email dispatch tracking
- **Brand Profile** — Dedicated brand claims management (name, promise, product/service, audience, industry) persisted in SQLite
- **Consumer Feedback** — Paste reviews or upload `.csv` / `.txt` files against a saved brand profile, plus 1-click sample preload
- **Truth Gap Reports** — Promise vs. experience gap analysis, severity classification, supporting customer quotes, and business impact
- **AI Action Emails** — Department-targeted email drafts (Operations, Quality Control, Marketing, etc.) with inline editing, preview, approval workflow, and Gmail SMTP / Demo Mode dispatch
- **Settings** — Gmail App Password configuration, transparent Demo Mode toggle, and AI engine status
- **Privacy Safeguards** — Automatic email and phone number redaction before analysis

---

## Sample Data Notice

All preloaded data for **Sunrise Bakery** is **ILLUSTRATIVE SAMPLE DATA**.
Any sample sales figures are **ESTIMATED SAMPLE SALES — NOT ACTUAL BUSINESS RECORDS** and do not represent real customer feedback.
