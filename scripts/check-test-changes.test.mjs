import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const script = fileURLToPath(
  new URL('./check-test-changes.mjs', import.meta.url),
);
const paths = [
  'backend/a.spec.ts',
  'backend/a.int-spec.ts',
  'frontend/a.test.tsx',
  'apps/frontend/e2e/feed.spec.ts',
];

for (const scenario of [
  'additions',
  'rewrite',
  'deletion',
  'rename',
  'non-test rewrite',
  'base-only rewrite',
]) {
  test(scenario, () => {
    const repo = mkdtempSync(join(tmpdir(), 'quacker-test-changes-'));
    const git = (...args) =>
      execFileSync('git', args, {
        cwd: repo,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }).trim();
    const write = (path, text) => {
      mkdirSync(dirname(join(repo, path)), { recursive: true });
      writeFileSync(join(repo, path), text);
    };
    try {
      git('init');
      git('config', 'user.email', 'test@example.com');
      git('config', 'user.name', 'Test');
      git('config', 'core.autocrlf', 'false');
      for (const path of paths) write(path, 'original assertion\n');
      write('source.ts', 'original code\n');
      git('add', '.');
      git('-c', 'core.hooksPath=', 'commit', '-m', 'base');
      let base = git('rev-parse', 'HEAD');
      if (scenario === 'base-only rewrite') {
        write(paths[0], 'base branch assertion\n');
        git('add', '.');
        git('-c', 'core.hooksPath=', 'commit', '-m', 'base advances');
        const advancedBase = git('rev-parse', 'HEAD');
        git('checkout', '--detach', base);
        base = advancedBase;
      } else if (scenario === 'additions') {
        for (const path of paths)
          write(path, 'original assertion\nnew assertion\n');
        write('new test.spec.ts', 'new test\n');
      } else if (scenario === 'rewrite') {
        for (const path of paths) write(path, 'rewritten assertion\n');
      } else if (scenario === 'deletion') {
        for (const path of paths) rmSync(join(repo, path));
      } else if (scenario === 'rename') {
        git('mv', paths[0], 'source-renamed.ts');
      } else {
        write('source.ts', 'rewritten code\n');
      }
      git('add', '.');
      git(
        '-c',
        'core.hooksPath=',
        'commit',
        '--allow-empty',
        '-m',
        'PR change',
      );
      const result = spawnSync(process.execPath, [script, base], {
        cwd: repo,
        encoding: 'utf8',
      });
      const fails = ['rewrite', 'deletion', 'rename'].includes(scenario);
      assert.equal(result.status, fails ? 1 : 0, result.stdout + result.stderr);
      if (fails) assert.ok(result.stderr.includes(paths[0]));
    } finally {
      // repo is a fresh mkdtemp directory, never the working repository.
      rmSync(repo, { recursive: true, force: true });
    }
  });
}
