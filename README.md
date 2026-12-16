# TAWIOS — Author Handmade Textile Bags Storefront (DEMO)

Interactive custom e-commerce DEMO storefront and owner Admin CMS preview built for **TAWIOS** (author handmade non-leather textile bags) according to Technical Specification v1.2 and client visual materials.

## Firebase integration

The active backend option is Firebase Authentication + Cloud Firestore, with Netlify
Free planned for Next.js hosting. See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for
setup, owner UID authorization, environment variables, tests and remaining demo features.
`STORE_BACKEND=demo` keeps the original browser demo; `STORE_BACKEND=firebase` uses
the shared database and protected server APIs. Payments and carrier APIs are not connected.

## Implemented Architecture & Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript (`strict: true`)
- **Styling**: Custom design system on Tailwind CSS v4 (`src/styles/globals.css`) built directly from TAWIOS brand materials (`#C3CCD6`, `#D8B3C7`, `#A06E83`, `#7F7D5E`, `#344E4F`, `#FFFFFF`, `#F2F4F6`)
- **Typography**: `Bona Nova` (display) & `Manrope` (body/UI with `tabular-nums`) supporting Ukrainian (`uk`), English (`en`), Polish (`pl`), and German (`de`)
- **Validation**: `zod` schemas on client & `/api/v1/*` route handlers
- **Testing**: `vitest` unit/integration tests covering currency separation, variant photo integrity, i18n fallbacks, and server-side PLN pricing
- **Earlier self-hosting blueprint (unused by the Firebase application)**:
  - `prisma/schema.prisma` — target PostgreSQL relational schema
  - `infrastructure/` — `Dockerfile`, `docker-compose.yml`, and `Caddyfile` for self-hosted VPS deployment

## Key DEMO Capabilities

1. **4 Confirmed Languages (`UK`, `EN`, `PL`, `DE`)**: Prominent Globe switcher in the header on both desktop and mobile (`/[locale]/...`), preserving equivalent sub-routes and saving locale preference.
2. **Base Currency `PLN` + Extensible Conversion**: `PLN` is locked as base and checkout settlement currency. Users can switch display currencies (`EUR`, `USD`, `UAH`, or new currencies added in Admin) with explicit separation between indicative display totals and actual PLN settlement totals at checkout.
3. **Color-Linked Photo Galleries + Lightbox**: Selecting a color switches strictly to that variant's photos (with `2×` lightbox zoom) and renders a safe neutral fallback if photos are pending. A 2D silhouette prototype exists in the source but is not connected to the current storefront.
4. **Verified Product Characteristics + Owner Admin Demo (`/[locale]/admin`)**: Only source-verified attributes are displayed. The interactive Admin Demo lets the owner edit names/descriptions across all 4 languages, add/edit/delete characteristics, add color variants, adjust currency rates/rounding, and inspect demo order snapshots.
5. **Short Guest Checkout Simulation (`/[locale]/checkout`)**: Demonstrates both Scenario A (quick Order Request without address/card) and Scenario B (compact guest Online Checkout preview) with server-side PLN calculation.
6. **Instagram Integration**: Direct brand links and gallery strip linking to `https://www.instagram.com/_tawios_/`.

## Local Development & Verification

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
npm run start
```

## Earlier PostgreSQL blueprint

These variables apply only to the unused PostgreSQL/VPS blueprint. For the active Firebase path use `.env.example` and `FIREBASE_SETUP.md`:

- `DATABASE_URL` — PostgreSQL connection string for Prisma
- `NEXT_PUBLIC_SITE_URL` — Canonical site origin for `sitemap.xml` and `robots.txt`
- Payment PSP / SMTP secrets — configured on VPS outside source control

## SEO configuration

The planned primary origin is **https://tawios.pl** (the domain is not yet registered).
Copy `.env.example` to `.env.local` for local configuration. Canonicals, language
alternates, social previews and structured data share this single origin.

- `NEXT_PUBLIC_SITE_URL=https://tawios.pl` — use an HTTP(S) origin without a path.
- `SITE_INDEXABLE=false` — default for the current demo. Pages emit `noindex` and
  the sitemap is empty. Crawling HTML remains allowed so bots can read `noindex`.
