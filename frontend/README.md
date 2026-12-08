# New Valley Hub — Frontend (React 19.2 + Vite 7 + Tailwind 4 PWA)

Production frontend SPA for **[New Valley Hub](https://newvalley.kareemmas3ud.me)** — full bilingual AR/EN (RTL/LTR) localization, Obsidian & Royal Desert Gold design system, clustered Leaflet map, `@google/model-viewer` 3D/AR museum, Royal Hieroglyphic Souvenir Studio, Neural Audio Guide, Voice Am Sa3eed, and Workbox offline PWA caching.

For complete architecture, API documentation, and backend setup, see the root [README.md](../README.md).

## Commands

```bash
npm install        # Install dependencies
npm run dev        # Start Vite dev server at http://localhost:5173
npm run lint       # Run ESLint (0 errors / 0 warnings)
npm run build      # Build production bundle + Workbox dist/sw.js
```

## Environment Variables (`frontend/.env`)

```env
VITE_API_URL=http://127.0.0.1:8000
```
