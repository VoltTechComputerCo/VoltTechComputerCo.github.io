// Run with node scripts/test-shopper-catalogue.mjs. Deterministic offline examples.
import assert from 'node:assert/strict';
import {localSearch} from '../assets/js/services/product-search.js';
import {cartQuantityLimit} from '../assets/js/services/catalogue-cart.js';

const sample=[
 {id:'gpu1',name:'MSI RTX 3060 Ti 8G Graphics',brand:'MSI',category_slug:'gpu',stock_qty:1},
 {id:'gpu2',name:'ASUS RTX 5090 Graphics Card',brand:'ASUS',category_slug:'gpu',stock_qty:null},
 {id:'bracket',name:'GPU graphics card support bracket',category_slug:'desk-accessories',stock_qty:4},
 {id:'monitor1',name:'Xiaomi A24i',category_slug:'monitors',specs:{refreshRateHz:144}},
 {id:'monitor2',name:'IPS 144 Hz Display',category_slug:'monitors'},
 {id:'monitor3',name:'IPS 145 Hz Display',category_slug:'monitors'},
 {id:'headset',name:'Redragon ZEUS Pro',brand:'Redragon',category_slug:'headsets',identifiers:{sku:'H510-PRO'}},
 {id:'board',name:'ASUS PRO',category_slug:'motherboard'}
];
const ids=query=>[...localSearch(sample,query).entries()].sort((a,b)=>b[1]-a[1]).map(([id])=>id);
for(const query of ['graphics card','Graphics Cards','GPU','GPUs'])assert.deepEqual(ids(query),['gpu1','gpu2']);
for(const query of ['monitor 144hz','144 Hz monitor','144Hz monitors'])assert.deepEqual(ids(query).sort(),['monitor1','monitor2']);
for(const query of ['Zeus pro','Reddragon Zeus','h510pro','H510-PRO'])assert.deepEqual(ids(query),['headset']);
assert.deepEqual(ids('MSI graphics card'),['gpu1']);
assert.deepEqual(ids('Redragon RTX'),[]);
assert.equal(cartQuantityLimit(sample[0]),1);
assert.equal(cartQuantityLimit({stock_qty:58}),25);
assert.equal(cartQuantityLimit({stock_qty:0}),0);
assert.equal(cartQuantityLimit({stock_qty:-1}),0);
assert.equal(cartQuantityLimit(undefined),0);
console.log('PASS: shopper search, exact category matches, refresh rate units, SKU matching and stock caps.');
