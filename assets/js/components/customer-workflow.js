const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const money=v=>v==null?'To be confirmed':new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'}).format(Number(v));
export function customerNext(job){
 if(job.delivered)return '✅ Complete — view invoice and history';
 if(['failed','cancelled','refunded','partially_refunded'].includes(job.payment_status))return '⚠ Review payment status';
 if(['declined','expired'].includes(job.stage)||job.approval==='declined')return '⚠ Contact us for a revised quote';
 if(job.transit)return '⏳ Track your delivery';
 if(job.courier)return '⏳ Track your parcel — awaiting collection';
 if(job.payment_status==='paid')return '⏳ Preparing your order';
 if(job.stage==='awaiting_payment'||job.stage==='accepted'&&['issued','unpaid','pending','open','sent'].includes(job.payment_status))return '⚡ Open payment portal';
 if(job.stage==='awaiting_approval'&&job.approval!=='accepted'||['sent','viewed'].includes(job.stage))return '⚡ Review your quote & pay';
 if(job.approval==='accepted'||job.stage==='accepted')return '⏳ Waiting for payment release';
 return job.stock?'⏳ Final quote being prepared':'⏳ Checking and confirming stock';
}
function requestDate(value){
 const d=new Date(value);
 if(!value||!Number.isFinite(d.getTime()))return '';
 return new Intl.DateTimeFormat('en-ZA',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Africa/Johannesburg'}).format(d)+' SAST';
}
export function workflowCard(job){
 const date=requestDate(job.created_at)||requestDate(job.updated_at);
 const kind=job.kind==='quote'?'quote':'order';
 const remove=job.can_remove===true?'<button type="button" class="button button-secondary" data-remove-request="'+esc(job.id)+'" data-request-kind="'+esc(job.kind)+'">Remove '+kind+'</button>':'';

 const stages=[['Request',true],['Confirmed quote',job.quote],['Payment',job.payment_status==='paid'],['Delivered',job.delivered]];
 return '<article class="customer-job"><div class="customer-job-head"><div><p class="eyebrow">'+esc(job.reference)+'</p><h3>'+esc(job.title||'Order')+'</h3>'+(date?'<p class="micro">'+(job.created_at?'Requested ':'Updated ')+esc(date)+'</p>':'')+'</div><strong>'+esc(money(job.total))+'</strong></div><p class="customer-job-next">'+esc(customerNext(job))+'</p><ol class="customer-progress">'+stages.map(([label,done])=>'<li class="'+(done?'done':'waiting')+'"><span>'+(done?'✅':'⏳')+'</span> '+label+'</li>').join('')+'</ol>'+(job.latest_update?'<p><small>LATEST UPDATE</small><br>'+esc(job.latest_update)+'</p>':'')+'<div class="vt-job-actions"><a class="button" href="'+esc(job.href)+'">Open '+kind+' →</a>'+remove+'</div><p role="status" data-remove-result hidden></p></article>';
}
export async function renderCustomerWorkflow(client,target){
 target.innerHTML='<h2>My orders &amp; quotes</h2><p>Loading your latest requests…</p>';
 const result=await client.rpc('customer_workflow_jobs');
 if(result.error){target.innerHTML='<h2>My orders &amp; quotes</h2><p>Your requests could not be loaded. <button type="button" data-retry>Retry</button></p>';target.querySelector('[data-retry]').onclick=()=>renderCustomerWorkflow(client,target);return;}
 target.innerHTML='<div class="customer-workflow-heading"><div><p class="eyebrow">YOUR CHECKOUT WORKSPACE</p><h2>My orders &amp; quotes</h2><p>Request once, review the confirmed total, pay and follow delivery in one place.</p></div><button type="button" data-refresh>Refresh updates</button></div><div class="customer-job-list">'+(result.data?.length?result.data.map(workflowCard).join(''):'<p>No orders or quotes yet. Your next request will appear here.</p>')+'</div>';
 for(const btn of target.querySelectorAll('[data-remove-request]'))btn.onclick=async()=>{
  const job=result.data.find(j=>j.id===btn.dataset.removeRequest&&j.kind===btn.dataset.requestKind);
  if(!job?.can_remove||btn.disabled)return;
  const note=btn.closest('article').querySelector('[data-remove-result]');
  if(!window.confirm('Remove '+job.reference+' from your account? This removes it from your list, activity and counts. It does not cancel a payment or withdraw the request from VoltTech. Paid orders will reappear.'))return;
  btn.disabled=true;note.hidden=false;note.textContent='Removing…';
  try{
   const {error}=await client.rpc('customer_remove_request',{p_kind:job.kind,p_id:job.id});
   if(error)throw error;
   location.reload();
  }catch{btn.disabled=false;note.textContent='Unable to remove this item. Refresh to check its current status.'}
 };
 target.querySelector('[data-refresh]').onclick=()=>renderCustomerWorkflow(client,target);
}
