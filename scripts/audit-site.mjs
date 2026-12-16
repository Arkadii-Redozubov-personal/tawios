import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// Run against a local production server. The order checks create demo snapshots only.
const origin = process.argv[2] || 'http://127.0.0.1:3100';
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname), 'Use a loopback test server');
const preview = process.argv.includes('--preview');
const locales = ['uk', 'en', 'pl', 'de'];
const failures = [];
const pages = [];
const internalPaths = new Set();
const publicPaths = ['', '/shop/everyday', '/shop/elegant', '/shop/trendy', '/shop/sale', '/about', '/contact'];
const privatePaths = ['/account', '/wishlist', '/checkout', '/track-order', '/admin',
  ...['privacy', 'cookies', 'terms', 'delivery-returns'].map((s) => `/legal/${s}`)];
const canonicalOrigin = process.env.NEXT_PUBLIC_SITE_URL || 'https://tawios.pl';
const request = (pathname, options = {}) => fetch(new URL(pathname, origin), {
  ...options, headers: { 'User-Agent': 'Googlebot', ...options.headers }, redirect: 'manual',
});
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => {
  return Object.fromEntries([...m[0].matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1].toLowerCase(), a[2]]));
});
async function check(name, run) {
  try { await run(); } catch (error) { failures.push(`${name}: ${error.message}`); }
}
const productsResponse = await request('/api/v1/products');
assert.equal(productsResponse.status, 200);
const { products, demoMode } = await productsResponse.json();

