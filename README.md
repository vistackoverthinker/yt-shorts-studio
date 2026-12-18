# ShortsForge Studio

Turn long-form YouTube videos into **9:16 YouTube Shorts & Instagram Reels**, build **transformative commentary** that complies with YouTube Partner Program (YPP) Reused Content guidelines, and generate a complete **YouTube Channel Launch Kit**.

## Features

- **YouTube Link Analyzer (`/api/youtube`)**: Parses any YouTube link (`watch?v=`, `youtu.be/`, `live/`, `shorts/`), fetches metadata/chapters via `yt-dlp` (with oEmbed fallback), and generates high-retention 15–60s clip candidates.
- **9:16 Vertical Studio & MP4 Renderer (`/api/clip`)**:
  - **Split Reaction** (top source video + bottom commentary/hook layer)
  - **Blur Fit** (blurred 9:16 background + sharp centered 16:9 frame)
  - **Center Crop** (full-bleed 1080×1920 vertical crop)
  - Burns in your hook banner and renders `1080×1920` `.mp4` files using `yt-dlp` + `ffmpeg`.
- **Legal & YPP Monetization Audit**:
  - Scores each clip (`0–100`) against YouTube Partner Program Reused Content rules (rights basis, original commentary, visual transformation, captions, attribution, <= 60s duration).
  - Generates ready-to-paste description attribution & Fair Use / commentary disclaimers.
- **YouTube Channel Generator**:
  - Generates channel name ideas, `@handle`, niche positioning, SEO bio, content pillars, monetization strategy, and a weekly Shorts/Reels posting schedule.
  - Exportable as `.md` or `.json`.

## Prerequisites (for local MP4 rendering)

The UI, clip planner, monetization scorer, and channel generator work out of the box with Node.js. To render downloadable `1080×1920` MP4 clips locally on macOS:

```bash
brew install yt-dlp ffmpeg
```

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy to the Web (Railway / Render / Fly.io)

This repo includes a `Dockerfile` with **Node.js, `yt-dlp`, and `ffmpeg`** pre-installed so 9:16 MP4 rendering works on the web:

1. Create a new project on **Railway** or **Render** (Web Service -> Docker).
2. Connect `vistackoverthinker/yt-shorts-studio` (`main` branch).
3. Deploy — the container exposes port `3000` (and honors the platform's `PORT` env var).
