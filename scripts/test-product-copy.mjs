import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {gunzipSync} from 'node:zlib';
import {productCopy,productIntro} from '../assets/js/components/product-copy.mjs';
const products=JSON.parse(gunzipSync(fs.readFileSync(process.argv[2]||'assets/data/catalogue.json.gz'))).products;
const source=fs.readFileSync('assets/js/services/emergency-store.js','utf8');
const render=source.slice(source.indexOf('function card(product)'),source.indexOf('export async function showEmergencyStore'));
const detail=source.slice(source.indexOf('export async function showEmergencyProduct')).replace('export ','');
const title={},crumb={},host={dataset:{},querySelector:()=>({append(){}})};
const ctx={productCopy,productIntro,publicProductSlug:p=>p.public_slug,esc:String,imageMarkup:()=>'',outOfStock:()=>false,listedPrice:()=>'',availabilityCopy:()=>'',addButton:()=>'',document:{getElementById:id=>id==='product-detail'?host:title,querySelector:q=>q.includes('crumb')?crumb:null},bindImages(){},connectSnapshotButtons(){},monitorRecovery(){},snapshotGate(){},loadSupplierSpecifications:async()=>({}),snapshotProducts:async()=>[ctx.product]};
vm.runInNewContext(render+detail,ctx);
for(const p of products){
 const copy=productCopy(p);
 assert(copy.title&&copy.title.length<=48&&copy.description&&copy.description.length<=150&&copy.entries.length,p.id);
 assert(ctx.card(p).includes(copy.title+'</a></h3>'),p.id);
 ctx.product=p;
 await ctx.showEmergencyProduct(p.public_slug);
 assert.equal(title.textContent,copy.title);
 assert.equal(crumb.textContent,copy.title);
 assert(host.innerHTML.includes('vt-product-intro')&&host.innerHTML.includes('<li '),p.id);
 if(p.identifiers?.sku==='LS27FG530EUXEN'){
  assert.equal(copy.title,'Samsung Odyssey G5');
  assert(host.innerHTML.includes('200Hz')&&host.innerHTML.includes('HDMI')&&host.innerHTML.includes('Carry-in'));
 }
}
console.log(products.length,'cards and detail pages checked across',new Set(products.map(p=>p.category_slug)).size,'categories');