# Bolir Bhasha — Architecture & Plan

## Idea
Bangladesh regional dialect (ancholik vasha) dictionary: a visitor hears a regional word and learns its standard/book Bangla meaning, with region, category, example sentence and standard translation.

## Plan
1. Curated original dataset (380 entries, 10 regions x 38) in `data/words.json` — compiled from common usage, no dictionary text copied; regional variation note on site.
2. Node + Express API (`server.js`), vanilla JS SPA (`public/`), Vercel-ready (`api/index.js`, `vercel.json`).
3. Features: hero search (Bangla + Banglish + meaning), region/category chips with counts, word cards, detail modal with same-meaning across regions, compare view grouped by standard meaning, Word of the Day, quiz with score, favorites (localStorage), copy/share, add-your-word form (localStorage + JSON export), stats.
4. Design: deep slate-indigo base, muted violet-slate accent (distinct from other sites), Hind Siliguri, responsive, calm motion.
5. Tests in `test/api.test.js`; OG image + meta.

## API
- `GET /health`, `GET /api/words?q=&region=&category=`, `GET /api/words/:id`
- `GET /api/stats`, `GET /api/compare?meaning=`, `GET /api/word-of-day`, `GET /api/quiz`
