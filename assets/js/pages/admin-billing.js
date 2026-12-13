import {copyDeliveryDetails} from '../services/admin-delivery.js?v=20261202';
import {paymentSummary,paymentConfirmationHtml,paymentConfirmationText} from '../services/billing-payments.js?v=20261026-payment';
import {hasDailyPricedItems} from '../services/daily-pricing.js?v=20261026';
import {invoiceProfit} from '../services/billing-profit.js?v=20261026';
import {deliveryGroups,deliveryTotal,lunatechDeliveryQuote} from '../services/billing-delivery.js?v=20261213-stock';
import {localSearch,searchCatalogue,normalizeSearch} from '../services/product-search.js?v=20261202-precise';
import {billingDocumentHtml,totals,money,escapeHtml as esc} from '../services/billing-document.js?v=20261026-payment';
const q=s=>document.querySelector(s),client=supabase.createClient(VOLTTECH_SUPABASE.url,VOLTTECH_SUPABASE.publishableKey);
let contacts=[],accounts=[],products=[],documents=[],customer=null,lines=[],current=null,busy=false,requestKey=crypto.randomUUID(),searchVersion=0,searchTimer,productMatches=[],shown=12,activeOption=-1;
let sourcing=[],sourcingKey='',sourcingVersion=0,autoFree=new Set(),deliverySelections={},deliveryFees={},deliveryPlan=null,deliveryApplied=false,lunatechService='',lunatechWeight='';
let payments=[],paymentKey=crypto.randomUUID();
let profitReport=[],privateSaved=false,editingIssued=false;
const lockedIssued=()=>current?.status==='issued'&&!editingIssued;
const status=text=>{q('#billingStatus').textContent=text;};
function dateAfter(days){const d=new Date();d.setDate(d.getDate()+days);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function customerRows(){return [...contacts,...accounts.filter(a=>!contacts.some(c=>c.account_id===a.id||c.billing_email&&c.billing_email.toLowerCase()===a.billing_email?.toLowerCase())).map(a=>({...a,account_id:a.id,id:'account:'+a.id}))];}
function customerPicker(clearSelection=true){
 const term=normalizeSearch(q('#billingCustomerSearch').value);if(clearSelection)customer=null;preview();
 const rows=customerRows().filter(c=>normalizeSearch([c.full_name,c.billing_email,c.phone,c.company_name].join(' ')).includes(term));
 const box=q('#billingCustomerResults');box.replaceChildren();
 for(const row of rows.slice(0,25)){
  const b=document.createElement('button');b.type='button';b.textContent=row.full_name||row.billing_email||'Customer';
  const small=document.createElement('small');small.textContent=[row.billing_email,row.phone,row.id.startsWith('account:')?'Registered account':'Customer contact'].filter(Boolean).join(' · ');b.append(small);
  b.onclick=async()=>{try{let selected=row;if(row.id.startsWith('account:')){const r=await client.rpc('admin_save_billing_customer',{p_data:{account_id:row.account_id}});if(r.error)throw r.error;selected=r.data;contacts=contacts.filter(c=>c.id!==selected.id).concat(selected);}selectCustomer(selected);}catch(e){status(e.message);}};box.append(b);
 }
 if(!rows.length)box.textContent='No customer found. Use “Create customer” above.';
 box.hidden=false;if(clearSelection)q('#billingSelectedCustomer').textContent='Select a customer from the results.';
}
function selectCustomer(row){customer=row;q('#billingCustomerSearch').value=row.full_name||row.billing_email;q('#billingSelectedCustomer').textContent=[row.full_name,row.billing_email,row.phone,row.address].filter(Boolean).join(' · ');q('#billingCustomerResults').hidden=true;preview();}
function inputs(){return {internal_financials:financePayload(),internal_delivery:deliveryApplied?deliveryPlan:{},kind:q('#billingKind').value,title:q('#billingTitle').value,customer_details:customer||{},valid_until:q('#billingValid').value,due_date:q('#billingDue').value,customer_note:q('#billingNote').value,...totals(lines,q('#billingDelivery').value,q('#billingDiscount').value)};}
function preview(){
 const sensitive=hasDailyPricedItems(lines.map(i=>({...i,type:products.find(p=>p.id===i.product_id)?.type})));if(sensitive&&q('#billingKind').value==='quote'&&(!q('#billingValid').value||q('#billingValid').value>dateAfter(1)))q('#billingValid').value=dateAfter(1);
 const values=inputs();q('#billingTotal').textContent=money(values.total);
 const paidState=current?.kind==='invoice'?paymentSummary(current,payments):null;
 const doc=lockedIssued()?{...current,paid_total:paidState?.paid}:{...current,...values,status:editingIssued?'issued':'draft',revision:editingIssued?Number(current.revision||1)+1:current?.revision,updated_at:editingIssued?new Date().toISOString():current?.updated_at,created_at:current?.created_at,document_number:current?.document_number};
 q('#billingDocument').innerHTML=billingDocumentHtml({...doc,paid_total:paidState?.paid},lines);
 renderPayments();
 q('#billingEditIssued').hidden=current?.status!=='issued'||editingIssued;q('#billingEditIssued').textContent=current?.kind==='quote'?'Edit quotation':'Edit invoice';q('#billingCancelEdit').hidden=!editingIssued;q('#billingPrint').disabled=editingIssued;q('#billingIssue').hidden=current?.status==='issued';q('#billingSaveDraft').hidden=current?.status==='issued'&&!editingIssued;q('#billingSaveDraft').textContent=editingIssued?'Save invoice changes':'Save draft';q('#billingRevisionStatus').textContent=editingIssued?'Editing a new revision. Save changes before printing. The invoice number stays the same.':current?'Revision '+(current.revision||1):'';
 q('#billingIssue').textContent=values.kind==='invoice'?'Create invoice':'Issue quotation';
 renderProfitSummary();q('#billingSavePrivate').hidden=!current;
 q('#billingCopyInvoice').hidden=!(current?.kind==='quote'&&current?.status==='issued');
}
function renderLines(){
 q('#billingItems').innerHTML=lines.map((i,index)=>`<article class="billing-line" data-line="${index}">${i.product_id?`<h3>${esc(i.description)}</h3><small>SKU: ${esc(i.sku||'Not supplied')} · ${i.stock_qty==null?'Stock confirmation needed':Number(i.stock_qty)>0?'In stock: '+esc(i.stock_qty):'Out of stock'}</small>`:`<label>Description<input data-field="description" value="${esc(i.description)}" required maxlength="2000"></label><label>Type<select data-field="item_type"><option value="labour" ${i.item_type==='labour'?'selected':''}>Labour</option><option value="service" ${i.item_type==='service'?'selected':''}>Service</option></select></label>`}<div class="line-fields"><label>Quantity<input data-field="quantity" type="number" min="0.01" max="10000" step="0.01" value="${esc(i.quantity)}" required></label><label>Selling price (R)<input data-field="unit_price" type="number" min="0" step="0.01" value="${esc(i.unit_price??'')}" required></label><button data-remove-line="${index}" type="button" aria-label="Remove ${esc(i.description||'service line')}">Remove</button></div></article>`).join('');
 q('#billingItems').querySelectorAll('[data-field]').forEach(input=>input.addEventListener('input',()=>{const row=lines[Number(input.closest('[data-line]').dataset.line)],key=input.dataset.field;row[key]=['quantity','unit_price'].includes(key)?input.value===''?null:Number(input.value):input.value;if(key==='unit_price'){privateSaved=false;const m=q(`[data-profit-markup="${input.closest('[data-line]').dataset.line}"]`),c=costInfo(row).cost;if(m)m.value=c>0?((Number(row.unit_price)/Number(c)-1)*100).toFixed(2):'';}if(key==='quantity'){if(row.product_id?.startsWith('lunatech-')||deliverySelections[row.product_id]==='lunatech')delete deliveryFees.lunatech;deliveryApplied=false;renderDelivery();}preview();}));
 q('#billingItems').querySelectorAll('[data-remove-line]').forEach(b=>b.onclick=()=>{lines.splice(Number(b.dataset.removeLine),1);deliveryApplied=false;renderLines();});renderCostRows();preview();refreshDelivery();
 if(lockedIssued())setEditorLocked(true);
}
function addProduct(p){
 if(p.id.startsWith('lunatech-')||deliverySelections[p.id]==='lunatech')delete deliveryFees.lunatech;deliveryApplied=false;
 if(lockedIssued())return;
 const existing=lines.find(i=>i.product_id===p.id);if(existing)existing.quantity=Number(existing.quantity)+1;
 else lines.push({product_id:p.id,description:p.name,sku:p.identifiers?.mpn||p.identifiers?.sku||p.model||'',item_type:'product',quantity:1,unit_price:p.retail_price==null?null:Number(p.retail_price),stock_qty:p.stock_qty});
 searchVersion++;q('#billingProductSearch').value='';closeProductResults();renderLines();status(`${p.name} added. Check the quantity and selling price.`);
}
function closeProductResults(){q('#billingProductResults').hidden=true;q('#billingMoreProducts').hidden=true;q('#billingProductSearch').setAttribute('aria-expanded','false');q('#billingProductSearch').removeAttribute('aria-activedescendant');activeOption=-1;}
function showProductResults(){
 const box=q('#billingProductResults');box.replaceChildren();activeOption=-1;
 for(const p of productMatches.slice(0,shown)){
  const b=document.createElement('button');b.type='button';b.id='billing-match-'+box.children.length;b.setAttribute('role','option');b.setAttribute('aria-selected','false');b.textContent=p.name;
  const small=document.createElement('small');small.textContent=[p.identifiers?.mpn||p.identifiers?.sku||p.model,p.retail_price==null?'Enter selling price after adding':money(p.retail_price),p.stock_qty==null||!(Date.parse(p.price_checked_at)>Date.now()-172800000)?'Confirm stock and cost':p.stock_qty>0?'Supplier stock reported':'Unavailable'].filter(Boolean).join(' · ');b.append(small);b.onclick=()=>addProduct(p);box.append(b);
 }
 if(!productMatches.length)box.textContent='No matching products. Try a brand, model or SKU.';
 box.hidden=false;q('#billingProductSearch').setAttribute('aria-expanded','true');q('#billingMoreProducts').hidden=shown>=productMatches.length;
 q('#billingProductCount').textContent=`${productMatches.length} matches across ${products.length} catalogue products. Click a product to add it.`;
}
async function runProductSearch(){
 const term=q('#billingProductSearch').value.trim(),version=++searchVersion;
 if(term.length<2){closeProductResults();return;}
 const local=localSearch(products,term);
 const apply=matches=>{if(version!==searchVersion)return;productMatches=products.filter(p=>matches.has(p.id)).sort((a,b)=>(matches.get(b.id)||0)-(matches.get(a.id)||0)||Number(b.stock_qty>0)-Number(a.stock_qty>0)||a.name.localeCompare(b.name));shown=12;showProductResults();};
 apply(local);
 try{const remote=await searchCatalogue(term);const matches=new Map([...local,...remote.matches.map(r=>[r.id,Number(r.score)||0])]);apply(matches);}catch{/* Same local brand typo engine remains available. */}
}
async function loadCatalogue(){
 try{
  const first=await client.rpc('admin_billing_catalogue',{p_offset:0});if(first.error)throw first.error;
  const rows=[...first.data.products];const pages=Array.from({length:Math.max(0,Math.ceil(first.data.total/1000)-1)},(_,i)=>(i+1)*1000);
  for(let i=0;i<pages.length;i+=3){const results=await Promise.all(pages.slice(i,i+3).map(offset=>client.rpc('admin_billing_catalogue',{p_offset:offset})));for(const result of results){if(result.error)throw result.error;rows.push(...result.data.products);}}
  if(new Set(rows.map(p=>p.id)).size!==Number(first.data.total))throw Error('Catalogue count changed during loading. Reload to search the complete catalogue.');
  products=rows.filter(p=>p.visibility==='public'&&p.sale_mode!=='hidden');q('#billingProductCount').textContent=`${products.length} catalogue products ready. Brand spelling mistakes are supported.`;q('#billingProductSearch').disabled=false;
 }catch(e){q('#billingProductCount').textContent=e.message+' Use New document or reload to retry catalogue loading.';}
}
async function refreshDelivery(){
 const ids=[...new Set(lines.map(i=>i.product_id).filter(Boolean))].sort(),key=ids.join('|');
 if(key===sourcingKey){renderDelivery();return;}
 sourcingKey=key;const version=++sourcingVersion;
 if(!ids.length){sourcing=[];renderDelivery();return;}
 q('#billingSupplierDelivery').textContent='Checking supplier orders…';
 try{const result=await client.rpc('admin_billing_sourcing',{p_product_ids:ids});if(version!==sourcingVersion)return;if(result.error)throw result.error;sourcing=result.data||[];renderDelivery();}catch(e){if(version===sourcingVersion){sourcingKey='';q('#billingSupplierDelivery').textContent='Supplier costs unavailable: '+e.message;}}
}
function lunatechControls(group){
 const rate=lunatechDeliveryQuote({subtotalExcl:group.costExcl,known:group.known,service:lunatechService,billableKg:lunatechWeight});
 return `<div class="billing-lunatech-rate"><label>LunaTech delivery route<select data-lunatech-service>${[['','Select area / service'],['local','Standard · JHB / PTA main areas'],['major','Standard · other major city'],['same-day','Same-day · JHB / PTA main areas'],['regional','Regional / outlying area'],['collection','Collection arranged']].map(([v,label])=>`<option value="${v}" ${lunatechService===v?'selected':''}>${label}</option>`).join('')}</select></label><label>Billable parcel weight (kg)<input data-lunatech-weight type="number" min="0.01" step="0.01" placeholder="Greater of actual / volumetric" value="${esc(lunatechWeight)}"></label><p>${esc(rate.note)}</p><button type="button" data-use-lunatech-rate ${rate.amount==null?'disabled':''}>Use ${rate.amount==null?'confirmed LunaTech rate':esc(money(rate.amount))+' LunaTech rate'}</button></div>`;
}
function renderDelivery(){
 const groups=deliveryGroups(lines,sourcing,deliverySelections),box=q('#billingSupplierDelivery');
 if(!groups.length){box.textContent='Add products to check supplier delivery.';renderCostRows();renderProfitSummary();return;}
 box.innerHTML=groups.map(g=>{
  if(g.id==='syntech'&&g.free&&deliveryFees[g.id]==null){deliveryFees[g.id]=0;autoFree.add(g.id);}else if(!g.free&&autoFree.has(g.id)){delete deliveryFees[g.id];autoFree.delete(g.id);}
  return `<article class="billing-supplier"><h3>${esc(g.name)}</h3><p>Purchase subtotal excl. VAT: ${g.known?esc(money(g.costExcl)):'Unknown — confirm sourcing'}</p><p>${g.id==='syntech'?(g.free?'Qualifies for standard free delivery; add any applicable surcharges below.':'Below the R2,500 excl. VAT threshold: courier fee applies. Other suppliers do not count towards this threshold.'):g.id==='lunatech'?'Thermal Grizzly / ARCTIC / Polartherm share this LunaTech supplier order. Use the confirmed rates below.':'Enter the actual courier fee for this supplier order.'}</p>${g.id==='lunatech'?lunatechControls(g):g.id==='syntech'?'<p>Current cooler order: R180 courier charge, as confirmed by VoltTech. This is an order-specific quote; larger / bulky items and other destinations require their own delivery quote. Enter the final amount charged, including VAT.</p><button type="button" data-use-syntech-cooler>Use R180 cooler delivery quote</button>':''}${g.items.map(({line,offer,available})=>`<label>${esc(line.description)} · Qty ${esc(line.quantity)}<select data-source="${esc(line.product_id)}">${available.length?available.map(o=>`<option value="${esc(o.supplier_id)}" ${o.supplier_id===offer?.supplier_id?'selected':''}>${esc(o.supplier_name)} · ${esc(money(o.cost_excl))} excl. VAT / unit</option>`).join(''):'<option value="unassigned">Confirm supplier manually</option>'}</select></label>`).join('')}<label>${esc(g.name)} courier fee incl. VAT (R)<input data-delivery-fee="${esc(g.id)}" type="number" min="0" step="0.01" placeholder="Enter quoted fee" value="${esc(deliveryFees[g.id]??'')}"></label></article>`;
 }).join('');
 box.querySelectorAll('[data-use-syntech-cooler]').forEach(el=>el.onclick=()=>{deliveryFees.syntech=180;autoFree.delete('syntech');deliveryApplied=false;renderDelivery();q('#billingDeliveryStatus').textContent='Syntech courier fee set to R180 for this cooler order. Add any applicable LunaTech fee, then Apply delivery breakdown.';});
 box.querySelectorAll('[data-lunatech-service]').forEach(el=>el.onchange=()=>{lunatechService=el.value;delete deliveryFees.lunatech;deliveryApplied=false;renderDelivery();});
 box.querySelectorAll('[data-lunatech-weight]').forEach(el=>el.onchange=()=>{lunatechWeight=el.value;delete deliveryFees.lunatech;deliveryApplied=false;renderDelivery();});
 box.querySelectorAll('[data-use-lunatech-rate]').forEach(el=>el.onclick=()=>{const group=groups.find(g=>g.id==='lunatech'),rate=lunatechDeliveryQuote({subtotalExcl:group.costExcl,known:group.known,service:lunatechService,billableKg:lunatechWeight});if(rate.amount==null){q('#billingDeliveryStatus').textContent=rate.note;return;}deliveryFees.lunatech=rate.amount;deliveryApplied=false;renderDelivery();q('#billingDeliveryStatus').textContent='LunaTech fee set to '+money(rate.amount)+'. Confirm the other fees, then Apply delivery breakdown.';});
 box.querySelectorAll('[data-source]').forEach(el=>el.onchange=()=>{deliverySelections[el.dataset.source]=el.value;for(const row of lines.filter(i=>i.product_id===el.dataset.source)){delete row._confirmedRef;delete row._cost;}deliveryApplied=false;renderDelivery();});
 box.querySelectorAll('[data-delivery-fee]').forEach(el=>el.oninput=()=>{deliveryFees[el.dataset.deliveryFee]=el.value;autoFree.delete(el.dataset.deliveryFee);deliveryApplied=false;q('#billingDeliveryStatus').textContent='Breakdown changed. Apply it to update the customer delivery total.';});
 renderCostRows();renderProfitSummary();if(lockedIssued())setEditorLocked(true);
}

async function refreshHistory(){const r=await client.rpc('admin_billing_records');if(r.error)throw r.error;documents=r.data||[];renderHistory();}
function renderHistory(){
 const term=normalizeSearch(q('#billingHistorySearch').value);const rows=documents.filter(d=>normalizeSearch([d.document_number,d.title,d.kind,d.status,paymentLabel(d),d.customer_details?.full_name,d.customer_details?.billing_email,...(d.items||[]).flatMap(i=>[i.description,i.sku])].join(' ')).includes(term));
 const box=q('#billingHistory');box.replaceChildren();for(const d of rows){const wrap=document.createElement('div');wrap.className='billing-history-row';const b=document.createElement('button');b.type='button';b.textContent=`${d.document_number||'Draft '+d.kind} · ${money(d.total)}`;const small=document.createElement('small');small.textContent=[d.customer_details?.full_name,d.title,d.status,d.kind==='invoice'?paymentLabel(d):''].filter(Boolean).join(' · ');b.append(small);b.onclick=()=>{if(!busy)loadDocument(d.id).catch(e=>status(e.message));};wrap.append(b);box.append(wrap);}if(!rows.length)box.textContent='No saved documents yet.';
}
function setEditorLocked(locked){q('#billingSavePrivate').disabled=busy;q('#billingForm').querySelectorAll('input,select,textarea,button').forEach(e=>e.disabled=locked&&(!e.closest('.billing-internal')||busy));q('#billingCostRows').querySelectorAll('[data-profit-markup]').forEach(e=>e.disabled=locked);q('#billingKind').disabled=current?.status==='issued';}
async function loadDocument(id){
 const [dr,ir]=await Promise.all([client.from('billing_documents').select('*').eq('id',id).single(),client.from('billing_document_items').select('*').eq('document_id',id).eq('active',true).order('position')]);
 if(dr.error||ir.error)throw dr.error||ir.error;const pr=await client.from('billing_payments').select('*').eq('document_id',id).order('created_at');if(pr.error)throw pr.error;payments=pr.data||[];paymentKey=crypto.randomUUID();editingIssued=false;current=dr.data;requestKey=current.request_key;autoFree.clear();deliveryPlan=current.internal_delivery||null;lunatechService=deliveryPlan?.lunatech_service||'';lunatechWeight=deliveryPlan?.lunatech_billable_kg??'';deliverySelections=deliveryPlan?.selections||{};deliveryFees=deliveryPlan?.fees||{};deliveryApplied=!!deliveryPlan?.applied;q('#billingOnwardDelivery').value=deliveryPlan?.onward??0;sourcingKey='';q('#billingReference').textContent='Reference: '+(current.document_number||'Allocated on save');
 customer=contacts.find(c=>c.id===current.customer_id)||{id:current.customer_id,...current.customer_details};lines=ir.data.map(i=>({...i,unit_price:Number(i.unit_price),quantity:Number(i.quantity)}));const finance=await client.rpc('admin_get_billing_financials',{p_id:id});if(finance.error)throw finance.error;loadFinance(finance.data||{});
 setEditorLocked(false);q('#billingCustomerSearch').value=customer.full_name||'';q('#billingSelectedCustomer').textContent=[customer.full_name,customer.billing_email,customer.phone].filter(Boolean).join(' · ');
 q('#billingKind').value=current.kind;q('#billingTitle').value=current.title;q('#billingValid').value=current.valid_until||'';q('#billingDue').value=current.due_date||'';q('#billingNote').value=current.customer_note||'';q('#billingDelivery').value=current.delivery_fee;q('#billingDiscount').value=current.discount_total;renderLines();setEditorLocked(lockedIssued());preview();
 await loadRevisions(id);history.replaceState(null,'',`?id=${encodeURIComponent(id)}`);status(`${current.document_number||'Draft'} loaded. ${current.status==='issued'?'Use Edit invoice to change this document, or Print / Save PDF.':'You can edit this draft or issue it.'}`);
}
async function save(issue){
 if(busy)return;if(!q('#billingForm').reportValidity())return;if(!customer){status('Select or create a customer first.');q('#billingCustomerSearch').focus();return;}if(!lines.length){status('Add at least one product, labour or service line.');return;}
 if((issue||editingIssued)&&lines.some(i=>i.product_id)){
  const data=inputs(), f=data.internal_financials;
  let sales=0,costs=0;
  for(const [n,line] of lines.entries()){
   if(!line.product_id)continue;
   const cost=Number(f.items[n].cost_incl),price=Number(line.unit_price);
   if(!(cost>0)||Math.round(price*100)<Math.ceil(Math.round(cost*100)*110/100)){status('Line '+(n+1)+' needs a confirmed cost and at least 10% markup.');return;}
   sales+=price*line.quantity;costs+=cost*line.quantity;
  }
  if(f.shipping_cost==null){status('Confirm actual shipping. Enter 0 for free collection.');return;}
  const net=sales-Number(data.discount_total||0)-f.payment_fees-f.other_costs-Math.max(0,f.shipping_cost-Number(data.delivery_fee||0));
  if(net+0.00001<costs*1.10){status('Adjust pricing. Fees, discounts or uncovered delivery leave less than 10% markup.');return;}
 }
 const revising=editingIssued;busy=true;setEditorLocked(true);q('#newDocument').disabled=true;status(issue?'Creating document…':'Saving draft…');
 try{
  const data={...inputs(),edit_issued:editingIssued,id:current?.id||null,expected_updated_at:current?.updated_at,request_key:requestKey,customer_id:customer.id,issue:editingIssued||issue,items:lines.map(i=>({product_id:i.product_id||null,description:i.description,item_type:i.item_type,quantity:i.quantity,unit_price:i.unit_price}))};
  const r=await client.rpc('admin_save_billing_document',{p_data:data});if(r.error)throw r.error;await loadDocument(r.data);await refreshHistory();await refreshProfitReport();status(`${current.document_number||'Draft'} saved. ${revising?'Revision '+current.revision+' saved. Ready to Print / Save PDF.':issue?'Ready to Print / Save PDF. No email has been sent.':'Review the preview, then create the invoice or issue the quotation.'}`);
 }catch(e){status(e.message);}finally{busy=false;setEditorLocked(lockedIssued());q('#newDocument').disabled=false;}
}
function newDocument(){
 payments=[];paymentKey=crypto.randomUUID();q('#billingRevisionHistory').hidden=true;editingIssued=false;current=null;customer=null;lines=[];privateSaved=false;q('#billingActualShipping').value='';q('#billingPaymentFees').value=0;q('#billingOtherCosts').value=0;autoFree.clear();lunatechService='';lunatechWeight='';deliveryPlan=null;deliverySelections={};deliveryFees={};deliveryApplied=false;sourcingKey='';q('#billingReference').textContent='A unique reference is allocated on first save.';requestKey=crypto.randomUUID();q('#billingForm').reset();setEditorLocked(false);q('#billingCustomerSearch').value='';q('#billingSelectedCustomer').textContent='Choose a registered customer or create a contact.';q('#billingCustomerResults').hidden=true;q('#billingValid').value=dateAfter(7);q('#billingDue').value=dateAfter(7);closeProductResults();renderLines();history.replaceState(null,'','admin-invoices.html');status('Ready. Select a customer and add products.');
 if(!products.length)loadCatalogue();
}
q('#billingProductSearch').addEventListener('input',()=>{searchVersion++;clearTimeout(searchTimer);searchTimer=setTimeout(runProductSearch,150);});
q('#billingProductSearch').addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();searchVersion++;clearTimeout(searchTimer);closeProductResults();return;}
 const options=[...q('#billingProductResults').querySelectorAll('button')];if(q('#billingProductResults').hidden||!options.length)return;
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();activeOption=(activeOption+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;options.forEach((b,i)=>b.setAttribute('aria-selected',String(i===activeOption)));q('#billingProductSearch').setAttribute('aria-activedescendant',options[activeOption].id);options[activeOption].scrollIntoView({block:'nearest'});}
 if(e.key==='Enter'){e.preventDefault();if(activeOption>=0)options[activeOption].click();}
});
q('#billingMoreProducts').onclick=()=>{shown+=12;showProductResults();};
q('#billingAddService').onclick=()=>{lines.push({description:'',item_type:'labour',quantity:1,unit_price:0});renderLines();};
q('#billingCustomerSearch').oninput=()=>customerPicker();q('#billingCustomerSearch').onfocus=()=>{if(!current||current.status==='draft'||editingIssued)customerPicker(false);};
q('#billingHistorySearch').oninput=renderHistory;
q('#billingForm').onsubmit=e=>{e.preventDefault();save(false);};q('#billingIssue').onclick=()=>save(true);
for(const id of ['billingKind','billingTitle','billingValid','billingDue','billingNote','billingDelivery','billingDiscount'])q('#'+id).addEventListener('input',preview);
q('#newDocument').onclick=newDocument;
q('#newCustomer').onclick=()=>q('#billingCustomerDialog').showModal();q('#closeCustomer').onclick=()=>q('#billingCustomerDialog').close();
q('#billingCustomerForm').onsubmit=async e=>{
 e.preventDefault();const button=e.target.querySelector('[type=submit]');button.disabled=true;q('#billingCustomerError').textContent='';
 try{const r=await client.rpc('admin_save_billing_customer',{p_data:Object.fromEntries(new FormData(e.target))});if(r.error)throw r.error;contacts=contacts.filter(c=>c.id!==r.data.id).concat(r.data);selectCustomer(r.data);e.target.reset();q('#billingCustomerDialog').close();status('Customer selected. No registration account or email was created.');}catch(error){q('#billingCustomerError').textContent=error.message;}finally{button.disabled=false;}
};
q('#billingCopyInvoice').onclick=()=>{
 const original=current;payments=[];paymentKey=crypto.randomUUID();editingIssued=false;current=null;q('#billingReference').textContent='A new invoice reference is allocated on save.';requestKey=crypto.randomUUID();setEditorLocked(false);q('#billingKind').value='invoice';q('#billingNote').value=[`Quotation reference: ${original.document_number}`,original.customer_note].filter(Boolean).join('\n');q('#billingDue').value=dateAfter(7);renderLines();preview();status('Invoice copied from the quotation. Review prices, then Create invoice.');
};
q('#billingDelivery').addEventListener('input',()=>{deliveryApplied=false;deliveryPlan=null;});
q('#billingOnwardDelivery').addEventListener('input',()=>{deliveryApplied=false;});
q('#billingApplyDelivery').onclick=()=>{try{const groups=deliveryGroups(lines,sourcing,deliverySelections),onward=Number(q('#billingOnwardDelivery').value||0);if(!groups.length)throw Error('Add products before applying supplier delivery.');const total=deliveryTotal(groups,deliveryFees,onward);deliverySelections=Object.fromEntries(groups.flatMap(g=>g.items.map(i=>[i.line.product_id,g.id])));deliveryPlan={applied:true,lunatech_service:lunatechService,lunatech_billable_kg:lunatechWeight,selections:{...deliverySelections},fees:{...deliveryFees},onward};deliveryApplied=true;q('#billingDelivery').value=total;q('#billingDeliveryStatus').textContent='Applied '+money(total)+' total delivery. Supplier details stay admin-only. Save the document to keep this breakdown.';preview();}catch(e){q('#billingDeliveryStatus').textContent=e.message;}};
q('#billingEditIssued').onclick=()=>{if(busy)return;editingIssued=true;setEditorLocked(false);renderLines();preview();status('Edit the invoice, then Save invoice changes. Its number and original issue date will be retained.');};
q('#billingCancelEdit').onclick=()=>loadDocument(current.id).catch(e=>status(e.message));
q('#billingPrint').onclick=()=>{if(editingIssued)return;document.title=`VoltTech_${current?.kind||q('#billingKind').value}_${current?.document_number||'Draft'}`;window.print();};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#billingCustomerResults')&&e.target!==q('#billingCustomerSearch'))q('#billingCustomerResults').hidden=true;if(!e.target.closest('#billingProductResults')&&e.target!==q('#billingProductSearch')&&e.target!==q('#billingMoreProducts'))closeProductResults();});
function costInfo(line){
 const group=deliveryGroups([line],sourcing,deliverySelections)[0],offer=group?.items[0]?.offer;
 const useSaved=Object.hasOwn(line,'_cost')&&(!offer||!line._supplier||line._supplier===offer.supplier_id);
 return {cost:useSaved?line._cost:offer?.cost_incl??(offer?.cost_excl!=null?Math.round(offer.cost_excl*115)/100:null),supplier:offer?.supplier_id||line._supplier||null,name:offer?.supplier_name||line._supplierName||(!line.product_id?'Direct labour / service cost':'Supplier not confirmed')};
}
function financePayload(){return {items:lines.map((line,index)=>{const info=costInfo(line);return {position:index+1,product_id:line.product_id||null,cost_incl:info.cost,supplier_id:info.supplier,confirmed:!!line._confirmedRef?.trim(),reference:line._confirmedRef?.trim()||null};}),shipping_cost:q('#billingActualShipping').value===''?null:Number(q('#billingActualShipping').value),payment_fees:Number(q('#billingPaymentFees').value||0),other_costs:Number(q('#billingOtherCosts').value||0)};}
function loadFinance(data){
 privateSaved=!!data.saved;for(const line of lines){const saved=(data.items||[]).find(i=>Number(i.position)===Number(line.position)&&String(i.product_id||'')===String(line.product_id||''));if(saved){line._cost=saved.cost_incl;line._supplier=saved.supplier_id;line._supplierName=saved.supplier_name;}}
 q('#billingActualShipping').value=data.shipping_cost??'';q('#billingPaymentFees').value=data.payment_fees??0;q('#billingOtherCosts').value=data.other_costs??0;
}
const percent=value=>value==null?'—':Number(value).toFixed(2)+'%';
function renderCostRows(){
 const box=q('#billingCostRows');box.innerHTML=lines.map((line,index)=>{const info=costInfo(line),cost=info.cost,markup=cost>0?(Number(line.unit_price)/Number(cost)-1)*100:null;return `<article class="billing-cost-row"><h3>${esc(line.description||'Service line')}</h3><small>${esc(info.name)} · Qty ${esc(line.quantity)}</small><div class="billing-fields"><label>Unit supplier / direct cost incl. VAT (R)<input data-profit-cost="${index}" type="number" min="0" step="0.01" placeholder="Unknown — enter actual cost" value="${esc(cost??'')}"></label><label>Markup on cost (%)<input data-profit-markup="${index}" type="number" min="-100" step="0.01" placeholder="Needs a positive cost" value="${markup==null?'':markup.toFixed(2)}" ${lockedIssued()?'disabled':''}></label></div>${line.product_id&&!lockedIssued()?`<label>Supplier confirmation reference (required for stale stock, changed cost or insufficient quantity)<input data-stock-ref="${index}" value="${esc(line._confirmedRef||'')}" placeholder="Confirm stock, quantity and VAT-inclusive cost first"></label>`:''}<p data-profit-line="${index}"></p></article>`;}).join('')||'<p>Add products or service lines to calculate profit.</p>';
 box.querySelectorAll('[data-stock-ref]').forEach(el=>el.oninput=()=>{lines[Number(el.dataset.stockRef)]._confirmedRef=el.value;});
 box.querySelectorAll('[data-profit-cost]').forEach(el=>el.oninput=()=>{const index=Number(el.dataset.profitCost),line=lines[index],info=costInfo(line);line._cost=el.value===''?null:Number(el.value);line._supplier=info.supplier;line._supplierName=info.name;const markup=box.querySelector(`[data-profit-markup="${index}"]`);markup.value=line._cost>0?((Number(line.unit_price)/line._cost-1)*100).toFixed(2):'';privateSaved=false;renderProfitSummary();});
 box.querySelectorAll('[data-profit-markup]').forEach(el=>el.oninput=()=>{if(lockedIssued())return;const index=Number(el.dataset.profitMarkup),line=lines[index],cost=costInfo(line).cost;if(cost==null||Number(cost)<=0||el.value==='')return;line.unit_price=Math.round(Number(cost)*(1+Number(el.value)/100)*100)/100;const selling=q(`#billingItems [data-line="${index}"] [data-field="unit_price"]`);if(selling)selling.value=line.unit_price;preview();});
 renderProfitSummary();
}
function renderProfitSummary(){
 const data=financePayload(),values=lockedIssued()?current:{subtotal:totals(lines).subtotal,discount_total:q('#billingDiscount').value,total:totals(lines,q('#billingDelivery').value,q('#billingDiscount').value).total};
 const stats=invoiceProfit(values,lines.map((i,index)=>({...i,position:index+1})),data),amount=v=>v==null?'Incomplete':money(v);
 q('#billingProfitSummary').innerHTML=`<div class="billing-profit-grid"><div><small>Supplier / direct item costs</small><strong>${esc(amount(stats.cost))}</strong></div><div><small>Markup after discount</small><strong>${esc(percent(stats.markup))}</strong></div><div><small>Gross profit</small><strong>${esc(amount(stats.gross))}</strong></div><div><small>Gross margin</small><strong>${esc(percent(stats.margin))}</strong></div><div class="${stats.net!=null&&stats.net<0?'billing-loss':''}"><small>Estimated NET profit · before tax</small><strong>${esc(amount(stats.net))}</strong></div></div><p>${!stats.complete?'Enter missing supplier / direct costs. ':''}${!stats.shippingKnown?'Confirm actual courier costs (enter 0 if none). ':''}${privateSaved?'Saved private cost snapshot.':'Unsaved calculation / current supplier estimate. Save the document or internal costs to retain it.'}</p>`;
 stats.rows.forEach((row,index)=>{const el=q(`[data-profit-line="${index}"]`);if(el)el.textContent=`Selling price ${money(lines[index].unit_price)} · Markup ${percent(row.markup)} · Line gross profit ${amount(row.profit)}`;});
}
async function refreshProfitReport(){
 try{const r=await client.rpc('admin_invoice_profit_report');if(r.error)throw r.error;profitReport=r.data||[];renderProfitReport();}catch(e){q('#billingProfitReport').textContent=e.message;}
}
function renderProfitReport(){
 const term=normalizeSearch(q('#billingProfitSearch').value),rows=profitReport.filter(d=>normalizeSearch([d.ref,d.customer,d.status].join(' ')).includes(term));
 q('#billingProfitReport').innerHTML=rows.map(d=>{const p=invoiceProfit(d,d.items||[],d.financials||{}),amt=v=>v==null?'Incomplete':money(v);return `<article class="billing-cost-row"><a href="${esc(d.href)}"><strong>${esc(d.ref||'Draft invoice')}</strong></a><p>${esc(d.customer||'')} · ${esc(d.status)}${d.financials?.saved?'':' · current-cost estimate'}</p><p>Supplier / direct cost: ${esc(amt(p.cost))}<br>Markup: ${esc(percent(p.markup))}<br>Gross profit: ${esc(amt(p.gross))}<br>Estimated net before tax: ${esc(amt(p.net))}</p></article>`;}).join('')||'<p>No matching invoices.</p>';
}
q('#billingProfitSearch').oninput=renderProfitReport;q('#billingRefreshProfits').onclick=refreshProfitReport;
for(const id of ['billingActualShipping','billingPaymentFees','billingOtherCosts'])q('#'+id).addEventListener('input',()=>{privateSaved=false;renderProfitSummary();});
q('#billingUseShippingCost').onclick=()=>{try{q('#billingActualShipping').value=deliveryTotal(deliveryGroups(lines,sourcing,deliverySelections),deliveryFees,q('#billingOnwardDelivery').value);privateSaved=false;renderProfitSummary();}catch(e){status(e.message);}};
q('#billingSavePrivate').onclick=async()=>{if(!current)return;if(editingIssued){status('Use Save invoice changes to save this revision and its costs together.');return;}if(![...q('.billing-internal').querySelectorAll('input')].every(el=>el.reportValidity()))return;try{const r=await client.rpc('admin_save_billing_financials',{p_id:current.id,p_data:financePayload()});if(r.error)throw r.error;privateSaved=true;renderProfitSummary();await refreshProfitReport();status('Internal costs saved. Customer prices and documents were not changed.');}catch(e){status(e.message);}};

