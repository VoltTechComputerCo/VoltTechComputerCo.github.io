import { publicCatalogueOnly } from './site-config.js?v=20261107-static1';
import { publicProductSlug } from './product-permalinks.js?v=20261103-slugs1';
export const normalizeSearch=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/(\d)\s+(hz|mhz|ghz|gb|tb|mb|mm|w)\b/g,'$1$2').trim();
const compact=value=>normalizeSearch(value).replaceAll(' ','');
export function editDistance(a,b){
 let row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next;}
 return row[b.length];
}
// Category names belong in the index even when the supplier only names the model.
const aliases={
 gpu:['gpu','gpus','graphics card','graphics cards','video card','video cards'],
 cpu:['cpu','cpus','processor','processors'],psu:['psu','power supply','power supplies'],
 motherboard:['motherboard','motherboards','mainboard'],memory:['memory','ram'],
 monitors:['monitor','monitors','display'],mice:['mouse','mice'],keyboards:['keyboard','keyboards'],
 headsets:['headset','headsets'],laptops:['laptop','laptops','notebook'],
 'gaming-chairs':['gaming chair','gaming chairs'],desktops:['desktop pc','desktop pcs'],
 'upgrade-kits':['upgrade kit','upgrade kits'],'thermal-paste':['thermal paste','thermal compound']
};
const categoryTerms=new Map(Object.entries(aliases).flatMap(([key,words])=>words.map(word=>[word,key])));
const indexCache=new WeakMap();
function index(products){
 if(indexCache.has(products))return indexCache.get(products);
 const rows=products.map(p=>{
  const category=p.category_slug||p.type, ids=p.identifiers||{};
  const models=[p.model,ids.mpn,ids.sku,ids.supplierSku,ids.ean].filter(Boolean);
  const hz=category==='monitors'&&Number(p.specs?.refreshRateHz)>0?p.specs.refreshRateHz+'Hz':'';
  const name=normalizeSearch(p.name);
  return {p,category,brand:compact(p.brand),name,shortName:name.replaceAll(' ',''),
   models:models.map(compact),text:normalizeSearch([p.name,p.brand,...models,category,...(aliases[category]||[]),hz].join(' '))};
 });
 const result={rows,brands:[...new Set(rows.map(r=>r.brand).filter(Boolean))]};indexCache.set(products,result);return result;
}
export function localSearch(products,query){
 const q=normalizeSearch(query),words=q.split(' ');if(!q)return new Map(products.map(p=>[p.id,0]));
 const {rows,brands}=index(products);let chosen=null;const candidates=[];
 if(!categoryTerms.has(q))for(const brand of brands)for(let n=1;n<=Math.min(3,words.length);n++){
  const typed=words.slice(0,n).join('');let score=0;
  if(brand===typed)score=2;
  else if(n===words.length&&typed.length>=2&&brand.startsWith(typed))score=1;
  else if((words.length===1||typed.length>=7)&&typed.length>=4&&Math.abs(brand.length-typed.length)<=2){const distance=editDistance(brand,typed);if(distance<=(words.length>1?1:2))score=.7-distance*.08;}
  if(score)candidates.push({brand,n,score});
 }
 candidates.sort((a,b)=>b.score-a.score||b.n-a.n);chosen=candidates[0]||null;if(chosen&&candidates.some(c=>c.brand!==chosen.brand&&c.score>=chosen.score-.07))chosen=null;
 const terms=(chosen?words.slice(chosen.n):words).filter(Boolean),result=new Map();
 const exactCategory=categoryTerms.get(terms.join(' '));
 const joined=terms.join(''),queryCode=compact(q);
 for(const row of rows){
  if(chosen&&row.brand!==chosen.brand)continue;
  if(exactCategory&&row.category!==exactCategory)continue;
  const modelMatch=row.models.includes(queryCode)||row.models.includes(joined);
  const match=terms.every(term=>row.text.includes(term)||
    words.length===1&&term.length>=4&&!/\d/.test(term)&&
    row.name.split(' ').some(w=>Math.abs(w.length-term.length)<=1&&editDistance(w,term)<=1));
  if(!match&&!modelMatch&&!row.shortName.includes(joined))continue;
  const score=(chosen?10:0)+(modelMatch?50:0)+(row.name===q?30:0)+
   (row.name.includes(q)?5:0)+(row.p.stock_qty>0?10:0);
  result.set(row.p.id,score);
 }
 return result;
}

