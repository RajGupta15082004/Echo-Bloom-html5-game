# Echo Bloom

An original, zero-dependency HTML5 Canvas 2D puzzle-adventure game built for [CrazyGames](https://developer.crazygames.com/).

All visuals are rendered procedurally with Canvas 2D, and all sound effects and ambient music are synthesized in real time using the WebAudio API—no external images, fonts, or audio files required.

## Project Structure

```text
Echo-Bloom-html5-game/
├── index.html                  # Game shell, HUD, menus, and responsive layout
├── style.css                   # Dark bioluminescent UI styling & mobile touch layout
├── game.js                     # Full game engine, 15 levels, procedural art & WebAudio synth
├── SUBMISSION.md               # Ready-to-paste CrazyGames store metadata & How to Play
├── README.md                   # Local setup, packaging, and CrazyGames submission guide
└── assets/
    ├── cover-landscape.html    # 1920×1080 landscape cover generator (+ PNG download)
    ├── cover-portrait.html     # 800×1200 portrait cover generator (+ PNG download)
    └── cover-square.html       # 512×512 square thumbnail generator (+ PNG download)
```

## How to Run Locally

No build step or package manager is needed:

1. Open `index.html` directly in any modern browser (Chrome, Firefox, Safari, Edge), **or**
2. Run a local static server from the project folder:
   ```bash
   python3 -m http.server 8000
   ```
   Then visit `http://localhost:8000`.

## Exporting Cover Art

Open each file in `assets/` (`cover-landscape.html`, `cover-portrait.html`, `cover-square.html`) in your browser and click **Download PNG** to save exact-dimension PNG files (`1920×1080`, `800×1200`, `512×512`) for CrazyGames.

## How to Zip & Upload to CrazyGames

1. Create a `.zip` archive containing **only the playable game files** at the root of the zip (`index.html` must be at the top level, not inside a nested folder):
   ```bash
   zip -r echo-bloom-crazygames.zip index.html style.css game.js
   ```
2. Go to [developer.crazygames.com](https://developer.crazygames.com/) and sign in.
3. Click **Submit my game**.
4. Upload `echo-bloom-crazygames.zip`.
5. Paste the title, short/long descriptions, tags, and **How to Play** text from `SUBMISSION.md`.
6. Upload the three exported cover PNGs from `assets/`.
7. Test the game in the CrazyGames developer preview (desktop & mobile) and submit for review.

## What the CrazyGames Review Team Checks

- **Gameplay:** Clear objective within the first 15–30 seconds, fair difficulty curve, no soft-locks, satisfying feedback, and replayability (stars/level progression).
- **Controls:** Responsive keyboard (`WASD`/Arrows + `Space`), mouse click, and mobile touch controls (virtual joystick + pulse button) with no accidental page scrolling.
- **Stability:** Fast load time (< 3s), small bundle size (< 5 MB), zero console errors, resize-safe across portrait/landscape viewports, and working mute/pause controls.

---

## TODO: CrazyGames SDK Integration (Post–Full Launch & QA Approval Only)

> **Important:** Do **not** add ads or ad calls during Basic Launch (Basic Launch has ads disabled). Integrate the CrazyGames SDK only after Full Launch and QA approval.

When ready for Full Launch:
1. Add the CrazyGames SDK script to `index.html`:
   ```html
   <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>
   ```
2. Initialize `await window.CrazyGames.SDK.init()` on startup.
3. Call `window.CrazyGames.SDK.game.gameplayStart()` when a level begins and `gameplayStop()` on pause, level complete, or game over.
4. Call `window.CrazyGames.SDK.game.happytime()` when a player earns 3 stars or completes a zone.
5. Optionally add midgame/rewarded ad hooks via `window.CrazyGames.SDK.ad.requestAd(...)` while muting `AudioEngine` and pausing the loop during ad playback.
