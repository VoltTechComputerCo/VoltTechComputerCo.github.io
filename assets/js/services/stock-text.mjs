// Only publish location counts when the feed confirms the same offer and check time.
export function stockText(p,now=Date.now()){
 const status=String(p.stock_status||'').toLowerCase().replaceAll('_','-');
 const n=p.stock_qty==null||p.stock_qty===''?null:Number(p.stock_qty);
 if(status==='out-of-stock'||(n!==null&&n<=0))return 'Out of stock';
 const checked=Date.parse(p.price_checked_at);
 const age=now-checked;
 if(!(age>=-60000&&age<48*3600000))return 'Check availability';
 if(n===null)return ['in-stock','low-stock','supplier-stock'].includes(status)?'In stock':'Check availability';
 if(!Number.isInteger(n)||n<1||['backorder','unknown','available-to-order'].includes(status))return 'Check availability';
 const b=p.supplier_branches;
 if(b?.exact===true&&b.product_id===p.id&&Date.parse(b.checked_at)===checked&&
    [b.jhb,b.cpt].every(v=>v==null||(Number.isInteger(v)&&v>=0))&&
    (b.jhb||0)+(b.cpt||0)<=n){
  const parts=[['JHB',b.jhb],['CPT',b.cpt]].filter(([,q])=>q>0).map(([city,q])=>q+' in stock in '+city);
  if(parts.length)return parts.join(' / ');
 }
 return n+' in stock';
}
