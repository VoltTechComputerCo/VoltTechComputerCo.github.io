export const FILTER_KEYS = [
  'laptopPurpose','laptopProcessor','laptopGraphics','ramGB','storageCapacity','operatingSystem','useCase','productKind','availability','priceBand','refreshRateHz','screenSize','resolution','panelType','connection','lengthM','brand','gpuVendor','platform','socket','architecture','cores','vramGB','chipset','formFactor',
  'memoryType','capacityGB','speedMTs','interface','pcieGeneration','wattage','efficiency','modular',
  'supportedMotherboardSizes','coolerType','radiatorSizeMm','supportedSockets','sizeMm','fanCount','argb'
];

const BRAND_UI = {
  'NVIDIA':{color:'#76B900',domain:'nvidia.com',icon:'nvidia'},
  'AMD':{color:'#ED1C24',domain:'amd.com',icon:'amd'},
  'Intel':{color:'#0071C5',domain:'intel.com',icon:'intel'},
  'ASUS':{color:'#F2F5F7',domain:'asus.com',icon:'asus'},
  'MSI':{color:'#FF0000',domain:'msi.com',icon:'msi'},
  'Gigabyte':{color:'#008CD6',domain:'gigabyte.com'},
  'Sapphire':{color:'#E31B23',domain:'sapphiretech.com'},
  'ASRock':{color:'#E7EDF3',domain:'asrock.com'},
  'Corsair':{color:'#FFD400',domain:'corsair.com',icon:'corsair'},
  'G.Skill':{color:'#E31B23',domain:'gskill.com'},
  'Kingston':{color:'#D71920',domain:'kingston.com',icon:'kingstontechnology'},
  'TeamGroup':{color:'#00AEEF',domain:'teamgroupinc.com'},
  'Samsung':{color:'#1428A0',domain:'samsung.com',icon:'samsung'},
  'Crucial':{color:'#0092D0',domain:'crucial.com'},
  'Western Digital':{color:'#0067B1',domain:'westerndigital.com'},
  'Seagate':{color:'#6EBE49',domain:'seagate.com',icon:'seagate'},
  'Lexar':{color:'#D51F2B',domain:'lexar.com'},
  'ARCTIC':{color:'#00AEEF',domain:'arctic.de'},
  'be quiet!':{color:'#F28C28',domain:'bequiet.com'},
  'Cooler Master':{color:'#705CF6',domain:'coolermaster.com',icon:'coolermaster'},
  'DeepCool':{color:'#068584',domain:'deepcool.com',icon:'deepcool'},
  'Noctua':{color:'#C8956C',domain:'noctua.at'},
  'NZXT':{color:'#7B61FF',domain:'nzxt.com',icon:'nzxt'},
  'Thermalright':{color:'#F97316',domain:'thermalright.com'},
  'Fractal Design':{color:'#E4E7EA',domain:'fractal-design.com'},
  'Lian Li':{color:'#3BAFEA',domain:'lian-li.com'},
  'Montech':{color:'#00C9A7',domain:'montechpc.com'},
  'Phanteks':{color:'#8EA3B0',domain:'phanteks.com'},
  'Seasonic':{color:'#F28C28',domain:'seasonic.com'},
  'Super Flower':{color:'#FF4FA3',domain:'super-flower.com.tw'}
};

const CATEGORY_LABELS = {
  gpu:'Graphics cards', cpu:'Processors', motherboard:'Motherboards', memory:'Memory',
  storage:'Storage', cooler:'CPU cooling', case:'Cases', psu:'Power supplies', fan:'Case fans'
};

