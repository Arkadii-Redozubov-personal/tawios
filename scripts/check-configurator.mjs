import assert from 'node:assert/strict';

// Read-only smoke check: run against `next start` and again after deployment.
const origin = process.argv[2] || 'http://127.0.0.1:3000';
for (const locale of ['pl', 'uk', 'en', 'de']) {
  for (const query of ['', '?view=everyday', '?type=backpack', '?view=trendy&type=crossbody']) {
    const url = new URL(`/${locale}/create-bag${query}`, origin);
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    assert.equal(response.status, 200, `${url}: HTTP ${response.status}`);
    const html = await response.text();
    assert.match(html, /<h1\b/, `${url}: missing configurator heading`);
    assert(!html.includes('Internal Server Error'), `${url}: server error`);
    console.log(`OK ${url.pathname}${url.search}`);
  }
}
for (const name of ['textile-keychain', 'gold-pendant', 'cotton-pouch']) {
  const response = await fetch(new URL(`/images/accessories/${name}.webp`, origin));
  assert.equal(response.status, 200, `${name}: missing accessory image`);
  assert.match(response.headers.get('content-type') || '', /^image\//);
}