- `SITE_INDEXABLE=true` — enable **only for the intended public launch**, then rebuild.
  The sitemap contains published products and the five public page types in all
  four languages, with reciprocal language alternates and product image URLs.
- `GOOGLE_SITE_VERIFICATION` — optional Search Console HTML verification token.

Account, wishlist, cart, checkout, tracking, admin and unfinished legal pages remain
`noindex` even after launch. Product schema intentionally omits `Offer` data while
prices, stock and checkout are simulated. No prices or reviews are invented for SEO.

The locale layout renders the actual `<html lang>` on the server. Separate root
layouts for entry redirects and localized routes preserve static rendering; changing
language crosses root layouts and reloads the document, while browser storage keeps
the demo cart and preferences.

For Docker builds, pass SEO settings as build arguments **and** runtime environment
variables (already wired in `infrastructure/docker-compose.yml`). From the repository:

```bash
docker compose --env-file .env.local -f infrastructure/docker-compose.yml up --build -d
```

Set `DOMAIN=tawios.pl` in the deployment environment after DNS points to the server.
The current PostgreSQL container/schema are a blueprint: the application does not
yet persist its catalog or orders there. Domain/DNS provisioning, Search Console
verification, sitemap submission and real payment/email integrations are separate
launch steps; none are performed by local SEO configuration.

See [AUDIT.md](./AUDIT.md) for the page-by-page audit, remaining demo functions,
architecture findings, and launch priorities.

### Catalog preview (16 December 2026)

Run `npm run dev:preview -- --hostname 127.0.0.1 --port 3000` to review the collection-first catalog locally. This command uses the demo backend and a separate browser storage key (`tawios_catalog_preview_v1`). It does not write products, prices, orders or inquiries to Firebase.

The catalog entry `/pl/shop` redirects directly to `/pl/shop/everyday`; collection pages are `/pl/shop/everyday`, `/pl/shop/elegant`, `/pl/shop/trendy` and `/pl/shop/sale`. There is no intermediate collection selection page. Collection descriptions follow the products, with the shared custom-order form below. The Order action opens the cart drawer when empty and checkout when it contains products. Legacy `/pl/order` URLs redirect to checkout; entering checkout with an empty cart opens the drawer. All routes have Ukrainian, English, Polish and German equivalents. Old collection query URLs and `/workshops` redirect to the new catalog.

The preview adds two contemporary evening-bag references from Pexels and one example everyday hobo using client photos, plus two illustrative promotions. Reference products cannot be ordered. Image credits, source links, license links and review dates are in `public/images/preview/credits.json`; authors and sources are also linked on their product pages. These examples are never included in the normal seed or the Firebase catalog. The two museum images have been removed.

Netlify's production context currently sets the non-secret build flag `NEXT_PUBLIC_CATALOG_PREVIEW=true` for client review. This applies the same presentation overlay to the public Firebase catalog and product pages, without replacing the backend or persisting examples/discounts. Existing owner prices, discounts and edits take precedence. Admin APIs and order calculations continue to use the original Firebase catalog. A published real hobo suppresses its preview duplicate. Reference pages remain noindex and are excluded from the sitemap. Set the flag to `false` and rebuild for the final store launch.

Real catalog records remain backwards compatible. The new primary `collection` and optional collection-specific `catalogSection` supersede multiple style selections. The compatibility `collections` array contains at most one effective entry after migration. `basePricePln` remains the current price used by the server, cart and checkout; optional `previousPricePln` enables SALE only when higher than the current price.

Review and deploy the new code before saving the new product fields to the shared Firebase catalog: the previously deployed strict schema cannot read the new fields. No shared-data migration has been run as part of this local preview.

Checkout now offers one standard delivery flow with a searchable, localized country selector and product thumbnails in the summary. `orderMode: standard` requires a full delivery address and a `paymentMethod` preference (`card`, `blik` or `wallet`). The preference is saved and displayed in order confirmation, the customer profile and owner submissions. It does not authorise or charge a payment; Firebase orders remain `unpaid`. Legacy request and demo records remain readable. Payment gateway integration is still a separate step.
