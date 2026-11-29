# HTTP integration and browser tests

Run Docker Postgres first with `pnpm backend docker:up:wait`.

- `pnpm backend test:int` creates `quacker_test` if necessary, applies Prisma migrations, generates the client, and runs `src/**/*.int-spec.ts` serially with Node's test runner and Supertest. Unit tests remain in Jest. The HTTP tests use the same Nest bootstrap as the server, real BetterAuth sign-up/sign-in cookies, and a real database. Application tables are truncated between tests and after the suite; migration history is preserved.
- `pnpm frontend exec playwright install chromium` installs the browser once.
- `pnpm frontend test:e2e` runs `e2e/` against a test backend on port 4051 and frontend on 3051. Playwright starts and stops those servers, applies migrations, and reuses existing test servers locally. The example creates a unique account and quack and opens the authenticated feed. Run integration and browser suites separately because they share the test database.

Both suites default to `postgresql://quacker:quacker@localhost:5433/quacker_test`, using the existing Docker Postgres instance. To change host or credentials, set `TEST_DATABASE_URL`. Only the database name `quacker_test` is accepted; query parameters are rejected. The integration runner never reads the development `DATABASE_URL`. Database preparation requires permission to create `quacker_test` if it does not already exist. CI supplies a fresh Postgres service per job.

The integration command also runs the existing `*.integration.spec.ts` Jest
database tests before the HTTP suites. Playwright seeds the test database so the
existing week-5 login and moderation tests keep their fixture accounts. The
isolated likes completion worktree was validated with the same database name on
port 5434 (`quacker-likes-finish-test`), preserving the original Docker database.

`test-changes` compares the PR head to the merge base with the base commit using `git diff --numstat`. It rejects removed or rewritten lines in `*.spec.ts`, `*.int-spec.ts`, `*.test.tsx`, and everything under `apps/frontend/e2e/`. Added lines pass. Renames are treated as deletion plus addition, so moving a test cannot bypass the check.

The three new CI jobs run on pull requests independently of `verify`. Keep `test-changes` **out of required status checks** in GitHub branch protection and repository rulesets. YAML cannot mark a check optional in those settings. A failure deliberately remains red (no `continue-on-error`); the deployment workflow has no dependency on it.
