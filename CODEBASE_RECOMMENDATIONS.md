# Voyage Cards - Codebase Setup Recommendations

This document outlines recommended best practices for setting up the **voyage-cards** project from scratch.

> **Status**: aspirational roadmap, not a description of current state. The scaffold (Vite + React + TS + Vitest + ESLint/Prettier/Husky) is in place; the architectural pieces below (Zustand, Tailwind/CSS Modules, Framer Motion, Playwright, GitHub Actions, the full `src/{components,hooks,services,store,types,constants,assets}` tree, `tests/`, `docs/`) are **not yet implemented**. Treat sections 1–3 as targets; sections 4–10 as guidance for when those pieces land.

---

## 1. Project Structure

### Recommended Directory Layout

```
voyage-cards/
├── src/
│   ├── components/          # UI components
│   │   ├── Card/
│   │   │   ├── Card.tsx
│   │   │   ├── Card.test.tsx
│   │   │   ├── Card.styles.ts
│   │   │   └── index.ts
│   │   ├── Deck/
│   │   ├── Hand/
│   │   └── GameBoard/
│   ├── hooks/               # Custom React hooks
│   │   ├── useGame.ts
│   │   ├── useDeck.ts
│   │   └── usePlayer.ts
│   ├── services/            # Business logic & API calls
│   │   ├── gameService.ts
│   │   └── api.ts
│   ├── store/               # State management
│   │   ├── gameStore.ts
│   │   └── playerStore.ts
│   ├── types/               # TypeScript type definitions
│   │   ├── card.ts
│   │   ├── game.ts
│   │   └── player.ts
│   ├── utils/               # Utility functions
│   │   ├── shuffle.ts
│   │   ├── scoring.ts
│   │   └── validation.ts
│   ├── constants/           # Game constants & configuration
│   │   └── gameConfig.ts
│   ├── assets/              # Images, fonts, etc.
│   │   ├── cards/
│   │   └── icons/
│   └── App.tsx
├── tests/
│   ├── integration/
│   └── e2e/
├── public/
├── docs/
│   └── game-rules.md
├── .github/
│   └── workflows/
│       └── ci.yml
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── .eslintrc.cjs
├── .prettierrc
├── .gitignore
└── README.md
```

---

## 2. Technology Stack Recommendations

### Core Technologies

| Category             | Recommendation              | Rationale                                         |
| -------------------- | --------------------------- | ------------------------------------------------- |
| **Framework**        | React 18+                   | Component-based architecture ideal for card games |
| **Language**         | TypeScript                  | Type safety for complex game logic                |
| **Build Tool**       | Vite                        | Fast development experience, excellent DX         |
| **State Management** | Zustand                     | Lightweight, simple API for game state            |
| **Styling**          | Tailwind CSS or CSS Modules | Utility-first or scoped styles                    |
| **Animation**        | Framer Motion               | Smooth card animations                            |

### Testing

| Tool                  | Purpose                    |
| --------------------- | -------------------------- |
| Vitest                | Unit & integration testing |
| React Testing Library | Component testing          |
| Playwright            | E2E testing                |

### Code Quality

| Tool        | Purpose           |
| ----------- | ----------------- |
| ESLint      | Code linting      |
| Prettier    | Code formatting   |
| Husky       | Git hooks         |
| lint-staged | Pre-commit checks |

---

## 3. Essential Configuration Files

> **These three files already exist** in the repo. The canonical versions are at [`./.gitignore`](./.gitignore), [`./tsconfig.json`](./tsconfig.json), and [`./.eslintrc.cjs`](./.eslintrc.cjs). The snippets below are kept as a starting-point reference; the live files have since been extended (additional path aliases `@store/*` and `@constants/*`, extra ESLint rules including `no-console` and explicit plugin declarations, broader `.gitignore` coverage). Always edit the real files — do not copy these snippets verbatim.

### `.gitignore` (reference)

```gitignore
# Dependencies
node_modules/
.pnp
.pnp.js

# Build outputs
dist/
build/

# Environment
.env
.env.local
.env.*.local

# IDE
.idea/
.vscode/
*.swp
*.swo

# Testing
coverage/

# OS
.DS_Store
Thumbs.db

# Debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*
```

