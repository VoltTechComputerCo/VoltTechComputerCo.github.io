import {productProfile} from './product-profile.mjs';
const types={
 cpu:'Processor',gpu:'Graphics card',motherboard:'Motherboard',memory:'Memory',storage:'Storage',psu:'Power supply',case:'PC case',cooler:'Cooler',fan:'Fan',laptops:'Laptop',desktops:'Desktop PC','upgrade-kits':'Upgrade kit',monitors:'Monitor',keyboards:'Keyboard',mice:'Mouse',headsets:'Headset',audio:'Audio',webcams:'Webcam',networking:'Networking',adapters:'Adapter',cables:'Cable',controllers:'Controller','laptop-accessories':'Laptop accessory','desk-accessories':'Desk accessory','thermal-paste':'Thermal interface','power-protection':'Power protection',arm:'Monitor arm',chair:'Chair',desk:'Desk',microphone:'Microphone'
};
const clean=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/&amp;/gi,'&').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ').trim();
const sku=p=>clean(p.identifiers?.sku||p.identifiers?.mpn||p.model);
const match=(s,re)=>s.match(re)?.[0]||'';
function tidy(s){return s.replace(/\s+[-|/–,].*$/,'').replace(/[,/:;|–\s-]+$/,'').replace(/\s+(?:with|for|and|up to|to|the|of|in|a|or|incl|includes|supports|on|using|from|including|at|by|x|&|[-+])$/i,'').trim()}
export function productTitle(p){
 const name=clean(p.name).replace(/^the /i,''),c=p.category_slug,b=clean(p.brand),code=sku(p);
 let title=name.split(/\s+[|/]\s+|[,;]|\s+\(|\s+[-–]\s+|(?:\s+|^)(?:resolution|response|ports?|display size|aspect ratio|dimensions|colour|color|warranty|form factor|features|interfaces?|specifications|refresh rate|inputs?|accessories|includes|connectivity|operating system|processor|screen size|power supply|panel type|memory type)\s*[:/]|[.:]\s+/i)[0];
 if(c==='monitors'){
  const aw=match(name,/\bAW\d{4}[A-Z]{1,3}\b/i);
  const dell=match(name,/\b(?:SE|S|E|U|P)\d{4}[A-Z]{1,4}\b/i);
  const odyssey=match(name,/Samsung Odyssey (?:OLED )?G[\dA-Z]+/i);
  if(code==='210-BWLP')title='Alienware AW2726DL';
  else if(odyssey)title=odyssey;
  else if(aw)title='Alienware '+aw.toUpperCase();
  else if(dell&&/^Dell/i.test(name))title='Dell '+dell;
  else if(/Alienware/i.test(name))title='Alienware '+code;
  else if(/^DELL-/i.test(code))title='Dell '+code.slice(5);
  else if(/^LG\b/i.test(name)&&code)title='LG '+(/ultragear/i.test(name)?'UltraGear ':'')+code.split('.')[0];
  else if(/^MSI\b/i.test(name)&&code)title='MSI '+code;
  else if(/^Xiaomi\b/i.test(name)&&/\b[AG]\d{2}\w*/i.test(name))title='Xiaomi '+match(name,/\b[AG]\d{2}\w*(?: 2026)?/i);
  else title=title.split(/\s+(?:\d+(?:\.\d+)?\s*(?:["″]|''|-?inch|in\b)|\d+hz|full hd|fhd|uhd|qhd|gaming monitor|monitor\b|ips\b|4K\b|OLED\b)/i)[0];
 }
 if(c==='cpu'||c==='upgrade-kits'){
  const chip=match(name,/(?:Ryzen (?:[3579]|Threadripper(?: Pro)?)\s+\d{4}[A-Z0-9]*|Core (?:i[3579][ -]?\d{4,5}[A-Z]*|Ultra [579] \d{3}[A-Z]*))/i);
  if(chip)title=(c==='cpu'?b+' ':'')+chip.replace(/ryzen/i,'Ryzen')+(c==='upgrade-kits'?' Upgrade Kit':'');
 }
 if(c==='gpu')title=title.replace(/\bNVIDIA\s+/i,'').split(/\s+(?:\d+\s*GB|GDDR\d|graphics card)/i)[0];
 if(c==='motherboard')title=title.split(/\s+(?:DDR[45]|AMD AM|Intel LGA|(?:M-|E-)?ATX|Motherboard\b)/i)[0];
 if(['desktops','laptops'].includes(c))title=title.split(/\s+(?:Intel|AMD|Core [iU]|Ryzen|Notebook PC|Laptop\b|All-in-One PC|Gaming Laptop|\d+(?:\.\d+)?["″]|\d+GB\b)/i)[0];
 if(c==='keyboards')title=title.split(/\s+(?:ANSI|ISO|QMK|(?:wired|wireless|mechanical|gaming|membrane|RGB)\b)/i)[0];
 if(c==='webcams')title=title.split(/\s+(?:Full HD|1080p|Webcam|HD Webcam|with )/i)[0];
 if(c==='memory'&&!/Ascent/i.test(name))title=title.split(/\s+(?:\d{3,4}\s*(?:MHz|MT)|DDR[345]\b|Dual Rank|SODIMM|UDIMM)/i)[0];
 if(c==='thermal-paste')title=title.split(/\s+\d+(?:[.,]\d+)?\s*(?:g\b|x\d|ml\b)/i)[0];
 title=tidy(title.split(/\s+(?:is (?:a|an|the|designed|engineered)|which|with |featuring |designed |supports |compatible |ideal for |retail |packaging |for use |up to |incl\.|built-in |maximum |powered by )/i)[0]);
 title=tidy(title.replace(/\s+(?:\d+(?:\.\d+)?\s*(?:MHz|Hz|Gbps|rpm|dpi|ms|MT\/s|W|mm|cm)\b|80\s*\+|80 Plus|\d+-Core|LGA\d{4}|AM[45]\b|GDDR\d).*/i,'').replace(/\s+(?:Gaming )?(?:Graphics Cards?|Gaming Motherboard|Gaming Mouse|Gaming Headset|Desktop Memory|Memory Module|Power Supply Unit|Gaming Keyboard|CPU Cooler|Processor)$/i,''));
 if(/^(mice|headsets|keyboards)$/.test(c))title=tidy(title.replace(/\s+(?:wireless|wired|usb|bluetooth|gaming|rgb)$/i,''));
 if(/Logitech G Pro 2 Light/i.test(name))title='Logitech G Pro 2 Lightspeed';
 if(c==='psu'&&/^ASUS (?:TUF|ROG)/i.test(name))title=tidy(title+' '+match(name,/\b\d{3,4}W\b/i));
 if(c==='cooler'&&/^ASUS TUF GAMING$/i.test(title))title=title+' '+(/LCD/i.test(name)?'LCD ':'')+'AIO';
 title=tidy(title.split(/[|:]|\s+\d\d\/\d\d\/20\d\d|\s+U[579]-\d{3}/)[0]);
 if(/^\w+ \d in \d$/i.test(title)&&code)title+=' '+code;
 title=title.replace(/^REDRAGON\b/,'Redragon').replace(/^Redragon SURARA$/,'Redragon Surara').replace(/ Full Motion Monitor Arm$/i,'');
 if(!title||!title.includes(' ')||title.length>48||title.split(' ').length>8||title.toLowerCase()===b.toLowerCase()||/^(compact ambidextrous|this |designed |high quality|enjoy |get |the perfect )/i.test(title)){
  const prefix=b&&b.length<22?b:'';
  const model=code&&code.length<=30&&!/^\d{10,}$/.test(code)?code:'';
  title=tidy([prefix,types[c]||'Product',model].filter(Boolean).join(' '));
  if(title.length>48)title=tidy(prefix+' '+model);
 }
 return title.length<=48?title:(types[c]||'Product')+' '+(code.length<=25?code:p.id.slice(-8));
}
function describe(kind,n,brand){
 const has=re=>re.test(n);
 if(has(/\btablet\b|galaxy tab/i))return 'A portable tablet for apps, browsing and media.';
 if(has(/desk mat|mouse ?pad|mouse mat/i))return 'A dedicated surface for smooth, controlled mouse movement.';
 if(has(/webcam/i))return 'A camera for video calls, online meetings and live streams.';
 if(has(/earbuds?|earphones?/i))return 'In-ear audio for listening on the move.';
 if(has(/thermal pad|minus pad|phase.?sheet/i))return 'A thermal interface pad for transferring heat between components and a heatsink.';
 if(has(/mounting kit/i))return 'Mounting hardware for securing a compatible cooler.';
 if(has(/backpack|notebook bag|laptop bag|sleeve/i))return 'A protective carry option for a compatible laptop.';
 if(has(/\b(?:cable|patch lead)\b/i)&&['networking','cables','adapters'].includes(kind))return has(/cat ?[56]|ethernet/i)?'An Ethernet cable for wired network connections.':'A cable for linking devices with matching ports.';
 if(has(/ssd|solid state drive/i)&&kind==='storage')return has(/external|portable/i)?'Portable solid-state storage for carrying files between devices.':'A solid-state drive for installing your operating system, apps and games.';
 if(has(/router\b/i)&&kind==='networking')return 'A router for sharing an internet connection across your network.';
 if(has(/switch\b/i)&&kind==='networking')return 'A network switch for connecting multiple wired devices.';
 if(has(/sound ?bar/i))return 'A single speaker bar for audio from your computer or display.';
 if(has(/keyboard/i)&&has(/mouse/i))return 'A matched keyboard and mouse set for your workstation.';
 if(has(/controller|bracket|adapter|adaptor|stand|holder|mount|accessory|replacement|cover|extension|cleaner/i)&&['fan','cooler','desk-accessories','thermal-paste','laptop-accessories'].includes(kind))
  return 'An accessory for your '+(kind==='laptop-accessories'?'laptop setup.':kind==='desk-accessories'?'workspace.':'PC cooling setup.');
 return ({
 monitors:has(/gaming|odyssey|alienware|ultragear/i)?'A '+(has(/curved/i)?'curved ':'')+'gaming monitor for fast-paced games and everyday use.':'A desktop monitor for work, browsing and media.',
 cpu:'A desktop processor that runs your applications and handles system tasks.',
 gpu:'A dedicated graphics card for rendering games and graphics-intensive applications.',
 motherboard:'A motherboard that connects your processor, memory, storage and expansion cards.',
 memory:has(/so.?dimm|laptop|notebook/i)?'A laptop memory upgrade for running more applications at once.':'System memory for a compatible PC build or upgrade.',
 storage:'Storage for your applications, documents and media library.',
 psu:'A power supply for the internal components of a desktop PC.',
 case:'A chassis for housing your PC components and cooling hardware.',
 fan:'A fan for circulating air through your system.',
 cooler:has(/liquid|aio/i)?'A liquid cooling system for moving heat away from your processor.':'Cooling hardware for managing component temperatures.',
 laptops:'A portable computer for work and everyday applications.',
 desktops:'A desktop computer for a dedicated home or office setup.',
 'upgrade-kits':'A set of components for upgrading an existing desktop or starting a new build.',
 keyboards:has(/mechanical/i)?'A mechanical keyboard for typing and gaming.':'A keyboard for typing and everyday PC use.',
 mice:has(/gaming/i)?'A gaming mouse for precise pointer control.':'A computer mouse for everyday navigation.',
 headsets:'Personal audio for gaming, calls and media.',
 webcams:'A camera for video calls and streaming.',audio:'Audio equipment for your desktop or entertainment setup.',
 microphone:'A microphone for voice chat, recording and streaming.',
 networking:'Networking hardware for connecting devices and expanding your network.',
 adapters:'An adapter for connecting compatible devices and peripherals.',cables:'A wired connection for compatible equipment.',
 controllers:'A gaming accessory for controlling your games.',
 'laptop-accessories':'An accessory for your laptop or mobile workspace.',
 'desk-accessories':'An accessory for organising or customising your desk.',
 'thermal-paste':has(/paste|compound|kryonaut|duronaut|mx-\d/i)?'Thermal compound for transferring heat between a chip and its cooler.':'A component for thermal management and PC maintenance.',
 'power-protection':has(/\bUPS\b/i)?'A backup power unit for short interruptions to your mains supply.':'Power equipment for a home or office setup.',
 arm:'A display mount for positioning your monitor and freeing up desk space.',
 chair:'A chair for a home office or gaming setup.',desk:has(/electric/i)?'A motorised desk for switching between seated and standing work.':'A desk for a home office or gaming setup.'
 })[kind]||'An accessory for your computer setup.';
}

export function productCopy(p){
 const title=productTitle(p),n=clean(p.name),specs={...p.key_facts,...p.specs};
 const {kind,rows}=productProfile({...p,specs});
 const points=new Map(),seen=new Set();
 function add(k,v){
  if(typeof v!=='string'&&typeof v!=='number')return;
  v=clean(v);k=clean(k).replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2');
  const raw=k.toLowerCase().replace(/\W/g,'');
  const alias={cpucores:'Cores',cpuseries:'CPU series',cpuspeed:'Clock',corecount:'Cores',frontio:'Front I/O',maxdpi:'Maximum DPI',dimmslots:'DIMM slots',modelnumber:'Model number',vesacompatible:'VESA mount',maxweight:'Maximum weight',fitscreensizes:'Screen sizes',powersupply:'Power supply',memoryspeed:'Memory speed',refreshratehz:'Refresh rate',screentype:'Panel type',screensize:'Display size'};
  k=alias[raw]||k.replace(/([a-z])-(?=[a-z])/gi,'$1 ').replace(/\b(cpu|gpu|usb|dpi|vram|rgb|ram|psu|ssd|hdd|hdmi|dimm|vesa|rpm|tdp|pwm)\b/gi,m=>m.toUpperCase());
  if(k==='Cores')v=v.replace(/^(\d+)[- ]cores?$/i,'$1');
  if(k==='Switch type'&&/^[A-Z]+$/.test(v))v=v[0]+v.slice(1).toLowerCase();
  if(k==='Switches'&&seen.has('switchtype')&&v.length<85){points.set('Switch type',v);return}
  if(raw==='colour'&&kind==='cpu')return;
  const id=k.toLowerCase().replace(/\W/g,'');
  if(!v||!k||k.length>42||v.length>145||/https?:|@|[<>]/i.test(k+v)||/^(unknown|undefined|null|n\/a)$/i.test(v)||seen.has(id)||[...points.values()].includes(v)||/^(brand|ean|sku|usecase|productkind|supplier|cost|markup|model|mpn|warranty|gtin|description|pricing|supplierid|retailprice)$/i.test(id))return;
  seen.add(id);points.set(k.charAt(0).toUpperCase()+k.slice(1),v);
 }
 for(const [k,v] of rows)add(k,v);
 if(kind==='monitors'){
  add('Response time',match(n,/\b\d+(?:\.\d+)?\s*ms(?:\s+(?:MPRT|GTG))?\b/i));
  const ratio=n.match(/\b(?:AR|aspect ratio)\s*:\s*(\d+):(\d+)/i);
  if(ratio)add('Aspect ratio',Number(ratio[1])+':'+Number(ratio[2]));
  const ports=[match(n,/\bHDMI(?:\s*\(x\d\))?/i),match(n,/\b(?:DP|DisplayPort)\b/i)?'DisplayPort':'',match(n,/\bHeadphone\b/i)?'Headphone jack':''].filter(Boolean);
  if(ports.length)add('Ports',ports.join(', '));
  for(const [,k,v] of n.matchAll(/\b(Power Supply|Tilt|Swivel|Pivot|Height Adjust|VESA|Speaker):\s*(Yes|No|External|Internal)\b/gi)){
   const key=({'height adjust':'Height adjustment',speaker:'Built-in speakers',vesa:'VESA mount'})[k.toLowerCase()]||k;
   if(!seen.has('vesa')||k.toLowerCase()!=='vesa')points.set(key,v);
  }
  add('Included',n.match(/Accessories:\s*(.*?)(?:\s+Warranty:|$)/i)?.[1]);
 }
 const pull=(k,re)=>add(k,match(n,re));
 if(['memory','storage','gpu','thermal-paste','power-protection','psu'].includes(kind))pull(kind==='gpu'?'Video memory':'Capacity',/\b\d+(?:\.\d+)?\s*(?:GB|TB|MB)\b/i);
 if(kind==='memory'){pull('Memory type',/\bDDR[345]\b/i);pull('Speed',/\b\d{3,5}\s*(?:MHz|MT\/s)/i);pull('Kit',/\b\d+\s*x\s*\d+\s*GB/i)}
 if(kind==='cpu'){pull('Cores',/\b\d+[- ]Core\b/i);pull('Clock',/\b\d+(?:\.\d+)?\s*GHz\b/i)}
 if(kind==='gpu')pull('Memory type',/\bGDDR\dX?\b/i);
 if(kind==='psu')pull('Efficiency',/80\s*(?:Plus|\+)\s*(?:Gold|Bronze|Titanium|Platinum|Silver)/i);
 if(['laptops','desktops','upgrade-kits'].includes(kind)){pull('Storage',/\b\d+\s*(?:TB|GB)\s*(?:NVMe |M\.2 )?SSD\b/i);pull('Installed RAM',/\b\d+\s*GB\s*(?:DDR[45]|RAM)\b/i)}
 if(kind==='gpu')pull('Video memory',/\b\d+\s*G\b/i);
 if(kind==='networking')pull('Port count',/\b\d+[- ]ports?\b/i);
 if(kind==='fan')pull('Fan speed',/\b\d+\s*RPM\b/i);
 if(kind==='laptop-accessories')pull('Laptop size',/\b\d+(?:\.\d+)?\s*(?:inch|["″])/i);
 if(kind==='thermal-paste'){pull('Quantity',/\b\d+(?:\.\d+)?\s*(?:ml|pack)\b/i);pull('Socket',/\bAM[45](?:\/AM[45])?|\bLGA\d+(?:\/\d+)?/i)}
 if(!seen.has('connection'))pull('Connection',/\b(?:Bluetooth(?: \d\.\d)?|Wi-Fi|XLR|USB[- ]C|wired|wireless)\b/i);
 if(!seen.has('lighting'))pull('Lighting',/\b(?:ARGB|RGB)\b/i);
 pull('Colour',/\b(?:black|white|graphite|charcoal|silver|pink|purple|grey|gray)\b/i);
 for(const [k,v] of Object.entries(specs))add(k,v);
 const warranty=n.match(/\bWarranty:\s*(.{1,60})$/i)?.[1]||specs.warranty||specs.Warranty||(p.warranty_months!=null?p.warranty_months+' months':'');
 if(warranty&&clean(warranty).length<90)points.set('Warranty',clean(warranty).replace(/^(\d+)Y\b/i,'$1-year'));
 if(sku(p)==='BX8071514400')points.set('Cores','10 (6 performance, 4 efficient)');
 const id=sku(p);
 if(id)points.set('Product code',id);
 const type=types[kind]||types[p.category_slug]||'Product';
 let description=describe(kind,n,p.brand);
 const intro=clean(p.overview||p.short_description).match(/^(.{35,135}?[.!?])(?:\s|$)/)?.[1];
 if(intro&&intro.split(' ').length>=8&&!/[:|@<>\[\]™®]|\b(?:buy|shop|unleash|discover|experience|ultimate|perfect|warranty|introducing|designed to|elevate|order|supplier|cost price)\b/i.test(intro)&&!/\d.*\d.*\d.*\d/.test(intro)&&intro.toLowerCase()!==n.toLowerCase())description=intro;
 if(points.size<2&&p.brand)points.set('Brand',clean(p.brand));
 const entries=[...points];
 // Use the actual variant where the feed provides a clear differentiator.
 const find=key=>points.get(key)||'';
 const size=find('Display size').replace(/\s*(?:inch(?:es)?|["″]|'')$/i,'');
 const feature=match(n,/\b(?:mechanical|wireless|wired|hall effect|Bluetooth|membrane)\b/i);
 if(kind==='monitors'&&/^\d{1,2}(?:\.\d+)?$/.test(size)&&!/tablet|galaxy tab/i.test(n)){
  const use=/odyssey|gaming|alienware|ultragear/i.test(n)?'gaming monitor':'monitor';
  description='A '+size+'-inch '+(/curved/i.test(n)?'curved ':'')+use+(/gaming/.test(use)?' for fast-paced games and everyday use.':' for work, browsing and watching videos.');
 }
 if(kind==='gpu'&&/RTX|Radeon|GeForce/i.test(n)){
  const chip=match(n,/\b(?:RTX|RX)\s*\d{4}(?:\s?(?:Ti|XT|XTX|SUPER))?\b/i);
  if(chip)description='A dedicated graphics card built around the '+chip+' GPU for gaming and 3D rendering.';
 }
 if(feature&&['keyboards','mice','headsets'].includes(kind)&&!/earphone|earbud|mouse ?pad|keyboard.*mouse|mouse.*keyboard/i.test(n))description='A '+feature.toLowerCase()+' '+type.toLowerCase()+' for '+(/gaming/i.test(n)?'gaming and everyday PC use.':kind==='headsets'?'calls and personal listening.':'a desktop or laptop setup.');
 if(kind==='cpu'&&find('Socket'))description='A processor for desktop PCs with a compatible '+find('Socket')+' motherboard.';
 if(kind==='motherboard'&&find('Socket'))description='A desktop motherboard for compatible '+find('Socket')+' processors.';
 if(kind==='memory'&&find('Memory type')&&!/Ascent/i.test(n))description=find('Memory type')+' memory for a compatible '+(/so.?dimm|notebook|laptop/i.test(n)?'laptop':'desktop')+' build or upgrade.';
 if(kind==='thermal-paste'&&/spatula/i.test(n))description='An applicator for spreading thermal paste evenly across a chip.';
 if(kind==='thermal-paste'&&/shield/i.test(n))description='A protective coating for components near a liquid metal application.';
 if(/waste bin/i.test(n))description='A pedal-operated bin for hands-free waste disposal.';
 if(kind==='power-protection'&&/\bUPS\b/i.test(n))description='A backup power unit for short interruptions to the mains supply.';
 return {title,description,type,entries};
}
const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function productIntro(copy,compact=false){
 const entries=copy.entries.slice(0,compact?2:5);
 const points=entries.map(([k,v])=>'<li style="list-style:disc outside;display:list-item;margin:0 0 .35rem;overflow-wrap:anywhere"><strong>'+escape(k)+'</strong> · '+escape(v)+'</li>').join('');
 return '<div class="vt-product-intro" style="margin:.65rem 0;line-height:1.5;font-size:'+(compact?'.86rem':'.98rem')+'"><p style="margin:0 0 .65rem">'+escape(copy.description)+'</p>'+(points?'<ul style="padding-left:1.2rem;margin:0;display:block">'+points+'</ul>':'')+'</div>';
}
