// Private supplier refresh. Only the product code, dealer cost and quantity leave the browser.
function normalise(sku,price,qty,luna=false){
 const clean=v=>String(v??'').trim().replace(/^="?/,'').replace(/"$/,'').trim();
 const id=clean(sku),cost=clean(price),units=clean(qty);
 if(!id||!/^\d+(\.\d+)?$/.test(cost)||!(Number(cost)>0)||!(/^-?\d+$/.test(units))||(!luna&&Number(units)<0))throw Error('Invalid product code, price or quantity. Check the original feed.');
 return [id,cost,Math.max(0,Number(units))];
}
export function esquireCsv(text){
 const rows=[];let row=[],value='',quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){
   if(quoted&&text[i+1]==='"'){value+='"';i++}else quoted=!quoted;
  }else if(!quoted&&c===','){row.push(value);value=''}
  else if(!quoted&&(c==='\n'||c==='\r')){
   row.push(value);if(row.some(x=>x.trim()))rows.push(row);row=[];value='';
  }else value+=c;
 }
 if(quoted)throw Error('Incomplete CSV file');
 if(row.length||value)rows.push([...row,value]);
 const head=(rows.shift()||[]).map(x=>x.trim()),cols=['ProductCode','Price','AvailableQty'].map(k=>head.indexOf(k));
 if(cols.includes(-1)||!head.includes('ProductName'))throw Error('Choose the original Esquire CSV export.');
 return rows.map(r=>{if(r.length!==head.length&&!(r.length>head.length&&head.at(-1)==='Image'&&/^https:\/\//i.test(r[head.length-1])))throw Error('Malformed CSV row');return normalise(r[cols[0]],r[cols[1]],r[cols[2]])});
}
export function lunaXml(text){
 if(/<!doctype/i.test(text))throw Error('Unsupported XML');
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.documentElement.localName!=='products'||doc.querySelector('parsererror'))throw Error('Choose the original LunaTech XML export.');
 return [...doc.querySelectorAll('products > product')].map(p=>normalise(...['Model','price','Qty'].map(k=>p.querySelector(k)?.textContent),true));
}
export function mountFeed(client,reload){
 const root=document.querySelector('#opsFeed');if(!root)return;
 const $=id=>root.querySelector('#'+id),file=$('feedFile'),day=$('feedDay'),supplier=$('feedSupplier'),msg=$('feedStatus'),apply=$('feedApply'),preview=$('feedPreview');
 let prepared=null;
 function reset(){prepared=null;apply.disabled=true;msg.textContent=''}
 for(const input of [file,day,supplier])input.onchange=()=>{reset();if(input===file)day.value=file.files[0]?.name.match(/\d{4}-\d{2}-\d{2}/)?.[0]||''};
 async function run(save){
  if(save&&!prepared)return;
  for(const el of [file,day,supplier,preview,apply])el.disabled=true;
  try{
   if(!save){
    prepared=null;
    if(!file.files.length||!day.value||file.files[0].size>10000000)throw Error('Choose an export under 10 MB and its date.');
    const raw=await file.files[0].text();
    prepared={p_supplier:supplier.value,p_day:day.value,p_rows:supplier.value==='esquire'?esquireCsv(raw):lunaXml(raw)};
   }
   msg.textContent=save?'Refreshing supplier offers…':'Checking codes and costs…';
   const {data,error}=await client.rpc('admin_vt_refresh_offers',{...prepared,p_apply:save});if(error)throw error;
   msg.textContent=[save?'Applied. The next catalogue refresh will publish the changes.':'Preview only.',data.matched+' matched',data.missing+' missing (stock unconfirmed)',data.flagged+' price changes held for review',data.unlisted+' new codes excluded',...(data.review||[])].join(' · ');
   if(save){prepared=null;await reload()}
  }catch(e){prepared=null;msg.textContent=e.message||'Import failed. Check the feed.'}
  finally{for(const el of [file,day,supplier,preview])el.disabled=false;apply.disabled=!prepared}
 }
 preview.onclick=()=>run(false);apply.onclick=()=>run(true);
}
