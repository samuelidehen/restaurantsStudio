// pnpm photos:generate [--only id,id] [--jobs 2] [--dry-run]
// (T045, ADR-029): the AI food-photo library. Each dish in site/src/lib/dishes.ts gets one photo per
// setting, plus the hero shots, made with Higgsfield (GPT Image) on the owner's account. Photos already
// in content/photos/ are kept, so a rerun only fills gaps. Provenance goes to content/photos/library.json.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import sharp from 'sharp';
import { DISHES, HEROES, SETTINGS, heroPrompt, photoPrompt } from '../site/src/lib/dishes.ts';

const run = promisify(execFile);
const DIR = 'content/photos';
const MODEL = 'gpt_image_2_6';
const { values } = parseArgs({
  options: {
    only: { type: 'string' },
    jobs: { type: 'string', default: '2' },
    'dry-run': { type: 'boolean', default: false },
  },
});

interface Job {
  id: string;
  prompt: string;
  alt: { fr: string; en: string };
  aspect: string;
  width: number;
  resolution: string;
}
const jobs: Job[] = [
  ...DISHES.flatMap((d) =>
    SETTINGS.map((setting, i) => ({
      id: `${d.id}-${String(i)}`,
      prompt: photoPrompt(d.subject, setting),
      alt: d.alt,
      aspect: '4:3',
      width: 1200,
      resolution: '1k',
    })),
  ),
  ...HEROES.map((scene, i) => ({
    id: `hero-${String(i)}`,
    prompt: heroPrompt(scene),
    alt: { fr: 'Pizza et plats de la maison', en: 'Pizza and house dishes' },
    aspect: '16:9',
    width: 2000,
    resolution: '2k',
  })),
];
const only = values.only?.split(',');
const todo = jobs.filter((j) =>
  only ? only.includes(j.id) : !existsSync(join(DIR, `${j.id}.webp`)),
);
console.log(
  `${String(todo.length)} photo(s) to make, ${String(jobs.length - todo.length)} already in ${DIR}/`,
);
if (values['dry-run'] || !todo.length) process.exit(0);

mkdirSync(DIR, { recursive: true });
const libFile = join(DIR, 'library.json');
type Entry = Omit<Job, 'width' | 'resolution' | 'aspect'> & {
  kind: 'ai';
  model: string;
  createdAt: string;
  file: string;
};
const library: Record<string, Entry> = existsSync(libFile)
  ? (JSON.parse(readFileSync(libFile, 'utf8')) as Record<string, Entry>)
  : {};

const findUrl = (o: unknown): string | undefined => {
  if (typeof o === 'string') return /^https:\/\/.+\.(webp|png|jpe?g)(\?|$)/.test(o) ? o : undefined;
  if (o && typeof o === 'object')
    for (const v of Object.values(o)) {
      const u = findUrl(v);
      if (u) return u;
    }
  return undefined;
};

async function make(job: Job): Promise<void> {
  const { stdout } = await run(
    'higgsfield',
    [
      'generate',
      'create',
      MODEL,
      '--prompt',
      job.prompt,
      '--quality',
      'medium',
      '--resolution',
      job.resolution,
      '--aspect_ratio',
      job.aspect,
      '--output_format',
      'webp',
      '--wait',
      '--wait-timeout',
      '15m',
      '--json',
    ],
    { maxBuffer: 1 << 24 },
  );
  const url = findUrl(JSON.parse(stdout));
  if (!url) throw new Error('no image in the result');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${String(res.status)}`);
  const file = `${job.id}.webp`;
  await sharp(Buffer.from(await res.arrayBuffer()))
    .resize({ width: job.width, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(join(DIR, file));
  library[job.id] = {
    id: job.id,
    prompt: job.prompt,
    alt: job.alt,
    kind: 'ai',
    model: MODEL,
    createdAt: new Date().toISOString().slice(0, 10),
    file,
  };
}

// The API refuses bursts of parallel jobs: back off and try again.
async function withRetries(fn: () => Promise<void>, tries = 4): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await fn();
      return;
    } catch (e) {
      if (attempt >= tries) throw e;
      await new Promise((r) => setTimeout(r, 15_000 * attempt));
    }
  }
}

let next = 0,
  failed = 0;
await Promise.all(
  Array.from({ length: Number(values.jobs) }, async () => {
    for (let job = todo[next++]; job; job = todo[next++]) {
      try {
        await withRetries(() => make(job));
        console.log(`✓ ${job.id}`);
      } catch (e) {
        failed++;
        const err = e as Error & { stderr?: string };
        const why = err.stderr?.trim() || err.message;
        console.error(`✗ ${job.id}: ${why.split('\n').slice(-2).join(' ')}`);
      }
      const sorted = Object.fromEntries(
        Object.entries(library).sort(([a], [b]) => a.localeCompare(b)),
      );
      writeFileSync(libFile, `${JSON.stringify(sorted, null, 2)}\n`);
    }
  }),
);
console.log(`${String(todo.length - failed)} made, ${String(failed)} failed`);
if (failed) process.exitCode = 1;
