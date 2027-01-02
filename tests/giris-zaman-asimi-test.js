// Giriş takılması (23.12.2026): Firestore okuma kanalı oturum anahtarı yenilenirken kilitlenince giriş "Doğrulanıyor…"da kalıyordu.
// Bu test güvenli okuma katmanını (_fsGet/_fsKick/_fsTimeout) ve loadCollection'ın hata davranışını kodun kendisinden okuyup dener.
// Çalıştır: node tests/giris-zaman-asimi-test.js
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };

assert(/firebasejs\/10\.14\.1\/firebase-firestore-compat\.js/.test(html), 'Firebase SDK 10.14.1 olmalı (10.7.1 kanal kilitlenmesi)');
assert(!/firebasejs\/10\.7\.1\//.test(html), '10.7.1 kalmamalı');

// ref: her get() çağrısında sıradaki davranış: 'hang' | 'ok' | {code}
function mk(plan, opt){
  opt=opt||{};
  const log=[], calls={get:0, disable:0, enable:0, toast:0};
  const ref=(name)=>({ get(o){ calls.get++; assert.strictEqual(o && o.source,'server','sunucudan okunmalı'); const p=plan.shift();
    if(p==='hang') return new Promise(()=>{});
    if(p==='ok') return Promise.resolve({ docs:[{id:'b',data:()=>({createdAt:'2026-02'})},{id:'a',data:()=>({createdAt:'2026-01'})}], metadata:{fromCache:false} });
    const e=new Error('x'); e.code=p.code; return Promise.reject(e); } });
  const ctx={ console:{ info:()=>{}, error:()=>{}, warn:()=>{} }, performance:{ now:()=>Date.now() }, Date, Promise, setTimeout, clearTimeout,
    window:{}, document:{ getElementById:()=>null }, localStorage:{ getItem:()=>null, setItem:()=>{} },
    kopyaAl:()=>{}, normTask:x=>x,
    showToast:()=>{ calls.toast++; },
    db:{ collection:ref, disableNetwork:async()=>{ calls.disable++; }, enableNetwork:async()=>{ calls.enable++; } } };
  vm.createContext(ctx);
  vm.runInContext('const FS_READ_TIMEOUTS=['+(opt.t||'60,60,60')+']; let _fsKickP=null,_fsKickAt=0;\n'
    +fn('_fsTimeout')+fn('_fsRetryable')+fn('_fsKick')+fn('_fsGet')+fn('_isNetErr')+fn('_bootLog')+fn('loadCollection'), ctx);
  ctx.calls=calls; return ctx;
}

(async()=>{
  // 1) Kanal kilitli: ilk okuma asılı → süre dolar → bağlantı yeniden kurulur → ikinci deneme başarılı
  let c=mk(['hang','ok']);
  let snap=await c._fsGet(c.db.collection('customers'),'customers');
  assert.strictEqual(snap.docs.length,2);
  assert.strictEqual(c.calls.get,2); assert.strictEqual(c.calls.disable,1); assert.strictEqual(c.calls.enable,1);

  // 2) "unavailable" (10.7.1'in ~10 sn sonraki çevrimdışı hatası) da yeniden denenir
  c=mk([{code:'unavailable'},'ok']);
  await c._fsGet(c.db.collection('x'),'x'); assert.strictEqual(c.calls.get,2);

  // 3) Yetki reddi yeniden DENENMEZ, bağlantı kurcalanmaz
  c=mk([{code:'permission-denied'},'ok']);
  await assert.rejects(()=>c._fsGet(c.db.collection('x'),'x'), e=>e.code==='permission-denied');
  assert.strictEqual(c.calls.get,1); assert.strictEqual(c.calls.disable,0);

  // 4) Hep asılı → 3 denemeden sonra deadline-exceeded ile biter (sonsuz bekleme yok), 2 kez yeniden bağlanır
  c=mk(['hang','hang','hang'],{t:'40,40,40'});
  const t0=Date.now();
  await assert.rejects(()=>c._fsGet(c.db.collection('x'),'x'), e=>e.code==='deadline-exceeded');
  assert(Date.now()-t0 < 2000+2100, 'sınırlı sürede bitmeli');
  assert.strictEqual(c.calls.get,3); assert.strictEqual(c.calls.disable,1, 'ikinci yeniden bağlanma 2 sn içinde tekrarlanmaz');

  // 5) Aynı anda düşen okumalar TEK yeniden bağlanmayı paylaşır
  c=mk(['hang','hang','hang','ok','ok','ok']);
  await Promise.all([1,2,3].map(i=>c._fsGet(c.db.collection('c'+i),'c'+i)));
  assert.strictEqual(c.calls.disable,1); assert.strictEqual(c.calls.get,6);

  // 6) loadCollection: bağlantı hatası YUKARI fırlatılır (boş listeyle uygulama açılmaz)
  c=mk(['hang','hang','hang'],{t:'30,30,30'});
  await assert.rejects(()=>c.loadCollection('tasks'), e=>c._isNetErr(e));
  // yetki reddi eski davranış: [] + uyarı
  c=mk([{code:'permission-denied'}]);
  assert.strictEqual((await c.loadCollection('evaluations')).length, 0); assert.strictEqual(c.calls.toast,1);
  // yetki reddi dışındaki hata (kota/sunucu) da fırlatılır — boş listeyle açılmaz
  c=mk([{code:'resource-exhausted'},{code:'resource-exhausted'},{code:'resource-exhausted'}],{t:'30,30,30'});
  await assert.rejects(()=>c.loadCollection('tasks'), e=>e.code==='resource-exhausted');
  // başarılı okuma createdAt'e göre sıralı
  c=mk(['ok']);
  assert.strictEqual((await c.loadCollection('customers')).map(x=>x.id).join(','), 'a,b');

  // 7) Ağ hatası sınıflaması: giriş ekranında "şifre hatalı" denmemeli, deneme hakkı düşmemeli
  c=mk([]);
  for(const k of ['deadline-exceeded','unavailable','auth/network-request-failed','auth/timeout']) assert(c._isNetErr({code:k}), k);
  for(const k of ['auth/invalid-credential','auth/wrong-password','permission-denied','auth/too-many-requests']) assert(!c._isNetErr({code:k}), k);

  // 8) Giriş akışı metin denetimi: tüm adımlar süre sınırlı, ağ hatası attempts'ı artırmaz, veri hatasında uygulamaya geçilmez
  const login=html.slice(html.indexOf('async function doLogin()'), html.indexOf('function renderLoginForm()'));
  assert(/_fsTimeout\(auth\.signInWithEmailAndPassword/.test(login), 'kimlik doğrulama süre sınırlı');
  assert(/_fsGet\(db\.collection\('users'\)\.doc\(email\)/.test(login), 'kullanıcı kaydı güvenli okuma');
  assert(!/\.get\(\{source:'server'\}\)/.test(login), 'girişte süresiz okuma kalmamalı');
  assert(login.indexOf('if(_isNetErr(err))') < login.indexOf('loginState.attempts++'), 'ağ hatası deneme sayacından önce ayrılmalı');
  assert(/catch\(loadErr\)[\s\S]*state\.view = 'login'/.test(login), 'veri yüklenemezse giriş ekranına dönülmeli');
  assert(/window\._initP/.test(login), 'giriş, açılış ayarlarını bekler');
  const init=html.slice(html.indexOf('(async function init()'), html.indexOf('(async function init()')+1500);
  assert(init.indexOf("if(state.view==='login') { try { render(); }") < init.indexOf('loadBootSettings()'), 'giriş ekranı okumalardan ÖNCE çizilir');
  // açılış ayarı bağlantı hatası → girişte yeniden okunur; yine olmazsa uygulama açılmaz
  assert(/window\._bootNetErr[\s\S]*await loadBootSettings\(\)[\s\S]*Ayarlar sunucudan alınamadı/.test(login), 'ayar hatasında giriş durur');
  assert(login.indexOf('Ayarlar sunucudan alınamadı') < login.indexOf("setState({currentUser:user, view:'app'"), 'ayar kontrolü uygulamaya geçmeden önce');
  // _bootErr: yetki reddi beklenen durum (işaretlenmez), bağlantı hatası işaretlenir
  { const cx={ window:{}, console:{info(){}}, performance:{now:()=>0}, document:{getElementById:()=>null} }; vm.createContext(cx);
    vm.runInContext(fn('_bootErr')+fn('_bootLog'), cx);
    cx._bootErr({code:'permission-denied'},'settings/ai'); assert.strictEqual((cx.window._bootNetErr||[]).length,0);
    cx._bootErr({code:'deadline-exceeded'},'settings/targets'); assert.strictEqual(cx.window._bootNetErr.join(),'settings/targets'); }
  for(const n of ['loadUsers','loadTargets','loadActiveFiscalYear','loadPrimLedger','loadStrategy','loadEvalConfig']) assert(/_bootErr\(e,/.test(fn(n)), n+' hata bayrağı');
  // bildirim/senkron turu yükleme sürerken çalışmaz (boş görev listesiyle mükerrer görev yazılmasın)
  { const can=fn('checkAllNotifications'); assert(can.indexOf("if(state.loading || state.view!=='app') return;") < can.indexOf('maintTaskSweep()'), 'yüklemede tur durur'); }
  // deneme modundan çıkışta veri gelmezse sayfa yenilenir, "geri yüklendi" denmez
  { const se=fn('sandboxExit'); assert(/catch\(e\)\{[^}]*location\.reload\(\); return; \}/.test(se), 'sandboxExit hata → yenile'); assert(se.indexOf('state.loading = true') < se.indexOf('await loadAllData()')); }

  // 9) Açılış okumaları da güvenli katmandan; loadUsers önbellekten boş sonuçla varsayılanları yazmaz
  for(const n of ['loadUsers','loadTargets','loadActiveFiscalYear','loadPrimLedger','loadStrategy','loadEvalConfig','loadLeads','loadOwnEvaluations'])
    assert(/_fsGet\(/.test(fn(n)), n+' _fsGet kullanmalı');
  assert(/snap\.empty && !snap\.metadata\.fromCache/.test(fn('loadUsers')));
  const lad=fn('loadAllData');
  assert(lad.indexOf('loadLeads()') < lad.indexOf('await Promise.all'), 'potansiyeller paralel okunur');

  console.log('✅ giris-zaman-asimi-test: tümü geçti');
})().catch(e=>{ console.error('❌', e); process.exit(1); });
