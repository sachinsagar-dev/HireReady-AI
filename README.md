# GenAI Interview Planner

React and Express application that generates personalized interview preparation reports from a job description and either a PDF resume or a self-description. Reports and accounts are stored in MongoDB; report generation uses the Google GenAI API.

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB (local or managed)
- Google GenAI API key with access to the configured model
- HTTPS origins for production deployments

## Local development

1. Copy `Backend/.env.example` to `Backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and `GOOGLE_GENAI_API_KEY`.
2. Install and start the API:

   ```powershell
   cd Backend
   npm ci
   npm run dev
   ```

3. In another terminal, copy `Frontend/.env.example` to `Frontend/.env`. Leave `VITE_API_URL` empty for local Vite; its development server proxies `/api` calls to `http://localhost:3000`. Then:

   ```powershell
   cd Frontend
   npm ci
   npm run dev
   ```

The frontend runs at `http://localhost:5173` and the API at `http://localhost:3000`.

## Production deployment

Deploy the frontend as a static site and the backend as a Node.js web service. Use a managed MongoDB deployment with network access restricted to the API service. Do not commit `.env` files or put backend secrets in frontend variables.

### Backend environment

Set these values in the API hosting provider's secret/environment settings:

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | Yes | Set to `production` to enable proxy-aware secure cookies. |
| `PORT` | No | Port supplied by the host; defaults to `3000`. |
| `MONGO_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Long, random signing secret; keep it private. |
| `GOOGLE_GENAI_API_KEY` | Yes | Server-side Google GenAI credential. |
| `GEMINI_MODEL` | No | Model name; defaults to `gemini-3-flash-preview`. Set a model enabled for the key/project. |
| `FRONTEND_URL` | Recommended | Exact deployed frontend origin, including scheme, such as `https://app.example.com`. |
| `CORS_ORIGINS` | Recommended | Comma-separated exact allowed frontend origins. Defaults to `FRONTEND_URL`. |
| `COOKIE_SAME_SITE` | No | `none` by default in production for cross-site frontend/API hosts; use `lax` for same-site deployments. |
| `COOKIE_DOMAIN` | No | Shared cookie domain when the frontend and API use subdomains of one domain. Usually omit. |

Use the host-provided `PORT`; the server binds to it and waits for MongoDB before accepting requests. `/api/health` returns HTTP 200 when MongoDB is connected and 503 otherwise. Configure the host's health probe to call this path.

### Frontend build

Set `VITE_API_URL` at build time to the API origin, for example `https://api.example.com`. If frontend and API are served from the same origin, leave it empty. Then run:

```powershell
cd Frontend
npm ci
npm run build
```

Publish `Frontend/dist` as the static site. Configure the static host to serve `index.html` for unknown paths so React Router links such as `/interview/:interviewId` work on direct visits and refreshes. Set the API's CORS origins to the exact frontend origin. Cross-site cookie authentication requires HTTPS and `COOKIE_SAME_SITE=none`; browser third-party-cookie restrictions may still affect unrelated domains, so same-site frontend/API subdomains are preferred.

### API routes

- `GET /api/health` — service and database health
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/auth/get-me`
- `POST /api/interview/` — analyze a profile and create the first-stage report
- `GET /api/interview/` — list reports
- `GET /api/interview/report/:interviewId` — fetch a report
- `POST /api/interview/:interviewId/plan` — generate a selected-duration roadmap and the two question sets after profile analysis

## Changes made for deployment

- Replaced hard-coded API and CORS development origins with environment configuration.
- Made the API validate required secrets at startup, wait for MongoDB, use the host port, and close cleanly on termination.
- Added a database-aware health endpoint, JSON 404 responses, centralized error handling, CORS checks, and origin checks for cookie-authenticated mutations.
- Added HTTP-only session cookies with production secure/SameSite settings, registration input checks, and expiring blacklist records.
- Added an environment-selected AI model, bounded retries for transient provider errors, and schema validation before saving generated reports.
- Improved PDF upload validation and configured PDF.js standard fonts for resume parsing.
- Updated frontend authentication and interview API clients to use `VITE_API_URL`, surface request errors, and avoid duplicate session lookups.
- Added `.env.example` files and this deployment guide. Interview feature source files are included in the repository so Git-based deploys can build the current app.

## Product polish added

The finishing pass adds the following user-facing improvements on top of the interview planner:

- The job description character counter now reflects the text entered. Self-description input is capped at 5,000 characters to match backend validation.
- The resume upload shows the selected filename and validates PDF type and the 3 MB limit before making an API request.
- Report generation checks for a job description and a resume or self-description, and displays API validation errors in the form.
- Recent plans now have explicit keyboard-accessible **Open plan** buttons, plus an empty state and a retry action if loading report history fails.
- Report pages show the job title and generation date, provide a link back to all plans, and describe the score using score-appropriate language.
- Expandable question cards use buttons with expanded-state semantics, so they work with a keyboard and assistive technology.
- Home and report layouts adapt to narrow screens, including stacked form panels and a wrapping report navigation/sidebar.
- The dashboard places profile/job inputs and analysis on the left, with saved report history in a right sidebar on desktop; the columns stack on narrow screens.
- Removed the footer links that pointed to `#`; the footer now explains how uploaded resume files are handled.

## AI structured response fix

- Replaced the Zod-to-JSON-Schema adapter with Zod 4's native JSON Schema output and Gemini's `responseJsonSchema` option. The installed adapter emitted only a `$schema` marker for this Zod 4 report schema, so Gemini received no report fields to generate.
- Added response checks for empty, malformed, or schema-invalid model output. These now return the existing retryable AI-service error response rather than exposing a raw Zod validation dump.

## Authentication navigation added

- Added a signed-in navigation bar with the current username and a **Log out** action on protected pages.
- The dashboard is accessible while signed out and provides **Log in** and **Create account** links. Trying to generate a plan while signed out displays those login choices.
- Logging out clears the server session cookie through the existing logout API and returns the user to the dashboard. Logout failures stay visible so the user can retry.
- Report detail pages remain private; signed-out visits return to the dashboard.

## Two-stage interview preparation

- `POST /api/interview/` analyzes the resume or self-description against the job description and saves the role title, match score, relevant skills, and skill gaps.
- The report opens on **Profile Analysis**. The user chooses a preparation duration from 7 to 30 days (default 7) before requesting the second stage.
- The second stage generates a roadmap with exactly the selected number of consecutive days, plus exactly 10 technical and 10 behavioral questions. The selected duration and generated content are saved to the report.
- Added `POST /api/interview/:interviewId/plan` for the second stage. The endpoint validates the duration and verifies report ownership before generating content.

## Remaining launch work

This polish pass does not add API rate limiting, automated test coverage, account deletion, or a formal privacy/terms/help page. Add rate limits before public registration and AI generation, add tests for authentication/uploads/report ownership/AI response parsing, and define retention and account deletion policies before opening the app publicly.

## Operational notes

- AI generation depends on external model availability and quota. Temporary provider failures return a retryable 503 response.
- Uploaded PDFs are held in memory only and limited to 3 MB. Avoid raising this limit without reviewing memory usage.
- The uploaded original PDF is not retained, so the report page does not offer a resume download.
- Apply rate limiting at the edge/API hosting layer, enable provider monitoring and alerts, and review account/data retention requirements before opening registration publicly.
- Back up MongoDB and keep API/database credentials in the hosting provider's secret manager.
