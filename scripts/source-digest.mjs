import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const normalize = value => value.replace(/\r\n/g, '\n');
/** Everything the published runtime is built from, as the source manifest describes it. */
export const runtimeRoots = ['src', 'index.html', 'vite.config.ts', 'package-lock.json'];

export function runtimeDigest() {
  const files = runtimeRoots.slice(1);
  const walk = directory => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) walk(path); else if (entry.isFile()) files.push(relative(root, path).replaceAll('\\', '/'));
    }
  };
  walk(join(root, 'src'));
  const digest = createHash('sha256');
  for (const path of files.sort()) digest.update(path + '\0').update(normalize(readFileSync(join(root, path), 'utf8'))).update('\0');
  return digest.digest('hex');
}
