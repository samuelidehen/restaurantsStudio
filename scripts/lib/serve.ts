// Starts scripts/serve-dist.ts on a port and resolves once it answers, for scripts that drive a
// browser against built demos.
import { spawn } from 'node:child_process';

export async function serveDist(
  dir: string,
  port: number,
): Promise<{ origin: string; stop: () => void }> {
  const server = spawn(
    'pnpm',
    ['exec', 'tsx', 'scripts/serve-dist.ts', '--port', String(port), '--dir', dir],
    { stdio: 'ignore' },
  );
  const origin = `http://localhost:${String(port)}`;
  for (let i = 0; ; i++) {
    try {
      await fetch(origin, { method: 'HEAD' });
      break;
    } catch (err) {
      if (i > 100) {
        server.kill();
        throw err;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  return { origin, stop: () => server.kill() };
}
