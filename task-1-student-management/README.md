# EduManage Campus Portal

EduManage is a compact college ERP demonstration for institutional academic workflows: student records, teaching assignments, term setup, timetables, attendance, examinations and results, finance, certificates, student requests, and notifications.

The workflow design is informed by common campus automation systems, including the public KPRIET CAP reference. This project is independently implemented; it is not affiliated with KPRIET and does not use its logo, proprietary assets, or source code.

## Portals

- **Administrator:** institution overview, student/faculty/course records, departments and programmes, academic periods, timetable, attendance, exam scheduling and result publication, fees, requests, certificates, reports, and settings.
- **Faculty:** assigned courses and students, course attendance, internal marks entry, examination schedules, and notifications.
- **Student:** personal profile, enrolled courses, timetable, attendance and shortage indicators, published examination schedules/results, hall-ticket eligibility, fee ledger/payment history, certificates, service requests, and notifications.

Each user signs in with an email address or (for students) register number and is redirected into a separate role-protected portal. The role is read from the database user record; it cannot be selected in the browser.

## Authentication

- Passwords are stored as bcrypt hashes. The local demo account seed uses bcrypt cost 12.
- Login creates a random opaque session token. Only its SHA-256 digest is stored in the database; the raw token is held in an HTTP-only, SameSite=Lax cookie, marked Secure in production.
- Sessions expire after 12 hours, or 7 days when “Remember me” is selected. Logout revokes the database session.
- Admin, faculty, and student route layouts guard their respective route trees. Server actions also check the authenticated database role, and faculty mutations are limited to assigned courses.
- Students and faculty can request portal accounts from `/register`. These accounts and profiles are created inactive with `PENDING` approval status; only an administrator can approve or reject them from **Account Approvals**.
- The included demonstration credentials are for local portfolio use only. Replace/remove them before deployment and configure production account provisioning and password-reset delivery.

## Academic workflows

- Timetable entries reject overlapping assignments for the same faculty member or classroom on a weekday.
- Attendance is unique per course, student, and date. Shortage notices are emitted below 75%.
- Marks are validated against maximum marks and remain hidden from students until an administrator publishes the course/assessment result group.
- Students see only published examination schedules and marks.
- Hall-ticket eligibility is derived from at least 75% attendance in every enrolled course, no outstanding fees, and a published upcoming examination. The view reports unmet requirements rather than granting eligibility by default.
- Fee actions update invoice balances and status, and create a persistent payment record. The portal does not collect money or simulate a payment gateway.
- Student requests progress from Submitted to Under Review and then Approved or Rejected. Students can see their request status and administrative response.
- Notifications are stored per recipient and deduplicated by event key. The header shows the unread count; recipients can mark one or all as read.
- Certificate records and hall tickets have print-friendly browser views. They are demonstration previews, not digitally signed institutional documents.

## Technology

- Next.js App Router, React, TypeScript
- Tailwind CSS and Lucide React
- Prisma ORM and SQLite for local development
- Zod validation and bcryptjs password hashing
- PostgreSQL can be selected by changing the Prisma datasource and `DATABASE_URL`

## Project structure

```text
prisma/
  schema.prisma       Database models and relations
  seed.ts             Non-destructive, repeatable demo data setup
src/
  app/
    auth-actions.ts   Login, logout and password-reset limitation
    admin/            Admin-only dashboard and institutional modules
    faculty/          Faculty dashboard, assigned-course modules and layout
    student/          Student dashboard, personal modules and layout
    actions.ts        Validated, role-checked server actions
    login/            Credential login page
    register/         Student/faculty account request
    forgot-password/  Honest local reset limitation
    admin/account-approvals/ Admin review of new portal accounts
  components/         Role navigation, profile/logout menu and login form
  lib/
    auth.ts           Hashed database sessions and server authorization
    academic.ts       Attendance, grade, fee and eligibility calculations
    notifications.ts  Deduplicated persistent notification helper
    prisma.ts         Prisma client singleton
```

## Setup

Requirements: Node.js 20+ and npm.

```bash
cd task-1-student-management
npm install
cp .env.example .env
npx prisma validate
npm run db:push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment

The local default is:

```env
DATABASE_URL="file:./dev.db"
```

The session token is generated with the operating system CSPRNG; no session-signing secret is required.

### Database and seed

SQLite is the ready-to-run development fallback. Prisma resolves the SQLite database to `prisma/dev.db` for the schema location.

```bash
npm run db:push       # Synchronize additive schema changes without resetting existing records
npm run db:migrate    # Create a Prisma migration during local schema development
npm run db:seed       # Preserve existing records and upsert the three local demo credentials
npm run db:studio     # Open Prisma Studio
```

To use PostgreSQL, change `provider = "sqlite"` to `provider = "postgresql"` in `prisma/schema.prisma`, provide a PostgreSQL `DATABASE_URL`, and then run `npm run db:migrate` (or `npm run db:push` for local development).

## Local demonstration accounts

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@edumanage.edu` | `Admin@123` |
| Faculty | `faculty@edumanage.edu` | `Faculty@123` |
| Student | `student@edumanage.edu` | `Student@123` |

These are public demonstration credentials, not production credentials. The faculty and student accounts are linked to seeded profiles; the student may also sign in using the linked register number. Re-running the seed re-applies these demonstration passwords. Existing students, courses, marks, attendance and fees are not deleted or reset.

## Validation and run commands

```bash
npx prisma validate
npx tsc --noEmit
npm run lint
npm run db:push
npm run db:seed
npm run build
npm run dev
npm start
```

## Limitations

- Password reset email delivery is not configured; the page clearly directs users to contact an administrator.
- No real payment processing, email/SMS notifications, scheduled background jobs, or signed official documents are included.
- Production deployment should replace the demonstration credentials and add operational account provisioning, password reset, rate limiting, backup, and monitoring controls.
- Hall-ticket eligibility is a live calculation from current demo attendance, fee balances, and published upcoming schedules; an administrative hall-ticket issuing workflow is not modeled separately.
- Notifications are triggered by application workflows; reminders requiring scheduled delivery need a production job runner.
