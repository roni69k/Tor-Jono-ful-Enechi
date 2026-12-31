# Tor jonno ful enechi

**[Live Demo (GitHub Pages) → roni69k.github.io/Tor-Jono-ful-Enechi](https://roni69k.github.io/Tor-Jono-ful-Enechi/)** · **[Mirror (Vercel) → tor-jono-ful-enechi.vercel.app](https://tor-jono-ful-enechi.vercel.app/)** · **[Preview Video](preview.mp4)**

A full-screen **Three.js 3D glowing neon flowers** experience piped live through a **custom GLSL ASCII post-processing shader + dual-pass Gaussian neon bloom**, framed with a minimal **transparent liquid glass** interface. Runs 100% offline from [index.html](index.html) (`lib/three.min.js` bundled locally).

## Flowers (Pure 3D Geometry — Zero Images)

- **`bouquet`** — 9-blossom 3D dome bouquet (hero rose, 4 surrounding roses, 4 sakura blossoms, 9 curved stems, 10 leaf collar, gold satin ribbon bow & tails) with a **5.2s bouquet timelapse `assemble` animation** (all buds & stems start in place, flowers grow & bloom petal-by-petal, leaves grow alongside them, and before full bloom the gold ribbon cinches around the waist, knots, ties its bow, and drapes its tails as the blossoms finish opening).
- **`rose`** — single articulated 34-petal velvet rose with urn-shaped rose hip, calyx, thorns, 3-leaflet serrated sprigs, and **hinged petal-by-petal `bloom` animation**.
- **`sakura`** — hovering 3D spray of 9 five-petal notched cherry blossoms with golden-tipped stamens (flowers only, no tree).
- **`lotus`** — 3-tier sacred water lotus with golden seed pod and glowing emerald ripple rings.
- **`lily`** — trio of recurved Stargazer lilies with crimson freckles, stripe gradients, and golden anthers.
- **`tulip`** — trio of goblet-shaped silk tulips (rose, coral-peach, orchid) with arching leaves and golden stamens.
- **`sunflower`** — golden sunflower with a Fibonacci spiral textured seed disc, two staggered petal rings, green calyx, and veined leaves.
- **`shiuli`** — hovering Bengali autumn spray of 9 seven-petal pinwheel white blossoms with fiery orange-coral stalks.
- **Reactive neon butterflies** — 14 articulated 3D butterflies in 7 real species color palettes (Monarch, Morpho, Swallowtail, Emerald, Peacock, Luna, Ulysses) with dark wing veins/borders, flecks/eyespots, elastic flapping, cursor attraction, and radial scatter/flutter bursts (`butterflies` toggle in `tune`).

## Controls

- **Drag** full 360° around front, side, and back · **Scroll** to zoom · **Click/Tap** for 3D petal burst · **Double-click** to reset
- **Bottom liquid glass dock**: switch flowers, replay **`assemble`** / **`bloom`**, trigger **`petals`**
- **Top-left liquid glass audio box**: plays a **random soothing ambient melody** on entry (autoplays where allowed or unlocks on first tap), shows the **song poster**, lets you **search & play songs** across **YouTube** (Piped search + official YouTube IFrame Player or your optional **PixelBeats FastAPI backend**), **Audius** (full MP3), and **iTunes** (album art + 30s M4A), and **trim any clip (`start`–`end`)**.
- **Top-right glass capsule**: **`note`** (read & personalize), **`share`** (pick any flower or bouquet, attach a song + optional trimmed clip, add a custom message in English/Hindi/Bengali/digits/symbols/emoji, copy opaque `#g=...` share link with no plain-text names, message, or song in the URL, preview in an on-screen glass message card, or native mobile share), **`sound`** (quick mute/unmute), **`tune`** (`glow color`, `ascii size`, `neon bloom`, `glyphs`, `butterflies`, `raw 3d` peek, `scanlines`, `reset`, `save png`)

## Run

Open [index.html](index.html) directly in any browser, or run locally:

```bash
npx serve .
```

