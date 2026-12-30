// Publishes dist/ to the gh-pages branch, which GitHub Pages serves. Run: npm run deploy
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const index = resolve(root, 'node_modules/.deploy-index');
const git = (...args) => execFileSync('git', args, {
  cwd: root, encoding: 'utf8', env: { ...process.env, GIT_INDEX_FILE: index }, stdio: ['ignore', 'pipe', 'inherit'],
}).trim();

rmSync(index, { force: true });
git('--work-tree=dist', 'add', '-A', '-f', '.');
const tree = git('write-tree');
rmSync(index, { force: true });

const remote = git('ls-remote', 'origin', 'refs/heads/gh-pages').split(/\s/)[0];
if (remote) git('fetch', '-q', 'origin', 'gh-pages');
const source = git('rev-parse', '--short', 'HEAD');
const commit = git('commit-tree', tree, ...(remote ? ['-p', remote] : []), '-m', `Deploy ${source}`);
git('push', '-q', 'origin', `${commit}:refs/heads/gh-pages`);
console.log(`Published ${source} to gh-pages`);
