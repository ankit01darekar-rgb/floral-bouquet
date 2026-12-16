# Asset manifest

The site runs today with **procedural 3D bouquets** (built from instanced petal
meshes in `src/lib/flowerGeometry.ts`). They are stylised stand-ins, not
photographs. To get the photographed-luxury look of the reference, supply the
files below — each one is picked up automatically as soon as it exists at the
path named in `src/data/siteContent.ts`. No unrelated stock image is ever
substituted for a missing file.

## Required for the photographic look (6 files)

Transparent background, bouquet upright and centred, tightly cropped, lit from
the upper right, portrait ratio about 3:4, at least 1600 × 2100 px, WebP (or PNG).
Shoot / render all six with the same camera height and scale so they line up
in the closing row.

| Scene | Path | Contents |
| --- | --- | --- |
| 01 | `public/images/bouquets/red-roses.webp` | red roses / ranunculus, cream paper, red ribbon |
| 02 | `public/images/bouquets/pink-bouquet.webp` | soft pink mixed flowers, pale pink paper, pink ribbon |
| 03 | `public/images/bouquets/yellow-bouquet.webp` | yellow + orange flowers, cream paper, golden ribbon |
| 04 | `public/images/bouquets/blue-bouquet.webp` | blue hydrangea + lavender / delphinium, white paper, pale blue ribbon |
| 05 | `public/images/bouquets/white-bouquet.webp` | white flowers, minimal cream paper, white ribbon |
| 06 | `public/images/bouquets/romantic-pink.webp` | pink mixed flowers, pink paper, pink ribbon |

## Optional

| Path | Used for |
| --- | --- |
| `public/models/flowers/*.glb` | A real 3D bouquet. Set `bouquetModel: "/models/flowers/your-file.glb"` on a slide; it then takes priority over the image. Models are auto-scaled to the bouquet height. |
| `public/images/petals/*.webp` | Soft, blurred petal sprite for the out-of-focus foreground layer. Set `petalTexture` on a slide. White/grey image with alpha — it is tinted with the scene's `petalColors`. |
| `public/images/logos/` | A logo file, if you replace the text wordmark. |
| `public/images/textures/`, `public/images/backgrounds/`, `public/models/ribbons/` | Reserved, not read by the code yet. Backgrounds are CSS gradients and ribbons are generated geometry. |

## Important

File existence is checked on the server in `src/app/page.tsx`. In `npm run dev`
a new file shows up on refresh; for production run `npm run build` again after
adding or removing assets.
