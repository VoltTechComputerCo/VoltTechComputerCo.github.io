import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderProductHtml, onRequestGet} from '../functions/product.js';

const origin = 'https://volttechcomputerco.co.za';
const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
import { gunzipSync } from 'node:zlib';
import { isPublicCatalogueProduct } from '../assets/js/services/catalogue-exclusions.js';
import { publicProductSlug } from '../assets/js/services/product-permalinks.js';
const snapshot = JSON.parse(gunzipSync(fs.readFileSync('assets/data/catalogue.json.gz')));
const expected = new Map((snapshot.settings.catalogue_enabled?snapshot.products:[]).filter(isPublicCatalogueProduct).map(p=>[publicProductSlug(p),p]));
const now=Date.parse(snapshot.generatedAt);
let offers=0;
const shell = read('product.html');
const sitemap = read('sitemap-products.xml');
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const records = new Map();
for (const key of '0123456789abcdef') {
  for (const [slug, product] of Object.entries(JSON.parse(read('assets/data/product-seo/' + key + '.json')))) {
    assert.equal((slug.charCodeAt(slug.length - 1) % 16).toString(16), key);
    assert(!records.has(slug));
    records.set(slug, product);
    assert(Object.keys(product).every(field => ['name', 'brand', 'model', 'image', 'mpn', 'specs','category','sku','gtin','hz','soldOut','price','expires'].includes(field)));
    const html = renderProductHtml(shell, slug, product, now);
    assert(html?.includes('<meta name="robots" content="index, follow, max-image-preview:large">'));
    assert(html.includes('<link rel="canonical" href="' + origin + '/product?slug=' + slug + '">'));
    const structured = JSON.parse(html.match(/<script type="application\/ld\+json" data-vt-product-seo>([^<]+)<\/script>/)[1]);
    assert.equal(structured['@graph'][0].name, product.name);
    const item=structured['@graph'][0], source=expected.get(slug);
    assert(source);
    if (source.media_review_required) assert(!product.image);
    if(item.offers){
      offers++;
      assert.equal(item['@type'],'Product');
      assert.equal(item.sku,source.identifiers.sku);
      assert.equal(item.offers.priceCurrency,'ZAR');
      assert.equal(item.offers.price,Number(source.retail_price).toFixed(2));
      assert(html.includes('R '+item.offers.price));
      assert(source.stock_qty>0 && ['in-stock','low-stock'].includes(source.stock_status));
      assert(product.expires<=Date.parse(source.price_checked_at)+48*3600000);
      assert(!renderProductHtml(shell,slug,product,product.expires).includes('"offers":'));
    } else assert.equal(item['@type'],'WebPage');
  }
}
assert.deepEqual(listed, [...records.keys()].map(slug => origin + '/product?slug=' + slug).sort());
assert.deepEqual([...records.keys()].sort(),[...expected.keys()].sort());
console.log(offers+' priced products from '+records.size+' visible items');
const sample = [...records.keys()][0];
const assets = {fetch: async url => new Response(
  url.pathname === '/product' ? shell : read(url.pathname.slice(1)),
  {headers: {'Content-Type': url.pathname === '/product' ? 'text/html' : 'application/xml'}}
)};
const request = path => ({env: {ASSETS: assets}, request: new Request(origin + path), next: () => new Response(shell)});
for (const path of ['/product', '/product?slug=' + sample + '&preview=1']) {
  const response = await onRequestGet(request(path));
  assert((await response.text()).includes('content="noindex, follow"'));
}
assert.equal((await onRequestGet(request('/product?slug=not-an-item'))).status,404);
assert.equal((await onRequestGet(request('/product?slug='+sample))).status,200);
assert(!JSON.parse(read('_routes.json')).include.includes('/sitemap-products.xml'));
const untrusted = renderProductHtml(shell, 'fixture', {name: '</script><img src=x onerror="bad()"> $&'});
assert(untrusted.includes('&lt;/script&gt;'));
assert(!untrusted.includes('<img src=x'));
console.log('PASS: ' + listed.length + ' public product canonicals, sitemap membership, escaping and noindex fallbacks');
