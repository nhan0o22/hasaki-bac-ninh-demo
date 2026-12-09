import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const defaultDb = process.env.HBN_DB || 'data/hasaki-bac-ninh.sqlite';
const [mode, input, output] = process.argv.slice(2);
const stamp = new Date().toISOString().replace(/[:.]/g, '-');

function assertDatabase(db) {
  const integrity = db.prepare('PRAGMA quick_check').all();
  if (integrity.length !== 1 || integrity[0].quick_check !== 'ok')
    throw new Error('CSDL không qua kiểm tra SQLite.');
  if (!db.prepare("SELECT 1 FROM metadata WHERE key = 'seed-v1'").get())
    throw new Error('Tệp không phải CSDL Hasaki Bắc Ninh.');
}

try {
  if (!['backup', 'restore', 'portable'].includes(mode))
    throw new Error('Thiếu chế độ sao lưu hoặc khôi phục.');
  if ((mode === 'portable' && !output) || (mode === 'restore' && (!input || !output)))
    throw new Error('Cần chỉ định đường dẫn CSDL nguồn và đích.');
  const source = resolve(mode === 'backup' ? defaultDb : input);
  const target = resolve(mode === 'backup' ? input || `data/backup-${stamp}.sqlite` : output);
  if (!existsSync(source)) throw new Error(`Không tìm thấy CSDL nguồn: ${source}`);
  if ([target, `${target}-wal`, `${target}-shm`, `${target}-journal`].some(existsSync))
    throw new Error('CSDL đích đã tồn tại. Hãy chọn đường dẫn mới.');
  mkdirSync(dirname(target), { recursive: true });
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    assertDatabase(db);
    db.prepare('VACUUM INTO ?').run(target);
  } finally {
    db.close();
  }
  const copy = new DatabaseSync(target, { readOnly: mode !== 'portable' });
  try {
    assertDatabase(copy);
    if (mode === 'portable') copy.exec('DELETE FROM sessions; PRAGMA journal_mode = DELETE;');
  } finally {
    copy.close();
  }
  console.log(`CSDL đã được kiểm tra và lưu tại ${target}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
