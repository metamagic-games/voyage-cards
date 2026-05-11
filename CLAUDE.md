# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

**voyage-cards** — a card game application (early stage, scaffolding only). The actual game has not been implemented yet; current state is the React + TypeScript + Vite scaffold plus quality/tooling setup.

GitHub: `metamagic-games/voyage-cards` — track work in issues (see Workflow below).

## Stack

- **Build**: Vite 5
- **Framework**: React 18 (`react-jsx`, `StrictMode`)
- **Language**: TypeScript 5.6 (strict, `noUnusedLocals`, `noUnusedParameters`)
- **Test**: Vitest 2 + `@testing-library/react` + jsdom
- **Lint**: ESLint 8 with `@typescript-eslint`, `react`, `react-hooks`, `react-refresh`, Prettier
- **Format**: Prettier 3 (single quotes, semi, trailing comma `es5`, width 80)
- **Hooks**: Husky 9 + lint-staged (pre-commit: `eslint --fix` + `prettier --write`)

Not yet installed (see `CODEBASE_RECOMMENDATIONS.md` for aspirational stack): state management, styling system, animation lib, E2E test runner, CI.

## Scripts

| Command                 | What it does                                |
| ----------------------- | ------------------------------------------- |
| `npm run dev`           | Start Vite dev server                       |
| `npm run build`         | `tsc -b && vite build`                      |
| `npm run preview`       | Preview production build                    |
| `npm run lint`          | ESLint (`--max-warnings 0`)                 |
| `npm run lint:fix`      | ESLint with `--fix`                         |
| `npm run format`        | Prettier write `src/**/*.{ts,tsx,css,json}` |
| `npm run format:check`  | Prettier check                              |
| `npm run type-check`    | `tsc --noEmit`                              |
| `npm test`              | Vitest watch                                |
| `npm run test:run`      | Vitest single run                           |
| `npm run test:coverage` | Vitest with v8 coverage                     |

## Layout

```
src/
├── App.tsx              # Root component (placeholder)
├── App.test.tsx
├── main.tsx             # Entry point
├── index.css
├── vite-env.d.ts
├── test/setup.ts        # Vitest setup: jest-dom, matchMedia + ResizeObserver mocks
└── utils/
    ├── shuffle.ts       # shuffle<T>, draw<T> — Fisher-Yates, non-mutating
    └── shuffle.test.ts
```

Path aliases (declared in both `tsconfig.json` and `vite.config.ts`/`vitest.config.ts` — keep these in sync if you add more): `@/*`, `@components/*`, `@hooks/*`, `@services/*`, `@types/*`, `@utils/*`, `@store/*`, `@constants/*`. The aliased directories under `src/` do **not** exist yet — create them as needed.

## Conventions

- **TDD** where relevant — write tests alongside implementation (`Foo.tsx` next to `Foo.test.tsx`).
- **TypeScript first**, strict mode. Avoid `any` (lint warns).
- **Concise, well-named functions over comments**. Only comment the non-obvious _why_.
- **No `console.log`** in committed code — lint allows only `console.warn` / `console.error`.
- **Test files**: `*.test.ts(x)` or `*.spec.ts(x)`, colocated. Vitest globals enabled (`describe`/`it`/`expect` without import is allowed; existing tests import them explicitly — match the surrounding file).
- **Imports**: prefer path aliases over deep relative imports once the target directory exists.
- **Sentence case** in prose/headings.

## Workflow

Per the user's global instructions:

- Track work in **GitHub issues** (`metamagic-games/voyage-cards`). Use `gh` CLI.
- Before starting work: check for an existing issue. New tasks → create an issue first.
- Reference the issue in PR bodies with `Fixes #N` / `Closes #N`.
- Log research/decisions as comments on the issue, not as TODO comments in code.

## Gotchas

- `CODEBASE_RECOMMENDATIONS.md` is **aspirational**, not a description of current state. It predates the actual scaffold and outlines the target architecture (Zustand, Tailwind, Framer Motion, Playwright, CI, full `src/{components,hooks,...}` tree). Treat it as a roadmap, not authoritative on what exists.
- Path aliases are declared in three places (`tsconfig.json`, `vite.config.ts`, `vitest.config.ts`). Update all three together.
- `tsconfig.node.json` is included via `references` and only covers `vite.config.ts` / `vitest.config.ts`.
