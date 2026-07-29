# pnpm-todo

An interactive TypeScript Todo CLI, structured as a **pnpm workspace** to demonstrate
monorepo dependency wiring without a framework, bundler, or database in the way.

The point of the layout is a single relationship:

```text
@todo/cli  ──depends on──>  @todo/core
(the terminal app)          (pure logic, no I/O)
```

`@todo/core` contains no terminal code, so the same package could later back an Angular app
in `apps/web` or an Express API in `apps/api` without modification.

## Requirements

| Tool    | Version    | Notes                                              |
| ------- | ---------- | -------------------------------------------------- |
| Node.js | `>= 22`    | Verified on 24.15.0; pinned in `.node-version`     |
| pnpm    | `>= 11`    | Pinned to 11.17.0 via `devEngines` in the root     |

`engineStrict: true` is set in `pnpm-workspace.yaml`, so `pnpm install` fails fast on an
unsupported Node version rather than breaking later in a confusing way.

> Note: pnpm settings belong in `pnpm-workspace.yaml` on pnpm 10+, using camelCase keys.
> A project `.npmrc` is silently ignored for pnpm-specific options. Check what is actually
> in effect with `pnpm config list`.

If you do not have pnpm:

```bash
corepack enable
corepack prepare pnpm@latest --activate
```

## Setup

```bash
pnpm install
```

This installs external dependencies **and** creates the workspace link
`apps/cli/node_modules/@todo/core -> packages/todo-core`. Both happen in one step.

## Commands

Run these from the repository root.

| Command | What it does |
| --- | --- |
| `pnpm start` | Run the CLI |
| `pnpm dev` | Run the CLI (identical to `start` — see below) |
| `pnpm typecheck` | Typecheck every package (`pnpm -r`) |
| `pnpm typecheck:watch` | Re-typecheck the CLI on every save |
| `pnpm --filter @todo/cli typecheck` | Typecheck only the CLI |
| `pnpm --filter @todo/core typecheck` | Typecheck only the core package |
| `pnpm -r list --depth -1` | List workspace packages and their resolved names |

### Why `dev` does not use `tsx watch`

`tsx watch` takes over stdin to implement its own "press Return to restart" control. It does
not forward input to the script it runs, so **an interactive CLI under `tsx watch` can never
receive a keystroke** — no menu option works, including Exit. There is no tsx flag to turn
that off.

Watch-restart would not help here anyway: todos are held in memory, so every restart would
wipe them. For fast feedback while editing, run `pnpm typecheck:watch` in a second terminal
and `pnpm dev` in the first.

To add a dependency to one package rather than the whole workspace, always name the target
explicitly — otherwise the result depends on your current directory:

```bash
pnpm --filter @todo/cli add chalk        # goes into apps/cli only
pnpm add -D -w some-tool                 # goes into the workspace root
```

## Using it

```text
========================
      TODO MANAGER
========================
1. Add todo
2. List todos
3. Complete todo
4. Remove todo
5. Exit

Select an option:
```

Todos are held in memory only, so they are gone when you exit. Adding persistence is the
natural next step (see below).

Input is queued, so pasting several lines at once or typing ahead of the prompt works, and
the CLI can also be driven non-interactively:

```bash
printf '1\nLearn pnpm\n2\n5\n' | pnpm start
```

Ending input — `Ctrl+D`, or a script running out of lines — exits cleanly rather than hanging
on the prompt.

## Layout

```text
pnpm-todo/
├── apps/
│   └── cli/                  # @todo/cli — the runnable application
│       ├── src/index.ts      # menu loop, prompts, error printing
│       ├── package.json      # depends on @todo/core via workspace:*
│       └── tsconfig.json     # declares "types": ["node"]
│
├── packages/
│   └── todo-core/            # @todo/core — shared logic and types
│       ├── src/index.ts      # Todo interface + TodoManager class
│       ├── package.json      # exports "." -> ./src/index.ts
│       └── tsconfig.json     # no Node types: environment-agnostic
│
├── .vscode/
│   ├── settings.json         # shared editor config (tracked)
│   └── extensions.json       # recommended extensions (tracked)
│
├── package.json              # workspace scripts, shared devDependencies, engines
├── pnpm-workspace.yaml       # package globs + all pnpm settings
├── pnpm-lock.yaml            # committed — do not ignore
├── tsconfig.base.json        # compiler options both packages extend
├── .gitignore
├── .gitattributes            # forces LF; CRLF only for .ps1/.cmd/.bat
├── .editorconfig
└── .node-version             # 24.15.0
```

### Things that are easy to get wrong

**A package is identified by its `name` field, not its folder.** `packages/todo-core` is
named `@todo/core`. pnpm matches `"@todo/core": "workspace:*"` against that name and never
looks at the directory. A mismatch between the two silently produces no link.

**`@types/node` belongs to the package that imports Node built-ins.** pnpm uses an isolated
`node_modules`, so installing it only at the root does not make it visible to `apps/cli`.
It is declared there, and `apps/cli/tsconfig.json` names it in `"types"`.

**`packages/todo-core` has no Node types on purpose.** Keeping it environment-agnostic is
what allows a browser target to consume it later. Declare environment types per application,
not in `tsconfig.base.json`.

Both of these were live bugs in this repo. The full diagnosis is in
[TROUBLESHOOTING.md](TROUBLESHOOTING.md).

## Editor setup

Install the recommended extensions when VS Code prompts (see `.vscode/extensions.json`).

One caveat worth knowing: this workspace uses TypeScript 7, the native compiler, which ships
only a `tsc` binary and no `tsserver`. VS Code therefore cannot use it for IntelliSense and
falls back to its own bundled TypeScript. Editor diagnostics and `pnpm typecheck` come from
two different compilers and **can disagree** — this is precisely how the `@types/node` bug
went unnoticed. When they conflict, `pnpm typecheck` is the source of truth.

## Possible next steps

- Persist todos to a JSON file, keeping the I/O in `apps/cli` so `@todo/core` stays pure
- Add unit tests against `@todo/core` — it has no I/O, so it needs no mocks
- Add a non-interactive command mode (`todo add "..."`) so the CLI can be scripted
- Add `apps/web` or `apps/api` consuming the same `@todo/core`
