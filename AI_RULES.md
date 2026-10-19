# AI Rules

- Always read `PROJECT_BRIEF.md` and this file before responding or making
  changes.
- Work on **one phase at a time**. Use only the current phase explicitly stated
  in the user's prompt; never infer the phase or its scope.
- Before implementation, ensure the request identifies the current phase, one
  specific task, allowed files/folders, things not to do, and an observable
  definition of done. If any are missing or ambiguous, stop and ask the user
  rather than filling in the blanks.
- Before coding, restate the task in exactly 3 lines and list every file you
  plan to touch. Keep changes within the stated allowed files/folders and
  current phase.
- Never add features, libraries, or files outside the current phase. Do not
  install a dependency without asking the user.
- If a request conflicts with `PROJECT_BRIEF.md`, stop and ask the user.
- Verify the stated definition of done. After finishing, summarize what changed
  and what remains, then stop and tell the user what to test. Do not continue
  into another phase or task unless asked.