const QUICK = {
  cpu:{ title:'Choose a processor brand', direct:['AMD','Intel'] },
  gpu:{
    title:'Choose the GPU platform',
    staged:{
      key:'gpuVendor',
      values:{
        NVIDIA:['ASUS','Gigabyte','MSI'],
        AMD:['ASUS','Gigabyte','Sapphire'],
        Intel:['ASRock','Intel']
      }
    }
  },
  motherboard:{
    title:'Choose the platform',
    staged:{
      key:'platform',
      values:{
        AMD:['ASRock','ASUS','Gigabyte','MSI'],
        Intel:['ASRock','ASUS','Gigabyte','MSI']
      }
    }
  },
  memory:{ title:'Choose a memory brand', direct:['Corsair','G.Skill','Kingston','TeamGroup'] },
  storage:{ title:'Choose a storage brand', direct:['Crucial','Kingston','Lexar','Samsung','Seagate','TeamGroup','Western Digital'] },
  psu:{ title:'Choose a PSU brand', direct:['be quiet!','Cooler Master','Corsair','MSI','Seasonic','Super Flower'] },
  case:{ title:'Choose a case brand', direct:['Cooler Master','Corsair','DeepCool','Fractal Design','Lian Li','Montech','NZXT','Phanteks'] },
  cooler:{ title:'Choose a cooling brand', direct:['ARCTIC','be quiet!','Cooler Master','Corsair','DeepCool','Noctua','NZXT','Thermalright'] },
  fan:{ title:'Choose a fan brand', direct:['ARCTIC','be quiet!','Cooler Master','Corsair','Noctua'] }
};

export const FACETS = {
  all:[
    {key:'brand',label:'Brand'}
  ],
  cpu:[
    {key:'brand',label:'Brand'},
    {key:'socket',label:'Socket'},
    {key:'architecture',label:'Architecture'},
    {key:'cores',label:'CPU cores'}
  ],
  gpu:[
    {key:'gpuVendor',label:'GPU maker'},
    {key:'brand',label:'Board partner'},
    {key:'vramGB',label:'VRAM'}
  ],
  motherboard:[
    {key:'platform',label:'Platform'},
    {key:'brand',label:'Manufacturer'},
    {key:'socket',label:'Socket'},
    {key:'chipset',label:'Chipset'},
    {key:'formFactor',label:'Form factor'},
    {key:'memoryType',label:'Memory'}
  ],
  memory:[
    {key:'productKind',label:'Desktop / notebook'},
    {key:'brand',label:'Brand'},
    {key:'memoryType',label:'Generation'},
    {key:'capacityGB',label:'Capacity'},
    {key:'speedMTs',label:'Speed'}
  ],
  storage:[
    {key:'brand',label:'Brand'},
    {key:'interface',label:'Interface'},
    {key:'pcieGeneration',label:'PCIe generation'},
    {key:'capacityGB',label:'Capacity'},
    {key:'formFactor',label:'Form factor'}
  ],
  psu:[
    {key:'brand',label:'Brand'},
    {key:'wattage',label:'Wattage'},
    {key:'efficiency',label:'Efficiency'},
    {key:'modular',label:'Modularity'}
  ],
  case:[
    {key:'brand',label:'Brand'},
    {key:'supportedMotherboardSizes',label:'Motherboard size'}
  ],
  cooler:[
    {key:'brand',label:'Brand'},
    {key:'coolerType',label:'Cooler type'},
    {key:'radiatorSizeMm',label:'Radiator'},
    {key:'supportedSockets',label:'Socket'}
  ],
  fan:[
    {key:'brand',label:'Brand'},
    {key:'sizeMm',label:'Fan size'},
    {key:'fanCount',label:'Pack size'},
    {key:'argb',label:'ARGB'}
  ]
};

export function accentFor(value){
  return BRAND_UI[value]?.color || '#59f5e5';
}

export function brandMark(value,label=value){
  const ui=BRAND_UI[value];
  if(!ui) return `<span class="filter-brand-lockup"><span class="filter-brand-name">${label}</span></span>`;
  const fallback=`https://logo.clearbit.com/${encodeURIComponent(ui.domain)}?size=256`;
  const lastFallback=`https://www.google.com/s2/favicons?domain=${encodeURIComponent(ui.domain)}&sz=128`;
  const logo=ui.icon ? `https://cdn.simpleicons.org/${encodeURIComponent(ui.icon)}/${ui.color.replace('#','')}` : fallback;
  return `<span class="filter-brand-lockup"><span class="filter-brand-logo"><img src="${logo}" data-fallback="${fallback}" data-last-fallback="${lastFallback}" alt="${label} logo" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback;return;}if(this.dataset.lastFallback&&this.src!==this.dataset.lastFallback){this.src=this.dataset.lastFallback;return;}this.parentElement.hidden=true"></span><span class="filter-brand-name">${label}</span></span>`;
}

