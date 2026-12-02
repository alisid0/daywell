# Handover: account isolation test and launch tidy-up (2 December 2026)

```text
Session date: 2 December 2026
Branch and PR: chore/launch-tidy-up, from main 46eab3e. LOCAL ONLY: not pushed, no PR, not deployed. The owner asked
  for no push, merge or deploy until they say so, so this is not yet a GitHub handover.
What changed (no screen changes, no database migration):
  - tests/account-isolation.test.mjs: runs the production SQL for two people against SQLite built from the real
    migrations. Saved entries, the food basket, shopping and undo, timers and AI reports stay with their account. A
    source check fails when a query on entries, settings, food_spaces or food_operations doesn't name user_id.
  - Removed the unused live-voice chat code listed in the 22 and 23 October handovers: app/use-eleven-agent.ts,
    app/api/voice, lib/host-input.ts, lib/voice-tools.ts and app/welcome-flow.tsx, with their tests.
    @elevenlabs/client is no longer a dependency. scripts/smoke-local.mjs no longer calls /api/voice.
  - db/schema.ts now describes ai_reports, accounts, sign_in_codes and sessions (migrations 0005 and 0006).
    tests/schema.test.mjs compares the schema file with what the migrations create. drizzle/meta has a snapshot and
    journal entries for 0005 and 0006, so npm run db:generate reports no changes. The .sql files are untouched.
  - README: the status at the top, the ElevenLabs section, the allowances and the AI section match the app after
    live voice was removed.
Checks performed and their results:
  - On this machine, on the branch: npm run check passed (type check clean, 334 of 334 tests, build complete);
    npm run lint:changed against origin/main found no new lint errors; npm audit --omit=dev --audit-level=high
    passed (it reports one moderate advisory in next); npm run db:setup applied all six migrations to a fresh local
    database; npm run cloudflare:check passed as a dry run, with no login or deployment.
  - Local app at 127.0.0.1:5173, development sign-in, fresh database: first-visit welcome through to Today; typed
    "Add milk to my list", pressed Do this, and milk was saved; saving and removing an entry through /api/state;
    /eat, /calendar, /audio-library, /meditate, /sign-in, /welcome and /voice-setup open; /api/voice answers 404;
    no console errors from the app.
  - Each new test was also run against a deliberately broken copy (an account filter removed; a column and an index
    changed in db/schema.ts) and failed as it should.
What is not yet verified:
  - GitHub checks: nothing is pushed.
  - Two real accounts on the hosted public app. The new test covers the database code, not Cloudflare Access, email
    sign-in on the domain or a real phone.
  - Android and iPhone builds. No native files changed, but package.json did, which starts the Phone apps workflow.
Remaining work / next step:
  - Owner: say "push" to publish this branch and open the PR.
  - Still unused after this branch, left because removing them changes a screen or needs a decision: the live-agent
    steps on /voice-setup, Connect voice.cmd and scripts/connect-voice.ps1, config/daywell-agent.json (a test reads
    it), and the voice, voice-day and voice-all allowances in lib/request-guards.ts.
  - The next migration must be named by hand. drizzle-kit numbers from the journal, which now has six entries, and
    0004 stays reserved for account closures (PR #47).
  - The rest of the README (0.2 notes, first-time experience, design previews) describes older versions of the app.
Setup or migration steps needed on the other machine:
  - npm run install:ci after fetching, because the lockfile changed. No database migration.
Any work still local, and why:
  - All of it, by the owner's instruction. Branch chore/launch-tidy-up in C:\Users\ali10\daywell on the first machine.
```
