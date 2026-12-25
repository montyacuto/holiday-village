# Winterpost wardrobe

Apply these instructions when generating, replacing, or fitting wardrobe art, adding outfits, or changing avatar rendering or motion. A piece is ready when it fits the shared rig, works with other pieces, and passes the visual and automated checks below.

## Plan the cut before generating art

- Pick a similar working item. Inspect its WebP, catalog entry, rendering code, and worn appearance. Identify the attachment points, openings, moving parts, and which edges pass behind the body or other clothes.
- Follow the painted winter paper-doll style in [wardrobe sprites](art/wardrobe-sprites.md), [winter collection](art/winter-collection.md), and [Encore](art/encore.md). Request isolated, complete, straight-on cutouts with transparent openings and clear gutters. Keep skin, mannequins, labels, shadows outside the silhouette, and neighboring artwork out of the print.
- Generate independently wearable tops, bottoms, shoes, and accessories. Separate long sleeves from torsos, leave open jackets transparent through the center, and draw one side-view shoe pointing right. Supply separate parts for asymmetric pairs and a complete thumbnail for multipart pieces.
- Inspect the extracted alpha edges and seams at high magnification. Clean or regenerate clipped, distorted, or contaminated prints. Save fitted WebPs in `site/assets/print/` and record the generation prompts in `art/`. Measure the final crop before setting anchors or masks.

## Fit the item to the shared rig

Append entries in `site/js/wardrobe.js`. Preserve catalog order and existing art IDs because saved recipients use indices and accessory IDs. Keep retired positions reserved with `replacedBy`. Sort the visible choices independently of saved order. Build presets with `outfit()`. A complete preset supplies all its own accessories. Individual changes preserve compatible items. For a new slot, connect the wardrobe groups in `app.js`, loading in `art.js`, and the renderer.

Use `prepareAvatar()` → `drawRigged()` for previews, rehearsal, and gameplay. Take joints and transforms from `site/js/rig.js`. Fit in rig coordinates, independent of CSS size and device scale. Keep the head, joint positions, and bone lengths consistent across looks. Cache prepared masks and textures for reuse across frames.

Check how the closest example draws each part. Some paths assume a specific trouser cut, jewelry shape, or hair silhouette. Give the new item its own fit data where needed. A catalog entry can load successfully while the worn piece is invisible or uses another garment's shape.

| Piece | Fit and layering requirements |
| --- | --- |
| Tops | Register each print in `cuts` in `site/js/rig-figure.js`. Trace neck, arm and cuff landmarks in the normalized 200 × 200 print space where applicable. Put the back collar behind the neck and the front over the chest. Join sleeve caps with `sewCap()` and bend long sleeves around both arm bones with rounded elbows. |
| Strapped bodices | Follow `fern-bodice`, `gothic-bodice`, and `sugarplum-top`. Tune `strapWidth` and `fittedPanel()` to the shoulder slope and `shoulderRise`. Keep armholes fitted and the waist anchored. The current strap path uses `tucked: true`. |
| Outer layers | Use the `outer` slot and register `outerFits`. Fit the inside mask, sleeve coverage, and hem to the print. Keep the shirt visible through openings. Hide covered sleeves, including puff sleeves, while preserving exposed sleeves under vests. Join draped fabric to the side seam. Draw outer panels over every waistband, even with tucked tops. |
| Bottoms and shoes | Fit the waistband over tucked tops and under loose ones. Register both legs of long pants in `trouserStrips`, including any drift of the outer stripe. Keep skirt lining over the raised thigh. Articulate shorts and trousers on each leg. Use `figure.js` for ankle pivots, mirroring, and open insteps that reveal the selected complexion. |
| Hairstyles | Append the style in `rules.js`, add its grayscale print, and register its bounds and front locks in `portrait.js`. Check `crownFit` in `rig-accessories.js` for bands, pins and earmuffs. Fit the preview and the mirror on the same face. |
| Accessories | In `rig-accessories.js`, attach each piece to its moving body part. Split neckwear into back and front passes. Fit headwear per hairstyle, tuck earring and glasses details under hair, and keep eyes clear. Match hip attachments to the actual belt. Check cuffs, warmers, bracelets, and shoes together. |

## Verify every changed piece

1. Extend the relevant cases in `tests/wardrobe-fit.spec.js`, `tests/rehearsal.spec.js`, `tests/avatar.spec.js`, or `tests/rules.test.js`. Check which lists name items explicitly. Include each new ID in applicable coverage. Test visible edges and occlusion as well as joint centers. Use contrasting skin tones to distinguish skin from cloth.
2. Run `npm test` and `npm run test:browser` from the repo root. Both iPhone WebKit and Chromium must pass. For a fresh checkout, run `npm ci` and `npx playwright install chromium webkit` first.
3. Inspect actual renders at phone size and enlarged. Check the standing mirror and the ballet result bow. In **Wardrobe → Try moves**, play and scrub both clips through the opening arms, overhead reach, bent-knee windup, full kick, and return. Look between keyframes for gaps, spikes, floating straps, unintended skin exposure, stray fabric, jitter, or clipping at the frame edge.
4. Check each piece individually, in any matching preset, and in contrasting combinations. Pair tops with outer layers and different waistband types. Pair new layers with strapped, puff-sleeved, short-sleeved, and long-sleeved tops. Check head items on every hairstyle and accessories stacked with compatible neighbors.
5. Confirm thumbnails, mirror, both games, and the saved look after reload agree. Fix failures at the print, mask, anchor, or draw order and repeat the affected checks. Report the combinations inspected and any checks still unverified.