export function gpuVendor(product){
  const brand=String(product?.brand||'').trim().toLowerCase();
  const haystack=`${product?.name||''} ${product?.model||''}`.toLowerCase();
  if(brand==='intel' || /\bintel\s+arc\b|\barc\s*[ab]\d{3,4}\b/.test(haystack)) return 'Intel';
  if(/geforce|\brtx\b|\bgtx\b/.test(haystack)) return 'NVIDIA';
  if(/radeon|\brx\s*\d/.test(haystack)) return 'AMD';
  if(/\barc\b/.test(haystack)) return 'Intel';
  return '';
}

export function platformFor(product){
  const socket=String(product?.specs?.socket||'').toUpperCase();
  if(socket.startsWith('AM')) return 'AMD';
  if(socket.startsWith('LGA')) return 'Intel';
  return '';
}

export function facetValue(product,key){
  if(key==='brand') return product?.brand || '';
  if(key==='gpuVendor') return gpuVendor(product);
  if(key==='platform') return platformFor(product);
  if(key==='availability')return product?.stock_qty==null?'Confirm availability':Number(product.stock_qty)>0?'In stock':'Out of stock';
  if(key==='priceBand'){if(product?.retail_price==null)return 'Request pricing';const p=Number(product.retail_price);return p<500?'Under R500':p<2000?'R500–R1,999':p<5000?'R2,000–R4,999':p<10000?'R5,000–R9,999':'R10,000+';}
  return product?.specs?.[key];
}

function scalarValues(value){
  if(Array.isArray(value)) return value.flatMap(v=>scalarValues(v));
  if(value===null || value===undefined || value==='') return [];
  return [String(value)];
}

export function matchesFacet(product,key,wanted){
  if(wanted===null || wanted===undefined || wanted==='') return true;
  const target=String(wanted).toLowerCase();
  return scalarValues(facetValue(product,key)).some(value=>value.toLowerCase()===target);
}

export function matchesFacetFilters(product,filters={},skipKey=''){
  return Object.entries(filters).every(([key,value])=>key===skipKey || !value || matchesFacet(product,key,value));
}

export function facetDefinitions(category){
  const specific={
   laptops:['laptopPurpose','laptopProcessor','laptopGraphics','ramGB','storageCapacity','screenSize','operatingSystem'],
   monitors:['refreshRateHz','screenSize','resolution','panelType'],
   keyboards:['connection'],mice:['connection'],headsets:['connection'],audio:['productKind','connection'],
   webcams:['resolution','connection'],controllers:['productKind','connection'],cables:['productKind','interface','lengthM'],
   adapters:['productKind','interface'],networking:['productKind','connection'],'power-protection':['productKind','wattage'],'laptop-accessories':['productKind'], 'thermal-paste':['productKind'],'desk-accessories':['productKind']
  };
  const labels={laptopPurpose:'Laptop type',laptopProcessor:'Processor',laptopGraphics:'Graphics',ramGB:'RAM (GB)',storageCapacity:'Storage',operatingSystem:'Operating system',refreshRateHz:'Refresh rate (Hz)',screenSize:'Screen size (inches)',resolution:'Resolution',panelType:'Panel',connection:'Connection',lengthM:'Length (m)',productKind:'Product type',interface:'Connector'};
  const defs=specific[category]?['brand',...specific[category]].map(key=>({key,label:labels[key]||'Brand'})):(FACETS[category]||FACETS.all);
  return [...defs,{key:'useCase',label:'Gaming / office'},{key:'availability',label:'Availability'},{key:'priceBand',label:'Price range'}];
}

