// Prim sistemi kritik düzeltmeleri (28.12.2026): prim defteri çakışması, prim eşiği, ad değişimi,
// kazanılmış fırsat/görev kilitleri (ekran + firestore.rules), strateji okuma.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const rules=fs.readFileSync(__dirname+'/../firestore.rules','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,'işlev yok: '+name); const nl=html.indexOf('\n',i); const one=html.slice(i,nl);
  if(one.trim().endsWith('}') && (one.split('{').length===one.split('}').length)) return one+'\n';
  return html.slice(i, html.indexOf('\n}\n',i)+3); };
let fail=0; const test=async(ad,f)=>{ try{ await f(); console.log('  ✓ '+ad); }catch(e){ fail++; console.log('  ✗ '+ad+' — '+e.message); } };
const kopya=x=>JSON.parse(JSON.stringify(x));

(async()=>{
// ── Prim defteri ──
const sunucu={data:{}, hata:false, islem:0};
const sekme=()=>{
  const c={ toasts:[], _closedYearOk:()=>true, state:{primLedger:kopya(sunucu.data), testMode:false},
    db:{ collection:()=>({doc:()=>({ set:async v=>{ sunucu.data=kopya(v); } })}),
      runTransaction:async f=>{ sunucu.islem++; if(sunucu.hata) throw new Error('bağlantı yok'); let yaz=null;
        await f({ get:async()=>({exists:true, data:()=>kopya(sunucu.data)}), set:(r,v)=>{ yaz=kopya(v); } }); if(yaz) sunucu.data=yaz; } } };
  c.showToast=m=>c.toasts.push(m); vm.createContext(c);
  vm.runInContext((html.includes('function _stableJson(')?fn('_stableJson'):'')+fn('savePrimLedger'), c); return c; };
const ode=(c,k,q,t)=>{ const l=kopya(c.state.primLedger); l[2027]=l[2027]||{}; l[2027][k]=l[2027][k]||{quarters:{}}; l[2027][k].quarters[q]={amount:t}; return c.savePrimLedger(l); };

await test('iki sekme, farklı kişiler: ikisi de defterde kalır', async()=>{
  sunucu.data={}; const a=sekme(), b=sekme();
  assert.strictEqual(await ode(a,'x@t',1,100), true); assert.strictEqual(await ode(b,'y@t',1,200), true);
  assert.strictEqual(sunucu.data[2027]['x@t'].quarters[1].amount, 100, 'ilk kayıt silindi');
  assert.strictEqual(sunucu.data[2027]['y@t'].quarters[1].amount, 200);
  assert.strictEqual(b.state.primLedger[2027]['x@t'].quarters[1].amount, 100, 'ekran sunucuyla aynı olmalı');
});
await test('iki sekme, aynı kişi: eski veriye dayanan tutar yazılmaz', async()=>{
  sunucu.data={}; const a=sekme(), b=sekme();
  await ode(a,'x@t',1,100);
  assert.strictEqual(await ode(b,'x@t',2,500), false);
  assert.strictEqual(sunucu.data[2027]['x@t'].quarters[1].amount, 100);
  assert(!sunucu.data[2027]['x@t'].quarters[2], 'eski veriyle hesaplanan tutar yazıldı');
  assert.strictEqual(b.state.primLedger[2027]['x@t'].quarters[1].amount, 100, 'ekran güncellenmeli');
  assert(/başka/i.test(b.toasts.join(' ')), 'uyarı yok');
  assert.strictEqual(await ode(b,'x@t',2,400), true, 'güncel veriyle yeniden kaydedilebilmeli');
});
await test('alan sırası farkı çakışma sayılmaz', async()=>{
  sunucu.data={2027:{'x@t':{paid:1,quarters:{1:{amount:1,date:'d'}}}}}; const a=sekme();
  sunucu.data={2027:{'x@t':{quarters:{1:{date:'d',amount:1}},paid:1}}};
  assert.strictEqual(await ode(a,'x@t',2,5), true);
});
await test('ad anahtarı e-posta anahtarına taşınır', async()=>{
  sunucu.data={2027:{'Ali':{quarters:{1:{amount:10}}}}}; const a=sekme(); const l=kopya(a.state.primLedger);
  l[2027]['ali@t']={quarters:{1:{amount:10},2:{amount:20}}}; delete l[2027]['Ali'];
  assert.strictEqual(await a.savePrimLedger(l), true); assert(!sunucu.data[2027]['Ali']); assert.strictEqual(sunucu.data[2027]['ali@t'].quarters[2].amount, 20);
});
await test('kayıt başarısızsa ekran değişmez; test modunda sunucuya gidilmez', async()=>{
  sunucu.data={}; const a=sekme(); sunucu.hata=true;
  assert.strictEqual(await ode(a,'x@t',1,100), false); assert.strictEqual(JSON.stringify(a.state.primLedger), '{}'); sunucu.hata=false;
  a.state.testMode=true; const n=sunucu.islem; assert.strictEqual(await ode(a,'x@t',1,100), true); assert.strictEqual(sunucu.islem, n); assert.strictEqual(JSON.stringify(sunucu.data), '{}');
});

// ── Prim eşiği ──
const ayar=(testMode)=>{ const c={ toasts:[], yazilan:null, DEPT_LABEL:{satis:'Satış'}, state:{testMode, evalConfig:{}}, DEFAULT_EVAL_CONFIG:{satis:{threshold:0.7,primBase:0,overCap:1.5,overAccel:1}},
  loadEvalConfig:async()=>({}), _bootErr:()=>{}, _fsGet:async()=>({exists:true,data:()=>c.kayitli}) };
  c.db={collection:()=>({doc:()=>({set:async v=>{ c.yazilan=v; }})})}; c.showToast=m=>c.toasts.push(m); vm.createContext(c);
  vm.runInContext(fn('saveEvalConfig'), c); return c; };
await test('0, boş, 0.3 ve 1.2 eşik kaydedilmez (test modu dahil)', async()=>{
  for(const t of [false,true]) for(const th of [0,'',0.3,1.2]){ const c=ayar(t);
    assert.strictEqual(await c.saveEvalConfig({satis:{threshold:th,primBase:1}}), false, 'kabul edildi: '+JSON.stringify(th)); assert.strictEqual(c.yazilan, null); }
  const c=ayar(false); assert.strictEqual(await c.saveEvalConfig({satis:{threshold:0.5,primBase:1}}), true); assert.strictEqual(c.yazilan.satis.threshold, 0.5);
});
await test('kayıtlı geçersiz eşik yüklenirken varsayılan (0.7) kullanılır', async()=>{
  const c=ayar(false); c.kayitli={satis:{threshold:0,primBase:5}}; vm.runInContext(fn('loadEvalConfig').replace('async function loadEvalConfig','async function _yukle'), c);
  const r=await c._yukle(); assert.strictEqual(r.satis.threshold, 0.7); assert.strictEqual(r.satis.primBase, 5);
});

// ── Ad değişimi ──
await test('kaydı olan kullanıcının adı değiştirilemez, yeni kullanıcınınki değiştirilebilir', async()=>{
  const c={ state:{ opportunities:[{assignedTo:'Ali Veli'}], tasks:[], proposals:[], visits:[], appointments:[], services:[], maintenances:[], serviceOpps:[], evaluations:[], fieldReports:[], customers:[] } };
  vm.createContext(c); vm.runInContext(fn('userRenameBlock'), c);
  assert(c.userRenameBlock('Ali Veli','Ali Velioğlu'), 'engellenmedi');
  assert.strictEqual(c.userRenameBlock('Ali Veli','Ali Veli'), '');
  assert.strictEqual(c.userRenameBlock('Yeni Kişi','Yeni Kişi 2'), '');
  for(const [k,r] of [['tasks',{assignedBy:'B'}],['proposals',{preparedBy:'B'}],['proposals',{salesRep:'B'}],['evaluations',{personName:'B'}],['visits',{createdBy:'B'}],['services',{technician:'B'}]]){
    c.state[k]=[r]; assert(c.userRenameBlock('B','C'), k+' kaydı görülmedi'); c.state[k]=[]; }
  assert(/userRenameBlock\(u\.displayName, *eu\.displayName\)/.test(html), 'kullanıcı kaydında kullanılmıyor');
});

// ── Kazanılmış fırsat kilidi: ekran ──
const eski={ id:'o', stage:'KAZANILDI', value:1000, assignedTo:'Ali', wonAt:'2027-01-05', title:'P' };
await test('ekran: yönetici olmayan tutar/temsilci/tarih/aşama değiştiremez', async()=>{
  const c={}; vm.createContext(c); vm.runInContext(fn('oppWonLockError'), c); const e=(o,n,a)=>c.oppWonLockError(o,Object.assign({},o,n),a);
  for(const n of [{value:2000},{assignedTo:'Veli'},{stage:'TEKLİF'},{wonAt:'2027-02-01'}]) assert(e(eski,n,false), JSON.stringify(n));
  assert.strictEqual(e(eski,{title:'yeni',value:'1000'},false), '', 'aynı değerle kayıt serbest');
  assert.strictEqual(e(eski,{value:2000},true), '', 'yönetici serbest');
  assert.strictEqual(e(Object.assign({},eski,{stage:'TEKLİF'}),{value:5},false), '', 'kazanılmamış fırsat serbest');
  assert.strictEqual(e(Object.assign({},eski,{value:0,assignedTo:'',wonAt:null}),{value:5,assignedTo:'Ali',wonAt:'2027-01-06'},false), '', 'boş alan doldurulabilir');
  assert(/oppWonLockError\(/.test(html.slice(html.indexOf('yalnız yönetici KAZANILDI yapabilir')-900, html.indexOf('yalnız yönetici KAZANILDI yapabilir')+1800)), 'kayıt formunda kullanılmıyor');
});
await test('eşitleme kazanılmış fırsatın temsilcisini değiştirmez', async()=>{
  assert(!/if \(d\.salesRep && d\.salesRep !== o\.assignedTo\) patch\.assignedTo/.test(html), 'arka plan eşitlemesi');
  assert(!/\.\.\.\(tpSalesRep  !== null && tpSalesRep !== '' && \{ assignedTo: tpSalesRep \}\)/.test(html), 'teklif açma eşitlemesi');
});

await test('ekran: kilitli alanlar kayıttaki tür ve değerle korunur', async()=>{
  const c={}; vm.createContext(c); vm.runInContext(fn('oppKeepWonFields'), c);
  const f=c.oppKeepWonFields(eski,Object.assign({},eski,{value:'1000',wonAt:'',title:'yeni'}),false);
  assert.strictEqual(f.value, 1000); assert.strictEqual(f.wonAt, eski.wonAt); assert.strictEqual(f.title,'yeni');
  assert.strictEqual(c.oppKeepWonFields(eski,{value:'2000'},true).value, '2000', 'yönetici serbest');
  assert(/oppKeepWonFields\(_pv/.test(html), 'kayıt formunda kullanılmıyor');
});
await test('ekran: kazanılmış işin teklif talebinde temsilci/hazırlayan yönetici dışında değişmez', async()=>{
  const c={ state:{opportunities:[{id:'o',stage:'KAZANILDI'},{id:'a',stage:'TEKLİF'}]} }; vm.createContext(c); vm.runInContext(fn('proposalWonLockError'), c);
  const p={opportunityId:'o',preparedBy:'Ali',salesRep:'Ali'};
  assert(c.proposalWonLockError(p,Object.assign({},p,{salesRep:'Veli'}),false)); assert(c.proposalWonLockError(p,Object.assign({},p,{preparedBy:'Veli'}),false));
  assert.strictEqual(c.proposalWonLockError(p,Object.assign({},p,{notes:'x'}),false), ''); assert.strictEqual(c.proposalWonLockError(p,{preparedBy:'Veli'},true), '');
  assert.strictEqual(c.proposalWonLockError(Object.assign({},p,{opportunityId:'a'}),{preparedBy:'Veli'},false), '');
  const sp=fn('saveProp'); assert(sp.indexOf('proposalWonLockError(')>0 && sp.indexOf('proposalWonLockError(')<sp.indexOf('saving:true'), 'formda yeniden çizimden önce denetlenmiyor');
});
await test('eşitleme: dolu temsilci teklif eşitlemesiyle değişmez (CRM esas)', async()=>{
  assert(/d\.salesRep && !o\.assignedTo\) patch\.assignedTo/.test(html));
  assert(/!o\.assignedTo && \{ assignedTo: tpSalesRep \}/.test(html));
});

// ── Kurallar ──
const D=x=>{ const o=Object.assign({},x); Object.defineProperty(o,'get',{value:(k,d)=>(k in o?o[k]:d)}); return o; };
const kati=t=>t.replace(/\/\/[^\n]*/g,'').replace(/([=!])=(?!=)/g,'$1==');
const kural=ad=>{ const i=rules.indexOf('    function '+ad+'('); assert(i>=0,'kural yok: '+ad); return kati(rules.slice(i, rules.indexOf('\n    }\n',i)+7)); };
await test('kural: kazanılmış fırsatta para alanları kilitli', async()=>{
  const R={request:{resource:{}},resource:{}}; vm.createContext(R); vm.runInContext(kural('oppWonLock'), R);
  const g=(o,ch)=>{ R.resource.data=D(o); R.request.resource.data=D(Object.assign({},o,ch)); return R.oppWonLock(); };
  for(const n of [{value:2000},{assignedTo:'Veli'},{stage:'TEKLİF'},{wonAt:'2027-02-01'}]) assert.strictEqual(g(eski,n), false, JSON.stringify(n));
  assert.strictEqual(g(eski,{title:'y', quotationStatus:'x'}), true);
  assert.strictEqual(g(Object.assign({},eski,{stage:'TEKLİF'}),{value:5}), true);
  assert.strictEqual(g(Object.assign({},eski,{value:0,assignedTo:'',wonAt:null}),{value:5,assignedTo:'Ali',wonAt:'x'}), true);
  assert(/match \/opportunities\/\{id\}[\s\S]{0,900}oppWonLock\(\)/.test(rules), 'fırsat kuralına bağlı değil');
});
await test('kural: kazanılmış işin teklifini hazırlayan/temsilcisi değiştirilemez', async()=>{
  let asama='KAZANILDI';
  const R={request:{resource:{}},resource:{}, database:'d', exists:()=>true, get:()=>({data:D({stage:asama})})}; vm.createContext(R);
  vm.runInContext(kural('proposalWonLock').replace(/\/databases\/\$\(database\)\/documents\/opportunities\/\$\(o\.get\('opportunityId', ''\)\)/g,"'p'"), R);
  const o={opportunityId:'o',preparedBy:'Ali',salesRep:'Ali',notes:''};
  const g=ch=>{ R.resource.data=D(o); R.request.resource.data=D(Object.assign({},o,ch)); return R.proposalWonLock(); };
  assert.strictEqual(g({preparedBy:'Veli'}), false); assert.strictEqual(g({salesRep:'Veli'}), false); assert.strictEqual(g({opportunityId:''}), false);
  assert.strictEqual(g({notes:'x'}), true); asama='TEKLİF'; assert.strictEqual(g({preparedBy:'Veli'}), true);
  asama='KAZANILDI'; R.resource.data=D({opportunityId:null}); R.request.resource.data=D({opportunityId:null,preparedBy:'x'}); assert.strictEqual(R.proposalWonLock(), true, 'null bağlantı');
  assert(/match \/proposals\/\{id\}[\s\S]{0,900}proposalWonLock\(\)/.test(rules), 'teklif talebi kuralına bağlı değil');
});

const gorevKurali=()=>{ const i=rules.indexOf('    function taskParty('), j=rules.indexOf('    match /tasks/{id}');
  const R={}; vm.createContext(R); vm.runInContext(`var __me='',request={resource:{}},resource={}; function myName(){return __me;} function isAdmin(){return false;}
${kati(rules.slice(i,j))}
function g(me,o,n){ __me=me; resource.data=o; request.resource.data=n; return taskApproveOk(); }`, R); return R; };
await test('kural: atanan kişi yöneticinin görevini iptal edemez, öteleyemez, performans dışı yapamaz', async()=>{
  const R=gorevKurali(); const o={assignedTo:'Ali',assignedBy:'Erkan',createdBy:'Erkan',status:'devam',dueDate:'2027-01-10',autoGenerated:false};
  const g=(me,ch,b)=>R.g(me,D(b||o),D(Object.assign({},b||o,ch)));
  assert.strictEqual(g('Ali',{status:'iptal'}), false, 'iptal'); assert.strictEqual(g('Ali',{dueDate:'2027-03-01'}), false, 'vade');
  assert.strictEqual(g('Ali',{perfDisi:true}), false, 'perfDisi'); assert.strictEqual(g('Ali',{talep:true,perfDisi:true}), false, 'devretmeden talep');
  assert.strictEqual(g('Ali',{status:'yapilacak'},Object.assign({},o,{status:'iptal'})), false, 'iptali geri açma');
  assert.strictEqual(g('Ali',{status:'tamamlandi'}), true); assert.strictEqual(g('Ali',{comments:[1], dueTime:'10:00'}), true);
  assert.strictEqual(g('Ali',{assignedTo:'Veli',talep:true,perfDisi:true,dueDate:'2027-02-01'}), true, 'devir');
  assert.strictEqual(g('Erkan',{dueDate:'2027-03-01'}), true, 'veren öteler'); assert.strictEqual(g('Erkan',{status:'iptal'}), true);
  const kendi=Object.assign({},o,{assignedBy:'Ali',createdBy:'Ali'}); assert.strictEqual(g('Ali',{dueDate:'2027-03-01'},kendi), true, 'kendi görevi');
  const oto=Object.assign({},o,{autoGenerated:true}); assert.strictEqual(g('Ali',{dueDate:'2027-03-01'},oto), true, 'otomatik görev senkronu');
});
await test('ekran: vadeyi yalnız veren ya da yönetici değiştirir', async()=>{
  const c={}; vm.createContext(c); vm.runInContext(fn('_normName')+fn('_sameName')+fn('_taskGiver')+fn('taskCanReschedule'), c);
  const t={assignedTo:'Ali',assignedBy:'Erkan'};
  assert.strictEqual(c.taskCanReschedule(t,'Ali',false), false); assert.strictEqual(c.taskCanReschedule(t,'Erkan',false), true);
  assert.strictEqual(c.taskCanReschedule(t,'Ali',true), true); assert.strictEqual(c.taskCanReschedule(Object.assign({autoGenerated:true},t),'Ali',false), true);
  assert(/taskCanReschedule\(/.test(fn('taskSaveEdit')), 'düzenlemede kullanılmıyor');
});
await test('kural: strateji aktif kullanıcıya okunur; prim ayarı ve defteri kapalı kalır', async()=>{
  const m=rules.match(/match \/settings\/\{doc\} \{\s*allow read:\s*if isMember\(\) && \(doc in \[([^\]]*)\] \|\| isAdmin\(\)\);/); assert(m,'settings okuma kuralı');
  const l=m[1].replace(/['\s]/g,'').split(',').sort(); assert.deepStrictEqual(l, ['config','strategy','targets']);
});

console.log(fail? '❌ '+fail+' test düştü' : '✅ kritik hata testleri geçti'); process.exit(fail?1:0);
})();
