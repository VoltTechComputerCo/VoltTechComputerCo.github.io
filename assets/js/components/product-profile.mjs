// The same specification contract drives product pages and the catalogue audit.
const profiles = {
 cpu:'Socket|Cores|Threads|Boost clock|TDP',
 gpu:'Graphics processor|Video memory|Interface|Recommended PSU|Dimensions',
 motherboard:'Socket|Chipset|Form factor|Memory type|Storage slots',
 memory:'Capacity|Memory type|Memory speed|Form factor|Latency',
 storage:'Capacity|Interface|Form factor|Read speed|Write speed',
 case:'Form factor|Dimensions|Material|GPU clearance|Cooler clearance',
 cooler:'Socket|Cooling type|Dimensions|Fan speed|Noise level',
 fan:'Dimensions|Fan speed|Airflow|Noise level|Connector',
 psu:'Wattage|Efficiency|Form factor|Modularity|Connectors',
 desktops:'Processor|Installed RAM|Storage|Graphics processor|Operating system',
 laptops:'Processor|Installed RAM|Storage|Display size|Resolution|Operating system|Weight',
 'upgrade-kits':'Processor|Motherboard|Installed RAM|Socket',
 monitors:'Display size|Resolution|Refresh rate|Panel type|Ports|VESA|Weight without stand',
 keyboards:'Layout|Switch type|Connection|Backlight|Dimensions',
 mice:'Sensor|DPI|Connection|Polling rate|Weight',
 headsets:'Connection|Driver size|Microphone|Compatibility|Weight',
 audio:'Connection|Power output|Frequency response|Dimensions',
 webcams:'Resolution|Frame rate|Field of view|Connection|Microphone',
 controllers:'Compatibility|Connection|Power source|Weight',
 networking:'Interface|Network speed|Ports|Wireless standard',
 'power-protection':'Rated capacity|Wattage|Output voltage|Dimensions',
 cables:'Connector|Length|Interface|Transfer speed',
 adapters:'Input|Output|Interface|Compatibility',
 'laptop-accessories':'Compatibility|Dimensions|Material|Weight',
 'desk-accessories':'Dimensions|Material|Compatibility|Weight',
 'thermal-paste':'Net quantity|Thermal conductivity|Application',
 chair:'Maximum user weight|Lumbar support|Upholstery|Frame material|Seat dimensions|Recline',
 desk:'Load capacity|Height adjustment|Height range|Desktop size|Material|Motor count',
 arm:'Screen size range|Load per screen|VESA|Mount type|Material|Tilt',
 microphone:'Connection|Polar pattern|Frequency response|Mount type',
 other:'Dimensions|Material|Weight|Compatibility'
};
export function profileName(p){
 const s=p.name||'';
 if(/\bchair\b/i.test(s)&&!/mat|cover|cushion/i.test(s))return 'chair';
 if(/monitor (arm|stand)|desk mount|monitor desk|monitor bracket/i.test(s)&&!/\b(laptop|notebook)\b/i.test(s))return 'arm';
 if(/\b(standing|gaming|office|adjustable|electric) desk\b/i.test(s))return 'desk';
 if(p.category_slug==='audio'&&/\bmicrophone\b/i.test(s))return 'microphone';
 return Object.hasOwn(profiles,p.category_slug)?p.category_slug:'other';
}
const aliases={
 'Maximum user weight':['maxUserWeight','maximumWeightCapacity','maxSupportedWeight'],
 'Load per screen':['loadPerArm','maxLoadPerMonitor','weightPerScreen'],
 'Load capacity':['maxLoad','maxLoadCapacity','weightCapacity'],
 'Display size':['screenSize','screenSizeInches','displaySizeInches'],
 'Panel type':['panel','panelTechnology'],'Refresh rate':['refreshRateHz','maxRefreshRate'],
 'Video memory':['vram','vramGB','memorySize'],'Resolution':['nativeResolution','displayResolution'],
 'Capacity':['capacityGB','storageCapacity'],'Memory speed':['speedMTs','memorySpeedMHz'],
 'Wattage':['wattageW','powerW'],'Dimensions':['productDimensions'],
 'VESA':['vesaMount','vesaPattern','vesaCompatibility'],'Connection':['connectivity'],
 'Processor':['cpu','cpuModel'],'Graphics processor':['gpu','gpuModel'],
 'Installed RAM':['ram','ramGB'],'Operating system':['os'],'Length':['cableLength'],
 'Material':['materials'],'Weight':['netWeight','productWeight'],'Weight without stand':['weightWithoutBase']
};
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
export function productProfile(p,groups={}){
 const kind=profileName(p),values=new Map();
 for(const [k,v] of [...Object.entries(p.compatibility||{}),...Object.values(groups).flat(),...Object.entries(p.specs||{})]){
  if(v==null||typeof v==='object'||!String(v).trim()||/^(unknown|n\/a|null|undefined)$/i.test(String(v)))continue;
  const unit=typeof v==='number'?({gb:' GB',hz:' Hz',mhz:' MHz',mts:' MT/s',kg:' kg',mm:' mm',inches:' in',wattagew:' W',powerw:' W'}[k.match(/wattagew$|powerw$|mhz$|hz$|gb$|mts$|kg$|mm$|inches$/i)?.[0]?.toLowerCase()]||''):'';
  values.set(norm(k),String(v)+unit);
 }
 const title=p.name||'',derived={};
 function take(field,re){const v=title.match(re)?.[0];if(v)derived[field]=v}
 if(['monitors','laptops'].includes(kind)){
  take('Display size',/\b\d{1,2}(?:\.\d)?\s*(?:["″]|-?inch\b)/i);
  take('Resolution',/\b\d{3,4}\s*[x×]\s*\d{3,4}\b|\b(?:[248]K UHD|UWQHD|QHD|FHD|1080p|1440p|2160p)\b/i);
  take('Refresh rate',/\b\d{2,3}\s*Hz\b/i);
  take('Panel type',/\b(?:QD-OLED|OLED|Fast IPS|IPS|VA|TN)\b/i);
 }
 if(['memory','motherboard'].includes(kind))take('Memory type',/\bDDR[345]\b/i);
 if(['memory','storage'].includes(kind)&&title.match(/\b\d+\s*[GT]B\b/gi)?.length===1&&!/\d\s*x\s*\d+\s*GB/i.test(title))take('Capacity',/\b\d+\s*[GT]B\b/i);
 if(['cpu','motherboard'].includes(kind))take('Socket',/\b(?:AM[45]|LGA[ -]?\d{4})\b/i);
 if(kind==='psu')take('Wattage',/\b\d{3,4}\s*W\b/i);
 if(kind==='desk')take('Height adjustment',/\b(?:electric|motorised|motorized|manual)\b/i);
 if(kind==='cables')take('Length',/\b\d+(?:\.\d+)?\s*(?:m|cm|metres?)\b/i);
 if(kind==='mice')take('DPI',/\b[\d,]+\s*DPI\b/i);
 const description=String(p.short_description||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/gi,' ');
 const named=/\b(Product Dimensions|Weight without stand|Weight per screen|Max Load Capacity|Load per arm|Material|Frame Material|Lumbar Support|Maximum User Weight|Seat Dimensions|Screen Size|Display Size|Panel Type|Refresh Rate|Resolution|VESA|Input|Output|Operating System|Socket|Interface|Connector|Wattage|Capacity|Airflow|Weight|Dimensions|Noise Level|Form Factor|Compatibility|Colour|Color|Warranty|Package Dimensions|Package Weight|Model|Brand|Features|Specifications|Ports|Length|Connection|Connectivity|Sensor|Memory Type|DPI|Driver Size|Power Output|Tilt|Recline|Layout)\s*:\s*/gi;
 const labels=[...description.matchAll(named)];
 labels.forEach((m,i)=>{
  const value=description.slice(m.index+m[0].length,labels[i+1]?.index).split(/[;\n|]/)[0].trim().replace(/[,.]+$/,'');
  const key=norm(m[1]);
  if(!values.has(key)&&value&&value.length<=65&&!/warranty|retail box|packaging|https?:|what.s in/i.test(value))values.set(key,value);
 });
 const rows=[],missing=[];
 for(const key of profiles[kind].split('|')){
  const v=[key,...(aliases[key]||[])].map(x=>values.get(norm(x))).find(Boolean)||derived[key];
  if(v)rows.push([key,key==='Display size'&&/^\d+(?:\.\d+)?$/.test(v)&&derived[key]?derived[key]:v]);else missing.push(key);
 }
 return {kind,rows,missing};
}
