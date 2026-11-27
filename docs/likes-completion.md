# Likes completion handoff

Work is isolated on `codex/likes-finish`, reconciled with main at `a2f4aae`.
The original workspace and its uncommitted Neon implementation are preserved.
Nothing from this completion branch has been pushed.

## Test-first history

- `b8ea110`: original `test: likes (red)` commit.
- `33a5ea7`: merge current main into the test baseline.
- `6a1096f`: CI-ready red baseline with integration and browser infrastructure.
  Local runs fail on the original nine unit and seventeen API assertions,
  rather than setup or compilation errors.
- The subsequent implementation retains the three original likes test files
  byte-for-byte in Git. Additional lifecycle tests cover approved cases I10–I12.

The green implementation is `21027dd`. Demonstration commit `820bf21` rewrites
one existing unit-test title: all four tests still pass, but the changed-test
checker exits 1 and names the file. That demonstration is reverted in the next
commit; comparing the restored tree to `21027dd` passes the checker. Six checker
self-tests also pass (additions, rewrite, deletion, rename, non-test changes,
and base-only changes). The real PR comparison still flags the justified login
helper port correction below.

`pnpm check-all` passes. Database integration passes 29 tests (seven existing Jest
cases and 22 HTTP cases); Playwright passes all 13 tests. The original likes tests
are unchanged. See [coverage](likes-test-coverage.md) for the case mapping.

The red baseline is available for a separate push and CI run before publishing
the implementation. Local red logs are evidence of local execution only; no
remote red or green CI result is claimed.

## Explanation to include in the PR

The existing `apps/frontend/e2e/signIn.ts` helper changes its API port from 4050
to 4051 to match the isolated test backend. This is a setup correction after
reconciling main, with no assertion removed or weakened. The advisory
`test-changes` check correctly flags that rewritten line. All original likes
assertions remain unchanged. Main's `verify` job is preserved; the three requested
PR jobs run independently beside it.

The implementation also preserves main's replies, polls and deleted placeholders.
Likes use a composite database key and calculated counts. Deletion clears likes
transactionally, including account cleanup. Optional feed parameters are omitted
at their defaults, preserving the existing `/api/quacks` request contract.

## Remaining remote steps

These await permission to push; the earlier instruction was “do not push yet”.

1. Publish the red baseline and retain its failed CI run, then publish the green
   implementation and retain passing verify, integration and browser runs.
2. Include the helper-change explanation above in the PR. Demonstrate the
   advisory changed-test failure and keep it out of required status checks in
   repository branch protection/rulesets (YAML alone cannot configure this).
3. Review and merge, verify deployment and its live URL.
4. Submit the PR link and live deployment URL to Teams as required by the
   [week-10 assignment](https://cviceni.vsepractical.applifting.dev/10-testing).

Posting to Teams also needs explicit authorization. No merge, deployment,
repository protection change, or message has been performed here.
