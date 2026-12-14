import {productCopy} from '../assets/js/components/product-copy.mjs';
import { isPublicCatalogueProduct, normalizePublicCategory } from '../assets/js/services/catalogue-exclusions.js';
import { arcticOfferEnd, isArcticOffer } from '../assets/js/services/arctic-christmas.js';
import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {productCanonicalUrl, publicProductSlug} from '../assets/js/services/product-permalinks.js';

const origin = 'https://volttechcomputerco.co.za';
const folder = new URL('../assets/data/product-seo/', import.meta.url);
const catalogue = JSON.parse(gunzipSync(await fs.readFile(new URL('../assets/data/catalogue.json.gz', import.meta.url))));
if (catalogue.schemaVersion !== 1 || typeof catalogue.settings?.catalogue_enabled !== 'boolean' || !Array.isArray(catalogue.products)) {
  throw new Error('Unexpected public catalogue format');
}
const shardKey = slug => (slug.charCodeAt(slug.length - 1) % 16).toString(16);
const shards = Object.fromEntries([...('0123456789abcdef')].map(n => [n, {}]));
const urls = [];
const clean = value => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
const text = value => clean(value).slice(0, 240);
function httpsImage(value) {
  try {
    if (!value) return '';
    const url = new URL(value, origin);
    if (url.protocol === 'https:' && !url.username && !url.password &&
        (url.origin !== origin || url.pathname.startsWith('/assets/'))) return url.href;
  } catch {}
  return '';
}
// A supplier flag or an old list price alone is not a purchasable offer.
function listing(p) {
  const checked = Date.parse(p.price_checked_at);
  const generated = Date.parse(catalogue.generatedAt);
  const expires = Math.min(checked + 48*3600000, generated + 24*3600000,
    isArcticOffer(p) ? arcticOfferEnd : Infinity);
  const price = Number(p.retail_price);
  if (!(checked <= generated + 60000 && generated < expires &&
      ['in-stock','low-stock'].includes(p.stock_status) && Number.isInteger(p.stock_qty) &&
      p.stock_qty > 0 && p.currency === 'ZAR' && Number.isFinite(price) && price > 0)) return {};
  return {price:price.toFixed(2), expires};
}
function monitorRate(p) {
  if(p.category_slug !== 'monitors') return '';
  const reported = Number(p.specs?.refreshRateHz);
  if(Number.isInteger(reported) && reported >= 30 && reported <= 1000) return reported+'Hz';
  const matches = [...p.name.matchAll(/\b(\d{2,3})\s*hz(?=\b|monitor)/ig)].map(m=>m[1]);
  return matches.length && new Set(matches).size===1 ? matches[0]+'Hz' : '';
}
function checkedGtin(value) {
  const code=String(value??'').trim();
  if(!/^(?:\d{8}|\d{12,14})$/.test(code)||/^(\d)\1+$/.test(code))return '';
  return [...code].reverse().reduce((sum,d,i)=>sum+Number(d)*(i%2?3:1),0)%10===0 ? code : '';
}
const eligible = catalogue.settings.catalogue_enabled ?
  catalogue.products.filter(isPublicCatalogueProduct).map(normalizePublicCategory) : [];
const copies=eligible.map(productCopy);
const counts=new Map();
for(const {title} of copies)counts.set(title,(counts.get(title)||0)+1);
for (const [i,product] of eligible.entries()) {
  const slug = publicProductSlug(product);
  const copy=copies[i];
  if(!copy.title || slug.length > 160 || !/^[a-z0-9]+(?:-+[a-z0-9]+)*$/.test(slug))
    throw new Error('Invalid public product URL or title: '+slug);
  const shard = shards[shardKey(slug)];
  if (shard[slug]) throw new Error('Duplicate product slug: ' + slug);
  const brand = text(product.brand), model = text(product.model);
  const image = product.media_review_required || product.metadata?.media_review_required ? '' :
    httpsImage(product.primary_image) || httpsImage(product.direct_image);
  const mpn = text(product.identifiers?.mpn), sku = text(product.identifiers?.sku);
  const gtin = checkedGtin(product.identifiers?.ean);
  const category = text(product.category_slug||product.type);
  const hz=monitorRate(product);
  const nameParts=[text(copy.title)];
  const add=value=>{if(value&&!nameParts.join(' ').toLowerCase().includes(value.toLowerCase()))nameParts.push(value)};
  if(hz)add(hz);
  if(category==='gpu')add('Graphics Card');
  else if(category==='monitors')add('Monitor');
  else if(category==='gaming-chairs')add('Gaming Chair');
  else if(category==='desks')add('Standing Desk');
  else if(['cpu','memory','motherboard','storage','keyboards','headsets','webcams','laptops'].includes(category))add(copy.type);
  if(counts.get(copy.title)>1)add(sku);
  const name=nameParts.join(' ');
  const specs=copy.entries.filter(([key])=>!['Product code','Brand'].includes(key)).slice(0,6);
  shard[slug] = {name, category, ...(brand && {brand}), ...(model && {model}), ...(image && {image}),
    ...(mpn && {mpn}), ...(sku && {sku}), ...(gtin && {gtin}), ...(hz && {hz}), ...(specs.length && {specs}),
    ...(product.stock_qty===0 || product.stock_status==='out-of-stock' ? {soldOut:true} : listing(product))};
  urls.push(productCanonicalUrl(product));
}
await fs.mkdir(folder, {recursive: true});
for (const [key, records] of Object.entries(shards)) {
  const sorted = Object.fromEntries(Object.entries(records).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  await fs.writeFile(new URL(key + '.json', folder), JSON.stringify(sorted) + '\n');
}
await fs.writeFile(new URL('../sitemap-products.xml', import.meta.url), '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.sort().map(url => '  <url><loc>' + url + '</loc></url>\n').join('') + '</urlset>\n');
console.log('Prepared search metadata for ' + urls.length + ' public products.');
