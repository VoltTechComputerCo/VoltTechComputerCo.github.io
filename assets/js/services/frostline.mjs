// Each recipe is a complete, reviewed combination. Never substitute a single component by category.
const upgrades = [
  ['Core i5 DDR4 Upgrade','Core i5-14400, MSI B760M-E DDR4 and 16 GB GeIL RAM.',['BX8071514400','PROB760M-EDDR4','GOSG416GB3600C18BDC']],
  ['Ryzen 5 AM4 Upgrade','Ryzen 5 5600, MSI B550M-A PRO and 16 GB DDR4. Discrete GPU required.',['100-100000927BOX','PROB550M-APRO','HSC416U32Z1-16G']],
  ['Ryzen 5 AM5 Upgrade','Ryzen 5 7600, ASUS TUF B850M Wi-Fi and 32 GB DDR5.',['100-100001015BOX','TUFGAMINGB850MPLUSWIFI7','PSD532G56002']],
  ['Ryzen X3D Gaming Upgrade','Ryzen 7 9800X3D, ASUS TUF B850M Wi-Fi and 32 GB DDR5. CPU cooler required.',['100-100001084WOF','TUFGAMINGB850MPLUSWIFI7','HSC532U60C5-16G2']],
  ['Core i5 Creator Upgrade','Core i5-14400, MSI B760M-E DDR4 and 32 GB Patriot DDR4.',['BX8071514400','PROB760M-EDDR4','PVSR432G360C8K']]
];
const setups = [
  ['Arctic Desk','Redragon Surara mechanical keyboard, King Ultra mouse and WINX XL mouse pad.',['RD-K582RGB','RD-M916-ULT','WX-MP103']],
  ['Studio Frost','PCBuilder Cast Ultra USB microphone and Logitech Brio 100 Full HD webcam.',['PCB-GM-CASTULTRA','960-001585']],
  ['Glacier Cooling','Kryonaut Extreme 2 g thermal paste and three Antec Orbit 120 mm ARGB fans.',['TG-KE-002-R','ORBIT 120 3PK']],
  ['Midnight Gaming','Redragon Nova mechanical keyboard, Axion mouse and PCBuilder Zenith headset.',['RD-K709-RGB','RD-M933TF-ULT','PCB-HS-ZENITH']],
  ['Winter Workspace','Xiaomi A27Qi QHD monitor and WINX 1080p webcam.',['ELA6568EU','WX-AV102']],
  ['Frostline QHD','Xiaomi G27Qi 200 Hz monitor and Corsair HS35 v3 gaming headset.',['ELA6556EU','CA-9011399-WW']],
  ['Quiet Desk','Keychron C3 Pro keyboard, Logitech M240 Silent mouse and black Keychron desk mat.',['C3P-A1','910-007119','DM-1']],
  ['Creator Audio','PCBuilder Cast Core USB microphone and Redragon Adiemus sound bar.',['PCB-GM-CASTCORE','RD-GS560']]
];
function recent(value, now, hours) {
  const age=now-Date.parse(value);
  return age>=-60000 && age<hours*3600000;
}
export function bundlePartReady(p,now=Date.now()) {
  return !!p && p.status==='active' && p.visibility==='public' && p.sale_mode!=='hidden' && p.is_demo===false &&
    Number.isInteger(Number(p.stock_qty)) && Number(p.stock_qty)>0 &&
    /^(in|low|supplier)[-_]stock$/i.test(p.stock_status||'') &&
    p.currency==='ZAR' && Number.isFinite(Number(p.retail_price)) && Number(p.retail_price)>0 &&
    recent(p.price_checked_at,now,48);
}
export function pickBundles(products,generatedAt,now=Date.now()){
  if(!recent(generatedAt,now,10))return [];
  const bySku=new Map();
  for(const p of products){
    const sku=p.identifiers?.sku;
    if(!sku||!bundlePartReady(p,now)||p.media_review_required||!(p.primary_image||p.direct_image))continue;
    if(p.id.startsWith('lunatech-')&&!recent(p.supplier_stock_checked_at,now,10))continue;
    bySku.set(sku,bySku.has(sku)?null:p);
  }
  const day=Math.floor((now+7200000)/86400000);
  const rotate=list=>list.slice(day%list.length).concat(list.slice(0,day%list.length));
  const kits=[],used=new Set();
  function add(list,limit){
    for(const [name,description,skus] of rotate(list)){
      if(kits.length>=limit)break;
      const items=skus.map(s=>bySku.get(s));
      if(items.some(p=>!p||used.has(p.id)))continue;
      const ids=items.map(p=>p.id);
      ids.forEach(id=>used.add(id));
      kits.push({name,description,ids,items});
    }
  }
  add(upgrades,3);add(setups,6);add(upgrades,6);
  return kits;
}
