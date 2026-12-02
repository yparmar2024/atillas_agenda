# Attila’s Agenda

Attila’s Agenda is a student productivity app inspired by Stevens’ duck mascot, Attila. It brings task planning and focused study time into a welcoming workspace, with an animated duck companion to keep students company.

## The experience

- **Workspace:** Create tasks from the top-right New task button, choosing Personal, School, Work, or Other and a destination column (To do by default). Task names are required; notes are optional. Edit tasks with the pencil, drag them between columns, and confirm before deleting. Attila reads alongside you.
- **Focus room:** Build a session by adding 5, 10, or 15 minutes at a time, or type a custom amount from 1–180 minutes. Repeated presses stack time, including while the timer runs. Pause and resume as needed; reset clears the session. The timer continues when switching between views; refreshing or closing the page resets it.
- **Points and levels:** Finished focus sessions earn 1 point per completed minute. Tasks earn 1 XP the first time they reach Done, including tasks created there. Moving from level n to n + 1 takes n + 4 completed tasks. Points unlock wardrobe items for the current visit; ownership resets when the app is refreshed or closed.
- **Wardrobe:** The Stevens jersey is free. Unlock a bow tie for 30 points at level 1 or a bucket hat for 60 points at level 2, then equip or remove each item. Choices appear throughout the app.
- **Attila:** A Stevens-inspired duck with alternating steps, wing movement, blinks, and reading motions. Celebrations include a hop and wing flaps, with a book-lowering transition from studying. Animations respect reduced-motion preferences.

The goal is a polished, accessible experience that makes it easy to start working without overwhelming students with features. New workspaces start empty, with no fabricated tasks or activity.

## Current scope

The starting version includes a personal task board with editable notes, categories, and deletion confirmation; a stackable focus timer with custom minutes; points; and an animated duck companion. Progress is saved when Supabase is configured; otherwise it lasts only for the open visit.

More mascot accessories, shared boards, and interactions between students’ mascots are also future features.

## Local development

Requires Node.js and npm.

```sh
npm ci
npm run dev
```

Use `npm run build` to type-check and build for production, and `npm run preview` to preview the build. Run `npm run format` after editing and `npm run format:check` to check formatting.

## Core tests and continuous integration

Use Node.js 22.12 or newer (CI uses Node.js 22) and run `npm test` for the core functional tests. Tests run in Node, without a browser or deployed app. They cover task creation and validation, editing, movement, deletion, one-time task rewards, and session reward calculations. They exercise the task operations used by the app; dialog interactions and the live timer lifecycle are outside this initial coverage.

The GitHub Actions workflow in `.github/workflows/ci.yml` runs on pull requests, pushes, and manual dispatch. Its **Quality checks** job installs locked dependencies, checks formatting, runs core tests, and builds the production bundle, in that order. A failure stops the remaining steps and fails the job. No deployment is configured.

### Require CI before production changes

The workflow alone does not block merges or direct pushes. After it is on the production branch (normally `main`) and has run, configure GitHub repository **Settings → Branches → Add classic branch protection rule**:

1. Target `main` (or the branch used for production).
2. Enable **Require a pull request before merging**. Review approvals are optional for this CI gate.
3. Enable **Require status checks to pass before merging**, select **Quality checks** from GitHub Actions, and enable **Require branches to be up to date before merging**.
4. Enable **Do not allow bypassing the above settings**, including administrators. Keep force pushes and branch deletion disabled.

This prevents changes from entering the protected production branch without passing CI. Branch protection availability depends on the repository's visibility and GitHub plan. Repository administration permission is required; these settings can also be applied through `gh api` after authenticating with `gh auth login`. Check for existing rules before changing them.

When deployment is added, deploy only the protected production branch after successful CI. Manual deployment paths and external hosting integrations need their own enforcement; this workflow does not restrict those paths.

## About the project

Attila’s Agenda is a team project for SSW555 at Stevens Institute of Technology. Practicing Agile and Scrum is the central goal: building in small increments, reviewing working features, collecting feedback, and improving how the team works together.

## Accounts and saved progress

When Supabase is configured, students sign in with an email link or Google. Tasks, task XP, focus points, purchases and equipped items are saved to their private account. The running timer remains on this device and resets on refresh. Without Supabase configuration, the app runs in local-only mode and progress resets on refresh.

To configure a deployment:

1. Create a Supabase project and apply `supabase/migrations/20261201000000_progress.sql` using the SQL editor or Supabase migration tooling.
2. In Supabase Auth URL configuration, set the Site URL to the deployed app origin and add the exact deployed origin and local development origin (for example `http://localhost:5173`) to the redirect allow list. Add each Vercel preview origin you intend to use.
3. Enable email and Google providers. Configure Google OAuth credentials in Supabase; in Google Cloud, register the Supabase callback shown in the provider settings (`https://<project-ref>.supabase.co/auth/v1/callback`) as an authorized redirect URI. Configure production SMTP for public email links; the default service is intended for limited testing. See [Supabase SMTP setup](https://supabase.com/docs/guides/auth/auth-smtp) and [redirect URL guidance](https://supabase.com/docs/guides/auth/redirect-urls).
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel for the appropriate environments (and in a local `.env.local` for development). Use the public publishable key only; never put a service role or secret key in frontend environment variables. Redeploy after changing Vercel variables.

No hosted Supabase project or Vercel deployment is configured by this repository. Account data from local-only mode is not uploaded automatically.