function paymentLabel(d){return paymentSummary(d,[{amount:d.paid_total||0}]).status;}
function renderPayments(){
 const show=current?.kind==='invoice'&&current.status==='issued';q('#billingPayments').hidden=!show;q('#billingShipping').hidden=true;if(!show)return;
 const s=paymentSummary(current,payments);q('#billingShipping').hidden=!(s.paid>0&&s.balance<=0);q('#billingPaymentSummary').textContent=`${s.status} · Received ${money(s.paid)} · ${s.balance<0?'Credit':'Outstanding'} ${money(Math.abs(s.balance))}`;
 q('#billingPaymentForm').hidden=s.balance<=0||editingIssued;
 q('#billingPaidAmount').value=Math.max(0,s.balance);q('#billingPaidAmount').max=Math.max(0,s.balance);q('#billingPaidOn').value=dateAfter(0);q('#billingPaidOn').max=dateAfter(0);
 q('#billingPaymentRows').innerHTML=payments.map(p=>`<p>${esc(p.paid_on)} · ${esc(money(p.amount))} · ${esc(p.method)} ${esc(p.reference)} ${p.voided_at?'<strong>Voided</strong> · '+esc(p.void_reason):`<button type="button" data-void-payment="${esc(p.id)}">Correct payment record</button>`}</p>`).join('');
 for(const id of ['billingReceiptPrint','billingReceiptEmail','billingReceiptCopy'])q('#'+id).disabled=s.paid<=0||editingIssued||busy;
 q('#billingPaymentRows').querySelectorAll('[data-void-payment]').forEach(b=>{b.disabled=editingIssued||busy;b.onclick=async()=>{const reason=prompt('Reason for voiding this incorrect payment record (this does not refund money):');if(!reason)return;await paymentAction(()=>client.rpc('admin_void_billing_payment',{p_id:b.dataset.voidPayment,p_reason:reason}),'Payment record voided. The original entry remains in the audit history.');};});
}
async function paymentAction(action,message){
 if(busy||editingIssued)return;const documentId=current.id;busy=true;setEditorLocked(true);status('Saving payment record…');q('#billingRecordPayment').disabled=true;q('#newDocument').disabled=true;
 try{const r=await action();if(r.error)throw r.error;await loadDocument(documentId);await refreshHistory();status(message);}catch(e){status(e.message);}finally{busy=false;q('#billingRecordPayment').disabled=false;q('#newDocument').disabled=false;setEditorLocked(lockedIssued());renderPayments();}
}
q('#billingCopyDelivery').onclick=async()=>{try{const details=current?.customer_details||customer||{};await copyDeliveryDetails({reference:current?.document_number||'',name:details.full_name||'',email:details.billing_email||'',phone:details.phone||'',address:details.address||null,items:lines});q('#billingShippingStatus').textContent='Copied. Check that the customer address is the delivery address before booking.';}catch(e){q('#billingShippingStatus').textContent=e.message;}};
q('#billingPaymentForm').onsubmit=e=>{e.preventDefault();paymentAction(()=>client.rpc('admin_record_billing_payment',{p_id:current.id,p_data:{request_key:paymentKey,expected_updated_at:current.updated_at,amount:Number(q('#billingPaidAmount').value),paid_on:q('#billingPaidOn').value,method:q('#billingPaidMethod').value,reference:q('#billingPaidReference').value}}),'Payment recorded. You can now print or email a confirmation.');};
q('#billingReceiptCopy').onclick=async()=>{try{await navigator.clipboard.writeText(paymentConfirmationText(current,payments));status('Payment confirmation copied. Paste it into your customer message.');}catch{status('Clipboard unavailable. Use Email confirmation or Print / Save payment receipt.');}};
q('#billingReceiptEmail').onclick=()=>{const email=current?.customer_details?.billing_email;if(!email){status('This customer has no email address. Use Copy confirmation to send it through your preferred channel.');return;}location.href='mailto:'+encodeURIComponent(email)+'?subject='+encodeURIComponent('Payment confirmation — '+current.document_number)+'&body='+encodeURIComponent(paymentConfirmationText(current,payments));status('Confirmation opened in your email app. Review and send it there.');};
q('#billingReceiptPrint').onclick=()=>{q('#billingDocument').innerHTML=paymentConfirmationHtml(current,payments);document.title='VoltTech_Payment_'+current.document_number;window.print();preview();};

