import { load, save, nextId } from './store.js';
import { formatTask, parsePriority, sortTasks, isOverdue, parseDate, pluralize } from './utils.js';

function fail(message) { console.error(message); process.exitCode = 1; return null; }
function findTask(tasks, id) { return tasks.find((task) => Number(task.id) === Number(id)); }
function parseOptions(args) {
  const options = { title: [], tags: [] };
  for (let i=0; i<args.length; i++) {
    const arg=args[i];
    if (arg === '--due' || arg === '--priority' || arg === '--tag') {
      if (!args[i+1] || args[i+1].startsWith('--')) throw new TypeError(`Missing value for ${arg}`);
      const value=args[++i];
      if (arg === '--due') { parseDate(value); options.due=value; }
      if (arg === '--priority') options.priority=parsePriority(value);
      if (arg === '--tag') options.tags.push(...value.split(',').map(x=>x.trim()).filter(Boolean));
    } else if (arg.startsWith('--')) throw new TypeError(`Unknown option: ${arg}`);
    else options.title.push(arg);
  }
  return options;
}
export function add(args) {
  try {
    const opts=parseOptions(args), title=opts.title.join(' ').trim();
    if (!title) return fail('A task title is required');
    const tasks=load();
    const task={id:nextId(tasks),title,done:false,priority:opts.priority??1,createdAt:new Date().toISOString(),...opts.due?{due:opts.due}:{},...(opts.tags.length?{tags:opts.tags}:{})};
    tasks.push(task); save(tasks); console.log(`Added task ${task.id}: ${title}`); return task;
  } catch(e) { return fail(e.message); }
}
export function list(args=[]) {
  let tasks=load();
  if(args.includes('--done')) tasks=tasks.filter(t=>t.done);
  if(args.includes('--pending')) tasks=tasks.filter(t=>!t.done);
  const si=args.indexOf('--sort'), by=si>=0?args[si+1]:'priority';
  if(si>=0 && !['priority','due','created','title'].includes(by)) return fail('Sort must be priority, due, created, or title');
  if(args.includes('--overdue')) tasks=tasks.filter(t=>isOverdue(t));
  const sorted=sortTasks(tasks,by);
  if(!sorted.length) { console.log('No tasks found.'); return; }
  sorted.forEach(t=>console.log(formatTask(t)));
}
export function done(args) {
  const tasks=load(), task=findTask(tasks,args[0]);
  if(!args[0] || !task) return fail(`Task ${args[0]??''} not found`);
  if(!task.done) { task.done=true; task.completedAt=new Date().toISOString(); save(tasks); }
  console.log(`Completed: ${task.title}`); return task;
}
export function remove(args) {
  const tasks=load(), id=args[0], index=tasks.findIndex(t=>Number(t.id)===Number(id));
  if(!id || index<0) return fail(`Task ${id??''} not found`);
  const [task]=tasks.splice(index,1); save(tasks); console.log(`Removed: ${task.title}`); return task;
}
export function edit(args) {
  const [id,...rest]=args, tasks=load(), task=findTask(tasks,id);
  if(!task) return fail(`Task ${id??''} not found`);
  const title=rest.join(' ').trim();
  if(!title) return fail('A new title is required');
  task.title=title; task.updatedAt=new Date().toISOString(); save(tasks); console.log('Updated task'); return task;
}
export function search(args) {
  const query=args.join(' ').trim();
  if(!query) return fail('Search text is required');
  const q=query.toLocaleLowerCase();
  const matches=load().filter(t=>String(t.title).toLocaleLowerCase().includes(q) || (t.tags||[]).some(tag=>tag.toLocaleLowerCase().includes(q)));
  if(!matches.length) { console.log('No matching tasks.'); return; }
  matches.forEach(t=>console.log(formatTask(t)));
}
export function stats() {
  const tasks=load(), doneCount=tasks.filter(t=>t.done).length;
  const pct=tasks.length?Math.round(doneCount/tasks.length*100):0;
  console.log(`${pluralize(tasks.length,'task')}, ${doneCount} done (${pct}%)`);
  console.log(`Pending: ${tasks.length-doneCount}`);
  console.log(`Overdue: ${tasks.filter(t=>isOverdue(t)).length}`);
  console.log(`High priority: ${tasks.filter(t=>!t.done && Number(t.priority)>=4).length}`);
}
export function clear() {
  const tasks=load(), remaining=tasks.filter(t=>!t.done), removed=tasks.length-remaining.length;
  save(remaining); console.log(`Cleared ${removed} completed ${removed===1?'task':'tasks'}`);
}
export function due() {
  const tasks=load().filter(t=>t.due && !t.done).sort((a,b)=>a.due.localeCompare(b.due));
  if(!tasks.length) { console.log('No upcoming due tasks.'); return; }
  tasks.forEach(t=>console.log(formatTask(t)));
}
import fs from 'node:fs';
export function exportTasks(args) {
  const output=args[0] || 'taskly-export.json';
  try { fs.writeFileSync(output,JSON.stringify(load(),null,2)+'\n'); console.log(`Exported ${load().length} tasks to ${output}`); }
  catch(e) { return fail(e.message); }
}
export function importTasks(args) {
  const input=args[0]; if(!input) return fail('An input JSON file is required');
  try {
    const incoming=JSON.parse(fs.readFileSync(input,'utf8'));
    if(!Array.isArray(incoming) || incoming.some(t=>!t || typeof t.title!=='string')) throw new Error('Import file must contain an array of tasks with titles');
    const existing=load(), ids=new Set(existing.map(t=>Number(t.id)));
    for(const item of incoming) { const copy={...item,id:ids.has(Number(item.id))?nextId(existing):Number(item.id)||nextId(existing)}; existing.push(copy); ids.add(copy.id); }
    save(existing); console.log(`Imported ${incoming.length} tasks`);
  } catch(e) { return fail(e.message); }
}
