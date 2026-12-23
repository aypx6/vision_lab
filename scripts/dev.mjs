import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const isWin = process.platform === 'win32';
const venvUvicorn = isWin
  ? path.resolve('.venv', 'Scripts', 'uvicorn.exe')
  : path.resolve('.venv', 'bin', 'uvicorn');

if (!fs.existsSync(venvUvicorn)) {
  console.error(
    `[api] Could not find uvicorn at ${venvUvicorn}.\n` +
      `      Create the virtualenv and install backend deps first:\n` +
      `      python3 -m venv .venv && .venv/bin/pip install -r backend/requirements.txt`,
  );
  process.exit(1);
}

const npmBin = isWin ? 'npm.cmd' : 'npm';

function prefixLines(label, color, stream, target) {
  let buffer = '';
  const tag = `\x1b[${color}m[${label}]\x1b[0m `;
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${tag}${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer) target.write(`${tag}${buffer}\n`);
  });
}

const api = spawn(
  venvUvicorn,
  ['backend.main:app', '--reload', '--host', '127.0.0.1', '--port', '8000'],
  { stdio: ['ignore', 'pipe', 'pipe'] },
);
const web = spawn(npmBin, ['run', 'dev'], { stdio: ['ignore', 'pipe', 'pipe'] });

prefixLines('api', '36', api.stdout, process.stdout);
prefixLines('api', '36', api.stderr, process.stderr);
prefixLines('web', '32', web.stdout, process.stdout);
prefixLines('web', '32', web.stderr, process.stderr);

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (!api.killed) api.kill('SIGTERM');
  if (!web.killed) web.kill('SIGTERM');
  setTimeout(() => process.exit(code), 150);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

api.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`[api] Exited with code ${code ?? 0}. Stopping frontend.`);
    shutdown(code ?? 0);
  }
});
web.on('exit', (code) => {
  if (!shuttingDown) {
    console.error(`[web] Exited with code ${code ?? 0}. Stopping backend.`);
    shutdown(code ?? 0);
  }
});
