import { esc, commerceState, imageMarkup, bindImages } from '../components/catalogue-view.js?v=20261021.3';
import { withTimeout, publicProducts, notify } from './catalogue.js?v=20261102-gpu3';
import { readLaunchSettings } from './home-integrations.js?v=20261102-failover1';
export function cartQuantityLimit(product){
  if(!product)return 0;
  if(product.stock_qty==null)return 25;
  const stock=Number(product.stock_qty);
  return Number.isInteger(stock)&&stock>0?Math.min(25,stock):0;
}

export function connectCatalogueCart(VT, products, preview, { allowEnquiryFallback = true, elements, bindLinks = true } = {}) {
  const {dialog, host, checkout} = elements || {dialog: document.getElementById('catalogue-cart'), host: document.getElementById('cart-items'), checkout: document.getElementById('cart-checkout')};
  const map = new Map(products.map(p => [p.id,p]));
  let version = 0, allowed = false;
  async function render() {
    const current = ++version, active = document.activeElement;
    const focusKey = active?.dataset.qty, focusLabel = active?.getAttribute('aria-label') || active?.textContent;
    allowed = false; checkout.hidden = true;
    const cart = VT.readCart();
    if (!cart.length) { host.innerHTML = '<p class="empty-state">Your cart is empty. Explore the catalogue to find your next component.</p>'; if (focusKey) dialog.querySelector('[data-dialog-close]').focus(); return; }
    const missing = cart.filter(i => !map.has(i.productId)).map(i => i.productId);
    if (missing.length) { try { publicProducts(await withTimeout(VT.getProductsByIds(missing)),preview).forEach(p => map.set(p.id,p)); } catch { /* Unknown rows remain visible and removable. */ } }
    if (current !== version) return;
    allowed = !preview && cart.length<=30 && cart.every(item=>{
      const p=map.get(item.productId);
      return p && Number.isInteger(item.quantity) && item.quantity>0 &&
        item.quantity<=cartQuantityLimit(p) && commerceState(VT,p,preview).canAdd;
    });
    host.innerHTML = cart.map(item=>{
      const p=map.get(item.productId),limit=cartQuantityLimit(p);
      const state=p&&commerceState(VT,p,preview);
      const id=esc(item.productId),name=esc(p?.name||'item'),quantity=Number(item.quantity);
      const warning=p&&quantity>limit ? (limit
        ? 'Reduce this quantity to '+limit+' or fewer to continue.'
        : 'This item is unavailable. Remove it to continue.') : '';
      return `<article class="catalogue-cart-row">${p?imageMarkup(p):''}<div>
        <h3>${esc(p?.name||'Component no longer available')}</h3>
        <p>${esc(state?state.price+' · '+state.stock:'Remove this item before continuing.')}</p>
        ${warning?'<p class="vt-stock-warning" role="status">'+warning+'</p>':''}
        <div class="cart-quantity">
          <button class="button button-secondary" data-qty="${id}" data-value="${quantity-1}" aria-label="Decrease ${name} quantity" type="button">−</button>
          <span>${quantity}</span>
          <button class="button button-secondary" data-qty="${id}" data-value="${quantity+1}" aria-label="Increase ${name} quantity" type="button" ${!state?.canAdd||quantity>=limit?'disabled':''}>+</button>
          <button class="button button-secondary" data-qty="${id}" data-value="0" aria-label="Remove ${name}" type="button">Remove</button>
        </div></div></article>`;
    }).join('');
    if(allowed){
      const subtotal=cart.reduce((sum,i)=>sum+Number(map.get(i.productId)?.retail_price||0)*Number(i.quantity),0);
      host.insertAdjacentHTML('beforeend',`<div class="amount-row amount-total"><span>Estimated items total</span><strong>${new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'}).format(subtotal)}</strong></div><p class="micro">Delivery is confirmed with your quote. Accept the final total to pay.</p>`);
    }else{
      const message=preview?'Preview items cannot be ordered.':'Check quantities or remove unavailable items before checkout.';
      host.insertAdjacentHTML('beforeend','<p class="notice">'+message+'</p>');
    }
    checkout.hidden = !allowed; bindImages(host);
    if (focusKey) {
      const replacement = [...host.querySelectorAll('[data-qty]')].find(b => b.dataset.qty === focusKey && (b.getAttribute('aria-label') || b.textContent) === focusLabel);
      const rowControl=[...host.querySelectorAll('[data-qty]')].find(b=>b.dataset.qty===focusKey&&!b.disabled);
      (replacement&&!replacement.disabled?replacement:rowControl||dialog.querySelector('[data-dialog-close]')).focus();
    }
    host.querySelectorAll('[data-qty]').forEach(b => b.addEventListener('click', () => { try { VT.setCartQty(b.dataset.qty, Number(b.dataset.value)); } catch { notify('Your browser could not update the cart.'); } }));
  }
  async function open(event) { event?.preventDefault(); if (!dialog.open) dialog.showModal(); await render(); }
  if (bindLinks) document.querySelectorAll('[data-cart-link], [data-open-cart]').forEach(a => a.addEventListener('click', open));
  window.addEventListener('vt-store-cart-change', () => { if (dialog.open) render(); });
  window.addEventListener('storage', event => { if (dialog.open && (!event.key || event.key === 'vt_store_quote_cart_v1')) render(); });
  checkout.addEventListener('click', async event => {
    if (!allowed) { event.preventDefault(); return; }
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (checkout.dataset.checking === '1') return;
    checkout.dataset.checking = '1';
    const label=checkout.textContent;
    checkout.textContent='CHECKING CHECKOUT AVAILABILITY…';
    try {
      const settings=await readLaunchSettings(window.VOLTTECH_SUPABASE,fetch,3500);
      if (!allowed) return;
      if (settings?.catalogue_enabled === true) {
        VT.analytics('begin_checkout', { items:VT.readCart().map(i=>({item_id:i.productId,quantity:i.quantity})) });
        location.assign(checkout.href); return;
      }
      if (!allowEnquiryFallback) { notify('Online checkout is currently unavailable. Your cart has been kept.'); return; }
      const details=VT.readCart().map(i=>{const p=map.get(i.productId);return (p?.name||'Item '+i.productId)+' × '+i.quantity;}).join('; ');
      const message='Hi VoltTech, online checkout is currently unavailable. Please assist with this cart: '+details+'. Please confirm current prices, availability and delivery. I have not submitted this as an online order.';
      location.assign('https://wa.me/27618435775?text='+encodeURIComponent(message));
    } finally {checkout.dataset.checking='';checkout.textContent=label;}
  });
  if (bindLinks && new URLSearchParams(location.search).get('cart') === '1') open();
  return {open};
}
