# Next.js Concepts Testing

A playground project for experimenting with Next.js App Router concepts and patterns.

## Tech Stack

- **Next.js** 15 (App Router, Turbopack)
- **React** 19
- **TypeScript** 5
- **Tailwind CSS** 3
- **Biome** (formatter & linter)

## Getting Started

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Test Pages

Each test page lives under `src/app/tests/` and explores a specific Next.js concept:

| Route | Concept |
|-------|---------|
| `/tests/lcp_streaming` | **LCP & Suspense Streaming** — compares page-level vs component-level Suspense and their impact on Largest Contentful Paint |
| `/tests/no_ssr_layout` | **No SSR in Layout** — disabling SSR for specific components using `next/dynamic` |
| `/tests/react_use_api` | **React `use` API** — experimenting with the React 19 `use()` hook |
| `/tests/unauthorized` | **Auth Interrupts** — Next.js `unauthorized()` flow via `authInterrupts` experimental flag |

## Project Structure

```
src/app/
├── layout.tsx              # Root layout
├── page.tsx                # Home page with links to all tests
└── tests/
    ├── lcp_streaming/      # Suspense streaming vs blocking
    ├── no_ssr_layout/      # Dynamic imports, no SSR
    ├── react_use_api/      # React use() API
    └── unauthorized/       # Auth interrupts
```
