// Neon Harbor Kart GP — make.fun entry program (Node 22, standard library only).
//
// The game itself is one self-contained page, game/index.html: a top-down
// 8-kart racer on a canvas, no assets and no network. This program is the
// delivery step. It sanity-checks the bundle that sits next to it (entry
// page present, screenshots complete and well-formed, tree within the
// scorer's caps), copies game/ and screenshots/ into the output folder,
// asks the vendored make.fun library to build dossier.json there, and
// prints a short summary of what was handed in.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// In the grader's container the output folder defaults to /output.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const bundleRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps the scorer enforces (reference/gate.json in the kit). Passing them to
// buildDossier makes it refuse anything the scorer would refuse, instead of
// writing a dossier that fails later.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const kib = (bytes: number): string => `${(bytes / 1024).toFixed(1)} KiB`;

interface TreeStats {
  files: number;
  bytes: number;
}

// Walk a directory recursively, counting plain files and their total size.
function measureTree(dir: string): TreeStats {
  const stats: TreeStats = { files: 0, bytes: 0 };
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = measureTree(full);
      stats.files += nested.files;
      stats.bytes += nested.bytes;
    } else if (entry.isFile()) {
      stats.files += 1;
      stats.bytes += statSync(full).size;
    }
  }
  return stats;
}

// True when the first bytes look like a JPEG or a PNG image.
function looksLikeImage(path: string): boolean {
  const head = readFileSync(path).subarray(0, 8);
  const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const png =
    head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  return jpeg || png;
}

interface Preflight {
  problems: string[];
  warnings: string[];
  pageTitle: string;
  pageBytes: number;
  shots: { name: string; bytes: number }[];
  gameTree: TreeStats;
}

// Check the bundle before copying anything, so a broken entry fails here
// with a readable reason instead of deep inside the dossier builder.
function preflight(): Preflight {
  const problems: string[] = [];
  const warnings: string[] = [];

  const pagePath = join(bundleRoot, 'game', 'index.html');
  let pageBytes = 0;
  let pageTitle = '';
  if (!existsSync(pagePath)) {
    problems.push('game/index.html is missing — the browser has nothing to open');
  } else {
    const page = readFileSync(pagePath, 'utf8');
    pageBytes = Buffer.byteLength(page);
    if (pageBytes === 0) problems.push('game/index.html is empty');
    pageTitle = page.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ?? '';
    if (pageTitle === '') warnings.push('game/index.html has no <title>');
    // The race must run offline: flag anything that would fetch over HTTP.
    const remoteRefs = page.match(/(?:src|href)\s*=\s*["']https?:\/\/[^"']+/gi) ?? [];
    for (const ref of remoteRefs) warnings.push(`possible network reference: ${ref}`);
    if (!/<canvas[\s>]/i.test(page)) warnings.push('no <canvas> tag found in game/index.html');
  }

  const shotsDir = join(bundleRoot, 'screenshots');
  const shots: { name: string; bytes: number }[] = [];
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const names = readdirSync(shotsDir)
      .filter((name) => !name.startsWith('.'))
      .sort();
    for (const name of names) {
      const full = join(shotsDir, name);
      if (!statSync(full).isFile()) continue;
      const bytes = statSync(full).size;
      shots.push({ name, bytes });
      if (bytes > (scorerCaps.screenshots?.max_bytes ?? Infinity)) {
        problems.push(`screenshots/${name} is ${kib(bytes)}, over the per-image cap`);
      }
      if (!looksLikeImage(full)) {
        problems.push(`screenshots/${name} is neither JPEG nor PNG by its header bytes`);
      }
    }
    if (shots.length < 3) problems.push(`only ${shots.length} screenshot(s); the brief wants 3 or 4`);
    if (shots.length > 4) problems.push(`${shots.length} screenshots; the cap is 4`);
  }

  const gameTree = existsSync(join(bundleRoot, 'game'))
    ? measureTree(join(bundleRoot, 'game'))
    : { files: 0, bytes: 0 };
  if (gameTree.files > (scorerCaps.game_max_files ?? Infinity)) {
    problems.push(`game/ holds ${gameTree.files} files, over the cap`);
  }
  if (gameTree.bytes > (scorerCaps.game_max_bytes ?? Infinity)) {
    problems.push(`game/ totals ${kib(gameTree.bytes)}, over the size cap`);
  }

  return { problems, warnings, pageTitle, pageBytes, shots, gameTree };
}

function main(): void {
  const check = preflight();
  for (const warning of check.warnings) console.warn(`warning: ${warning}`);
  if (check.problems.length > 0) {
    console.error('Neon Harbor Kart GP: bundle is not ready to hand in:');
    for (const problem of check.problems) console.error(`  - ${problem}`);
    process.exitCode = 1;
    return;
  }

  mkdirSync(outputDir, { recursive: true });
  cpSync(join(bundleRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  cpSync(join(bundleRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

  let dossier: ReturnType<typeof buildDossier>;
  try {
    dossier = buildDossier(outputDir, scorerCaps);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Neon Harbor Kart GP: dossier refused — ${err.message}`);
      console.error('Preflight found no problem, so compare against the kit caps in reference/gate.json.');
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  console.log('Neon Harbor Kart GP — entry handed in');
  console.log(`  output folder : ${outputDir}`);
  console.log(`  game/index.html: ${kib(check.pageBytes)} (single file, offline)`);
  if (check.pageTitle !== '') console.log(`  page title     : ${check.pageTitle}`);
  console.log(`  game/ tree     : ${check.gameTree.files} file(s), ${kib(check.gameTree.bytes)}`);
  for (const shot of check.shots) {
    console.log(`  screenshot     : ${shot.name} (${kib(shot.bytes)})`);
  }
  console.log(`  dossier.json   : ${kib(Buffer.byteLength(dossier))}`);
}

main();
