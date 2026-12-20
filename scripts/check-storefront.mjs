import assert from 'node:assert/strict';

// Read-only: no orders, uploads, sign-ins or database mutations.
const origin = process.argv[2] || 'http://127.0.0.1:3000';
const failures = [];
let checks = 0;
async function check(path, inspect) {
  try {
    const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(30000) });
    assert.equal(response.status, 200, `HTTP ${response.status}`);
    await inspect?.(await response.text(), response);
    checks++;
  } catch (error) { failures.push(`${path}: ${error.message}`); }
}
const data = await (await fetch(new URL('/api/v1/products', origin))).json();
assert(Array.isArray(data.products), 'Missing public products');
for (const locale of ['pl', 'uk', 'en', 'de']) {
  for (const path of ['', '/shop', '/shop/everyday', '/shop/elegant', '/shop/trendy', '/shop/sale', '/shop?type=accessories', '/create-bag', '/about', '/contact', '/checkout', '/track-order', '/account', '/wishlist', '/admin', ...['terms', 'privacy', 'cookies', 'delivery-returns'].map(slug => `/legal/${slug}`), ...data.products.map(p => `/product/${p.slug}`)]) {
    await check(`/${locale}${path}`, html => {
      assert.match(html, new RegExp(`<html[^>]*lang="${locale}"`), 'Incorrect language');
      assert.equal((html.match(/<h1\b/g) || []).length, 1, 'Expected one page heading');
      assert.match(html, /<title>[^<]*TAWIOS[^<]*<\/title>/, 'Missing page title');
      assert(!html.includes('Internal Server Error'), 'Server error');
      if (path !== '/admin') assert.match(html, /<meta name="description" content="[^"]+"/, 'Missing description');
    });
  }
  for (const collection of ['everyday', 'elegant', 'trendy', 'sale']) {
    await check(`/${locale}/shop/${collection}`, html => {
      const actual = [...html.matchAll(/<article\b[\s\S]*?<\/article>/g)].map(m => m[0].match(/href="[^"?]*\/product\/([^"?]+)[?" ]/)?.[1]).sort();
      const expected = data.products.filter(p => collection === 'sale' ? p.previousPricePln > p.basePricePln : p.collection === collection).map(p => p.slug).sort();
      assert.deepEqual(actual, expected, 'Collection contains missing or unrelated products');
    });
  }
}
for (const material of ['cotton', 'velvet', 'woven', 'leather']) await check(`/images/configurator/material-${material}-v2.webp`, (_, response) => assert.match(response.headers.get('content-type') || '', /^image\//));
console.log(`${checks} read-only storefront checks passed; ${data.products.length} public products.`);
if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