### `tsconfig.json` (reference)

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@components/*": ["src/components/*"],
      "@hooks/*": ["src/hooks/*"],
      "@services/*": ["src/services/*"],
      "@types/*": ["src/types/*"],
      "@utils/*": ["src/utils/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### `.eslintrc.cjs` (reference)

```javascript
module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended',
    'plugin:react/recommended',
    'prettier',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs'],
  parser: '@typescript-eslint/parser',
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': [
      'warn',
      { allowConstantExport: true },
    ],
    'react/react-in-jsx-scope': 'off',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
  },
  settings: {
    react: {
      version: 'detect',
    },
  },
};
```

---

## 4. Type Definitions

### Card Types (`src/types/card.ts`)

```typescript
export type CardSuit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type CardRank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export interface Card {
  id: string;
  suit: CardSuit;
  rank: CardRank;
  value: number;
  faceUp: boolean;
}

export interface Deck {
  id: string;
  cards: Card[];
  discardPile: Card[];
}
```

### Game Types (`src/types/game.ts`)

```typescript
import type { Card, Deck } from './card';
import type { Player } from './player';

export type GamePhase = 'setup' | 'playing' | 'paused' | 'ended';

export interface GameState {
  id: string;
  phase: GamePhase;
  deck: Deck;
  players: Player[];
  currentPlayerIndex: number;
  turn: number;
  winner: Player | null;
}

export interface GameAction {
  type: string;
  playerId: string;
  card?: Card;
  timestamp: number;
}
```

---

## 5. State Management Pattern

### Zustand Store Example (`src/store/gameStore.ts`)

```typescript
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { GameState, GamePhase } from '@/types/game';

interface GameStore extends GameState {
  // Actions
  startGame: () => void;
  endGame: () => void;
  nextTurn: () => void;
  drawCard: (playerId: string) => void;
  playCard: (playerId: string, cardId: string) => void;
  reset: () => void;
}

const initialState: GameState = {
  id: '',
  phase: 'setup',
  deck: { id: '', cards: [], discardPile: [] },
  players: [],
  currentPlayerIndex: 0,
  turn: 0,
  winner: null,
};

export const useGameStore = create<GameStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        startGame: () => set({ phase: 'playing' }),

        endGame: () => set({ phase: 'ended' }),

        nextTurn: () =>
          set((state) => ({
            currentPlayerIndex:
              (state.currentPlayerIndex + 1) % state.players.length,
            turn: state.turn + 1,
          })),

        drawCard: (playerId) => {
          // Implementation
        },

        playCard: (playerId, cardId) => {
          // Implementation
        },

        reset: () => set(initialState),
      }),
      { name: 'voyage-cards-game' }
    )
  )
);
```

---

## 6. Testing Strategy

### Unit Test Example

```typescript
// src/utils/shuffle.test.ts
import { describe, it, expect } from 'vitest';
import { shuffle, createDeck } from './shuffle';

describe('shuffle', () => {
  it('should maintain the same number of cards', () => {
    const deck = createDeck();
    const shuffled = shuffle(deck);
    expect(shuffled.length).toBe(deck.length);
  });

  it('should contain all original cards', () => {
    const deck = createDeck();
    const shuffled = shuffle(deck);
    const sortedOriginal = [...deck].sort((a, b) => a.id.localeCompare(b.id));
    const sortedShuffled = [...shuffled].sort((a, b) =>
      a.id.localeCompare(b.id)
    );
    expect(sortedShuffled).toEqual(sortedOriginal);
  });

  it('should produce different orderings', () => {
    const deck = createDeck();
    const results = new Set<string>();
    for (let i = 0; i < 10; i++) {
      results.add(
        shuffle(deck)
          .map((c) => c.id)
          .join(',')
      );
    }
    expect(results.size).toBeGreaterThan(1);
  });
});
```

### Component Test Example

```typescript
// src/components/Card/Card.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Card } from './Card';

describe('Card', () => {
  const mockCard = {
    id: '1',
    suit: 'hearts' as const,
    rank: 'A' as const,
    value: 14,
    faceUp: true,
  };

  it('renders card face when faceUp is true', () => {
    render(<Card card={mockCard} />);
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('♥')).toBeInTheDocument();
  });

  it('renders card back when faceUp is false', () => {
    render(<Card card={{ ...mockCard, faceUp: false }} />);
    expect(screen.queryByText('A')).not.toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<Card card={mockCard} onClick={handleClick} />);
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledWith(mockCard);
  });
});
```

---

## 7. CI/CD Pipeline

### GitHub Actions (`.github/workflows/ci.yml`)

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Type check
        run: npm run type-check

      - name: Test
        run: npm run test:coverage

      - name: Build
        run: npm run build

  e2e:
    runs-on: ubuntu-latest
    needs: quality
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright
        run: npx playwright install --with-deps

      - name: Run E2E tests
        run: npm run test:e2e
```

---

## 8. Performance Considerations

### Card Rendering

- Use `React.memo` for Card components to prevent unnecessary re-renders
- Implement virtual scrolling for large card collections
- Use CSS transforms for animations (GPU-accelerated)

### State Updates

- Batch related state updates
- Use selectors to minimize re-renders
- Consider immer for immutable updates

### Asset Loading

- Lazy load card images
- Use sprite sheets for card faces
- Implement preloading for critical assets

---

## 9. Accessibility

- Ensure all interactive elements are keyboard accessible
- Provide ARIA labels for card descriptions
- Support screen readers with proper announcements
- Maintain focus management during gameplay
- Provide high contrast mode option

---

## 10. Security Considerations

For multiplayer games:

- Validate all game actions server-side
- Never trust client state for critical game logic
- Use secure WebSocket connections
- Implement proper session management
- Sanitize any user-generated content

---

## Summary

This document provides a foundation for building the voyage-cards project with:

1. **Clear structure** - Organized, scalable directory layout
2. **Type safety** - Comprehensive TypeScript types
3. **Testing** - Multi-level testing strategy
4. **Quality** - Linting, formatting, and CI/CD
5. **Performance** - Optimization strategies
6. **Accessibility** - Inclusive design considerations
7. **Security** - Safe development practices

These recommendations follow industry best practices and will help create a maintainable, scalable codebase.
