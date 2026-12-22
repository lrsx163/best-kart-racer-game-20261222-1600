// Hand-in program: copy game/ + screenshots/ to /output and write dossier.json.
import { cpSync, mkdirSync, writeFileSync, chmodSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name: string): void {
  cpSync(join(repoRoot, name), join(outDir, name), { recursive: true });
}

// The grader collects /output as another user: files 0644, folders 0755.
// Never chmod the /output root itself (EPERM as uid 65534) — children only.
function makeReadable(dir: string): void {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    try {
      if (statSync(path).isDirectory()) { chmodSync(path, 0o755); makeReadable(path); }
      else chmodSync(path, 0o644);
    } catch { /* best effort per file */ }
  }
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  try { chmodSync(dossierPath, 0o644); } catch { /* best effort */ }
  makeReadable(join(outDir, 'game'));
  makeReadable(join(outDir, 'screenshots'));
  console.log(`dossier.json ${dossier.length} bytes`);
}

main();
