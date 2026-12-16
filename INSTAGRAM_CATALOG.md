# Instagram catalog expansion — 16 December 2026

Source: [TAWIOS Instagram](https://www.instagram.com/_tawios_/). Reviewed all 123 post covers, compared bag silhouettes and colourways against the existing catalog, and inspected the selected product series. Brooches, gift packaging, unrelated colourways, duplicate frames and the Zara styling collages mentioned in the saddle-bag caption were excluded. The phone pouch has only a tightly cropped cover and was not published as a new model.

Added five models with ten colour variants:

| Model | Collection | Indicative PLN price | Basis |
| --- | --- | ---: | --- |
| Gathered chain shoulder bag | EVERYDAY | 380 | Comparable existing shoulder bags; no price in the selected post |
| Ruffled quilted shoulder bag | ELEGANT | 300 | Historical price in the pink model's post |
| Fringed belt bag | TRENDY | 340 | Comparable existing sling/belt bags; no price in the selected post |
| Floral flap saddle bag | TRENDY | 200 | Historical price in the rose model's post |
| Bouclé shoulder bag | EVERYDAY | 200 | Historical price in the selected post; a different cut from the existing bouclé belt bag |

All five are archive models offered for a made-to-order request, with `estimatedPrice: true`. Current reproduction availability, fabric and final price require atelier confirmation before payment. The owner can confirm a price by clearing the indicative-price checkbox in the admin. There is no automatic payment capture. Published dimensions are identified with the relevant colour where needed; unverified dimensions and fabric compositions were not invented.

Prepared 36 WebP assets: 29 for the new models and seven additions to existing galleries. Existing records retain their IDs, slugs, prices, copy, collections, variant order, cover images and original gallery order. Additions cover the floral, plum and houndstooth flap bags, navy ring backpack and peony dome backpack. Added images are editorial gallery entries, so existing listing covers and hover photos stay unchanged.

Photo-to-post provenance is in `public/images/instagram/sources.json`. The reviewed post URL inventory is in `src/server/data/instagram/reviewed-posts.json`. Images are stored locally; the storefront does not depend on expiring Instagram CDN URLs.

## Import and deployment

`node --import tsx scripts/import-instagram-catalog.ts` validates and previews an add-only import. Add `--apply` to write it to Firebase. The script backs up the current catalog into ignored `.secrets/catalog-backups/`, rejects changes made concurrently by the owner and verifies the saved document. Repeated imports do not duplicate products or photos and do not replace owner edits or recreate removed variants.

Deploy the code before applying the live import: the new validation schema and image files must exist on Netlify before Firebase records reference them. The Firebase catalog is authoritative for admin and order pricing. Local demo data receives the same additions, including a one-time migration of older local previews that preserves browser cart and wishlist state.

The three earlier non-orderable reference products remain in review mode. After this import the public review catalog contains 16 models: 13 TAWIOS models and three references. Two original drafts remain unpublished.
