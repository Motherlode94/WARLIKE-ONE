# WARLIKE ONE

Playable web hub prototype. Run npm install and npm run dev. ZQSD/WASD/arrows move, mouse pointer lock rotates, E interacts, V toggles FPS/TPS, M opens the map directory. Mobile directional controls included.

Six districts, procedural buildings, collision boundaries and proximity interaction. Current destinations are known GitHub repositories, **not verified production app URLs**. The prototype uses Three.js directly; WarLike Engine integration, authenticated session, asset inventory, interiors, avatar customization and multiplayer are future milestones. Cloudflare Pages: build command `npm run build`, output directory `dist`. The page also works when the repository root is served as-is: `index.html` links `src/style.css` directly and an import map points `three` to the vendored copy in `vendor/three/` (Three.js 0.180.0, MIT).
