# AI Clinical Decision Support System

A React and Express application that uses Google Gemini to suggest possible conditions, classify risk, and provide recommendations and summaries. Intended for education and clinical decision support; it is not a substitute for professional medical advice, diagnosis, or treatment.

**Explore the live application:** [AI Clinical Decision Support System](https://ai-clinical-decision-support-system-beige.vercel.app)

## Demo account

Visitors can sign in with this shared demo account to explore the application:

- **Email:** `demo@hospital.com`
- **Password:** `Demo123!`
- **Authenticator code:** `000000`

Please use fictional data only. Do not enter real patient information. This account is intended for public demonstration; do not reuse its password for any other account or service.

## Deployment

The application is deployed across these cloud platforms:

- **Frontend:** [Vercel](https://vercel.com/) — [open the live application](https://ai-clinical-decision-support-system-beige.vercel.app)
- **Backend:** [Render](https://render.com/)
- **Database:** [Neon](https://neon.tech/) — managed PostgreSQL

## Project structure

- `frontend/src/pages/`: login, registration, dashboard, patient analysis, and history screens.
- `frontend/src/components/`: forms, navigation, footer, history table, and protected routes.
- `frontend/src/context/AuthContext.js`: authentication state and local token persistence.
- `frontend/src/services/`: Axios client and authentication requests.
- `backend/server.js`: Express entry point and authenticated patient endpoints.
- `backend/routes/authRoutes.js` and `backend/controllers/authController.js`: registration and login.
- `backend/middleware/authenticate.js`: JWT verification.
- `backend/aiService.js`: Gemini integration and response validation.
- `backend/db.js`: PostgreSQL connection pool.
- `backend/schema.sql`: PostgreSQL tables for users and patient analyses.
- `app-screenshots/`: application screenshots.

## Local setup

Install dependencies with `npm install` in both `backend` and `frontend`.

Copy `backend/.env.example` to `backend/.env` if no configuration exists, then fill in `DATABASE_URL`, `GEMINI_API_KEY`, and `JWT_SECRET`. The active database is PostgreSQL; configure the environment variables for your deployment as well.

Run `backend/schema.sql` against that database using your database provider's SQL editor or `psql` before registering users or saving analyses. Apply it to a new database; existing installations may need a migration instead.

Before starting the backend, set a strong `JWT_SECRET` and a separate 32-byte
`TOTP_ENCRYPTION_KEY` in `backend/.env`. Generate the latter with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Apply the migration to an existing database (the schema file includes these
columns for new databases):

```powershell
psql "$env:DATABASE_URL" -f backend/migrations/001_add_totp_to_users.sql
```

Two-factor authentication is required for every account. At the first login,
the user scans the displayed QR code with Google Authenticator and enters its
six-digit code to activate the account. Later logins require the password and
a current six-digit code. The normal eight-hour access JWT is issued only after
both checks succeed. Keep `TOTP_ENCRYPTION_KEY` backed up securely; changing it
without re-encrypting the database will make existing authenticator secrets
unreadable.

For a local demo only, set `NODE_ENV=development`, `DEMO_TOTP_ENABLED=true`,
`DEMO_TOTP_EMAIL` to the exact demo account email, and `DEMO_TOTP_CODE` to a
six-digit code in `backend/.env`. That code is accepted for setup and sign-in
only for that account. It is ignored unless the server is explicitly running
in development mode, and the demo bypass is disabled in production.

Set `frontend/.env` to:

```env
REACT_APP_API_URL=http://localhost:5000
```

In separate terminals:

```powershell
cd backend
npm start
```

```powershell
cd frontend
npm start
```

Open http://localhost:3000. The API runs at http://localhost:5000. Restart the relevant server after changing environment variables.

## Verification

From `frontend`, run `npm run build` and `npm test -- --watchAll=false`.

## Request flow

The frontend sends patient details with a JWT to `POST /analyze-patient`. Express calls Gemini, saves the patient details and analysis to PostgreSQL, and returns the result. `GET /patients` returns saved analyses for the authenticated user.

## Author

Anastase Minani