export function categoryMatch(product,category){
  const slug = product?.category_slug || product?.type;
  if (['desks-chairs', 'gaming-furniture', 'gaming-chairs', 'gaming-desks', 'office-furniture'].includes(category)) {
    if (!['desks', 'gaming-chairs', 'office-chairs'].includes(slug)) return false;
    if (category === 'desks-chairs') return true;
    const gaming = slug === 'gaming-chairs' || /\b(gaming|cougar|endorfy)\b/i.test([product.brand, product.name].join(' '));
    if (category === 'gaming-desks') return gaming && slug === 'desks';
    if (category === 'gaming-chairs') return gaming && slug !== 'desks';
    return category === 'gaming-furniture' ? gaming : !gaming;
  }
  return category==='all' || slug===category;
}

export function facetOptions(products,category,key,filters={}){
  const counts=new Map();
  products
    .filter(p=>categoryMatch(p,category))
    .filter(p=>matchesFacetFilters(p,filters,key))
    .forEach(product=>{
      scalarValues(facetValue(product,key)).forEach(value=>counts.set(value,(counts.get(value)||0)+1));
    });
  return [...counts.entries()]
    .map(([value,count])=>({value,count}))
    .sort((a,b)=>{
      const na=Number(a.value), nb=Number(b.value);
      if(Number.isFinite(na)&&Number.isFinite(nb)) return na-nb;
      return a.value.localeCompare(b.value,undefined,{numeric:true,sensitivity:'base'});
    });
}

export function formatFacetValue(key,value){
  const s=String(value);
  if(key==='vramGB') return `${s} GB`;
  if(key==='capacityGB'){
    const n=Number(value);
    return n>=1000 && n%1000===0 ? `${n/1000} TB` : `${s} GB`;
  }
  if(key==='speedMTs') return `${s} MT/s`;
  if(key==='wattage') return `${s} W`;
  if(key==='radiatorSizeMm'||key==='sizeMm') return `${s} mm`;
  if(key==='cores') return `${s} cores`;
  if(key==='fanCount') return Number(value)===1 ? 'Single fan' : `${s}-fan pack`;
  if(key==='modular'){
    if(s==='true') return 'Modular';
    if(s==='false') return 'Non-modular';
  }
  if(key==='argb') return s==='true' ? 'ARGB' : s==='false' ? 'No ARGB' : s;
  return s;
}

function storeHref(category,filters={}){
  const url=new URL('store.html',location.href);
  if(category && category!=='all') url.searchParams.set('category',category);
  Object.entries(filters).forEach(([key,value])=>{ if(value) url.searchParams.set(key,value); });
  url.hash='catalogue';
  return url.pathname.split('/').pop()+url.search+url.hash;
}

function menuLink(category,label,filters={},className=''){
  const identity=filters.brand || filters.gpuVendor || filters.platform || '';
  const accent=accentFor(identity);
  const content=identity ? brandMark(identity,label) : `<span class="filter-brand-name">${label}</span>`;
  const attrs=Object.entries(filters).map(([key,value])=>` data-quick-${key}="${String(value).replace(/"/g,'&quot;')}"`).join('');
  return `<a class="filter-menu-option ${className}" style="--filter-accent:${accent}" href="${storeHref(category,filters)}" data-quick-category="${category}"${attrs}>${content}<b aria-hidden="true">→</b></a>`;
}

function renderDirect(category,config){
  return `<div class="filter-menu-options">${config.direct.map(brand=>menuLink(category,brand,{brand})).join('')}</div>`;
}

