import { FILTER_KEYS, facetDefinitions, facetOptions, formatFacetValue, categoryMatch } from '../components/store-filter-menu.js?v=20261211-furniture-split';
import { localSearch } from './product-search.js?v=20261214-shop';
import {stockText} from './stock-text.mjs';
import {productCopy,productIntro} from '../components/product-copy.mjs';
import { loadSupplierSpecifications } from '../services/supplier-specifications.js';
import { publicProductSlug } from './product-permalinks.js?v=20261103-slugs1';
// Independent, read-only fallback. No Supabase SDK or customer account is required.
// Published retail prices remain visible when a scheduled snapshot is delayed.
// Cart and checkout confirm current prices and stock separately.
import { readPublicCatalogue } from './public-catalogue.js?v=20261112-arctic-cdn';
import { readLaunchSettings } from './home-integrations.js?v=20261102-failover1';
import { publicCatalogueOnly } from './site-config.js?v=20261107-static1';
import { addItem, notify } from './catalogue.js?v=20261107-static1';
import { esc, imageMarkup, bindImages, filterProducts, jumpToCatalogueResults } from '../components/catalogue-view.js?v=20261211-furniture-split';

import { arcticOfferEnd, isArcticOffer } from './arctic-christmas.js';

const publicProduct=p=>p&&typeof p.id==='string'&&p.status==='active'&&p.visibility==='public'&&p.sale_mode!=='hidden'&&p.is_demo===false;
const normalConfig=()=>window.VOLTTECH_SUPABASE;
let recovering=false;

function snapshotGate(available, title, description) {
 document.getElementById('catalogue-loading')?.remove();
 const gate = document.getElementById('store-gate');
 if (!gate) return;
 gate.hidden = available;
 const contact = gate.querySelector('#category-enquiry');
 if (contact) {
  contact.href = 'store.html';
  contact.textContent = 'Browse the Store →';
 }
 if (available) return;
 gate.dataset.state = 'offline';
 gate.querySelector('[data-gate-title]').textContent = title;
 gate.querySelector('[data-gate-copy]').textContent = description;
}

export async function snapshotProducts(){
 const snapshot=await readPublicCatalogue(fetch,true);
 if(!snapshot||snapshot.settings?.catalogue_enabled===false)return [];
 return snapshot.products.filter(publicProduct).map(product=>{
  const expiredArcticOffer = Date.now() >= arcticOfferEnd && isArcticOffer(product);
  const price = Number(expiredArcticOffer ? product.compare_at_price : product.retail_price);
  const availableToOrder = product.stock_qty == null && product.stock_status === 'available-to-order';
  const listed= (product.stock_qty>0 || availableToOrder) && !outOfStock(product) && product.currency==='ZAR' && Number.isFinite(price) && price>0;
  return {...product,retail_price:listed?price:null};
 });
}
export function monitorStoreConnection(){
 if(publicCatalogueOnly)return;
 let misses=0;
 const check=async()=>{
  if(document.visibilityState==='hidden')return;
  const settings=await readLaunchSettings(normalConfig(),fetch,3500);
  if(!settings || settings.catalogue_enabled===false)misses++;
  else misses=0;
  if(misses>=2)location.reload();
 };
 window.setInterval(check,240000);
 // Do not force a reload during a customer interaction after a single timeout.
}
function monitorRecovery(){
 if(publicCatalogueOnly)return;
 if(recovering)return;
 recovering=true;
 const check=async()=>{
  if(document.visibilityState==='hidden')return;
  const settings=await readLaunchSettings(normalConfig(),fetch,3500);
  if(settings)location.reload(); // Live server decides whether catalogue is open.
 };
 window.setInterval(check,240000);
 window.addEventListener('online',check);
 window.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check();});
}

const outOfStock=product=>String(product.stock_status || '').replaceAll('_','-').toLowerCase()==='out-of-stock' || product.stock_qty===0;

const zar=new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'});
const listedPrice=product=>outOfStock(product)?'<strong style="display:inline-block;background:#a00822;color:white;padding:6px 12px;border-radius:6px">OUT OF STOCK</strong>':product.retail_price===null?'':`<p class="catalogue-price"><strong>${esc(zar.format(product.retail_price))}</strong> <span class="listed-price-label">Listed price</span></p>`;
const availabilityCopy=stockText;

function canAddSnapshot(product) {
  return product.stock_qty > 0 && !outOfStock(product) && Number(product.retail_price)>0 && Date.parse(product.price_checked_at)>=Date.now()-48*3600000;
}

function addButton(product) {
  return canAddSnapshot(product)
    ? `<button class="button" type="button" data-add-snapshot="${esc(product.id)}">Add to cart</button>`
    : '';
}

