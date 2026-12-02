// Copy only delivery information, never supplier costs or financial records.
export function deliveryText({reference='',name='',phone='',email='',address=null,items=[]}={}){
 const clean=v=>typeof v==='string'?v.trim():'';
 const a=address&&typeof address==='object'?address:{};
 const addressLines=typeof address==='string'?[clean(address)]:[a.address_line1||a.street_address,a.address_line2||a.company,a.suburb||a.local_area,a.city,a.province||a.zone,a.postal_code||a.code,a.country].map(clean).filter(Boolean);
 return [reference?'Order: '+reference:'',name?'Recipient: '+name:'',phone?'Phone: '+phone:'',email?'Email: '+email:'',addressLines.length?'Address (confirm delivery address): '+addressLines.join(', '):'Delivery address: not recorded — confirm with customer',...items.map(i=>'Item: '+(i.product_name||i.description||i.name||'Product')+' × '+(i.quantity||1))].filter(Boolean).join('\n');
}
export async function copyDeliveryDetails(data){
 if(!globalThis.navigator?.clipboard?.writeText)throw new Error('Clipboard is unavailable. Copy the details shown on screen instead.');
 await navigator.clipboard.writeText(deliveryText(data));
}
