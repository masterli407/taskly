import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export function filePath() {
  return process.env.TASKLY_FILE || path.join(os.homedir(), '.taskly.json');
}
export function load() {
  const file = filePath();
  if (!fs.existsSync(file)) return [];
  try {
    const raw = fs.readFileSync(file, 'utf8').trim();
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error instanceof SyntaxError) return [];
    throw error;
  }
}
export function save(tasks) {
  const file = filePath();
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(tasks, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(temp, file);
}
export function nextId(tasks) {
  return tasks.reduce((max, task) => Math.max(max, Number(task.id) || 0), 0) + 1;
}
