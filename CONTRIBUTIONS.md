# Contribution roadmap

The current build includes substantive changes across storage, validation, task lifecycle, discovery, reporting, and data portability. These are not pre-created pull requests; each future contribution should be reviewed against the repository's current state and submitted only when it adds a distinct improvement.

## Implemented in this build
1. Honour `TASKLY_FILE` for storage.
2. Recover safely from empty or malformed storage.
3. Create storage directories automatically.
4. Write task data atomically.
5. Generate IDs from the highest existing ID.
6. Validate calendar dates strictly.
7. Correct month handling in date parsing.
8. Treat due dates as calendar days.
9. Exclude completed tasks from overdue counts.
10. Validate priorities from 1 to 5.
11. Keep truncated titles within the requested width.
12. Make sorting non-mutating.
13. Sort highest priority first.
14. Put undated tasks last in due-date sorting.
15. Accept unquoted multi-word task titles.
16. Support tags when creating tasks.
17. Search titles and tags without case sensitivity.
18. Add a working due-date listing command.
19. Add overdue filtering and extra sort modes.
20. Add JSON import/export with basic input validation.

## Potential follow-up work
- Interactive task editing.
- Recurring tasks.
- Task notes and descriptions.
- Configurable default priority.
- Configurable date display.
- Archive completed tasks.
- Restore tasks from an archive.
- Duplicate-task detection.
- Richer statistics by tag and priority.
- Shell completion scripts.
