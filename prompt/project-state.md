==============================

PROJECT STATE — EVERGREEN

=========================



PROJECT OVERVIEW:



\* Name: Evergreen System

\* Core purpose:



&nbsp; \* Build a secure backend + frontend system with JWT-based authentication as the backbone of security.

\* Current maturity level (concept / prototype / active build):



&nbsp; \* Active build (backend functional, frontend not yet started)



TECH STACK:



\* Languages:



&nbsp; \* TypeScript

\* Backend framework/runtime:



&nbsp; \* Cloudflare Workers (Wrangler)

\* Frontend framework/runtime:



&nbsp; \* Next.js — PLANNED, NOT YET CREATED

\* Database:



&nbsp; \* Cloudflare D1 (local mode confirmed)

\* Tooling:



&nbsp; \* Wrangler CLI

&nbsp; \* Node.js

&nbsp; \* npm

&nbsp; \* PowerShell

&nbsp; \* curl / Invoke-RestMethod for testing

\* Authentication method:



&nbsp; \* JWT (HMAC-based, verified server-side)

\* Environment (local / cloud / hybrid):



&nbsp; \* Local development confirmed (Cloudflare Workers local via Wrangler)



ARCHITECTURE SUMMARY:



\* Repository structure:



&nbsp; \* Monorepo with backend, frontend (planned), database, shared utilities.

\* Backend responsibilities:



&nbsp; \* API routing

&nbsp; \* Authentication (login)

&nbsp; \* JWT issuance and verification

&nbsp; \* Protected route enforcement

\* Frontend responsibilities:



&nbsp; \* UNSPECIFIED (planned to consume backend APIs)

\* API conventions:



&nbsp; \* REST-style endpoints under `/api/\*`

&nbsp; \* Authorization via `Authorization: Bearer <JWT>`

\* Security model (high level):



&nbsp; \* JWT-based authentication

&nbsp; \* Protected middleware checks token validity before allowing access



PHASE ROADMAP (ALL PHASES REQUIRED):



Phase 1 — Project Setup \& Routing



\* Status: COMPLETED

\* What was implemented:



&nbsp; \* Monorepo structure

&nbsp; \* Cloudflare Worker entry (`backend/src/index.ts`)

&nbsp; \* Manual routing based on URL path

\* Key decisions:



&nbsp; \* Use Cloudflare Workers instead of traditional Node server

&nbsp; \* Central router in `index.ts`



Phase 2 — Database \& Core Logic



\* Status: COMPLETED (minimum scope)

\* What was implemented:



&nbsp; \* Cloudflare D1 database connected in local mode

\* Key decisions:



&nbsp; \* Use D1 as the primary database

&nbsp; \* Database schema details: UNSPECIFIED



Phase 3 — Authentication \& JWT Security



\* Status: COMPLETED

\* What was implemented:



&nbsp; \* `/api/auth/login` endpoint

&nbsp; \* Password verification logic (details UNSPECIFIED)

&nbsp; \* JWT generation on successful login

&nbsp; \* JWT verification utility

&nbsp; \* Protected route middleware

&nbsp; \* `/api/users` protected route returns decoded JWT payload

\* Key decisions:



&nbsp; \* Use JWT as core security mechanism

&nbsp; \* Require `Authorization: Bearer <token>` header

&nbsp; \* Backend enforces auth before route handlers



Phase 4 — Frontend Integration \& Access Control



\* Status: NOT STARTED

\* What is implemented so far:



&nbsp; \* NOTHING on frontend

\* What is NOT implemented yet:



&nbsp; \* Next.js app creation

&nbsp; \* Login UI

&nbsp; \* Token handling on frontend

&nbsp; \* API consumption from frontend

\* Last confirmed decision:



&nbsp; \* Frontend will be created inside `apps/` folder

&nbsp; \* Start frontend from scratch for clarity



Phase 5 — Authorization \& Permissions



\* Status: NOT STARTED

\* Planned scope:



&nbsp; \* Role-based access control (roles exist in JWT payload)

\* Open questions:



&nbsp; \* How granular permissions should be

&nbsp; \* Where authorization logic should live (middleware vs routes)



Phase 6 — Business Logic Expansion



\* Status: NOT STARTED

\* Planned scope:



&nbsp; \* Activities

&nbsp; \* Approvals

&nbsp; \* Reports

&nbsp; \* Comments

&nbsp; \* Exact behaviors UNSPECIFIED



Phase 7 — Performance, Security \& Stability



\* Status: NOT STARTED

\* Planned scope:



&nbsp; \* Token expiration handling

&nbsp; \* Error hardening

&nbsp; \* Input validation

&nbsp; \* Rate limiting (UNSPECIFIED)



Phase 8 — Deployment \& Production



\* Status: NOT STARTED

\* Planned scope:



&nbsp; \* Cloudflare deployment

&nbsp; \* Environment secrets

&nbsp; \* Production database



Phase 9 — Scale \& Future Readiness



\* Status: NOT STARTED

\* Planned scope:



&nbsp; \* Scalability planning

&nbsp; \* Multi-environment support

&nbsp; \* Long-term maintainability



CURRENT FILE / FOLDER STATE (ONLY CONFIRMED):



\* Root-level structure:



&nbsp; \* `apps/`

&nbsp; \* `backend/`

&nbsp; \* `database/`

&nbsp; \* `docs/`

&nbsp; \* `infrastructure/`

&nbsp; \* `node\_modules/`

&nbsp; \* `scripts/`

&nbsp; \* `shared/`

&nbsp; \* `package.json`

&nbsp; \* `wrangler.toml`

\* Backend files:



&nbsp; \* `backend/src/index.ts`

&nbsp; \* `backend/src/auth/auth.routes.ts`

&nbsp; \* `backend/src/users/user.routes.ts`

&nbsp; \* `backend/src/routes/protected.ts`

&nbsp; \* `backend/src/utils/jwt.ts`

\* Frontend files:



&nbsp; \* NONE

\* Shared utilities:



&nbsp; \* `backend/src/utils/jwt.ts` (confirmed)



CONSTRAINTS (DO NOT VIOLATE):



\* Backend JWT security must remain intact.

\* All protected routes must require valid Bearer token.

\* No frontend assumptions without backend confirmation.



KNOWN RISKS / UNRESOLVED DECISIONS:



\* Frontend token storage strategy (cookie vs memory vs localStorage) UNSPECIFIED.

\* Deployment flow UNSPECIFIED.

\* Database schema details UNSPECIFIED.



SESSION CHECKPOINT:



\* Last completed action:



&nbsp; \* Successfully authenticated and accessed protected `/api/users` route with valid JWT.

\* Last confirmed decision:



&nbsp; \* Pause development and document state before starting frontend.

\* Exact next command or step to run:



&nbsp; \* `cd apps`

&nbsp; \* `npx create-next-app@latest` (exact app name UNSPECIFIED)



==============================

END OF PROJECT STATE

====================



