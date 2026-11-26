# Nebula — Online Quiz System

A responsive, animated quiz platform built with React, Vite and Supabase. The project follows the supplied activity, workflow and class diagrams.

## Included functionality

### Student
- Student registration and login
- Quiz catalogue with search and category filters
- Timed quiz attempts with question navigation and answer map
- Automatic evaluation, score, percentage and answer review
- Attempt history and dashboard statistics

### Admin
- Admin-only dashboard
- Create, edit, publish and delete quizzes
- Add questions and multiple-choice options
- Exactly one correct option is validated per question
- Student performance report with CSV export
- Quiz engagement overview

### Experience
- Responsive layouts for desktop and mobile
- Animated welcome experience, gradients, glass surfaces and dashboard charts
- Distinct student, admin and examination screens
- Keyboard-accessible native controls and visible focus states

## Run locally

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Local demo mode

If Supabase environment variables are blank, the app runs in local demo mode. Demo data is saved in the current browser's localStorage.

Student demo:
- Email: `student@nebula.demo`
- Password: `Student@123`

Admin demo:
- Email: `admin@nebula.demo`
- Password: `Admin@123`

Local demo mode is for evaluation only. It is not secure multi-user authentication and data is not shared between browsers/devices.

## Supabase setup

1. Copy `.env.example` to `.env`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the project's Supabase URL and publishable/anon key.
3. In Supabase SQL Editor, run `supabase/schema.sql` once.
4. Register a student account in the app.
5. Promote the intended administrator in Supabase SQL Editor using the commented statement at the bottom of `schema.sql`, replacing the email.
6. Log in again using the admin account.

The SQL creates only Nebula-prefixed policies and Nebula-specific tables. It does not drop or modify other application tables. In a shared Supabase project, Auth users are shared across applications even though their tables are separate. Review the SQL and test RLS policies in your own project before production use.

## Production build

```bash
npm run build
```

The production output is generated in `dist/`.

## Deployment

For Netlify:
- Build command: `npm run build`
- Publish directory: `dist`
- Base directory: leave blank
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Site configuration → Environment variables before deploying.

## Important security note

The local demo credentials and localStorage data are not production authentication. For a public deployment, configure Supabase and promote an administrator using SQL. Never put a Supabase service-role key in `.env` variables prefixed with `VITE_`.
