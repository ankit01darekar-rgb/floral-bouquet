# Floral letters — Next.js + Three.js

A full-screen, cinematic floral storytelling site: petals assemble into a rose,
six bouquet scenes follow with petal-storm transitions, and a closing row of
all six bouquets ends on one call to action.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

Node 18.18+ is required (built with Node 22, Next 15, React 19, three r187).

## Edit content — one file

Everything you would want to change lives in **`src/data/siteContent.ts`**:
brand name, navigation, every heading / paragraph / CTA / price, scene numbers,
background, text, accent, ribbon, wrap and petal colours, bouquet image paths,
the closing section, and all animation timings (`timings`).
No component contains copy.

Interface sizes, fonts, spacing and easing are CSS variables at the top of
`src/styles/globals.css`.

## Publish content from the admin panel

Open `/admin` on the deployed site. Production publishing uses Vercel Blob so
changes persist across serverless deployments:

1. In the Vercel project, open **Storage → Create Storage → Blob** and create a
   **Private** store.
2. Connect the store to this project and its **Production** environment.
   Vercel provides the Blob credentials to the app automatically.
3. Add an `ADMIN_PASSWORD` environment variable in the Vercel project settings
   and redeploy. Visit `/admin` and sign in with username `admin` and that
   password when prompted.

Blob is available on Vercel's Hobby plan within its included usage limits.
Locally, the admin panel continues to save to `data/active-content.json`; no
Blob configuration is needed for local development.

## Bouquet images

See **`ASSETS.md`**. Until real bouquet photos are added, each scene shows a
procedural 3D bouquet as a clearly-labelled stand-in.

## Structure

```
src/
  app/                layout.tsx · page.tsx (checks which assets exist)
  data/siteContent.ts all text, colours, prices, timings
  hooks/
    useSceneController.ts  active scene, autoplay, progress, pause/resume
    usePetalAnimation.ts   petal simulation written into InstancedMeshes
  lib/
    animations.ts     shared GSAP text reveals
    threeConfig.ts    camera, layout anchors, particle budgets, bouquet recipes
    flowerGeometry.ts petal / flower / wrap / bow geometry builders
  components/
    intro/IntroAnimation.tsx       wordmark + tagline over the 3D rose
    hero/HeroExperience.tsx        the stage: backgrounds, canvas, HTML layers
    hero/HeroNavigation.tsx        header + mobile menu (Framer Motion)
    hero/HeroTypography.tsx        six scenes of real HTML text (GSAP)
    hero/HeroProgress.tsx          counter, segments, arrows, play / pause
    hero/SceneController.tsx       wheel / swipe / keyboard input (GSAP Observer)
    hero/Stamp.tsx · CursorRing.tsx
    sections/FinalBouquetSection.tsx
    three/Experience.tsx           the single <Canvas>, lights, gust, parallax
    three/FlowerParticles.tsx      intro: petals → rose → burst
    three/PetalSystem.tsx          floating petals (2 InstancedMeshes)
    three/BouquetScene.tsx         six bouquets + scene choreography
    three/RibbonAnimation.tsx      animated ribbon strip
  styles/             globals · typography · hero · components · animations · responsive
```

## Controls

Wheel, swipe, arrow keys or the progress segments change scene. Space or the
round button pauses / resumes. Click the bouquet to shake loose some petals.
Esc / Enter or "Skip intro" skips the opening.

## Notes

- The experience is one fixed screen (no page scroll), so input uses GSAP's
  `Observer` rather than `ScrollTrigger`.
- `timings.sceneDuration` defaults to 5s so the copy can be read; the reference
  film cuts every ~2.3s — set it to `2.3` to match exactly.
- Performance: petals are instanced (2 draw calls), bouquets use one shared
  petal geometry + material, particle counts adapt to the device, rendering
  stops while the tab is hidden, `prefers-reduced-motion` is honoured, and
  GSAP tweens, geometries, materials and textures are disposed on unmount.
- The console shows one `THREE.Clock … deprecated` warning; it comes from
  inside React Three Fiber, not from this project's code.
