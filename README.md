# SAZINDA

**Your AI-powered musical ensemble.**  
Every voice deserves an ensemble.

SAZINDA is being developed as an intelligent musical companion that listens to a singer or recording, understands musical context, and builds responsive accompaniment.

## Current milestone

This repository currently contains the first responsive web interface:
- Home dashboard
- Live Studio interface preview
- Audio Studio interface preview
- Instrument Library selection UI
- My Music and Settings pages
- Responsive midnight-plum, champagne-gold and dusty-rose design

> Audio capture, pitch/rhythm analysis, real-time accompaniment, recording upload/processing and playable instrument sounds are not connected yet. These are planned engineering milestones, not current features.

## Run locally

Requirements: Node.js 20.19+ (or a compatible current LTS) and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

To create a production build:

```bash
npm run build
```

## Product direction

- Live microphone and uploaded-audio workflows
- Musical analysis: pitch, melody, beat, tempo, key/scale, rhythm and phrasing
- Adaptive accompaniment that follows pauses and musical changes
- Independent instrument selection
- Indian and Western musical traditions
- Local-first real-time audio processing where practical

## Development principles

- Keep the interface approachable; do not turn it into a complex DAW or DJ mixer.
- Treat low latency and instrument authenticity as engineering goals to benchmark, not promises.
- Use properly licensed, original or self-recorded instrument assets.
- Keep live audio playback separate from slower analysis tasks.

## Brand

SAZINDA — Every voice deserves an ensemble.
