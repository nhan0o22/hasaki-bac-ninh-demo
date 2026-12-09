import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const [major, minor, patch] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && (minor < 13 || (minor === 13 && patch < 1)))) {
  console.error('Cần Node.js 22.13.1 trở lên.');
  process.exit(1);
}
const port = Number(process.env.HBN_PORT ?? 4175);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  console.error('HBN_PORT phải là cổng từ 1024 đến 65535.');
  process.exit(1);
}
const portable = existsSync('runtime/node.exe');
function runNpm(args) {
  const result = spawnSync('npm.cmd', args, { shell: true, stdio: 'inherit', windowsHide: true });
  if (result.status !== 0) throw new Error(`npm ${args.join(' ')} thất bại.`);
}
try {
  if (!existsSync('node_modules/tsx/package.json') || !existsSync('node_modules/express/package.json')) {
    if (portable) throw new Error('Gói thiếu thư mục node_modules. Giải nén lại toàn bộ ZIP.');
    runNpm(['ci']);
  }
  if (!existsSync('dist/index.html')) {
    if (portable) throw new Error('Gói thiếu bản build. Giải nén lại toàn bộ ZIP.');
    runNpm(['run', 'build']);
  }
  mkdirSync('data', { recursive: true });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const url = `http://127.0.0.1:${port}/`;
const child = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], {
  cwd: root,
  env: { ...process.env, HBN_PORT: String(port) },
  stdio: ['inherit', 'pipe', 'inherit'],
  windowsHide: true,
});
const output = createInterface({ input: child.stdout });
let opened = false;
output.on('line', (line) => {
  console.log(line);
  if (!opened && line === `Hasaki Bắc Ninh demo: ${url}`) {
    opened = true;
    if (!process.argv.includes('--no-browser')) {
      const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      browser.on('error', () => console.log(`Mở bằng trình duyệt: ${url}`));
      browser.unref();
    }
  }
});
child.on('error', (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on('close', (code, signal) => {
  process.exitCode = code ?? (signal && signal !== 'SIGINT' ? 1 : 0);
});
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => {
    if (child.exitCode === null) child.kill();
  });
