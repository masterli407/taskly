import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDate, isOverdue, truncate, sortTasks, pluralize, formatTask } from '../src/utils.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(ROOT, 'src', 'cli.js');

function sandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'taskly-'));
  const file = path.join(dir, 'tasks.json');
  const env = { ...process.env, HOME: dir, USERPROFILE: dir, TASKLY_FILE: file };
  const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { env, encoding: 'utf8' });
  return { run, file, dir };
}

const ids = (out) => [...out.matchAll(/^(\d+)\./gm)].map((m) => Number(m[1]));

// ---------- utils ----------

test('parseDate: months are not shifted', () => {
  const d = parseDate('2026-03-15');
  assert.equal(d.getMonth(), 2);
  assert.equal(d.getDate(), 15);
});

test('isOverdue: yesterday yes, today no, tomorrow no, no due no', () => {
  const now = new Date(2026, 5, 15, 12, 0);
  assert.equal(isOverdue({ due: '2026-06-14' }, now), true);
  assert.equal(isOverdue({ due: '2026-06-15' }, now), false);
  assert.equal(isOverdue({ due: '2026-06-16' }, now), false);
  assert.equal(isOverdue({}, now), false);
});

test('isOverdue: finished tasks are never overdue', () => {
  const now = new Date(2026, 5, 15, 12, 0);
  assert.equal(isOverdue({ due: '2026-01-01', done: true }, now), false);
});

test('truncate: short strings untouched, long ones fit in n chars', () => {
  assert.equal(truncate('hello', 5), 'hello');
  assert.equal(truncate('hello world', 8), 'hello...');
  assert.ok(truncate('x'.repeat(50), 20).length <= 20);
});

test('sortTasks: highest priority first, input not mutated', () => {
  const input = [{ priority: 1 }, { priority: 3 }, { priority: 2 }];
  const out = sortTasks(input, 'priority');
  assert.deepEqual(out.map((t) => t.priority), [3, 2, 1]);
  assert.deepEqual(input.map((t) => t.priority), [1, 3, 2]);
});

test('sortTasks: by due date, tasks with no due date go last', () => {
  const input = [{ id: 1 }, { id: 2, due: '2026-02-01' }, { id: 3, due: '2026-01-01' }];
  assert.deepEqual(sortTasks(input, 'due').map((t) => t.id), [3, 2, 1]);
});

test('pluralize', () => {
  assert.equal(pluralize(0, 'task'), '0 tasks');
  assert.equal(pluralize(1, 'task'), '1 task');
  assert.equal(pluralize(2, 'task'), '2 tasks');
});

test('formatTask: priority shown as bangs and never throws', () => {
  assert.match(formatTask({ id: 1, title: 'a', done: false, priority: 3 }), /!!!/);
  assert.doesNotThrow(() => formatTask({ id: 1, title: 'a', done: false, priority: -1 }));
  assert.doesNotThrow(() => formatTask({ id: 1, title: 'a', done: false }));
});

// ---------- cli ----------

test('storage: honours TASKLY_FILE', () => {
  const s = sandbox();
  s.run('add', 'hello');
  assert.ok(fs.existsSync(s.file), 'expected tasks to be written to TASKLY_FILE');
});

test('storage: corrupt or empty file does not crash', () => {
  const s = sandbox();
  fs.writeFileSync(s.file, '');
  fs.writeFileSync(path.join(s.dir, '.taskly.json'), '{not json');
  const r = s.run('list');
  assert.equal(r.status, 0);
  assert.doesNotMatch(r.stderr, /SyntaxError/);
});

test('add: multi-word title without quotes', () => {
  const s = sandbox();
  s.run('add', 'buy', 'milk');
  assert.match(s.run('list').stdout, /buy milk/);
});

test('add: empty title is rejected', () => {
  const s = sandbox();
  const r = s.run('add');
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(s.run('list').stdout, /undefined/);
});

test('add: bad --due and bad --priority are rejected', () => {
  const s = sandbox();
  assert.notEqual(s.run('add', 'a', '--due', 'tomorrow').status, 0);
  assert.notEqual(s.run('add', 'b', '--priority', 'abc').status, 0);
  assert.notEqual(s.run('add', 'c', '--due').status, 0);
});

test('ids stay unique after a removal', () => {
  const s = sandbox();
  for (const t of ['a', 'b', 'c']) s.run('add', t);
  s.run('rm', '2');
  s.run('add', 'd');
  const found = ids(s.run('list').stdout);
  assert.equal(new Set(found).size, found.length);
});

test('list: --pending shows only pending, --done only done', () => {
  const s = sandbox();
  s.run('add', 'one');
  s.run('add', 'two');
  s.run('done', '1');
  const pending = s.run('list', '--pending').stdout;
  assert.match(pending, /two/);
  assert.doesNotMatch(pending, /one/);
  const doneOut = s.run('list', '--done').stdout;
  assert.match(doneOut, /one/);
  assert.doesNotMatch(doneOut, /two/);
});

