import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {pickBundles} from '../assets/js/services/frostline.mjs';
const data=JSON.parse(gunzipSync(fs.readFileSync(process.argv[2]||'assets/data/catalogue.json.gz')));
const now=Date.parse(data.generatedAt);
const choose=(rows,at=now)=>pickBundles(rows,data.generatedAt,at);
const kits=choose(data.products);
assert.equal(choose(data.products,now+36000000).length,0);
assert.equal(choose([]).length,0);
const parts=kits.flatMap(k=>k.items);
assert.equal(new Set(parts.map(p=>p.id)).size,parts.length);
for(const part of parts){
 for(const patch of [{stock_qty:0},{stock_qty:null},{stock_status:'out-of-stock'},{retail_price:null},{price_checked_at:null},{primary_image:null,direct_image:null},{visibility:'private'},{price_checked_at:new Date(now-48*3600000).toISOString()}]){
  const rows=parts.map(p=>p===part?{...p,...patch}:p);
  assert(!choose(rows).some(k=>k.ids.includes(part.id)));
 }
}
function selection(at){
 const stamp=new Date(at).toISOString();
 return pickBundles(data.products.map(p=>({...p,price_checked_at:stamp,supplier_stock_checked_at:stamp})),stamp,at).map(k=>k.name);
}
const midnight=Date.UTC(2026,11,13,22);
assert.deepEqual(selection(midnight-1),selection(midnight-3600000));
if(selection(midnight).length===6)assert.notDeepEqual(selection(midnight),selection(midnight-1));
console.log('Checked',parts.length,'parts.',kits.map(k=>k.name).join(', '));
console.log('Next day with unchanged availability:',selection(midnight).join(', '));
