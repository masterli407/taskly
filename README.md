# taskly

A small, dependency-free command-line task manager for Node.js 18+.

## Install

```bash
git clone <repository-url>
cd taskly
npm link
```

## Commands

```bash
taskly add "buy oat milk" --due 2026-12-31 --priority 4 --tag errands
taskly list
taskly list --pending --sort due
taskly list --overdue
taskly done 1
taskly edit 1 "buy almond milk"
taskly search milk
taskly due
taskly stats
taskly clear
taskly export backup.json
taskly import backup.json
taskly rm 1
```

Priorities range from 1 (low) to 5 (urgent). Tasks are sorted by priority by default. Supported sort keys are `priority`, `due`, `created`, and `title`.

## Storage

Tasks are stored in `~/.taskly.json`. Set `TASKLY_FILE` to use a custom location:

```bash
TASKLY_FILE=./my-tasks.json taskly list
```

Writes are atomic and the parent directory is created automatically. Empty or malformed storage files safely load as an empty task list.

## Development

```bash
npm test
npm start -- help
```

## Contributing

Please make focused changes, add regression tests, and explain user-visible behaviour in your pull request.
