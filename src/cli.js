#!/usr/bin/env node
import * as cmds from './commands.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
const [, , command, ...args]=process.argv;
const usage=`taskly - a tiny command-line todo app

Usage:
  taskly add <title> [--due YYYY-MM-DD] [--priority 1-5] [--tag name]
  taskly list [--done | --pending] [--overdue] [--sort priority|due|created|title]
  taskly done <id>
  taskly rm <id>
  taskly edit <id> <new title>
  taskly search <text>
  taskly due
  taskly stats
  taskly clear
  taskly export [file]
  taskly import <file>
  taskly help
`;
const table={add:cmds.add,list:cmds.list,ls:cmds.list,done:cmds.done,rm:cmds.remove,remove:cmds.remove,edit:cmds.edit,search:cmds.search,due:cmds.due,stats:cmds.stats,clear:cmds.clear,export:cmds.exportTasks,import:cmds.importTasks};
if(['--version','-v'].includes(command)){console.log(`taskly ${pkg.version}`);process.exit(0);}
if(!command || ['help','--help','-h'].includes(command)){console.log(usage);process.exit(0);}
if(!table[command]){console.error(`Unknown command: ${command}\\nRun "taskly help" for usage.`);process.exit(1);}
try { table[command](args); } catch(error) { console.error(error.message); process.exitCode=1; }