// Suggestions and submitted Store queries share the same public stock, exclusions and matching.
let snapshot;
async function suggestProducts(query){
 if(!publicCatalogueOnly)return searchCatalogue(query);
 if(!snapshot?.length){
  const {snapshotProducts}=await import('./emergency-store.js?v=20261214-shop');
  snapshot=await snapshotProducts();
  if(!snapshot.length)throw new Error('Catalogue temporarily unavailable');
 }
 const scores=localSearch(snapshot,query);
 const ranked=snapshot.filter(p=>scores.has(p.id)).sort((a,b)=>
  scores.get(b.id)-scores.get(a.id)||Number(b.featured)-Number(a.featured)||
  (Number(b.sort_priority)||0)-(Number(a.sort_priority)||0)||a.name.localeCompare(b.name));
 const brand=ranked[0]?.brand;
 return {matches:ranked,suggestions:ranked.slice(0,6),
  brand:brand&&compact(brand)===compact(query)?brand:null};
}
function suggestionDetail(p){
 if(p.stock_qty===0||/^out[-_]of[-_]stock$/i.test(p.stock_status))return 'Out of stock';
 if(!(p.stock_qty>0&&Number(p.retail_price)>0&&p.currency==='ZAR'&&
    Date.parse(p.price_checked_at)>=Date.now()-48*3600000))return p.brand;
 return new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'}).format(p.retail_price);
}

const cache=new Map();
export async function searchCatalogue(query,request=fetch){
 const key=normalizeSearch(query);if(key.length<2)return {matches:[],suggestions:[],brand:null};
 const existing=cache.get(key);if(existing&&Date.now()-existing.time<60000)return existing.promise;
 const promise=(async()=>{
  const config=globalThis.window?.VOLTTECH_SUPABASE;if(!config)throw Error('Search connection unavailable');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4000);
  try{
   const response=await request(`${config.url}/rest/v1/rpc/search_store_products`,{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({p_query:key.slice(0,120)}),signal:controller.signal});
   if(!response.ok)throw Error('Search temporarily unavailable');
   const data=await response.json();if(!Array.isArray(data?.matches)||!Array.isArray(data?.suggestions))throw Error('Invalid search response');return data;
  }finally{clearTimeout(timer);}
 })();cache.set(key,{time:Date.now(),promise});if(cache.size>60)cache.delete(cache.keys().next().value);
 promise.catch(()=>{if(cache.get(key)?.promise===promise)cache.delete(key);});return promise;
}

let serial=0;
export function attachSearchSuggestions(input){
 if(input.dataset.suggestionsReady)return;input.dataset.suggestionsReady='true';
 // A text combobox avoids native search-field Escape behavior clearing the query.
 input.type='text';input.inputMode='search';
 const host=input.parentElement;host.classList.add('product-search-host');
 const list=document.createElement('div');list.id=`product-search-options-${++serial}`;list.className='product-search-options';list.setAttribute('role','listbox');list.setAttribute('aria-label','Product search suggestions');list.hidden=true;host.append(list);
 input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',list.id);input.setAttribute('aria-expanded','false');input.setAttribute('autocomplete','off');
 let timer,version=0,active=-1;
 function close(){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;}
 function select(i){const options=[...list.querySelectorAll('[role="option"]')];active=i;options.forEach((o,n)=>o.setAttribute('aria-selected',String(n===i)));if(options[i]){input.setAttribute('aria-activedescendant',options[i].id);options[i].scrollIntoView({block:'nearest'});}}
 function option(label,url,detail){
  const a=document.createElement('a');a.id=`${list.id}-${list.children.length}`;a.href=url;a.setAttribute('role','option');a.setAttribute('aria-selected','false');a.tabIndex=-1;
  const name=document.createElement('span');name.textContent=label;a.append(name);if(detail){const small=document.createElement('small');small.textContent=detail;a.append(small);}list.append(a);
 }
 async function suggest(){
  const query=input.value.trim(),token=++version;if(normalizeSearch(query).length<2){close();return;}
  try{
   const data=await suggestProducts(query);if(token!==version||input.value.trim()!==query||document.activeElement!==input)return;
   list.replaceChildren();active=-1;
   if(data.brand)option(`Shop all ${data.brand}`,`store.html?q=${encodeURIComponent(data.brand)}#catalogue`,'Browse the full brand range');
   for(const p of data.suggestions)option(p.name,`product.html?slug=${encodeURIComponent(publicProductSlug(p))}`,suggestionDetail(p));
   option(`View all ${data.matches.length} results`,`store.html?q=${encodeURIComponent(query)}#catalogue`,data.matches.length?'Search the full catalogue':'Try a brand, model or product type');
   list.hidden=false;input.setAttribute('aria-expanded','true');
  }catch{if(token===version)close();}
 }
 input.addEventListener('input',()=>{version++;clearTimeout(timer);close();timer=setTimeout(suggest,180);});
 input.addEventListener('focus',()=>{if(input.value.trim())suggest();});
 input.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();version++;clearTimeout(timer);close();return;}
  if(list.hidden)return;const options=[...list.querySelectorAll('[role="option"]')];
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();select((active+(event.key==='ArrowDown'?1:-1)+options.length)%options.length);}
  if(event.key==='Enter'&&active>=0){event.preventDefault();event.stopPropagation();options[active].click();}
  if(event.key==='Tab')close();
 });
 document.addEventListener('pointerdown',event=>{if(!host.contains(event.target)){version++;close();}});
 host.addEventListener('focusout',()=>{setTimeout(()=>{if(!host.contains(document.activeElement)){version++;close();}},0);});
}
