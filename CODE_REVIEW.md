# Voyage cards — code review

**Reviewer:** Principal engineer, onboarding
**Branch:** `main` @ `df2c772`
**Scope:** entire repo (it's small)
**TL;DR:** This is a scaffold pretending to be a project. There's almost no application here — one `<h1>`, one utility module, two test files — but the scaffolding around it makes promises (path aliases, mocked browser APIs, a 511-line "recommendations" doc) that the code does not keep. Before any features land, the team needs to decide what this project _is_ and trim the speculative infrastructure. The few things that do exist (`shuffle`, `draw`) have real correctness and testability problems that will compound the moment a real game state is built on top of them.

This review is deliberately harsh. It is meant to be educational, not personal. Read it as "things to internalise before the codebase grows," not "things you did wrong."

---

## 1. Headline issues — fix these first

### 1.1 The project lies about its own structure

`tsconfig.json` and both Vite configs declare path aliases for directories that **do not exist**:

```
@components/* → src/components/*   ← no such folder
@hooks/*      → src/hooks/*        ← no such folder
@services/*   → src/services/*     ← no such folder
@types/*      → src/types/*        ← no such folder
@store/*      → src/store/*        ← no such folder
@constants/*  → src/constants/*    ← no such folder
```

Only `@utils/*` resolves. The other six are dead config that will silently rot. Two concrete problems flow from this:

1. **Speculative architecture.** You don't know yet whether you need a `store/` or a `services/` layer. Pre-committing to that structure forces every contributor into a mental model that may turn out to be wrong, and it makes refactoring more expensive later because the aliases will have been used as if they were load-bearing.
2. **`@types/*` is actively dangerous.** TypeScript's module resolver reserves `@types/...` for `node_modules/@types/...` (DefinitelyTyped). Aliasing `@types/*` to your own `src/types/*` will work _until_ someone tries to import a third-party type or someone tooling assumes the standard meaning, at which point you get a baffling resolution failure. **Rename to `@app-types/*` or just `@/types/*`.**

**Lesson for the team:** _don't scaffold for features you haven't built._ YAGNI applies to directory structure too. Add an alias the day you add the directory, not the day you imagine it.

### 1.2 Alias config is duplicated in three places

The alias list lives in `tsconfig.json`, `vite.config.ts`, and `vitest.config.ts`. Three sources of truth for one piece of configuration. The moment someone adds a new alias to one of them and forgets the others, you'll get "works in dev, fails in test" or "type-checks but won't build." This is a classic drift trap.

Fix: use [`vite-tsconfig-paths`](https://github.com/aleclarson/vite-tsconfig-paths) so Vite/Vitest read aliases directly from `tsconfig.json`. One source of truth.

### 1.3 There is no CI

`CODEBASE_RECOMMENDATIONS.md` describes a `.github/workflows/ci.yml`. It does not exist. The husky pre-commit hook runs `lint-staged` only — no type-check, no tests, nothing on PRs. Today the project has zero enforced quality gates beyond formatting and lint on staged files.

This is the single biggest risk to "team members understanding how to be better engineers." Local checks are advisory; CI is the law. **Add a CI pipeline before the second feature lands**, not after the tenth.

Minimum viable CI: `npm ci → lint → type-check → test:run → build`, run on every PR to `main`, with branch protection requiring green. That's it. Don't gold-plate it.

### 1.4 There is no README

A `CODEBASE_RECOMMENDATIONS.md` is not a README. A new contributor cloning this repo cannot answer: What is this? What does it do? How do I run it? Who owns it? Where do bugs go?

Action: write a `README.md` with at minimum — purpose, prerequisites (Node version!), install/dev/test/build commands, project layout, contributing pointer.

### 1.5 The "recommendations" doc has overstayed its welcome

`CODEBASE_RECOMMENDATIONS.md` (511 lines) belongs in `docs/` at best, or — better — in a closed GitHub issue or wiki. Living in the root, it competes with the README slot, presents itself as canonical, and prescribes patterns (Zustand, Framer Motion, Tailwind) that haven't been adopted. That gap between "what the doc says" and "what the code is" will mislead every new joiner.

Either:

- Promote it: actually adopt its recommendations and rename it `ARCHITECTURE.md`.
- Demote it: move to `docs/proposals/initial-setup.md` with a date and a status banner.
- Delete it: the recommendations are generic; the repo doesn't need them living in tree.

---

## 2. `src/utils/shuffle.ts` — correctness and API problems

This is the only real code in the project, so it deserves real scrutiny.

```ts
export function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function draw<T>(
  array: T[],
  count: number
): { drawn: T[]; remaining: T[] } {
  const drawn = array.slice(0, count);
  const remaining = array.slice(count);
  return { drawn, remaining };
}
```

### 2.1 `Math.random` is non-deterministic and non-seedable

For a card game, this matters more than people think. Three concrete consequences:

1. **No reproducible tests.** You cannot write a test that asserts "given seed X, shuffle produces order Y." The existing "should produce different orderings over multiple shuffles" test is the best you can do without seeding, and it's a probabilistic test — see §2.4.
2. **No replay / no debugging.** When a player reports "the game dealt me a weird hand," there is no way to reconstruct it. A seeded PRNG lets you store the seed in game state and replay any game deterministically.
3. **No fair multiplayer.** If this is ever networked, `Math.random()` is predictable (V8 uses xorshift128+; sequences can be reconstructed from a handful of outputs). Server-side authoritative shuffling with a CSPRNG (`crypto.getRandomValues`) is required the moment money or competition enters the picture.

**Recommendation:** accept an optional RNG: `shuffle<T>(array: T[], rng: () => number = Math.random): T[]`. Inject `mulberry32(seed)` (eight lines) in tests and game-state code. Defer the CSPRNG decision until multiplayer is real, but get the seam in place now.

### 2.2 `draw` is misnamed and misshapen

The function is called `draw` but does no drawing — it slices the top `count` items. A card-game `draw` should typically:

- Shuffle (or expect a shuffled deck).
- Remove from the deck.
- Return both the drawn card(s) and the new deck state.

What's here returns a `{ drawn, remaining }` pair, which is fine, but the API has several rough edges:

- **No input validation.** Try `draw([1,2,3], -1)`. `slice(0, -1)` returns `[1, 2]`, and `slice(-1)` returns `[3]`. So `drawn = [1, 2]` and `remaining = [3]`. Caller asked to draw negative one card; got two. Silent. Wrong.
- **`draw([1,2,3], NaN)`** → `drawn = []`, `remaining = [1,2,3]`. Silent.
- **`draw([1,2,3], 1.5)`** → `slice` truncates the float, you get one card. Silent.
- **`draw([1,2,3], '2' as any)`** → string coerces, works by accident. Silent.

For a card game these "silent" cases will produce bugs that take hours to find. **At the very least, throw on non-integer / negative inputs.** Better yet, encode "drawing more cards than remain" as an explicit `{ drawn, remaining, exhausted: true }` or a discriminated union, because in a card game running out of deck is a meaningful event ("reshuffle the discard pile"), not just "you got fewer cards."

### 2.3 `draw` doesn't compose with `shuffle`

If the deck is unshuffled, `draw` deals from the top of a sorted deck — a bug. If it's already shuffled, calling `draw` doesn't re-shuffle the remainder, which is correct but only by coincidence of what the caller is expected to do. There's no `Deck` type tying these together. Right now, "what is a deck?" is implicit — just `T[]`. Once you have suits and ranks, define a `Deck` type and put `shuffle`/`draw` as methods or pure functions over `Deck`, not over `T[]`.

### 2.4 The "different orderings" test is a probabilistic test that doesn't say so

```ts
it('should produce different orderings over multiple shuffles', () => {
  const original = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const results = new Set<string>();
  for (let i = 0; i < 20; i++) {
    results.add(shuffle(original).join(','));
  }
  expect(results.size).toBeGreaterThan(1);
});
```

This test passes with overwhelming probability but is not deterministic. Probability of failure is ~`(1/10!)^19` ≈ 10⁻¹³⁰, so practically zero — but **the test gives the team the wrong instinct.** When you do seeded RNG, you'll be writing exact-equality tests against known sequences. This test should be either:

- Marked as a smoke test with a comment naming the (vanishing) flake probability, or
- Replaced with a seeded test: `expect(shuffle(deck, rng(seed))).toEqual([...])`.

### 2.5 The "contains all original elements" test mutates

```ts
const shuffled = shuffle(original);
expect(shuffled.sort()).toEqual(original.sort());
```

`Array.prototype.sort()` mutates in place. The next test in the file relies on `original` being un-mutated. Today this passes because the test order happens to be tolerant, and `original` is reassigned per-test. But the muscle memory it teaches — "you can pass arrays through `.sort()` inside `expect`" — is exactly the muscle memory that bites you elsewhere. Always: `expect([...shuffled].sort()).toEqual([...original].sort())`.

### 2.6 The shuffle isn't tested for uniformity

This is a "would-be-nice" point, not a blocker. With seeded RNG, you can run e.g. 10,000 shuffles of a 4-element array and assert that each of the 24 permutations occurs within a tolerance band. That catches Fisher–Yates off-by-one bugs (the classic `Math.floor(Math.random() * i)` instead of `* (i + 1)`, which biases toward identity) that the current tests would miss completely. The implementation is correct, but the _tests_ don't prove it.

### 2.7 The JSDoc comments violate stated project style

> _(from your global CLAUDE.md)_ "Concise, well-named functions over comments"

> _(from your system prompt)_ "Don't explain WHAT the code does, since well-named identifiers already do that."

```ts
/**
 * Fisher-Yates shuffle algorithm
 * Creates a new shuffled array without mutating the original
 */
```

The function is named `shuffle`. The doc says "shuffle." Delete it. If anything is worth a comment, it's _why_ — e.g. "Math.random is sufficient for single-player; replace with seeded RNG when networked play lands (#NNN)." That comment doesn't exist; the redundant one does.

---

## 3. `App.tsx` and tests — fragile-by-construction

```tsx
function App() {
  return (
    <div>
      <h1>Voyage Cards</h1>
      <p>A card game application</p>
    </div>
  );
}
```

```tsx
expect(screen.getByText('Voyage Cards')).toBeInTheDocument();
expect(screen.getByText('A card game application')).toBeInTheDocument();
```

These tests pin behaviour to **exact copy strings**. The instant a designer changes "A card game application" to "A card game for friends" the tests fail without any logic having broken. This teaches the team that tests are obstacles, not safeguards — the worst possible mental model.

Lesson: **test roles and structure, not copy.** `screen.getByRole('heading', { level: 1, name: /voyage cards/i })` is more resilient. Better still: do not write component tests for a placeholder. Delete `App.test.tsx` and re-introduce tests when there is behaviour worth pinning.

### 3.1 `document.getElementById('root')!`

```tsx
createRoot(document.getElementById('root')!).render(...)
```

The `!` is fine in pragma — the element is right there in `index.html` — but it's the only non-null assertion in the codebase, so it stands out. Acceptable here. Just be aware that every `!` you write is a runtime assumption that bypasses the type system. Junior engineers should default to _not_ using `!` and learn to recognise the few legitimate cases (root mounts, refs-after-effect, post-validated parsing).

### 3.2 No error boundary

The moment real components land, an uncaught render error will white-screen the page. Add a top-level `<ErrorBoundary>` around `<App />` before you ship anything user-facing. This is a five-minute job that pays off the first time it's needed.

---

## 4. Configuration — small drifts, big debt

### 4.1 `index.css` is light/dark schizophrenic

```css
color-scheme: light dark;
color: rgba(255, 255, 255, 0.87);
background-color: #242424;
```

`color-scheme: light dark` advertises that the app adapts to OS theme, but the colours are hard-coded dark. A user on macOS in Light mode gets white-on-dark with no `prefers-color-scheme` media query handling it. Pick one: declare dark-only (`color-scheme: dark`) and own it, or actually implement light/dark with CSS variables.

### 4.2 `setup.ts` mocks things nobody uses

```ts
Object.defineProperty(window, 'matchMedia', { ... });
global.ResizeObserver = class { ... };
```

There is no code in `src/` that touches either. These mocks are dead weight today, plus they teach the wrong default — "mock anything that _might_ be needed someday." They'll diverge from the real APIs over time. Add them when a test actually fails without them.

### 4.3 `vitest.config.ts` coverage exclusions are overzealous

```ts
exclude: [
  'node_modules/',
  'src/test/',
  '**/*.d.ts',
  '**/*.config.*',
  '**/index.ts',
],
```

- `**/index.ts` — most `index.ts` files are just re-exports today, but the moment one of them holds logic (a barrel that wraps something, a small factory) it'll silently drop out of coverage. Be specific: exclude named barrels, not the filename pattern.
- `**/*.config.*` — fine for `vite.config.ts`, but it also covers any future `gameConfig.ts` placed somewhere unfortunate. Use exact paths.
- `node_modules` and `dist` are already excluded by default in v8 coverage; the duplicate `exclude` block in `test:` is also redundant.

### 4.4 `.eslintrc.cjs` redundant ignore patterns

```js
'@typescript-eslint/no-unused-vars': [
  'error',
  { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
],
```

`tsconfig.json` already has `noUnusedLocals` and `noUnusedParameters`. You now have two systems reporting the same thing, with slightly different rules (TS doesn't honour `^_` natively without `// @ts-ignore` or `noUnusedParameters: false` and a leading-underscore convention — actually it does honour `^_` in recent versions for parameters but not locals). Pick one source of truth. Recommend: keep the TS strictness, drop the ESLint rule, since type errors block the build and lint may not.

Also: `no-console: ['warn', { allow: ['warn', 'error'] }]` is reasonable, but no `lint --max-warnings 0` is enforced in CI (because there is no CI). Warnings will accumulate.

### 4.5 `package.json` lacks an `engines` field

There's no `engines.node` and no `.nvmrc`. CI in `CODEBASE_RECOMMENDATIONS.md` says Node 20, but that's not encoded anywhere a contributor sees. First person on Node 22 to hit a corepack quirk loses half a day. Add `"engines": { "node": ">=20" }` and a `.nvmrc`.

### 4.6 No `LICENSE`, no `SECURITY.md`, no `CONTRIBUTING.md`

Optional, but worth deciding on intentionally before this becomes a public-facing repo.

### 4.7 `.gitignore` could be tightened

```
.env.local
.env.development.local
.env.test.local
.env.production.local
```

is verbose. `.env*.local` covers all four. Minor.

---

## 5. Strategic / architectural

### 5.1 No state plan, no rules, no domain model

For a card game, the **rules engine** is the heart. Today there is no `Card` type, no `Deck`, no `Player`, no `GameState`. The recommendations doc sketches them, but nothing in `src/` realises them. Until the domain model exists, every UI decision is a guess.

**Action before any UI feature ships:** pick a small target game (or generic primitives), write the types, write a pure rules-engine module (`src/game/`) with exhaustive tests, _then_ build the UI on top. If you build UI first, the rules engine will get fragmented across components and re-extracting it later will be expensive.

### 5.2 No clear single-player vs. multiplayer decision

`CODEBASE_RECOMMENDATIONS.md` discusses multiplayer security (§10). The code has none of that. Whether this is "local single-player" or "networked multiplayer" changes _everything_: RNG choice, state ownership, auth, action validation. **Decide now**, document the decision, design accordingly. Building for "maybe-multiplayer" produces an architecture that's wrong for both.

### 5.3 No accessibility considerations

The recommendations doc lists a11y (§9), but `App.tsx` is just a `<div><h1><p>` and there are no patterns established. Card games are notoriously inaccessible — keyboard navigation, focus management, ARIA labels for face-down cards, screen-reader announcements for "Player 2 drew a card." Establish a pattern with the first interactive component or you will never retrofit it.

### 5.4 No issue/PR conventions

Per your global CLAUDE.md, work is tracked in GitHub issues, PRs cite "Fixes #X". There's no `.github/` directory with PR templates, issue templates, or `CODEOWNERS`. Cheap to add, big payoff for review discipline.

---

## 6. Edge cases not yet considered

A non-exhaustive list of things that will bite the team:

| #   | Scenario                                                     | Today's behaviour                                                                            | Why it matters                                                       |
| --- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1   | `draw(deck, -1)`                                             | Silent: returns 2 drawn / 1 remaining (slice semantics)                                      | Wrong by silent contract                                             |
| 2   | `draw(deck, NaN)`                                            | Silent: returns 0 drawn / all remaining                                                      | Wrong by silent contract                                             |
| 3   | `draw(deck, 1.5)`                                            | Silent: returns 1 drawn (truncates)                                                          | Wrong by silent contract                                             |
| 4   | `draw(deck, count > deck.length)`                            | Returns fewer than requested, no signal                                                      | Caller can't distinguish "drew all" from "drew the requested amount" |
| 5   | Empty deck draw                                              | Returns `{ drawn: [], remaining: [] }`                                                       | Reshuffle-from-discard event swallowed                               |
| 6   | Same deck shuffled twice in same tick                        | Identical outputs possible? No — `Math.random` advances between calls. But not reproducible. | Replay impossible                                                    |
| 7   | Hot reload of `App.tsx` during a game                        | State lost (no persistence)                                                                  | Players will rage-quit                                               |
| 8   | Browser tab restored after refresh                           | State lost                                                                                   | Same                                                                 |
| 9   | Two tabs of the game open                                    | Each has independent state; if persisted, they'll fight                                      | Solo dev surprise                                                    |
| 10  | Slow JSON loading of a "deck definition" file                | No loading state, no error state — there's no fetching code at all yet                       | Will need to be designed in                                          |
| 11  | Image not found for a card asset                             | No fallback strategy                                                                         | Future asset rot                                                     |
| 12  | Very large hand (50+ cards)                                  | No virtualisation                                                                            | Recs doc mentions it; not implemented                                |
| 13  | Touch-only device, no hover                                  | No design language for touch states                                                          | Card games are mobile-heavy                                          |
| 14  | RTL locale                                                   | `flex-direction: row` everywhere will look wrong                                             | Internationalisation deferred                                        |
| 15  | User resizes window mid-animation                            | No resize handling                                                                           | Will jank                                                            |
| 16  | OS dark mode toggled while playing                           | CSS hard-codes dark — no live response                                                       | §4.1                                                                 |
| 17  | Player loses connection mid-action (when multiplayer exists) | Undefined                                                                                    | Architectural prerequisite                                           |
| 18  | Player cheats by editing localStorage                        | No validation                                                                                | If single-player, fine; if competitive, fatal                        |
| 19  | Storybook / visual regression                                | None                                                                                         | Reasonable to defer, but flag                                        |
| 20  | Adversarial copy: very long player name, emoji-rich          | No validation, no length cap                                                                 | Will overflow layout                                                 |

Pick the top 5 of these that map to your near-term roadmap and turn them into GitHub issues.

---

## 7. What's actually good

In the interest of fairness:

- TypeScript is strict (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`). Don't loosen this.
- `react-jsx` runtime is configured correctly (no `import React from 'react'` needed).
- Husky + lint-staged + prettier + eslint + vitest + RTL is a sensible stack for the size.
- `StrictMode` is enabled. Keep it.
- The Fisher–Yates implementation itself is mathematically correct (`* (i + 1)` not `* i`), which is the bug most juniors write.
- Tests exist before features. Good instinct.

---

## 8. Recommended next steps, ordered

1. **Add CI** with `lint`, `type-check`, `test:run`, `build`. Branch-protect `main`. (Day 1.)
2. **Write a `README.md`**, even a short one. (Day 1.)
3. **Move or retire `CODEBASE_RECOMMENDATIONS.md`.** (Day 1.)
4. **Delete unused path aliases**; rename `@types/*`. (Hour 1.)
5. **Consolidate alias config** via `vite-tsconfig-paths`. (Hour 2.)
6. **Add input validation to `draw`**; throw on negative / non-integer / `NaN`. (Hour 2.)
7. **Add seeded RNG support to `shuffle`**; add deterministic tests. (Half day.)
8. **Decide single-player vs. multiplayer**; write a one-page ADR. (Half day.)
9. **Define `Card`, `Deck`, `Player`, `GameState` types**; pure rules module under `src/game/`. (Week 1.)
10. **Remove dead `setup.ts` mocks** until they're needed. (5 min.)
11. **Replace exact-copy assertions in `App.test.tsx`** with role-based queries, or delete until there's behaviour to test. (15 min.)
12. **Add `engines.node` and `.nvmrc`**. (5 min.)

---

## 9. Notes for junior engineers — patterns to internalise

The recurring themes across this review are worth naming explicitly:

1. **Build what you need, not what you might need.** Path aliases for empty folders, mocks for components that don't exist, recommendations for libraries you haven't adopted — all of these are "future-proofing" that becomes "currently-broken." YAGNI applies to scaffolding.
2. **Single source of truth.** When the same fact (an alias, a Node version, a port number, a brand string) lives in three files, it will drift. Find the one place it lives and have everything else read from there.
3. **Silent failure is the worst failure.** `draw(deck, -1)` returning two cards is more dangerous than `draw(deck, -1)` throwing. Validate at boundaries; throw early; trust internal callers. The TS type system is your first line, runtime checks at boundaries are your second.
4. **Tests should pin behaviour, not copy.** If a non-functional change breaks a test, the test was wrong. Use roles, structure, and observable outputs.
5. **Determinism is a feature.** Seeded RNG, fixed timestamps, dependency-injected `Date.now` — these aren't pedantry, they're what makes a system debuggable. Build the seam early; the cost grows quickly.
6. **Documentation says what the code _is_; code says what the code _does_.** A `README.md` is non-negotiable. JSDoc that restates the function name is noise. Comments earn their keep by explaining _why_, especially when the "why" is non-obvious or temporary ("workaround until #123 lands").
7. **CI is the contract.** Local pre-commit hooks are advisory; the only check that _matters_ is the one a PR can't merge without. Get CI green on day one and never let it stay red.
8. **Commit to the domain.** A card-game project without a `Card` type is a frontend without a backend. Model the domain first; the UI follows. Reversing this order is the single most common way these projects ossify.

---

## 10. One-line summary for the team meeting

> "We have great scaffolding and almost no application. Before we add features, we need to (a) ship CI, (b) trim the path aliases and recommendations doc to match reality, and (c) decide on a domain model and a single-player-vs-multiplayer answer. The `shuffle`/`draw` module is the only real code and it already has correctness gaps — fix those as the warm-up."
