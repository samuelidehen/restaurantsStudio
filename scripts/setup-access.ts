// pnpm demos:access (T061, ADR-014/026): creates or updates the Cloudflare Access application that
// puts the private gallery behind a login. Covers the main address and every per-deployment
// preview address (<hash>.haven-demos.pages.dev), which would otherwise bypass it. Only the emails
// in ACCESS_EMAILS get in. Idempotent: run it again after changing the emails.
try {
  process.loadEnvFile('.env');
} catch {
  // CI passes the variables directly.
}
const env = (key: string): string => {
  const v = process.env[key];
  if (!v) {
    console.error(`${key} is not set (see .env.example and docs/deploy.md).`);
    process.exit(1);
  }
  return v;
};
const host = new URL(process.env['DEMO_ORIGIN'] ?? 'https://haven-demos.pages.dev').host;
const emails = env('ACCESS_EMAILS')
  .split(',')
  .map((e) => e.trim())
  .filter(Boolean);
const API = `https://api.cloudflare.com/client/v4/accounts/${env('CLOUDFLARE_ACCOUNT_ID')}/access/apps`;
const NAME = 'Haven Studios demo gallery';

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${env('CLOUDFLARE_API_TOKEN')}`,
      'Content-Type': 'application/json',
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const json = (await res.json()) as { success: boolean; errors: unknown[]; result: T };
  if (!json.success) throw new Error(`${method} ${url}: ${JSON.stringify(json.errors)}`);
  return json.result;
}

const app = {
  name: NAME,
  type: 'self_hosted',
  domain: `${host}/gallery`,
  destinations: [
    { type: 'public', uri: `${host}/gallery` },
    { type: 'public', uri: `*.${host}/gallery` },
  ],
  session_duration: '720h',
  app_launcher_visible: false,
  policies: [
    {
      name: 'Owner only',
      decision: 'allow',
      include: emails.map((email) => ({ email: { email } })),
    },
  ],
};

const existing = (await call<{ id: string; name: string }[]>('GET', API)).find(
  (a) => a.name === NAME,
);
const saved = existing
  ? await call<{ id: string }>('PUT', `${API}/${existing.id}`, app)
  : await call<{ id: string }>('POST', API, app);
console.log(
  `✓ Access ${existing ? 'updated' : 'created'}: ${host}/gallery* and *.${host}/gallery* → ${String(emails.length)} email(s) (${saved.id})`,
);
