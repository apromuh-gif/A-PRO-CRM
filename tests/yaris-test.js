// Yarış ekranı: yalnız yüzde, doğru katılımcı, yayın yalnız yöneticide. node tests/yaris-test.js
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const bas=html.indexOf('// ═══ YARIŞ EKRANI'), fn=n=>{ const i=html.search(new RegExp('^function '+n+'\\(','m')), r=html.slice(i); return r.slice(0,r.indexOf('\n}')+2); },
  src=html.slice(bas, html.indexOf('function renderPerfMe(){'))+'\n'+html.match(/^function _svcIsWon.*$/m)[0]+'\n'+fn('_svcRepWonYtd');
let yazilan=[];
const ctx={ state:{currentUser:{isAdmin:true,displayName:'Erkan'}, userPrivateReady:true, veriHazir:true, targetsByYear:{}, perfKpiStatus:{2027:'ok'}, profitStatus:'ok',
    services:[{assignedTo:'Ahsen',status:'Kazanıldı',amount:2000},{assignedTo:'Servet',status:'Onaylandı',amount:5000},{assignedTo:'Servet',status:'Teklif',amount:9999}], maintenances:[], users:[
    {displayName:'Erkan',isAdmin:true,department:'satis'},{displayName:'Ahsen',department:'satis'},{displayName:'Ilgin',department:'satis'},{displayName:'Servet',department:'saha'}],
    opportunities:[{stage:'KAZANILDI',assignedTo:'Erkan',value:300000},{stage:'KAZANILDI',assignedTo:'Ahsen',value:100000},{stage:'TEKLİF',assignedTo:'Ilgin',value:999999}]},
  db:{collection:()=>({doc:()=>({get:async()=>({exists:true,data:()=>({})}), set:async(d,o)=>yazilan.push([d,o])})})},
  activeFiscalYear:()=>2027, today:()=>'2027-03-10', _periodYear:p=>Number(String(p).slice(0,4)), _monthNum:p=>Number(String(p).slice(5,7)),
  targetsForYear:()=>({company:1000000, reps:{Erkan:1500000,Ahsen:1000000,Ilgin:250000,Servet:0}, serviceReps:{Servet:20000,Ahsen:2500}}),
  _isSalesOpp:()=>true, _pWonYtd:()=>true, recFY:()=>2027, _yazildi:()=>false, _pYtdInPeriod:()=>true, _maintWonEntries:()=>[], PRIM_ODEME_ILK_YIL:2027, SK_KODS:['isg_disiplin','iscilik_kalite','proje_butce'],
  _quarterClosed:(y,q)=>ctx.today()>[y+'-03-31',y+'-06-30',y+'-09-30',y+'-12-31'][q-1],
  personelPeople:()=>ctx.state.users,
  personelScore:u=>({skor:{Ahsen:0.6,Ilgin:0.4,Servet:0.2}[u.displayName]}) };
