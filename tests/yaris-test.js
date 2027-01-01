// Yarış ekranı: yalnız yüzde, doğru katılımcı, yayın yalnız yöneticide. node tests/yaris-test.js
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const bas=html.indexOf('// ═══ YARIŞ EKRANI'), src=html.slice(bas, html.indexOf('function renderPerfMe(){'));
let yazilan=[];
const ctx={ state:{currentUser:{isAdmin:true,displayName:'Erkan'}, userPrivateReady:true, users:[
    {displayName:'Erkan',isAdmin:true,department:'satis'},{displayName:'Ahsen',department:'satis'},{displayName:'Ilgin',department:'satis'},{displayName:'Servet',department:'saha'}],
    opportunities:[{stage:'KAZANILDI',assignedTo:'Erkan',value:300000},{stage:'KAZANILDI',assignedTo:'Ahsen',value:100000},{stage:'TEKLİF',assignedTo:'Ilgin',value:999999}]},
  db:{collection:()=>({doc:()=>({get:async()=>({exists:true,data:()=>({})}), set:async(d,o)=>yazilan.push([d,o])})})},
  activeFiscalYear:()=>2027, today:()=>'2027-03-10', _periodYear:p=>Number(String(p).slice(0,4)), _monthNum:p=>Number(String(p).slice(5,7)),
  targetsForYear:()=>({company:1000000, reps:{Erkan:1500000,Ahsen:1000000,Ilgin:250000,Servet:0}, serviceReps:{Servet:20000,Ahsen:2500}}),
  _isSalesOpp:()=>true, _pWonYtd:()=>true, _svcRepWonYtd:n=>n==='Ahsen'?2000:5000,
  personelPeople:()=>ctx.state.users, personelScore:u=>u.displayName==='Servet'?{coverage:0.3,skorGate:0.3}:{coverage:0.8,skorGate:u.displayName==='Ahsen'?0.6:0.4} };
vm.createContext(ctx); vm.runInContext(src+'\nthis.YB=YARIS_BOLUM;', ctx);
const s=ctx.yarisHesapla('2027-03'), ad=l=>l.map(x=>x.n).join(',');
assert.strictEqual(ad(s.genel),'Ahsen,Ilgin,Servet','yönetici genel sıralamada yok; verisi az olan sonda'); assert.strictEqual(s.genel[2].v,null); assert.strictEqual(s.genel[0].v,0.6/0.8);
assert.strictEqual(ad(s.satis),'Erkan,Ahsen,Ilgin','satış hedefi olan herkes (0 hedef hariç)'); assert.strictEqual(s.satis[0].v,0.2); assert.strictEqual(s.satis[1].v,0.1);
assert.strictEqual(s.ciro[0].v,0.75); assert.strictEqual(ad(s.servis),'Ahsen,Servet'); assert.strictEqual(s.sirket,0.4);
assert(!/300000|1500000|value/.test(JSON.stringify(s)),'özette tutar yok');
assert.deepStrictEqual([...ctx.yarisBirinciler(s.satis)],['Erkan']); assert.strictEqual(ctx.yarisBirinciler([{n:'a',v:0}]).length,0,'sıfırla şampiyon olunmaz');
ctx.state.yaris={2027:{'02':{satis:[{n:'Erkan',v:0.1}]},'01':{satis:[{n:'Erkan',v:0.05}]}}};
assert.strictEqual(ctx.yarisSeri('satis','Erkan'),3); assert.strictEqual(ctx.yarisSeri('satis','Ahsen'),1); assert.strictEqual(ctx.yarisFark('satis',{n:'Erkan',v:0.2}),10);
(async()=>{
  await ctx.yarisYayinla(); assert.strictEqual(yazilan.length,1); assert.deepStrictEqual(Object.keys(yazilan[0][0]),['yaris']); assert.strictEqual(yazilan[0][1].merge,true);
  await ctx.yarisYayinla(); assert.strictEqual(yazilan.length,1,'değişmeyen özet tekrar yazılmaz');
  ctx.state.opportunities.push({stage:'KAZANILDI',assignedTo:'Ilgin',value:1});
  for(const k of ['testMode','sandbox']){ ctx.state[k]=true; await ctx.yarisYayinla(); ctx.state[k]=false; }
  ctx.state.currentUser={isAdmin:false}; await ctx.yarisYayinla(); assert.strictEqual(yazilan.length,1,'personel ve deneme modu yazmaz');
  assert(/doc in \['config', 'targets', 'strategy'\] \|\| isAdmin\(\)/.test(fs.readFileSync(__dirname+'/../firestore.rules','utf8')),'settings/config herkese okunur, kural değişmez');
  console.log('✅ yarış testleri geçti');
})().catch(e=>{ console.error(e.message); process.exit(1); });
