## Quick orientation

This is a small Express-based HR API. Key pieces:

- `server.js` — app bootstrap: enables CORS and JSON body parsing, mounts routes under `/api/*`, listens on port 5000.
- `routes/*.js` — Express route handlers that interact directly with the database using `db.js`'s Postgres `Pool`.
- `db.js` — creates a `pg` Pool (currently with placeholder credentials). Routes expect a Postgres database named `hrdb` with `employees`, `payroll`, and `users` tables.
- `middleware/auth.js` — JWT-based auth middleware. Expects `Authorization: Bearer <token>` and `process.env.JWT_SECRET` to verify tokens. Attaches `req.user` with `{ id, role, name }` from the token.
- `models/*.js` — Mongoose models (`Employee`, `Payroll`, `User`). These exist but are not referenced by current routes (legacy or future work). Treat Mongoose files as unused unless you find code wiring them up.

## Important environment variables

- `JWT_SECRET` — used by `middleware/auth.js` and `routes/auth.js` when signing/verifying tokens.
- `MAIL_USER`, `MAIL_PASS` — used by `routes/auth.js` (nodemailer, configured for Gmail service). Prefer app passwords for Gmail.
- Postgres credentials — `db.js` currently hardcodes credentials; most likely you should replace those with env vars. The project expects a Postgres DB `hrdb` on port 5432 by default.

Example `.env` (not checked in):

```env
JWT_SECRET=change_me_to_a_long_secret
MAIL_USER=your@gmail.com
MAIL_PASS=your_app_password
# Optionally update db.js to use these or set PG_* environment variables for your local Postgres
```

## How to run / dev workflow

1. Install deps: `npm install` (package.json already contains runtime deps).
2. Ensure Postgres `hrdb` exists and the expected tables are created (see "SQL schema hints").
3. Populate `.env` with `JWT_SECRET`, `MAIL_USER`, `MAIL_PASS`.
4. Start: `npm start` (runs `node server.js`). The server listens on port 5000.

There are no test or build scripts present — the code is small and runs directly under Node.

## SQL schema hints (inferred from `routes/*.js`)

Create minimal tables matching the queries used by routes if you need to run locally. Inferred columns:

- `employees`: `id`, `full_name`, `national_id`, `passport_no`, `birth_date`, `hire_date`, `salary`, `allowances`, `created_by`
- `payroll`: `id`, `employee_id`, `pay_date`, `base_salary`, `allowances`, `deductions`, `net_salary`
- `users`: `id`, `email`, `name`, `mobile`, `password_hash`, `role`, `email_verified`, `verification_code`

Routes use parameterized queries (`$1,$2,...`) so follow those column names when creating tables.

## Auth & roles — key patterns and gotchas

- `routes/auth.js` signs JWTs with payload `{ id, role, name }`. `middleware/auth.js` expects the same when verifying and attaches that object to `req.user`.
- Role checks in `routes/employee.js` and `routes/payroll.js` pass Arabic role strings to `checkAuth(...)` (e.g. `'شؤون ادارية'`, `'مدير عام'`, `'مالية'`). That means the `users.role` column in the database is expected to contain those Arabic role names. Do not assume the `models/user.js` Mongoose enum (`admin`/`employee`) is authoritative — it appears inconsistent with SQL-based routes.
- To call protected routes, set the header: `Authorization: Bearer <token>` returned from `/api/auth/login`.

## Direct DB usage & error handling

- Routes interact with `db.js` directly via `pool.query(...)` (no ORM for Postgres). Expect SQL strings inside route files — modify cautiously.
- Many route handlers are `async` but some do not wrap queries in `try/catch`. Calling code should be prepared for thrown errors or add error handling where needed.

## Mail / verification flow

- `POST /api/auth/register` inserts a user, generates a 6-digit code, sends it via nodemailer (Gmail), and stores it in `users.verification_code`.
- `POST /api/auth/verify` reads `users.verification_code` and sets `email_verified=true`.

## Helpful concrete examples (copyable)

- Login request (returns JWT):

  POST /api/auth/login
  Body: { "email": "a@b.com", "password": "..." }

- Call a protected endpoint:

  GET /api/employees
  Header: Authorization: Bearer <token>

- Creating payroll (net_salary computed in route):

  POST /api/payroll
  Body: { "employee_id": 1, "pay_date": "2025-01-01", "base_salary": 1000, "allowances": 100, "deductions": 0 }

## When making changes, watch for these repo-specific pitfalls

- Mixed DB tech: Postgres (routes + `db.js`) vs. Mongoose models in `models/` — don't mix them unintentionally.
- Roles are stored and checked as Arabic strings in route code. Changing to a different role scheme requires updating DB rows and all route checks.
- `db.js` currently contains placeholder credentials — CI or dev machines must supply a DB or update `db.js` to use env vars.
- Email is sent on register — in CI or local dev you may want to stub or disable nodemailer (or use a test SMTP server) to avoid accidental emails.

## Files to inspect for specifics

- `server.js`, `db.js`, `middleware/auth.js`, `routes/auth.js`, `routes/employee.js`, `routes/payroll.js`

If anything here is unclear or you'd like the file to include example SQL DDL for the inferred tables or a sample `.env.example`, tell me which you prefer and I will add it.
