const origin = 'https://volttechcomputerco.co.za';
const slugPattern = /^[a-z0-9]+(?:-+[a-z0-9]+)*$/;
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

export function renderProductHtml(shell, slug, product, now = Date.now()) {
  const canonical = origin + '/product?slug=' + encodeURIComponent(slug);
  const title = product.name + ' | VoltTech';
  const details = [
    ['Product code', product.sku], ['Brand', product.brand], ['Model', product.model], ['Manufacturer part number', product.mpn], ...(product.specs || [])
  ].filter(([, value]) => value);
  const price = !product.soldOut && Number(product.price)>0 && Number.isFinite(Number(product.price)) &&
    product.expires > now ? Number(product.price).toFixed(2) : null;
  const status=price ? 'In stock at supplier' : product.soldOut ? 'Out of stock' : 'Check availability';
  const fact=(product.specs||[]).slice(0,3).map(([k,v])=>k+' '+v).join(' · ');
  const description=[product.name, fact, 'VoltTech South Africa'].filter(Boolean).join(' · ').slice(0,180);
  const entity=price ? {
    '@type':'Product', name:product.name, url:canonical, description,
    ...(product.brand && {brand: {'@type': 'Brand', name: product.brand}}),
    ...(product.model && {model:product.model}), ...(product.mpn && {mpn:product.mpn}),
    ...(product.sku && {sku:product.sku}), ...(product.gtin && {gtin:product.gtin}),
    ...(product.image && {image:product.image}),
    ...(product.specs?.length && {additionalProperty:product.specs.map(([name,value])=>({'@type':'PropertyValue',name,value}))}),
    offers:{'@type':'Offer',url:canonical,priceCurrency:'ZAR',price,
      availability:'https://schema.org/InStock',seller:{'@type':'Organization',name:'VoltTech Computer Co.',url:origin+'/'}}
  } : {'@type':'WebPage',url:canonical,name:product.name,description,...(product.image&&{image:product.image})};
  const structured = {'@context':'https://schema.org','@graph':[entity,
    {'@type': 'BreadcrumbList', itemListElement: [
      {'@type': 'ListItem', position: 1, name: 'Home', item: origin + '/'},
      {'@type': 'ListItem', position: 2, name: 'Store', item: origin + '/store'},
      {'@type': 'ListItem', position: 3, name: product.name, item: canonical}
    ]}
  ]};
  if(product.image) {
    shell=shell.replace(/<meta property="og:image:(?:type|width|height)"[^>]*>/g,'')
      .replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*"/g,(_,start)=>start+escape(product.image)+'"')
      .replace(/<meta property="og:image:alt" content="[^"]*">/,()=>'<meta property="og:image:alt" content="'+escape(product.name)+'">');
  }
  const tags = [
    [/<title>[^<]*<\/title>/, '<title>' + escape(title) + '</title>'],
    [/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + escape(description) + '">'],
    [/<meta name="robots" content="noindex, follow">/, '<meta name="robots" content="index, follow, max-image-preview:large">'],
    [/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + escape(canonical) + '">'],
    [/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + escape(title) + '">'],
    [/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + escape(description) + '">'],
    [/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + escape(canonical) + '">'],
    [/<span aria-current="page">Component details<\/span>/, '<span aria-current="page">' + escape(product.name) + '</span>'],
    [/<h1 id="component-title">PRODUCT DETAILS<\/h1><p>Specifications, pricing and availability\.<\/p>/,
      '<h1 id="component-title">' + escape(product.name) + '</h1><div class="product-static-details" data-vt-static>' +
      (product.image ? '<img src="' + escape(product.image) + '" alt="' + escape(product.name) + '" width="360">' : '') +
      '<div><p><strong>'+(price?'R '+price+' · ':'')+status+'</strong></p>' +
      '<p>We confirm availability and delivery before payment.</p>' +
      (details.length ? '<dl>' + details.map(([label, value]) => '<dt>' + escape(label) + '</dt><dd>' + escape(value) + '</dd>').join('') + '</dl>' : '') +
      '</div></div>'],
    [/<\/head>/, '<script type="application/ld+json" data-vt-product-seo>' + JSON.stringify(structured).replace(/</g, '\\u003c') + '</script>\n</head>']
  ];
  if (tags.some(([pattern]) => !pattern.test(shell))) return null;
  return tags.reduce((html, [pattern, value]) => html.replace(pattern, () => value), shell);
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const slug = url.searchParams.get('slug') || '';
  // Keep the original page for previews, legacy bookmarks, and unavailable listings.
  if (url.searchParams.has('preview') || slug.length > 160 || !slugPattern.test(slug)) return context.next();
  let shell;
  try {
    const result = await context.env.ASSETS.fetch(new URL('/assets/data/product-seo/' + (slug.charCodeAt(slug.length - 1) % 16).toString(16) + '.json', url));
    if (!result.ok) return context.next();
    const products = await result.json();
    if (!Object.hasOwn(products, slug)) {
      // Preserve supplier-era links which are resolved by the browser.
      if (/^(syntech|esquire|tarsus|lunatech)-/.test(slug)) return context.next();
      const missing = await context.env.ASSETS.fetch(new URL('/404.html', url));
      return new Response(missing.body,{status:404,headers:{'content-type':'text/html; charset=utf-8','x-robots-tag':'noindex','cache-control':'public, max-age=60'}});
    }
    // Fetch an unconditional full HTML response before changing its contents.
    shell = await context.env.ASSETS.fetch(new URL('/product', url));
    if (!shell.ok || !shell.headers.get('content-type')?.includes('text/html')) return context.next();
    const body = await shell.clone().text();
    const html = renderProductHtml(body, slug, products[slug]);
    if (!html) return shell;
    const headers = new Headers(shell.headers);
    for (const key of ['content-length', 'content-encoding', 'etag', 'last-modified']) headers.delete(key);
    headers.set('cache-control', 'public, max-age=60');
    return new Response(html, {headers});
  } catch {
    return shell || context.next();
  }
}
