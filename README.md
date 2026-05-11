# Voyage Cards

A card game application. Early stage — scaffolding only.

## Stack

React 18 · TypeScript 5 · Vite 5 · Vitest 2 · ESLint · Prettier · Husky + lint-staged

## Getting started

```bash
npm install
npm run dev
```

Then open the URL Vite prints (typically `http://localhost:5173`).

## Scripts

| Command                           | Purpose                              |
| --------------------------------- | ------------------------------------ |
| `npm run dev`                     | Start dev server                     |
| `npm run build`                   | Type-check + production build        |
| `npm run preview`                 | Preview the production build locally |
| `npm run lint` / `lint:fix`       | Lint (fails on any warning)          |
| `npm run format` / `format:check` | Prettier write / check               |
| `npm run type-check`              | `tsc --noEmit`                       |
| `npm test`                        | Vitest in watch mode                 |
| `npm run test:run`                | Vitest single run                    |
| `npm run test:coverage`           | Vitest with v8 coverage              |

## Project layout

```
src/
├── App.tsx, main.tsx, index.css
├── test/setup.ts       Vitest setup (jest-dom + browser-API mocks)
└── utils/              Pure helpers (shuffle, draw)
```

Path aliases: `@/*`, `@components/*`, `@hooks/*`, `@services/*`, `@types/*`, `@utils/*`, `@store/*`, `@constants/*`. Most aliased directories don't exist yet — create them as needed and keep `tsconfig.json`, `vite.config.ts`, and `vitest.config.ts` in sync.

## Conventions

- TDD where it helps; colocate `*.test.ts(x)` next to the file under test.
- Strict TypeScript; avoid `any`.
- `console.log` is disallowed by lint; use `console.warn` / `console.error`.
- Pre-commit hook runs `eslint --fix` and `prettier --write` on staged files via lint-staged.

## Roadmap

See [`CODEBASE_RECOMMENDATIONS.md`](./CODEBASE_RECOMMENDATIONS.md) for the target architecture (state management, styling, animation, E2E, CI). It's aspirational, not a description of current state.
