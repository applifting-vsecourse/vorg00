import { execFileSync } from 'node:child_process';

const base = process.argv[2];
if (!base || !/^[a-f0-9]{40}$/i.test(base)) {
  throw new Error(
    'Usage: node scripts/check-test-changes.mjs <base-commit-sha>',
  );
}

// No rename detection: moving a test out of the protected paths must not hide deletions.
// NUL-delimited paths also handle spaces, tabs, and newlines in filenames.
const diff = execFileSync(
  'git',
  ['diff', '--numstat', '--no-renames', '-z', `${base}...HEAD`],
  { encoding: 'utf8' },
);
const failures = [];
for (const entry of diff.split('\0').filter(Boolean)) {
  const match = /^(\d+|-)\t(\d+|-)\t([\s\S]+)$/.exec(entry);
  if (!match)
    throw new Error(`Unexpected git numstat entry: ${JSON.stringify(entry)}`);
  const [, , removed, path] = match;
  const isTest =
    /\.(spec\.ts|int-spec\.ts|test\.tsx)$/.test(path) ||
    path.startsWith('apps/frontend/e2e/');
  if (isTest && removed !== '0') failures.push({ path, removed });
}
if (failures.length) {
  console.error(
    'Test files with removed or rewritten lines (only additions are allowed):',
  );
  for (const { path, removed } of failures)
    console.error(`  ${JSON.stringify(path)}: ${removed} removed lines`);
  process.exitCode = 1;
} else {
  console.log('PASS: test changes contain only added lines.');
}
