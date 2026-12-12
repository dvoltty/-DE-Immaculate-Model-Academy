# DE' Immaculate Model Academy LMS

Official Learning Management System & CBT Platform for **De Immaculate Model Academy**, Ado-Ekiti, Ekiti State, Nigeria.

- **Location:** NTA–Ilawe Bypass Road, directly opposite the Federal Polytechnic Ado-Ekiti Satellite Campus.
- **Business Registration:** BN-3359087 (Active since April 2021).
- **Contact:** +234 806 704 7801
- **Live Website:** https://dvoltty.github.io/-DE-Immaculate-Model-Academy/
- **Built by:** [Boge Expression](https://oluwafemoli.github.io/boge-neurovascular-Framework-inteligence/)

## Deployment to GitHub Pages
1. Extract all files from `DE_Immaculate_Model_Academy_LMS_Rebuilt.zip`.
2. Upload the extracted files (`index.html`, `styles.css`, `app.js`, `.nojekyll`, `README.md`, and the `assets/` folder) directly into the root of your GitHub repository (`-DE-Immaculate-Model-Academy`).
3. Ensure **GitHub Pages** is enabled under **Settings → Pages → Deploy from a branch (`main` / `root`)**.

## Account access

Student and tutor accounts must be registered through the academy authentication service and approved by an administrator. The administrator account is provisioned through the Cloudflare Worker environment; passwords are never published in this repository.


## Phase 2 — Authenticated application

The application now includes dedicated student and tutor sign-in pages, a six-step admissions form, a redesigned responsive student/tutor workspace shell, and a separate administrator workspace. The existing Cloudflare Worker and D1 account approval flow remain the source of truth for account access.

### Required administrator setup

The current Worker has `ADMIN_EMAIL=admin@deimmaculate.edu.ng`, the academy D1 binding, and the allowed GitHub Pages origin configured. The `ADMIN_INITIAL_PASSWORD` Worker secret is not currently present. Set it as a **secret** in Cloudflare Workers & Pages → `dima-academy-auth` → Settings → Variables and Secrets. Do not put the password in this repository. On the next administrator login request, the Worker will create the initial administrator record if one does not already exist.

There are currently no student, tutor or administrator rows in the connected D1 `users` table. The previous README demo passwords were removed because they were browser-only sample credentials, not verified live backend accounts. Register real student/tutor accounts and approve them through the administrator portal after the administrator secret is configured.

### Current integration boundaries

- Account registration, password hashing, login sessions and administrator approval use the Cloudflare Worker and D1.
- Student CBT progress, tutor-created question sets, local chat and notifications still use browser storage; they are not yet synchronized across different users or devices.
- The AI tutor does not return model answers until a secure server-side AI provider is configured.
- The classroom currently supports local camera/microphone preview only. A real-time video provider is required for remote participants, attendance and broadcasts.
- No live payment provider is configured; the interface must not report a payment as successful without provider confirmation.
- The JAMB year cards are labelled as practice sets. The available source contains a small authored seed pool, not 120 distinct verified official questions for every year.

These boundaries are documented intentionally so the portal does not present local-only or unconfigured features as live services.