function renderStaged(category,config,panel,selected=''){
  const key=config.staged.key;
  const values=Object.keys(config.staged.values);
  const stageButtons=values.map(value=>`<button class="filter-menu-option filter-stage-button ${selected===value?'is-selected':''}" type="button" data-stage-value="${value}" style="--filter-accent:${accentFor(value)}" aria-pressed="${selected===value?'true':'false'}">${brandMark(value)}<b aria-hidden="true">↓</b></button>`).join('');
  const partners=selected ? config.staged.values[selected] || [] : [];
  const label=key==='gpuVendor'?'Board partner':'Manufacturer';
  const categoryWord=category==='gpu'?'GPUs':'components';
  const partnerMarkup=selected ? `<div class="filter-menu-substage"><div class="filter-menu-subhead"><span>${label}</span></div><div class="filter-menu-options">${menuLink(category,`All ${selected} ${categoryWord}`,{[key]:selected},'filter-menu-all')}${partners.map(brand=>menuLink(category,brand,{[key]:selected,brand})).join('')}</div></div>` : '<p class="filter-menu-help">Choose the platform first, then narrow it by manufacturer.</p>';
  panel.dataset.stage=selected;
  return `<div class="filter-menu-options filter-menu-stage">${stageButtons}</div><div data-stage-target>${partnerMarkup}</div>`;
}

function closeMenus(except=null){
  document.querySelectorAll('.category-filter-menu').forEach(panel=>{
    if(panel===except) return;
    panel.remove();
  });
  document.querySelectorAll('[data-filter-menu-open="true"]').forEach(card=>{
    if(except && card.nextElementSibling===except) return;
    card.dataset.filterMenuOpen='false';
    card.setAttribute('aria-expanded','false');
  });
}

function openMenu(card,category){
  const existing=card.nextElementSibling?.classList.contains('category-filter-menu') ? card.nextElementSibling : null;
  if(existing){ closeMenus(); return; }
  closeMenus();
  const config=QUICK[category];
  if(!config){ location.href=storeHref(category); return; }
  const panel=document.createElement('div');
  panel.className='category-filter-menu';
  panel.setAttribute('role','group');
  panel.setAttribute('aria-label',`${CATEGORY_LABELS[category]||category} filters`);
  panel.innerHTML=`<div class="filter-menu-head"><div><span class="eyebrow">QUICK FILTER</span><strong>${config.title}</strong></div>${menuLink(category,`Browse all ${CATEGORY_LABELS[category]||'components'}`,{},'filter-menu-all')}</div><div data-filter-menu-body></div>`;
  const body=panel.querySelector('[data-filter-menu-body]');
  if(config.direct) body.innerHTML=renderDirect(category,config);
  else body.innerHTML=renderStaged(category,config,panel,'');
  card.insertAdjacentElement('afterend',panel);
  card.dataset.filterMenuOpen='true';
  card.setAttribute('aria-expanded','true');
  if(config.staged){
    panel.addEventListener('click',event=>{
      const button=event.target.closest('[data-stage-value]');
      if(!button) return;
      event.preventDefault();
      event.stopPropagation();
      const value=button.dataset.stageValue;
      body.innerHTML=renderStaged(category,config,panel,value);
      document.dispatchEvent(new CustomEvent('volttech:quick-filter-stage',{
        detail:{ category, key:config.staged.key, value }
      }));
    });
  }
}

export function installCategoryFilterMenus(root=document){
  const cards=[
    ...root.querySelectorAll('.component-card[data-category]'),
    ...root.querySelectorAll('.store-category[data-category-link]')
  ];
  cards.forEach(card=>{
    if(card.dataset.filterMenuBound==='true') return;
    card.dataset.filterMenuBound='true';
    const category=card.dataset.category || card.dataset.categoryLink;
    card.setAttribute('aria-haspopup','true');
    card.setAttribute('aria-expanded','false');
    const arrow=card.querySelector('.card-arrow') || card.querySelector(':scope > span:last-child');
    if(arrow) arrow.textContent='⌄';
    card.addEventListener('click',event=>{
      if(event.target.closest('.category-filter-menu')) return;
      event.preventDefault();
      openMenu(card,category);
    });
  });
  document.addEventListener('click',event=>{
    if(event.target.closest('.category-filter-menu') || event.target.closest('.component-card[data-category]') || event.target.closest('.store-category[data-category-link]')) return;
    closeMenus();
  });
  document.addEventListener('keydown',event=>{ if(event.key==='Escape') closeMenus(); });
}
