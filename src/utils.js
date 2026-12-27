// Dates are stored as YYYY-MM-DD strings.
export function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new TypeError('Date must use YYYY-MM-DD');
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new TypeError('Date is not valid');
  }
  return date;
}
export function isOverdue(task, now = new Date()) {
  if (!task.due || task.done) return false;
  const due = parseDate(task.due);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return due < today;
}
export function parsePriority(value) {
  const priority = Number(value);
  if (!Number.isInteger(priority) || priority < 1 || priority > 5) {
    throw new TypeError('Priority must be an integer from 1 to 5');
  }
  return priority;
}
export function truncate(value, max) {
  const str = String(value ?? '');
  if (!Number.isInteger(max) || max < 0) throw new RangeError('Maximum length must be a non-negative integer');
  if (str.length <= max) return str;
  if (max <= 3) return '.'.repeat(max);
  return str.slice(0, max - 3) + '...';
}
export function formatTask(task) {
  const box = task.done ? '[x]' : '[ ]';
  const priority = Math.max(0, Math.min(5, Number(task.priority) || 0));
  const title = truncate(task.title || '(untitled)', 20);
  const tags = Array.isArray(task.tags) && task.tags.length ? ` #${task.tags.join(' #')}` : '';
  return `${task.id}. ${box} ${title} ${'!'.repeat(priority)}` + (task.due ? ` (due ${task.due})` : '') + tags;
}
export function sortTasks(tasks, by = 'priority') {
  const copy = [...tasks];
  if (by === 'priority') return copy.sort((a, b) => (Number(b.priority)||0) - (Number(a.priority)||0));
  if (by === 'due') return copy.sort((a,b) => !a.due ? (!b.due ? 0 : 1) : !b.due ? -1 : a.due.localeCompare(b.due));
  if (by === 'created') return copy.sort((a,b) => new Date(b.createdAt||0) - new Date(a.createdAt||0));
  if (by === 'title') return copy.sort((a,b) => String(a.title).localeCompare(String(b.title)));
  return copy;
}
export function pluralize(n, word) { return `${n} ${word}${n === 1 ? '' : 's'}`; }
