# Personal Data & Privacy Exposure Checker
**Detect • Understand • Remove • Protect** — final-year full-stack project (React + TypeScript + Node/Express + MongoDB).

## Quick start
Prereqs: Node 20+, MongoDB (local or Atlas).
```bash
# backend
cd backend && cp .env.example .env   # set JWT_SECRET (and optionally HIBP_API_KEY)
npm install && npm run dev            # http://localhost:5000/api/health
# frontend (new terminal)
cd frontend && npm install && npm run dev   # http://localhost:5173 (proxies /api to :5000)
```
Tests (need MongoDB running): `cd backend && npm test` (uses DB `pec_test`, override with `TEST_MONGODB_URI`).
No local MongoDB? `docker run -d -p 27017:27017 mongo:7`.

## Working as a team
See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, running the app, and the branch → pull request workflow.

## Optional free keys (put them in `backend/.env`, then restart the backend)
Everything works without them; missing sources are reported as not configured.
- **Veriphone** (phone carrier, 1,000 free/month): sign up at https://veriphone.io, copy the API key into `VERIPHONE_API_KEY`.
- **IPQualityScore** (phone spam/fraud, 1,000 free/month): sign up at https://www.ipqualityscore.com/create-account, copy the key from *Settings → API key* into `IPQS_API_KEY`.
- **Enzoic** (extra breach source, free plan): sign up at https://www.enzoic.com/pricing, copy the API key and secret into `ENZOIC_API_KEY` / `ENZOIC_API_SECRET`.
- **Removal emails** (Gmail): turn on 2-Step Verification, create an App Password at https://myaccount.google.com/apppasswords, then set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER`=your Gmail, `SMTP_PASS`=the 16-character app password.

## What is implemented
| Module | Status |
|---|---|
| Register/login, JWT, bcrypt (bcryptjs), change password | ✅ |
| Profile: email + phone (validated, stored E.164), update/delete | ✅ |
| Consent: per-check disclosure (what, which service, why, kept, how long), snapshot stored, revocable; scan blocked without active consent | ✅ |
| Email scanner: Have I Been Pwned v3 (if `HIBP_API_KEY`) else XposedOrNot (free), plus Enzoic (free plan, sends only a SHA-256 hash) and Hudson Rock info-stealer logs (free, no key). Duplicate breaches merged; only breach names, dates and data types kept | ✅ real providers |
| Phone scanner: libphonenumber validation, Veriphone carrier/line type (free key), IPQualityScore spam/fraud reputation (free key). Without the IPQS key exposure is honestly **Unable to verify** | ✅ with free keys |
| Photo scanner: EXIF/XMP GPS, device, timestamp; processed in memory, never stored. **Privacy Tools** page: download a metadata-free copy and reverse image search links (Google Lens, TinEye, Bing, Yandex), all in the browser | ✅ |
| Parallel scans (`Promise.allSettled`), unified report, 5 result statuses, comparison with previous scan | ✅ |
| Risk score with documented rules + "Why this score?" breakdown | ✅ `backend/utils/riskScore.js` |
| Removal Assistant: opt-out directory, generated request letter (editable), review → approve → submit → verify → confirm/reject, timeline, enforced status transitions. With SMTP set up and a privacy contact email, approving **emails the request** (DPDP/GDPR/CCPA), a daily job sends follow-ups and re-checks the listing URL; removal is never confirmed without the user | ✅ |
| Protection Centre: risk, summary, unresolved exposure, recommendations, pending/completed removals, checklist, score trend | ✅ |
| History: list, view, delete one/all; in-app notifications for new findings & removal updates | ✅ (email alerts / periodic scans not implemented) |
| Privacy settings: view stored data, JSON export, consents + revoke, data-usage log, delete history/profile/account (cascade) | ✅ |
| Password leak check (HIBP Pwned Passwords, k-anonymity: password hashed in the browser, only 5 hash characters sent, nothing stored) | ✅ |
| Security: Helmet, CORS, rate limits (auth 20/15 min, scans 10/h), Zod validation, 100 kB JSON limit, image-only 10 MB uploads, masked identifiers in reports | ✅ |

## Structure
```
backend/  config/ controllers/ middleware/ models/ routes/ services/ utils/ data/ tests/ app.js server.js
frontend/src/  components/ pages/ services/api.ts hooks/ context/AuthContext.tsx types/ styles/
```
Collections: Users, Profiles, Consents, Scans, RemovalRequests, DataUsageLogs, Notifications.

## API (all under `/api`, JWT `Authorization: Bearer` except auth)
`POST auth/register|login` · `GET auth/me` · `PATCH account` · `POST account/password` · `DELETE account` · `GET account/export|usage-logs`
`GET|PUT|DELETE profile` · `GET consents/disclosures` · `GET|POST consents` · `DELETE consents/:type`
`POST scans` (multipart: `types`=JSON array, `photo`) · `GET scans` · `GET scans/risk-rules` · `GET|DELETE scans/:id` · `DELETE scans`
`GET removals/directory` · `GET|POST removals` · `GET removals/:id` · `PUT removals/:id/text` · `POST removals/:id/review|approve|status` · `DELETE removals/:id`
`GET dashboard` · `GET notifications` · `POST notifications/read-all`

## Risk score rules (project-defined, not an industry standard)
+8 per breach (max 40) · +25 email in info-stealer malware logs · +20 passwords/financial/ID data exposed · +10 breach in last 2 years · +15 per phone source flag/match (max 30) · +20 photo GPS · +5 photo device info · +5 any "unable to verify". Cap 100. Levels: 0 minimal, 1–29 low, 30–59 medium, 60+ high.

## Project rules honoured
No fake detection (no sample data shown as real) · only integrated sources reported · removal never marked confirmed without user verification · photos not retained · consent before any external call · API keys only on backend · data-usage logged per external call · full deletion supported.

## Team split
- **M1 Frontend:** `frontend/src/pages`, `components`, styles.
- **M2 Email:** `backend/services/emailScanner.js` (+ HIBP key, recommendations).
- **M3 Phone & Photo:** `services/phoneScanner.js` (add a provider), `services/photoScanner.js` (reverse-image search).
- **M4 Backend/DB:** models, auth, consent, `scanOrchestrator.js`, `riskScore.js`, `removalService.js`.

## Next ideas
Email alerts + scheduled rescans with consent · reverse-image search provider · phone exposure provider · verify opt-out links in `backend/data/optOutDirectory.js` periodically.
