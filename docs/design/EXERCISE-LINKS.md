# GymPal – "Learn more" links on every exercise

## Goal
From any exercise, a beginner can open short YouTube videos or a Google search in one tap.

## What
Two buttons, auto-generated for **every** exercise (library, custom, and each alternative page). No hand-picked videos.

- **YouTube Shorts** (play icon): `https://www.youtube.com/results?search_query=<QUERY>+form+%23shorts&sp=<SHORTS_FILTER>`
  - Keep `SHORTS_FILTER` in one constant. For now use `EgIYAQ%3D%3D` ("under 4 minutes"). Omid will replace it later with YouTube's Type → Shorts value.
- **Google** (search icon): `https://www.google.com/search?q=<QUERY>+exercise+how+to`

`QUERY` = `encodeURIComponent(searchName || display name)`.
- Add an optional `searchName` field to the curated exercise data, for names that search badly. Plain, everyday English.
- Custom exercises use the name the user typed.
- Open with `target="_blank" rel="noopener noreferrer"`.

## Where
1. **Exercise page:** a "Learn more" row right under the 3 key cues box (always visible, not collapsed). Two equal buttons side by side: white, 1 px #E5E5E5 border, radius 14, 48 px tall, icon + label. Black/white only (no YouTube red or Google colours).
2. **Workout page, open exercise box:** a small "Video" link (YouTube only) next to the existing "Guide" link on the "Last …" line.

## Rules
- Always tappable. If offline (`navigator.onLine === false`) show a short toast: "Needs internet — try again when you're online". Never hide or grey out the buttons.
- Plain links only: no embedded player, no YouTube API, no keys, no tracking.
- One-time grey note under the row on the exercise page: "Videos are from YouTube creators, not checked by GymPal. If something looks unsafe, follow the safety notes above."