for (const locale of locales) {
  for (const suffix of [...publicPaths, ...privatePaths, ...products.map((p) => `/product/${p.slug}`)]) {
    const pathname = `/${locale}${suffix}`;
    await check(pathname, async () => {
      const response = await request(pathname);
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, new RegExp(`<html[^>]+lang="${locale}"`));
      assert.equal((html.match(/<h1\b/g) || []).length, 1, 'Expected exactly one h1');
      const meta = tags(html, 'meta');
      const links = tags(html, 'link');
      const title = html.match(/<title>(.*?)<\/title>/s)?.[1];
      assert(title && title.includes('TAWIOS'), 'Missing branded page title');
      const robots = meta.find((m) => m.name === 'robots')?.content;
      const noindex = preview || privatePaths.includes(suffix);
      assert(robots?.split(/,\s*/).includes(noindex ? 'noindex' : 'index'), `Unexpected robots: ${robots}`);
      if (suffix !== '/admin') {
        assert(meta.some((m) => m.name === 'description' && m.content), 'Missing description');
        assert.equal(links.find((l) => l.rel === 'canonical')?.href, `${canonicalOrigin}${pathname}`);
        for (const language of [...locales, 'x-default']) {
          assert(links.some((l) => l.hreflang === language &&
            l.href === `${canonicalOrigin}/${language === 'x-default' ? 'uk' : language}${suffix}`),
          `Missing hreflang ${language}`);
        }
        assert.equal(meta.find((m) => m.property === 'og:url')?.content, `${canonicalOrigin}${pathname}`);
        assert.equal(meta.find((m) => m.name === 'twitter:card')?.content, 'summary_large_image');
        assert.equal(meta.find((m) => m.property === 'og:title')?.content, title);
      }
      for (const script of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
        const values = JSON.parse(script[1]);
        for (const value of Array.isArray(values) ? values : [values]) {
          if (value['@type'] === 'Product') assert(!value.offers, 'Demo must not advertise real offers');
        }
      }
      for (const link of tags(html, 'a')) {
        if (link.href?.startsWith('/')) internalPaths.add(link.href.split('?')[0].split('#')[0]);
      }
      pages.push({ pathname, title, robots });
    });
  }
}
// Verify server-rendered collection and subcategory results, including direct links before hydration.
for (const locale of locales) {
  await check(`Direct catalog entry /${locale}/shop`, async () => {
    const response = await request(`/${locale}/shop`);
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), `/${locale}/shop/everyday`);
  });
  await check(`Legacy order entry /${locale}/order`, async () => {
    const response = await request(`/${locale}/order`);
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), `/${locale}/checkout`);
  });
  for (const collection of ['everyday', 'elegant', 'trendy', 'sale']) {
    const expected = products.filter((p) => collection === 'sale' ? p.previousPricePln > p.basePricePln : p.collection === collection);
    const sections = collection === 'everyday' ? ['backpacks', 'bags', 'small-bags'] : collection === 'trendy' ? ['backpacks', 'bags', 'shoulder-bags'] : [];
    for (const section of [null, ...sections]) {
      const pathname = `/${locale}/shop/${collection}${section ? `?section=${section}` : ''}`;
      await check(`Collection results ${pathname}`, async () => {
        const html = await (await request(pathname)).text();
        const selected = section ? expected.filter((p) => p.catalogSection === section) : expected;
        assert.equal((html.match(/<article\b/g) || []).length, selected.length, 'Incorrect server-rendered collection result');
        const lastProduct = html.lastIndexOf('</article>');
        const description = html.indexOf('<section aria-labelledby="collection-description-title"');
        const customForm = html.indexOf('id="shop-custom-name"');
        assert(description > lastProduct, 'Collection description must follow products');
        assert(customForm > description, 'Custom order form must follow collection description');
        assert(!html.includes('Podgląd układu katalogu'), 'Preview notice must not appear in the storefront');
      });
    }
  }
}
for (const pathname of internalPaths) await check(`Link ${pathname}`, async () => {
  const response = await request(pathname);
  assert([200, 307, 308].includes(response.status), `Broken internal link: HTTP ${response.status}`);
});
for (const locale of locales) for (const slug of ['crescent-hobo-bag', 'structured-belt-bag', 'does-not-exist']) {
  await check(`404 /${locale}/product/${slug}`, async () => {
    assert.equal((await request(`/${locale}/product/${slug}`)).status, 404);
  });
}
await check('Invalid locale', async () => assert.equal((await request('/fr/shop')).status, 404));
await check('Root redirect', async () => {
  const response = await request('/');
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('location'), '/uk');
});
await check('Sitemap', async () => {
  const response = await request('/sitemap.xml');
  assert.equal(response.status, 200);
  const xml = await response.text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(urls.length, preview ? 0 : locales.length * (publicPaths.length + products.length));
  assert(!urls.some((url) => /\/(admin|checkout|cart|wishlist|track-order|account|legal)(\/|$)/.test(url)));
  assert(!xml.includes('tawios.example'));
});
await check('Query canonical', async () => {
  for (const pathname of ['/pl/shop/everyday?section=backpacks', `/pl/product/${products[0].slug}?color=deep-plum`]) {
    const html = await (await request(pathname)).text();
    assert.equal(tags(html, 'link').find((l) => l.rel === 'canonical')?.href, `${canonicalOrigin}${pathname.split('?')[0]}`);
  }
});
await check('Legacy catalog and workshop redirects', async () => {
  for (const [pathname, destination] of [['/pl/cart', '/pl/shop/everyday'], ['/pl/shop?collection=trendy&category=crossbody', '/pl/shop/trendy?section=shoulder-bags'], ['/uk/workshops', '/uk/shop']]) {
    const response = await request(pathname);
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), destination);
  }
  assert.equal((await request('/pl/shop/unknown')).status, 404);
});
if (demoMode) await check('Order API (demo only)', async () => {
  const input = { orderMode: 'request', locale: 'pl', displayCurrency: 'PLN',
    customer: { fullName: 'Audit Test', email: 'audit@example.com', phone: '00000000' },
    items: [{ productId: products[0].id, variantId: products[0].variants[0].id, quantity: 2, price: 1 }] };
  const post = (body) => request('/api/v1/orders', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const response = await post(input);
  assert.equal(response.status, 201);
  assert.match(response.headers.get('x-robots-tag'), /noindex/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const data = await response.json();
  assert.equal(data.order.baseTotalPln, products[0].basePricePln * 2);
  assert.equal(data.order.demoMode, true);
  assert.equal(data.order.paymentStatus, 'demo_unpaid');
  assert.equal((await post({ ...input, items: [] })).status, 400);
  assert.equal((await post({ ...input, orderMode: 'online_demo' })).status, 400);
  assert.equal((await post({ ...input, items: [{ ...input.items[0], variantId: 'unknown' }] })).status, 400);
});
if (!demoMode) await check('Protected Firebase APIs', async () => {
  for (const pathname of ['/api/v1/admin/store', '/api/v1/admin/submissions', '/api/v1/account']) {
    const response = await request(pathname);
    assert.equal(response.status, 401);
    assert.match(response.headers.get('x-robots-tag'), /noindex/);
    assert.match(response.headers.get('cache-control'), /no-store/);
  }
});
// Check every source-referenced local photograph, including pages outside the published catalog.
const imagePaths = new Set();
// Catalog media can be imported from JSON, rather than written as TS string literals.
for (const product of products) for (const variant of product.variants) for (const image of variant.images) {
  if (image.url.startsWith('/images/')) imagePaths.add(image.url);
}
function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (/\.tsx?$/.test(file)) {
      for (const image of readFileSync(file, 'utf8').matchAll(/['"](\/images\/[^'"]+)['"]/g)) imagePaths.add(image[1]);
    }
  }
}
walk('src');
for (const image of imagePaths) await check(`Image ${image}`, async () => {
  assert(existsSync(`public${image}`), 'Missing local image');
  const response = await request(image);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') || '', /^image\//);
});
console.log(JSON.stringify({ mode: preview ? 'preview' : 'launch', pagesChecked: pages.length,
  internalLinksChecked: internalPaths.size, imagesChecked: imagePaths.size,
  publishedProducts: products.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
