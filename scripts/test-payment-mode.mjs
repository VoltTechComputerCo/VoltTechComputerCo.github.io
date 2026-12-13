import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {stripTypeScriptTypes} from 'node:module';
for (const name of ['create-store-payment','create-yoco-checkout']) {
 const src=fs.readFileSync(new URL('../Supabase/functions/'+name+'/index.ts',import.meta.url),'utf8');
 assert.ok(!src.includes('YOCO_TEST_SECRET_KEY'));
 assert.ok(src.includes('existing?.metadata?.checkout_mode === "live"'));
 assert.ok(src.includes('checkout.mode !== "live"'));
 for(const key of [undefined,'','sk_test_mock','wrong','sk_live_mock']){
  let handler,clients=0;
  const Deno={serve:fn=>handler=fn,env:{get:k=>k==='YOCO_LIVE_SECRET_KEY'?key:'mock'}};
  vm.runInNewContext(stripTypeScriptTypes(src.replace(/^import .*$/gm,'')),{Deno,Response,crypto,TextEncoder,console:{error(){}},createClient(){clients++;throw Error('stub')}});
  const res=await handler(new Request('https://example.org',{method:'POST',headers:{Authorization:'Bearer mock'},body:JSON.stringify({ref:'VT123456',token:'a'.repeat(64)})}));
  if(key==='sk_live_mock') assert.equal(clients,1);
  else {assert.equal(clients,0);assert.ok([500,503].includes(res.status));}
 }
 console.log('PASS',name,'requires a live key before accessing data');
}
