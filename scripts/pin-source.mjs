// Points the distribution at the commit it is built from. Run it after
// committing a runtime change, then commit the two files it updates.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, runtimeDigest, runtimeRoots } from './source-digest.mjs';

const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const manifestPath = join(root, 'public/source/manifest.json'), noticePath = join(root, 'public/SOURCE_CODE.md');
if (git('status', '--porcelain', '--', ...runtimeRoots)) {
  console.error('Commit the runtime changes first; the pin must name a commit that contains them.');
  process.exit(1);
}
const manifestText = readFileSync(manifestPath, 'utf8'), notice = readFileSync(noticePath, 'utf8');
const { commit: previous, runtimeSha256: previousDigest } = JSON.parse(manifestText).applicationSource;
const digest = runtimeDigest();
if (digest === previousDigest) {
  console.log(`Runtime sources still match ${previous}.`);
  process.exit(0);
}
if (!notice.includes(previous)) throw new Error('SOURCE_CODE.md does not name the pinned commit.');
const commit = git('rev-parse', 'HEAD');
writeFileSync(manifestPath, manifestText.replace(previous, commit).replace(previousDigest, digest));
writeFileSync(noticePath, notice.replaceAll(previous, commit));
console.log(`Pinned runtime sources to ${commit}. Review the revision note in public/SOURCE_CODE.md, then commit both files.`);
