import {productCopy,productIntro} from '../components/product-copy.mjs';
import { productProfile } from '../components/product-profile.mjs';
import { loadSupplierSpecifications } from '../services/supplier-specifications.js';
import {dailyPriceNotice,hasDailyPricedItems} from '../services/daily-pricing.js?v=20261026';
import { groupedSpecifications, productKeyFacts, briefDescription, plainDescription } from '../components/product-summary.js?v=20261021.3';
import { productGallery, bindProductGallery } from '../components/product-gallery.js?v=20261021.3';
import { openCatalogue, showGate, publicProducts, withTimeout, addItem } from '../services/catalogue.js?v=20261107-static1';
import { outOfStock, esc, safeLink, imageMarkup, bindImages, commerceState, priceMarkup, dataRows, productUrl } from '../components/catalogue-view.js?v=20261213-stock';
import { connectCatalogueCart } from '../services/catalogue-cart.js?v=20261102-gpu3';
import { showEmergencyProduct, monitorStoreConnection } from '../services/emergency-store.js?v=20261213-copy';
import { normalizeProductAddress } from '../services/product-permalinks.js?v=20261103-slugs1';
const host = document.getElementById('product-detail'), title = document.getElementById('component-title');
async function init() {
  try {
    const access = await openCatalogue(); if (!access.open) { if(access.reason==='offline'){try{await showEmergencyProduct(new URLSearchParams(location.search).get('slug'));}catch{showGate({reason:'connection'});}} else showGate(access); return; }
    const {VT,preview} = access, slug = new URLSearchParams(location.search).get('slug');
    if (!slug) { title.textContent = 'Find your next component.'; document.querySelector('[data-gate-title]').textContent = 'Choose a component from the Store.'; document.querySelector('[data-gate-copy]').textContent = 'Open a product to see its specifications, compatibility and availability.'; document.getElementById('store-gate').hidden = false; return; }
    const p = await withTimeout(VT.getProductBySlug(slug));
    if (!publicProducts(p ? [p] : [],preview).length) { title.textContent='Component unavailable.'; document.querySelector('[data-gate-title]').textContent='This component is not currently listed.'; document.querySelector('[data-gate-copy]').textContent='Browse the Store or tell VoltTech what you are looking for.'; document.getElementById('store-gate').hidden = false; return; }
    try {
      const cfg=window.VOLTTECH_SUPABASE;
      const response=await fetch(cfg.url+'/rest/v1/rpc/public_syntech_branch_stock',{method:'POST',headers:{apikey:cfg.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({p_product_id:p.id}),signal:AbortSignal.timeout(3500)});
      if(response.ok){const data=await response.json();if(Array.isArray(data)&&data[0])p.supplier_branches=data[0];}
    } catch { /* Leave stock confirmation in place if the feed is unavailable. */ }
    const extrasReady=withTimeout(VT.getProductExtras(p.id)).catch(()=>({documents:[],relations:[],failed:true}));
    const state=commerceState(VT,p,preview),identity=VT.productIdentity(p),official=safeLink(p.media?.officialUrl);
    document.getElementById('store-gate').hidden = true;
    const heading=productCopy(p); title.textContent = heading.title; const crumb=document.querySelector('.commerce-crumbs [aria-current="page"]'); if(crumb)crumb.textContent=heading.title; document.title = `${heading.title} | VoltTech Computer Co.`;
    const desc = heading.description;
    document.querySelector('meta[name="description"]').content = desc;
    document.querySelector('meta[property="og:title"]').content = document.title;
    document.querySelector('meta[property="og:description"]').content = desc;
    document.getElementById('component-label').textContent = `${p.brand} / ${VT.categoryLabel(p.type)}`;
    normalizeProductAddress(p);
    host.hidden = false;


    p.specs = {...p.specs, ...await loadSupplierSpecifications(p)};
    const warranty=p.warranty_months!=null?p.warranty_months+' months':p.specs?.warranty||plainDescription(p).match(/\b(?:no|limited lifetime|lifetime|\d+[- ]+(?:months?|years?))\s+warranty\b/i)?.[0];
    const groups=groupedSpecifications(p),profile=productProfile(p,groups),brief=briefDescription(p);
    const used=new Set(profile.rows.map(([k])=>k.toLowerCase()));
    for(const label in groups)groups[label]=groups[label].filter(([key])=>!used.has(key.toLowerCase()));
    const facts=profile.rows.length?profile.rows.slice(0,4):productKeyFacts(p);
    const stockChecked=Date.parse(p.price_checked_at);
    const fresh=Number.isFinite(stockChecked)&&stockChecked>=Date.now()-48*3600000;
    const availability=outOfStock(p)?'Out of stock':fresh&&Number(p.stock_qty)>0?'Supplier stock reported. Confirm before payment.':'Stock awaiting confirmation';
    const updated=Number.isFinite(stockChecked)?new Intl.DateTimeFormat('en-ZA',{dateStyle:'medium',timeZone:'Africa/Johannesburg'}).format(stockChecked):'Awaiting update';
    if(!fresh||!(Number(p.stock_qty)>0))state.canAdd=false;
    const section=(id,label,body)=>body?`<details id="${id}"><summary>${label}</summary><div class="product-section-content">${body}</div></details>`:'';
    const rowsSection=(heading,rows)=>rows.length?`<section><h3>${esc(heading)}</h3>${dataRows(VT,rows)}</section>`:'';
    host.innerHTML=`${preview?'<p class="notice notice-warning">ADMIN PREVIEW · Purchase actions are disabled.</p>':''}<div class="component-overview"><div class="component-showcase">${productGallery(p)}${official?`<a class="text-link" href="${esc(official)}" target="_blank" rel="noopener noreferrer">Manufacturer information ↗</a>`:''}</div><div class="component-summary"><p class="eyebrow">${esc(p.brand)} / ${esc(VT.categoryLabel(p.type))}</p><div class="product-title-slot"></div>${outOfStock(p)?`<div><span class="stock-label" style="display:inline-block!important;background:#a00822!important;color:white!important;padding:7px 12px;border-radius:6px;font:800 13px/1.3 system-ui;letter-spacing:.04em">OUT OF STOCK</span></div>`:""}<div class="product-id-chips">${identity.sku?`<span>SKU: ${esc(identity.sku)}</span>`:''}${warranty?`<span>Warranty: ${esc(warranty)}</span>`:''}${identity.mpn?`<span>MPN: ${esc(identity.mpn)}</span>`:''}</div>${productIntro(productCopy(p))}<a class="text-link" href="#product-specifications" data-product-section>View full specifications ↓</a></div><aside class="product-buy-panel" aria-label="Price and purchase"><p class="eyebrow">${outOfStock(p)?'AVAILABILITY':'PRICE INCL. VAT'}</p><div class="catalogue-price">${priceMarkup(p,state)}</div>${outOfStock(p)?'':`<p class="micro">${esc(availability)}</p>`}<div class="actions"><button class="button" id="add-component" type="button" ${state.canAdd?'':'disabled'}>${state.canAdd?'Add to cart':preview?'Preview only':outOfStock(p)?'Out of stock':'Unavailable'}</button><a class="button button-secondary" href="https://wa.me/27618435775?text=${encodeURIComponent('Hi VoltTech, I would like advice on '+p.name+' for my setup.')}">Ask about this product ↗</a></div>${hasDailyPricedItems([p])?`<p class="notice notice-warning">${esc(dailyPriceNotice)}</p>`:''}<p class="micro">${outOfStock(p)?'Currently unavailable for purchase. Ask us about restocking or alternatives.':'Stock, final pricing and delivery are confirmed with your quote before payment.'}</p></aside></div><div class="product-detail-sections"><nav class="product-section-nav" aria-label="Product information"><a href="#product-overview" data-product-section>Overview</a><a href="#product-specifications" data-product-section>Specifications</a><a href="#product-delivery" data-product-section>Warranty & delivery</a></nav>${section('product-overview','Overview & features',`<p>${esc(plainDescription(p)||p.name)}</p>${p.highlights?.length?`<ul>${p.highlights.map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`:''}`)}${section('product-specifications','Specifications',`<div class="product-spec-groups">${rowsSection('Key specifications',profile.rows)}${Object.entries(groups).map(([label,rows])=>rowsSection(label,rows)).join('')}${rowsSection('Product identity',[['Brand',identity.brand],['Manufacturer',identity.manufacturer],['Model',identity.model],['MPN',identity.mpn],['SKU',identity.sku],['EAN / GTIN',identity.gtin]].filter(([,v])=>v!=null&&v!==''))}${rowsSection('Compatibility',Object.entries(p.compatibility||{}))}${profile.missing.length?`<section><h3>Details to confirm</h3><p>${esc(profile.missing.join(' · '))}</p><p class="micro">Ask us to verify these details before ordering.</p></section>`:''}</div>`)}${section('product-delivery','Warranty, delivery & product details',dataRows(VT,[['Availability',availability],['Last price check',updated],['Warranty',warranty||'Confirmed with your quote'],['Delivery',p.lead_time_days==null?'Estimate confirmed with your quote':p.lead_time_days+' days (listed estimate)'],...(/^(thermal grizzly|arctic)$/i.test(p.brand||'')?[['Local delivery','Ask about same-day delivery in main Johannesburg / Pretoria areas. Booking before 09:00, stock and service confirmation required; charges apply.']]:[]),['Condition',p.condition||'Confirmed with your quote'],['Shipping weight',p.shipping_weight_kg==null?'Confirmed with your quote':p.shipping_weight_kg+' kg'],['Package size',[p.shipping_length_cm,p.shipping_width_cm,p.shipping_height_cm].every(v=>v!=null)?[p.shipping_length_cm,p.shipping_width_cm,p.shipping_height_cm].join(' × ')+' cm':'Confirmed with your quote']]))}</div><div class="product-extras" id="product-extras"></div>`;
    host.querySelector('.product-title-slot').append(title);
    document.querySelector('.component-heading').hidden=true;
    host.querySelectorAll('[data-product-section]').forEach(link=>link.addEventListener('click',e=>{const section=document.getElementById(link.hash.slice(1));if(section){e.preventDefault();section.open=true;section.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}}));
    bindImages(host);bindProductGallery(host);document.getElementById('add-component').addEventListener('click',()=>addItem(VT,p,preview));
    extrasReady.then(extra=>{const el=document.getElementById('product-extras');if(extra.failed){el.textContent='Additional product information could not load.';return;}const docs=(extra.documents||[]).filter(d=>safeLink(d.url)),related=(extra.relations||[]).filter(r=>publicProducts([r.product],preview).length);if(docs.length)el.insertAdjacentHTML('beforeend',section('product-documents','Manuals & source documents',`<div class="component-links">${docs.map(d=>`<a href="${esc(safeLink(d.url))}" target="_blank" rel="noopener noreferrer">${esc(d.title)} ↗</a>`).join('')}</div>`));if(related.length)el.insertAdjacentHTML('beforeend',`<section class="component-data"><h2>Related products</h2><div class="component-links">${related.map(r=>`<a href="${productUrl(r.product,preview)}">${esc(r.product.name)} →</a>`).join('')}</div></section>`);});
    connectCatalogueCart(VT,[p],preview);VT.analytics('view_item',{currency:p.currency||'ZAR',items:[{item_id:p.id,item_name:p.name}]});monitorStoreConnection();
  }catch{try{await showEmergencyProduct(new URLSearchParams(location.search).get('slug'));}catch{showGate({reason:'connection'});}}
}
init();
