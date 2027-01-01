# Vedu's Workout Plan & Tracker

An offline-first Progressive Web App (PWA) for an alternating two-week (**Week A / Week B**) gym workout plan, with local workout and recovery logging, JSON backup/restore, and an optional FastAPI + Groq backend for AI-generated weekly progress reports.

## Features

- **Alternating Two-Week Plan (`index.html`)**
  - 5 training days per week (**Mon** Upper Push, **Tue** Lower Pull, **Wed** Cardio · Core · Mobility, **Fri** Upper Pull, **Sat** Lower Push), 5 exercises per day, plus **Thu** easy walk and **Sun** rest.
  - Toggle between **Week A** and **Week B**, with progression presets (**Beginner: 2 sets** / **Endurance: 3 sets**), session rep schemes, rest times, form cues, alternatives, and YouTube / Sweat guide links.
  - Includes **Straight talk** and **Research** tabs, plus automatic light/dark mode support.
- **Local Workout Logging (`tracker.js` + `dexie.min.js`)**
  - Stores data locally in IndexedDB (`vedu_fitness`) for offline use.
  - Supports weights/reps/RIR, timed holds (seconds/RIR), weighted carries (kg/metres), and cardio (minutes/km).
  - Shows your previous logged session inline for each exercise and marks sessions completed.
- **Additional Workouts (`Extra` tab)**
  - Log unplanned exercises, cardio, or stretching/timed holds with optional category, notes, and video link.
- **Recovery Tracking (`Recovery` tab)**
  - Daily inputs for sleep hours, energy, readiness, workout difficulty, muscle soreness, joint pain, fatigue, sore muscle details, mood, and notes.
- **Backup & Restore (`Backup` tab)**
  - Export and import all IndexedDB tables (along with legacy `localStorage` plan entries) as a JSON file.
- **Installable PWA (`manifest.json`, `sw.js`)**
  - Add to home screen on mobile or desktop. Uses a network-first service worker (`vedu-v2`) with offline cache fallback for core app assets.
- **AI Weekly Report (`ai.js` + `backend/main.py`)**
  - Optional FastAPI backend that submits a week's completed sets and recovery logs to Groq (`openai/gpt-oss-120b`) with strict JSON schema output.
  - Protected by an `X-Passcode` header (`APP_PASSCODE`, 12+ characters) and a simple in-memory rate limit (5 requests/minute).

## Project Structure

```text
.
├── index.html          # Main workout plan UI and alternating Week A/B data
├── tracker.js          # IndexedDB logging, Extra, Recovery, and Backup tabs
├── ai.js               # AI Report tab and client request logic
├── dexie.min.js        # Bundled Dexie.js library for IndexedDB (offline support)
├── sw.js               # Service worker for offline caching
├── manifest.json       # Web app manifest
├── icon-192.png        # PWA icon (192x192)
├── icon-512.png        # PWA icon (512x512)
├── render.yaml         # Render deployment blueprint for the backend API
├── backend/
│   ├── main.py         # FastAPI /report endpoint calling Groq
│   └── requirements.txt
├── LICENSE
└── README.md
```

## Running Locally

### Frontend (PWA)

Serve the repository root over HTTP so the service worker and scripts load properly:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

### Backend (Optional — AI Weekly Report)

Install dependencies:

```bash
cd backend
pip install -r requirements.txt
```

Set the required environment variables:

- `GROQ_API_KEY`: Your Groq API key.
- `APP_PASSCODE`: A passcode of at least 12 characters (entered in the app's **AI Report** tab; do not enter your Groq key in the app).

Start the server:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

In the **AI Report** tab, set the server address to `http://localhost:8000` and enter your `APP_PASSCODE`.

## Deployment

- **Frontend:** Host the static root files on any HTTPS static host (for example, GitHub Pages, Netlify, or Cloudflare Pages).
- **Backend:** Use the included [render.yaml](render.yaml) blueprint on Render to deploy `vedu-tracker-api` as a Python web service (`rootDir: backend`). Configure `GROQ_API_KEY` and `APP_PASSCODE` in the Render dashboard environment variables.

## Data & Privacy

- All workout logs, extra workouts, recovery entries, and saved reports stay in your browser (`IndexedDB` and `localStorage`). Clearing browser data without exporting a backup will permanently remove them, so export regularly from the **Backup** tab.
- Data is sent off-device only when you tap **Generate weekly report**, which sends that week's completed sets and recovery notes to your configured HTTPS backend and onward to Groq.
- The backend enables CORS (`allow_origins=["*"]`) and gates `/report` with constant-time comparison against `APP_PASSCODE`.
- AI-generated reports are informational only and **not medical advice**. Do not train through sharp or worsening pain.

## Third-Party Assets

- `dexie.min.js` is bundled locally to provide offline IndexedDB access and remains subject to its own upstream license.

## License

This project is licensed under the [MIT License](LICENSE).