async function loadRevisions(id){
 try{const r=await client.from('billing_document_revisions').select('revision,created_at,snapshot').eq('document_id',id).order('revision',{ascending:false});if(r.error)throw r.error;const rows=r.data||[];q('#billingRevisionHistory').hidden=!rows.length;q('#billingRevisionRows').innerHTML=rows.map(row=>`<p>Revision ${esc(row.revision)} · Previous total ${esc(money(row.snapshot?.document?.total))} · Archived ${esc(new Date(row.created_at).toLocaleString('en-ZA'))}</p>`).join('');}catch(e){q('#billingRevisionStatus').textContent+=' · Revision history unavailable: '+e.message;}
}
async function init(){
 try{
  const session=await client.auth.getSession();if(!session.data.session){location.replace('account.html?returnTo='+encodeURIComponent('/admin-invoices.html'+location.search));return;}
  const admin=await client.rpc('is_volttech_admin');if(admin.error||admin.data!==true){status('Administrator access is required.');return;}
  const [cr,ar]=await Promise.all([client.from('billing_customers').select('*').order('full_name'),client.rpc('admin_customers')]);if(cr.error||ar.error)throw cr.error||ar.error;contacts=cr.data||[];accounts=ar.data||[];
  q('#billingApp').hidden=false;if(new URLSearchParams(location.search).get('kind')==='quote')q('#billingKind').value='quote';q('#billingValid').value=dateAfter(7);q('#billingDue').value=dateAfter(7);preview();q('#billingProductSearch').disabled=true;loadCatalogue();await refreshHistory();refreshProfitReport();
  const id=new URLSearchParams(location.search).get('id');if(id)await loadDocument(id);else status('Ready. Create an invoice or quotation for a registered or unregistered customer.');
 }catch(e){status(e.message);}
}
init();
