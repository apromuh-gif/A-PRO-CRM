// Saha kontrol formu: İSG, işçilik ve bütçe puanı yöneticinin formundan gelir. node tests/saha-kontrol-formu-test.js
const fs=require('fs'), vm=require('vm'), assert=require('assert'), path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const main=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].sort((a,b)=>b[1].length-a[1].length)[0][1];
const el=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':(k==='length'?0:el()),apply:()=>el(),construct:()=>el(),set:()=>true});
let NOW='2027-02-15';
class D extends Date{ constructor(...a){ a.length?super(...a):super(NOW+'T12:00:00'); } static now(){ return new D().getTime(); } }
const c={console:{log(){},warn(){},error(){}},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},window:el(),document:el(),navigator:el(),localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},firebase:el(),location:el(),fetch:()=>Promise.resolve(el()),Date:D};
vm.createContext(c); vm.runInContext(main+'\n;globalThis.__S=state;globalThis.__E=code=>eval(code);',c); c.window={};
const S=c.__S, E=c.__E, T=(a,b,m)=>assert(Math.abs(a-b)<1e-9,(m||'')+' '+a+' ≠ '+b);

const agirlik=k=>JSON.parse(E("JSON.stringify("+k+".map(k=>[k.kod,Math.round(k.weight*1000)/10]))"));
assert.deepStrictEqual(agirlik("P27_KRITER.saha"),[['termin_uyum',20.8],['proje_butce',12.5],['isg_disiplin',8.3],['iscilik_kalite',16.7],['saha_rapor',8.3],['gorev_disiplin',8.3],['yonetici',25]],'2027');
assert(agirlik("evalCriteriaFor('saha',2026)").some(x=>x[0]==='malzeme_verim'),'2026 listesi değişmedi');
assert.deepStrictEqual(agirlik("evalCriteriaFor('saha',2026)").map(x=>x[1]),[20,25,10,15,5,5,10,10]);

const u={email:'s@x',displayName:'Sami',department:'saha'}, yon={email:'y@x',displayName:'Yön',isAdmin:true};
const proje=(id,ad,ek)=>({id,title:ad,stage:'KAZANILDI',salesType:'proje',execSiteLead:'Sami',execActive:true,execStage:'saha',execStartedAt:'2027-01-04',wonAt:'2027-01-04',createdAt:'2027-01-04',execStageHistory:[{stage:'saha',at:'2027-01-04'}],...ek});
Object.assign(S,{testMode:true, users:[u,yon], currentUser:yon, evaluations:[], tasks:[], fieldReports:[], opportunities:[proje('p1','A'), proje('p2','B'), proje('p3','Servis',{salesType:'servis'})]});
E("setState=o=>Object.assign(state,o)");
const puan=(kod,per)=>c.personelAutoMetric(kod,'Sami',per||'2027-03','saha');
const hepsi=v=>Object.fromEntries(E("SK_SORULAR.map(x=>x[0])").map(k=>[k,v]));
(async()=>{
  assert.deepStrictEqual(c.skProjeler('Sami',2027,1).map(o=>o.id),['p1','p2'],'servis projesi form istemez');
  assert.strictEqual(puan('isg_disiplin'),null,'form yoksa veri yok');
  assert(/cevaplanmalıdır/.test(await c.skKaydet(u,2027,1,'p1',{ppe:'e'},'')));
  assert(/not girilmelidir/.test(await c.skKaydet(u,2027,1,'p1',hepsi('k'),'')));
  S.currentUser={...u}; assert(/yalnız yönetici/.test(await c.skKaydet(u,2027,1,'p1',hepsi('e'),''))); S.currentUser=yon;
  assert.strictEqual(await c.skKaydet(u,2027,1,'p1',hepsi('e'),''),'');
  assert.strictEqual(await c.skKaydet(u,2027,1,'p2',{...hepsi('e'),ppe:'h',isci:'k',israf:'h'},'baret yok; temizlik; fire'),'');
  T(puan('isg_disiplin'),5/6,'6 İSG cevabında 1 Hayır'); T(puan('iscilik_kalite'),5.5/6); T(puan('proje_butce'),0.5);
  assert.strictEqual(S.evaluations.length,1,'iki form tek çeyrek kaydında'); assert.strictEqual(S.evaluations[0].period,'2027-03');
  // çeyrek kapandı ve bir proje formu eksik → puan verilmez, yöneticiyi bekler
  delete S.evaluations[0].sahaKontrol.p2; NOW='2027-04-05';
  E("_QW={from:'2027-01',ay:3}"); assert.strictEqual(puan('isg_disiplin'),null); assert.strictEqual(c._p27EksikTur('isg_disiplin','Sami',2027,'2027-03'),'Y'); E("_QW=null");
  assert.strictEqual(E("gapBilgi('isg_disiplin',2027).kim"),'Y'); assert.strictEqual(E("gapBilgi('isg_disiplin',2026).kim"),'P','2026 kuralı değişmedi');
  // bütçe puanı maliyet rakamından bağımsız: harcama raporu puanı değiştirmez
  S.fieldReports=[{projectId:'p1',status:'tamam',reportDate:'2027-02-01',budgetSpent:999999}]; T(puan('proje_butce'),1);
  // Ç2 formu Ç1'i, Ç1 formu Ç2'yi etkilemez
  NOW='2027-05-15'; assert.strictEqual(await c.skKaydet(u,2027,2,'p1',hepsi('h'),'kötü'),''); await c.skKaydet(u,2027,2,'p2',hepsi('h'),'kötü'); await c.skKaydet(u,2027,1,'p2',hepsi('e'),'');
  E("_QW={from:'2027-04',ay:3}"); T(puan('isg_disiplin','2027-06'),0); E("_QW={from:'2027-01',ay:3}"); T(puan('proje_butce','2027-03'),1); E("_QW=null");
  // yönetici görevi: puan girilmiş olsa da form eksikse bekleyen sayılır; form tamamlanınca çıkar
  NOW='2027-04-01'; S.evaluations[0].qScore=4; delete S.evaluations[0].sahaKontrol.p2;
  assert.deepStrictEqual(c.puanBekleyen(2027,1).map(x=>x.displayName),['Sami']);
  await c.skKaydet(u,2027,1,'p2',hepsi('e'),''); assert.deepStrictEqual(c.puanBekleyen(2027,1).map(x=>x.displayName),[]);
  // saha bölümü olmayan proje sorumlusundan form istenmez
  u.department='proje'; assert.strictEqual(c.skProjeler('Sami',2027,1).length,0); u.extraDepts=['saha']; assert.strictEqual(c.skProjeler('Sami',2027,1).length,2,'saha yan bölümse form istenir'); u.department='saha'; u.extraDepts=[];
  console.log('✅ saha kontrol formu testleri geçti');
})().catch(e=>{ console.error(e.message); process.exit(1); });
