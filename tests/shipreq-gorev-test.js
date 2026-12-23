// Sevk talebi görevi eşitlemesi (23.12.2026): depo sevki hazırlayınca görev proje ekranı açılmadan da kapanır.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const toDate=s=>{ const p=String(s).slice(0,10).split('-').map(Number); return new Date(p[0],p[1]-1,p[2]); };

function mk({tasks, rows, ok=true, now='2026-12-23', sandbox=false}){
  const calls=[];
  const ctx={ console, today:()=>now, _ymd:ymd, _toTR:d=>d, stamp:()=>({}), TEKLIF_APP_URL:'https://tp',
    _addDays:(s,n)=>{ const d=toDate(s); d.setDate(d.getDate()+n); return ymd(d); },
    state:{ tasks, sandbox, testMode:false }, normTask:t=>t,
    personelSaveDoc:async(c,rec)=>{ const i=ctx.state.tasks.findIndex(x=>x.id===rec.id); ctx.state.tasks[i]=rec; },
    fetch:async(u)=>{ calls.push(u); return { ok, json:async()=>ok?{data:rows}:{error:{message:'x'}} }; } };
  vm.createContext(ctx);
  vm.runInContext('let _shipReqSyncAt=0;\n'+fn('taskIsClosed')+fn('shipReqTaskSync'), ctx);
  ctx.calls=calls;
  return ctx;
}
const T=(id,x)=>Object.assign({ id, dedupeKey:'sevk_talebi_'+id, linkId:'opp1', status:'yapilacak', dueDate:'2026-12-25', comments:[] }, x||{});
const R=(id,status,x)=>Object.assign({ id, status, crmOpportunityId:'opp1' }, x||{});
const get=(c,id)=>c.state.tasks.find(t=>t.id===id);

(async()=>{
  // Hazırlanan sevk → görev tamamlandı, tamamlanma günü = hazırlandığı gün
  let c=mk({ tasks:[T('r1'), T('r2'), T('r3')], rows:[R('r1','FULFILLED',{fulfilledAt:'2026-12-22T10:00:00'}), R('r2','OPEN'), R('r3','CANCELLED')] });
  await c.shipReqTaskSync(true);
  assert.strictEqual(get(c,'r1').status,'tamamlandi');
  assert.strictEqual(get(c,'r1').completedAt,'2026-12-22');
  assert.strictEqual(get(c,'r1').needsApproval,false);
  assert.strictEqual(get(c,'r1').shipReqAuto,true);
  assert(/hazırlandı/.test(get(c,'r1').comments.at(-1).text));
  assert.strictEqual(get(c,'r2').status,'yapilacak','açık talep görevi açık kalır');
  assert.strictEqual(get(c,'r3').status,'iptal','iptal edilen talebin görevi iptal');
  assert.strictEqual(c.calls.length,1,'tek istek'); assert(/opp=opp1$/.test(c.calls[0]));

  // Sevk iptal edildi → talep yeniden OPEN → sistemin kapattığı görev yeniden açılır
  c=mk({ tasks:[T('r1',{status:'tamamlandi',needsApproval:false,completedAt:'2026-12-22',shipReqAuto:true})], rows:[R('r1','OPEN')] });
  await c.shipReqTaskSync(true);
  assert.strictEqual(get(c,'r1').status,'yapilacak'); assert.strictEqual(get(c,'r1').completedAt,null); assert.strictEqual(get(c,'r1').shipReqAuto,false);

  // Elle kapatılmış görev (shipReqAuto yok) yeniden açılmaz; istek bile atılmaz
  c=mk({ tasks:[T('r1',{status:'onaylandi'})], rows:[R('r1','OPEN')] });
  await c.shipReqTaskSync(true);
  assert.strictEqual(get(c,'r1').status,'onaylandi'); assert.strictEqual(c.calls.length,0);

  // 30 günden eski otomatik kapanmış görev artık izlenmez
  c=mk({ tasks:[T('r1',{status:'tamamlandi',needsApproval:false,completedAt:'2026-10-01',shipReqAuto:true})], rows:[R('r1','OPEN')] });
  await c.shipReqTaskSync(true);
  assert.strictEqual(get(c,'r1').status,'tamamlandi'); assert.strictEqual(c.calls.length,0);

  // Bağlantı hatası → hiçbir göreve dokunulmaz
  c=mk({ tasks:[T('r1')], rows:[], ok:false });
  await c.shipReqTaskSync(true);
  assert.strictEqual(get(c,'r1').status,'yapilacak');

  // Deneme modunda çalışmaz
  c=mk({ tasks:[T('r1')], rows:[R('r1','FULFILLED')], sandbox:true });
  await c.shipReqTaskSync(true);
  assert.strictEqual(get(c,'r1').status,'yapilacak'); assert.strictEqual(c.calls.length,0);

  // 5 dakika sınırı: zorlamadan ikinci çağrı istek atmaz
  c=mk({ tasks:[T('r1')], rows:[R('r1','OPEN')] });
  await c.shipReqTaskSync(); await c.shipReqTaskSync();
  assert.strictEqual(c.calls.length,1);

  // Silinmiş görev ve başka görevler dikkate alınmaz
  c=mk({ tasks:[T('r1',{deletedAt:'2026-12-20'}), {id:'x', dedupeKey:'baska_1', linkId:'opp1', status:'yapilacak'}], rows:[R('r1','FULFILLED')] });
  await c.shipReqTaskSync(true);
  assert.strictEqual(c.calls.length,0);

  // planSync zincirine bağlı
  assert(/await shipReqTaskSync\(\);/.test(fn('planSync')));
  console.log('✅ sevk talebi görev eşitleme testleri geçti');
})().catch(e=>{ console.error('❌', e); process.exit(1); });