test('list: sorts by priority by default, even with other flags', () => {
  const s = sandbox();
  s.run('add', 'low', '--priority', '1');
  s.run('add', 'high', '--priority', '5');
  const lines = s.run('list', '--pending').stdout.trim().split('\n');
  assert.match(lines[0], /high/);
});

test('list: says something when there are no tasks', () => {
  const s = sandbox();
  assert.match(s.run('list').stdout, /no tasks/i);
});

test('list: long titles are shortened', () => {
  const s = sandbox();
  s.run('add', 'x'.repeat(60));
  assert.doesNotMatch(s.run('list').stdout, /x{30}/);
});

test('done: marks the task by numeric id', () => {
  const s = sandbox();
  s.run('add', 'thing');
  s.run('done', '1');
  assert.match(s.run('list').stdout, /\[x\]/);
});

test('done: unknown id fails with non-zero exit and a message on stderr', () => {
  const s = sandbox();
  const r = s.run('done', '99');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /not found/i);
});

test('rm: unknown id deletes nothing', () => {
  const s = sandbox();
  s.run('add', 'keep me');
  const r = s.run('rm', '42');
  assert.notEqual(r.status, 0);
  assert.match(s.run('list').stdout, /keep me/);
});

test('rm: removes the right task', () => {
  const s = sandbox();
  for (const t of ['a', 'b', 'c']) s.run('add', t);
  s.run('rm', '1');
  const out = s.run('list').stdout;
  assert.doesNotMatch(out, /\ba\b/);
  assert.match(out, /\bb\b/);
  assert.match(out, /\bc\b/);
});

test('edit: change is saved', () => {
  const s = sandbox();
  s.run('add', 'old');
  s.run('edit', '1', 'new', 'title');
  assert.match(s.run('list').stdout, /new title/);
});

test('edit: unknown id fails cleanly', () => {
  const s = sandbox();
  const r = s.run('edit', '7', 'x');
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(r.stderr, /TypeError/);
});

test('search: case-insensitive, and needs a query', () => {
  const s = sandbox();
  s.run('add', 'Buy Milk');
  assert.match(s.run('search', 'milk').stdout, /Buy Milk/);
  const r = s.run('search');
  assert.notEqual(r.status, 0);
});

test('stats: no NaN on empty list', () => {
  const s = sandbox();
  assert.doesNotMatch(s.run('stats').stdout, /NaN/);
});

test('stats: finished tasks are not counted as overdue', () => {
  const s = sandbox();
  s.run('add', 'old thing', '--due', '2000-01-01');
  s.run('done', '1');
  assert.match(s.run('stats').stdout, /Overdue: 0/);
});

test('clear: removes done tasks, keeps pending ones', () => {
  const s = sandbox();
  s.run('add', 'finished');
  s.run('add', 'pending');
  s.run('done', '1');
  s.run('clear');
  const out = s.run('list').stdout;
  assert.doesNotMatch(out, /finished/);
  assert.match(out, /pending/);
});

test('cli: no command prints usage and does not crash', () => {
  const s = sandbox();
  const r = s.run();
  assert.match(r.stdout, /Usage/);
  assert.doesNotMatch(r.stderr, /TypeError/);
});

test('cli: unknown command exits 1 with a helpful message', () => {
  const s = sandbox();
  const r = s.run('banana');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown command/i);
  assert.doesNotMatch(r.stderr, /TypeError/);
});

test('cli: --version matches package.json', () => {
  const s = sandbox();
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.match(s.run('--version').stdout, new RegExp(pkg.version.replace(/\./g, '\\.')));
});

test('cli: help only lists commands that exist', () => {
  const s = sandbox();
  const help = s.run('help').stdout + s.run().stdout;
  assert.match(help, /taskly due/);
});

test('tags can be added and searched', () => {
  const s = sandbox();
  s.run('add', 'prepare demo', '--tag', 'work');
  assert.match(s.run('search', 'WORK').stdout, /prepare demo/);
});

test('export writes a JSON backup', () => {
  const s = sandbox();
  s.run('add', 'backup me');
  const output = path.join(s.dir, 'backup.json');
  const r = s.run('export', output);
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(fs.readFileSync(output, 'utf8'))[0].title, 'backup me');
});

test('import restores tasks from JSON', () => {
  const s = sandbox();
  const input = path.join(s.dir, 'import.json');
  fs.writeFileSync(input, JSON.stringify([{id: 7, title: 'restored', done: false, priority: 2}]));
  assert.equal(s.run('import', input).status, 0);
  assert.match(s.run('list').stdout, /restored/);
});

test('due command lists unfinished tasks with due dates', () => {
  const s = sandbox();
  s.run('add', 'deadline', '--due', '2026-12-31');
  assert.match(s.run('due').stdout, /deadline/);
});

test('list supports title sorting', () => {
  const s = sandbox();
  s.run('add', 'zebra');
  s.run('add', 'apple');
  const out = s.run('list', '--sort', 'title').stdout;
  assert.ok(out.indexOf('apple') < out.indexOf('zebra'));
});