vm.createContext(ctx); vm.runInContext(src+'\nthis.YB=YARIS_BOLUM;', ctx);
const s=ctx.yarisHesapla('2027-03'), ad=l=>l.map(x=>x.n).join(',');
assert.strictEqual(ad(s.genel),'Ahsen,Ilgin,Servet','her zaman görünür, yönetici yok'); assert.strictEqual(s.genel[0].v,0.6,'Personel Toplam Skor ile aynı sayı');
assert.strictEqual(ad(s.satis),'Erkan,Ahsen,Ilgin','satış hedefi olan herkes (0 hedef hariç)'); assert.strictEqual(s.satis[0].v,0.2); assert.strictEqual(s.satis[1].v,0.1);
assert.strictEqual(s.ciro[0].v,0.75); assert.strictEqual(ad(s.servis),'Ahsen,Servet'); assert.strictEqual(s.sirket,0.4);
assert(!/300000|1500000|value/.test(JSON.stringify(s)),'özette tutar yok');
assert.deepStrictEqual([...ctx.yarisBirinciler(s.satis)],['Erkan']); assert.strictEqual(ctx.yarisBirinciler([{n:'a',v:0}]).length,0,'sıfırla şampiyon olunmaz');
ctx.state.yaris={2027:{'02':{satis:[{n:'Erkan',v:0.1}]},'01':{satis:[{n:'Erkan',v:0.05}]}}};
assert.strictEqual(ctx.yarisSeri('satis','Erkan','2027-02'),2); assert.strictEqual(ctx.yarisSeri('satis','Ahsen','2027-02'),0);
assert.strictEqual(ctx.yarisKesin({at:'2027-02-28'},'2027-02'),false,'süren ayın kaydı kesin değil'); assert.strictEqual(ctx.yarisKesin({at:'2027-03-01'},'2027-02'),true); assert.strictEqual(ctx.yarisFark('satis',{n:'Erkan',v:0.2}),10);
ctx.state.yaris={2027:{'01':{genel:[{n:'Ahsen',v:0.2},{n:'Servet',v:0.3}]}}};
assert.strictEqual(ctx.yarisAyYukseleni('2027-02',[{n:'Ahsen',v:0.5},{n:'Servet',v:0.35}]).n,'Ahsen'); assert.strictEqual(ctx.yarisAyYukseleni('2027-01',[{n:'Ahsen',v:0.5}]),null,'yılın ilk ayında yükselen yok');
assert(/1 gün ücretli izin/.test(ctx.yarisOdulMetni())); ctx.state.yarisOdul=''; assert.strictEqual(ctx.yarisOdulMetni(),'','boş kaydedilen ödül gizli'); delete ctx.state.yarisOdul; ctx.state.yaris={};
assert.deepStrictEqual([...ctx.yarisOdulSahibi([{n:'Erkan',v:0.5},{n:'Ahsen',v:0.2}])],['Ahsen'],'yönetici ödül almaz'); assert.strictEqual(ctx.yarisOdulSahibi([{n:'Erkan',v:0.5},{n:'Ahsen',v:0}]).length,0);
(async()=>{
  ctx.state.yaris={2027:{'02':{at:'2027-03-01'}}}; ctx.today=()=>'2027-03-15'; assert.deepStrictEqual([...ctx.yarisYayinAylari()],['2027-03'],'kesinleşen ay yeniden yazılmaz'); ctx.today=()=>'2027-03-10'; ctx.state.yaris={};
  ctx.today=()=>'2027-01-10'; assert.strictEqual(ctx.yarisOncekiAy(),null); ctx.today=()=>'2027-03-10';
  ctx.today=()=>'2027-04-05'; assert.deepStrictEqual([...ctx.yarisYayinAylari()],['2027-03','2027-04'],'önceki ay kesinleşene kadar yayınlanır'); assert.strictEqual(ctx.yarisSonCeyrek().p,'2027-03');
  ctx.today=()=>'2027-03-10'; assert.strictEqual(ctx.yarisSonCeyrek(),null,'çeyrek bitmeden belge yok');
  for(const [k,v] of [['veriHazir',false],['profitStatus','fail'],['perfKpiStatus',{}]]){ const e=ctx.state[k]; ctx.state[k]=v; await ctx.yarisYayinla(); ctx.state[k]=e; }
  assert.strictEqual(yazilan.length,0,'veri hazır değilken yazılmaz');
  await ctx.yarisYayinla(); assert.strictEqual(yazilan.length,2,'bu ay + kesinleşmemiş önceki ay'); assert.deepStrictEqual(Object.keys(yazilan[0][0]),['yaris']); assert.strictEqual(yazilan[0][1].merge,true);
  await ctx.yarisYayinla(); assert.strictEqual(yazilan.length,2,'değişmeyen özet tekrar yazılmaz');
  ctx.state.opportunities.push({stage:'KAZANILDI',assignedTo:'Ilgin',value:1});
  for(const k of ['testMode','sandbox']){ ctx.state[k]=true; await ctx.yarisYayinla(); ctx.state[k]=false; }
  ctx.state.currentUser={isAdmin:false}; await ctx.yarisYayinla(); assert.strictEqual(yazilan.length,2,'personel ve deneme modu yazmaz');
  assert(/doc in \['config', 'targets', 'strategy'\] \|\| isAdmin\(\)/.test(fs.readFileSync(__dirname+'/../firestore.rules','utf8')),'settings/config herkese okunur, kural değişmez');
  console.log('✅ yarış testleri geçti');
})().catch(e=>{ console.error(e.message); process.exit(1); });