function connectSnapshotButtons(root, products) {
  const byId = new Map(products.map(product => [product.id, product]));
  root.addEventListener('click', async event => {
    const button = event.target.closest('button[data-add-snapshot]');
    const product = byId.get(button?.dataset.addSnapshot);
    if (!product || button.disabled) return;
    button.disabled = true;
    const label = button.textContent;
    button.textContent = 'Checking stock…';
    try {
      const { checkoutAccess, checkoutCart, eligibleCart, withTimeout } = await import('./transactions.js?v=20261021.3');
      const { VT } = await checkoutAccess();
      if (!VT) { notify('Online checkout is temporarily unavailable. Please try again shortly.'); return; }
      const live = await withTimeout(VT.getProductsByIds([product.id]), 5000);
      const cart = checkoutCart(VT.readCart());
      const existing = cart?.find(item => item.productId === product.id);
      if (!cart || (existing ? existing.quantity >= 25 : cart.length >= 30)) {
        notify('Your cart is at its limit. Review your cart before adding this item.');
        return;
      }
      const next = { productId: product.id, quantity: (existing?.quantity || 0) + 1 };
      if (!eligibleCart(VT, [next], live) || !canAddSnapshot(live[0]) || live[0].currency !== 'ZAR' || !(Number(live[0].retail_price) > 0)) {
        notify('This item is unavailable in the requested quantity.');
        return;
      }
      addItem(VT, live[0], false);
    } catch {
      notify('Stock could not be checked. Please try again shortly.');
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
}

function card(product){
 const copy=productCopy(product);
 const detail='product.html?slug='+encodeURIComponent(publicProductSlug(product));
 return `<article class="card catalogue-card">
 <a class="catalogue-image-link" style="position:relative" href="${esc(detail)}" aria-label="View details for ${esc(copy.title)}">${outOfStock(product)?`<span style="position:absolute;top:10px;left:10px;z-index:4">${listedPrice(product)}</span>`:''}${imageMarkup(product)}</a>
 <div class="catalogue-card-body">
 <p class="eyebrow">${esc(product.brand||'VoltTech')} / ${esc(product.category_slug||product.type||'PC components')}</p>
 <h3><a href="${esc(detail)}">${esc(copy.title)}</a></h3>${productIntro(copy,true)}
 ${outOfStock(product)?'':listedPrice(product)}<p class="micro">${esc(availabilityCopy(product))}</p>
 <div class="actions">${addButton(product)}<a class="button button-secondary" href="${esc(detail)}">Details</a></div>
 </div></article>`;
}
export async function showEmergencyStore(state){
 const products=await snapshotProducts().catch(()=>[]);
 snapshotGate(products.length > 0, 'The catalogue is temporarily unavailable.', 'Please reload the Store in a moment.');
 document.body.dataset.storeMode='snapshot';
 document.getElementById('shop-featured')?.setAttribute('hidden','');
 const catalogue=document.getElementById('catalogue'),grid=document.getElementById('product-grid');
 const count=document.getElementById('result-count'),search=document.getElementById('catalogue-search');
 const sort=document.getElementById('catalogue-sort');
 const status=document.getElementById('store-state');
 if(status)status.textContent=products.length?'Shop online with guest checkout':'Catalogue temporarily unavailable';
 const hero=document.getElementById('store-hero-copy');
 if(hero)hero.textContent='Shop PC parts and gaming gear. You can check out as a guest or sign in to your account.';
 if(!products.length||!catalogue||!grid){if(catalogue)catalogue.hidden=true;monitorRecovery();return;}
 if(location.hash==='#catalogue')state.browseCategories=false;
 const catalogueWrap = catalogue.closest('.store-catalogue-wrap');
 if (catalogueWrap) catalogueWrap.hidden = state.browseCategories;
 catalogue.hidden=state.browseCategories;catalogue.dataset.source='offline-snapshot';catalogue.dataset.mode='snapshot';
 document.getElementById('catalogue-preview')?.setAttribute('hidden','');
 const shell=document.querySelector('.smart-filter-shell');
 const fields=document.getElementById('catalogue-smart-filters');
 const chips=document.getElementById('active-filter-chips');
 const heading=document.getElementById('category-name');
 const categoryLinks=[...document.querySelectorAll('[data-category-link]')];
 const departmentCards=[...document.querySelectorAll('.department-card[data-category]')];
 const supported=new Map();
 function hasProducts(key){
  if(!supported.has(key))supported.set(key,products.some(p=>categoryMatch(p,key)));
  return supported.get(key);
 }
 for(const link of [...categoryLinks,...departmentCards]){
  const key=link.dataset.categoryLink||link.dataset.category;
  if(!hasProducts(key))link.hidden=true;
 }
 for(const group of document.querySelectorAll('.department-group')){
  if(group.querySelector('.department-card:not([hidden])'))continue;
  group.hidden=true;
  group.style.display='none';
  for(const link of document.querySelectorAll('[data-department-group]')){
   if(link.dataset.departmentGroup===group.id)link.hidden=true;
  }
 }
 if(shell){
  shell.hidden=false;
  const mobile=matchMedia('(max-width:700px)');
  shell.open=!mobile.matches;
  mobile.addEventListener('change',()=>{shell.open=!mobile.matches;});
 }
 const searchInput=search;
 searchInput.value=state.search||'';
 sort.value=state.sort;
 const pager=document.createElement('nav');
 pager.className='catalogue-page-controls';
 pager.setAttribute('aria-label','Catalogue pages');
 connectSnapshotButtons(grid, products);
 document.querySelectorAll('button[data-open-cart]').forEach(button => {
  button.addEventListener('click', event => {
   if (!event.defaultPrevented && !document.getElementById('catalogue-cart')?.open) location.assign('store.html?cart=1');
  });
 });
 grid.after(pager);
 const limit=24;
 function updateAddress(){
  const url=new URL(location.href);
  for(const key of ['category','q','sort','page','pageSize',...FILTER_KEYS])url.searchParams.delete(key);
  if(state.category!=='all')url.searchParams.set('category',state.category);
  if(state.search)url.searchParams.set('q',state.search);
  if(state.sort!=='featured')url.searchParams.set('sort',state.sort);
  if(state.page>1)url.searchParams.set('page',state.page);
  for(const [key,value] of Object.entries(state.filters))if(value)url.searchParams.set(key,value);
  url.hash='catalogue';
  if(url.href!==location.href)history.replaceState(history.state,'',url);
 }
 function drawFilters(pool){
  if(!fields||!chips)return;
  const active=document.activeElement?.dataset.filterKey;
  const definitions=facetDefinitions(state.category);
  const labels=new Map(definitions.map(d=>[d.key,d.label]));
  fields.replaceChildren();
  for(const {key,label} of definitions){
   const options=facetOptions(pool,state.category,key,state.filters);
   const value=state.filters[key]||'';
   if(!value&&!options.length)continue;
   const field=document.createElement('label'),caption=document.createElement('span'),select=document.createElement('select');
   field.className='vt-filter-field';
   select.dataset.filterKey=key;
   caption.textContent=label;
   select.add(new Option('All',''));
   for(const option of options){
    const selected=option.value.toLowerCase()===value.toLowerCase();
    select.add(new Option(formatFacetValue(key,option.value)+' ('+option.count+')',option.value,selected,selected));
   }
   if(value&&!select.value)select.add(new Option(formatFacetValue(key,value)+' (0)',value,true,true));
   field.append(caption,select);
   fields.append(field);
   if(active===key)select.focus({preventScroll:true});
  }
  chips.replaceChildren();
  const chip=(key,text)=>{
   const button=document.createElement('button');
   button.className='active-filter-chip';button.type='button';
   button.setAttribute('aria-label','Clear '+text);
   button.textContent=text+' ×';
   button.addEventListener('click',()=>{
    if(key==='q'){state.search='';searchInput.value='';}else delete state.filters[key];
    state.page=1;render(true);
    (chips.firstElementChild||searchInput).focus({preventScroll:true});
   });
   chips.append(button);
  };
  if(state.search)chip('q','Search: '+state.search);
  for(const [key,value] of Object.entries(state.filters))chip(key,(labels.get(key)||key)+': '+formatFacetValue(key,value));
  chips.hidden=!chips.childElementCount;
 }
 function render(sync=false){
  const scores=state.search?localSearch(products,state.search):null;
  const pool=scores?products.filter(p=>scores.has(p.id)):products;
  const matches=filterProducts(pool,{...state,searchKey:state.search,searchMatches:scores});
  const pageCount=Math.max(1,Math.ceil(matches.length/limit));
  state.page=Math.min(Math.max(1,Math.trunc(state.page)||1),pageCount);
  const start=(state.page-1)*limit,visible=matches.slice(start,start+limit);
  grid.innerHTML=visible.length?visible.map(card).join(''):'<div class="empty-state"><h3>No products matched.</h3><p>Try another product name or category.</p><button class="button vt-reset-query" type="button">Clear filters and browse all</button></div>';
  count.textContent=matches.length.toLocaleString('en-ZA')+(matches.length===1?' product':' products');
  pager.hidden=pageCount===1;
  pager.innerHTML=`<button type="button" data-offline-page="prev" ${state.page===1?'disabled':''}>← Previous</button><span>Page ${state.page} of ${pageCount}</span><button type="button" data-offline-page="next" ${state.page===pageCount?'disabled':''}>Next →</button>`;
  bindImages(grid);
  drawFilters(pool);
  if(sync)updateAddress();
 }
 function reset(){
  state.category='all';state.filters={};state.search='';state.sort='featured';state.page=1;
  searchInput.value='';sort.value='featured';
  if(heading)heading.textContent='Shop all products';
  for(const link of [...categoryLinks,...departmentCards]){
   if(link.dataset.categoryLink==='all')link.setAttribute('aria-current','page');
   else link.removeAttribute('aria-current');
  }
  render(true);
 }
 fields?.addEventListener('change',event=>{
  const key=event.target.dataset.filterKey;
  if(!FILTER_KEYS.includes(key))return;
  if(event.target.value)state.filters[key]=event.target.value;
  else delete state.filters[key];
  state.page=1;render(true);
 });
 searchInput.addEventListener('input',()=>{state.search=searchInput.value.trim();state.page=1;render(true);});
 sort.addEventListener('change',()=>{state.sort=sort.value;state.page=1;render(true);});
 pager.addEventListener('click',event=>{
  const button=event.target.closest('[data-offline-page]');
  if(!button||button.disabled)return;
  state.page+=button.dataset.offlinePage==='next'?1:-1;
  render(true);jumpToCatalogueResults(grid);
  grid.querySelector('a')?.focus({preventScroll:true});
 });
 document.getElementById('reset-filters')?.addEventListener('click',reset);
 grid.addEventListener('click',event=>{
  if(event.target.closest('.vt-reset-query')){reset();searchInput.focus();}
 });
 const jump=()=>jumpToCatalogueResults(heading?.getClientRects().length?heading:catalogue);
 document.querySelectorAll('[data-store-all],[data-category-link="all"]').forEach(link=>link.addEventListener('click',event=>{
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  catalogue.hidden=false;
  if(catalogueWrap)catalogueWrap.hidden=false;
  const menu=link.closest('details');
  if(menu)menu.open=false;
  reset();jump();
 }));
 if(!catalogue.hidden){
  render();
  if(!new URLSearchParams(location.search).has('cart'))requestAnimationFrame(jump);
 }
 monitorRecovery();
}

export async function showEmergencyProduct(slug){
 const products=await snapshotProducts().catch(()=>[]);
 const product=products.find(row=>(row.slug||row.id)===slug || publicProductSlug(row)===slug);
 snapshotGate(Boolean(product), 'This product is unavailable.', 'Browse the Store to find another component.');
 const host=document.getElementById('product-detail');
 if(!product){monitorRecovery();return;}
 if(host){
  host.hidden=false;host.dataset.mode='snapshot';
  const supplierSpecs = await loadSupplierSpecifications(product);
  const copy=productCopy({...product,specs:{...product.specs,...supplierSpecs}});
  const checked=Date.parse(product.price_checked_at);
  const checkedDate=Number.isFinite(checked)?new Intl.DateTimeFormat('en-ZA',{dateStyle:'medium',timeZone:'Africa/Johannesburg'}).format(checked):'Awaiting update';
  const specs=copy.entries.slice(5);
  if(!copy.entries.some(([k])=>k==='Warranty'))specs.push(['Warranty','Confirm with your quote']);
  specs.push(['Price checked',checkedDate],['Delivery','Confirm before payment']);
  host.innerHTML = `<div class="component-overview">
    <div class="component-showcase">${imageMarkup(product,true)}</div>
    <header class="snapshot-product-heading"><p class="eyebrow">${esc(copy.type)}</p><div class="product-title-slot"></div>${outOfStock(product)?listedPrice(product):''}${productIntro(copy)}</header>
    <div class="component-summary snapshot-product-buy">${outOfStock(product)?'':listedPrice(product)}<p>${esc(availabilityCopy(product))}</p>
      <div class="actions">${addButton(product)}<a class="button button-secondary" href="store.html?cart=1">View cart →</a></div>
    </div>
    ${specs.length ? `<details class="snapshot-product-specs" open><summary>More specifications &amp; delivery</summary>
      <ul style="padding-left:1.2rem;line-height:1.55">${specs.map(([key,value]) => `<li style="list-style:disc outside;margin:.5rem 0;overflow-wrap:anywhere"><strong>${esc(key)}</strong> · ${esc(value)}</li>`).join('')}</ul></details>` : ''}
  </div>`;
  const heading = document.querySelector('.component-heading');
  const title = document.getElementById('component-title');
  if (title) {
   title.textContent = copy.title;
   host.querySelector('.product-title-slot').append(title);
  }
  if (heading) heading.hidden = true;
  const crumb = document.querySelector('.commerce-crumbs [aria-current="page"]');
  if (crumb) crumb.textContent = copy.title;
  bindImages(host);
  connectSnapshotButtons(host, [product]);
 }
 if(!document.querySelector('[data-vt-product-seo]'))document.title=productCopy(product).title+' | VoltTech Computer Co.';
 monitorRecovery();
}
