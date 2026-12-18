# Working on this project together

A short guide for teammates. Each step is a command you type in a terminal (PowerShell on Windows, Terminal on Mac).

## 1. One-time setup

1. Install **Node.js 20 or newer** (https://nodejs.org) and **Git** (https://git-scm.com). You do not need to install MongoDB: the team shares one free MongoDB Atlas database in the cloud.
2. Accept the GitHub invite you got by email, then download the code:
   ```
   git clone <repo link>
   cd privacy-exposure-checker
   ```
3. Create your own settings file. It holds secrets, so it is never uploaded:
   - Windows: `copy backend\.env.example backend\.env`
   - Mac/Linux: `cp backend/.env.example backend/.env`

   Open `backend/.env` and:
   - set `MONGODB_URI` to the shared database link the project owner sends you **privately** (chat or DM, never GitHub). It looks like `mongodb+srv://...mongodb.net/privacy_checker?...`;
   - set `JWT_SECRET` to any long random text.

   The optional free keys are explained in the README. Because the database is shared, everyone sees the same test accounts and scans. Use made-up test data, not real personal details of other people.
4. Install packages:
   ```
   cd backend
   npm install
   cd ../frontend
   npm install
   ```

## 2. Run it

Use two terminals:

- Backend: `cd backend`, then `npm run dev`. It runs at http://localhost:5000/api/health.
- Frontend: `cd frontend`, then `npm run dev`. Then open http://localhost:5173.

## 3. Making a change (branch → pull request)

Never work directly on `main`. For each change:

```
git checkout main
git pull                              # get everyone's latest work
git checkout -b your-name/short-topic # e.g. riya/fix-login-error
# ...edit files...
git add .
git commit -m "Fix login error message"
git push -u origin your-name/short-topic
```

Then open the repo on GitHub, click **Compare & pull request**, describe what you changed, and ask a teammate to review. Merge once someone approves.

## 4. Before you open a pull request

- `cd frontend`, then `npx tsc -b`. This checks the TypeScript code compiles.
- `cd backend`, then `npm test`. This runs the backend tests; MongoDB must be running.

## Rules

- **Never commit `.env`** or any real password or API key. `.gitignore` already blocks `.env`. If the database link ever leaks, tell the owner so they can change the database password in Atlas.
- Keep the project's honesty rules: only show which *kinds* of data leaked, never leaked values. Never mark a removal as done without the user confirming it. Ask for consent before every check.
- Keep the design style (violet accent, grid background, bento tiles). The design tokens live in `frontend/src/index.css`.
