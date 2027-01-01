// 6 ayda bir zorunlu sayım + prim almayan yöneticiden puan istenmemesi — GERÇEK uygulama koduyla.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const main=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].sort((a,b)=>b[1].length-a[1].length)[0][1];
const el=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':(k==='length'?0:el()),apply:()=>el(),construct:()=>el(),set:()=>true});
let NOW='2027-07-20';
class D extends Date{ constructor(...a){ a.length?super(...a):super(NOW+'T12:00:00'); } static now(){ return new D().getTime(); } }
const c={console:{log(){},warn(){},error(){}},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},window:el(),document:el(),navigator:el(),localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},firebase:el(),location:el(),fetch:()=>new Promise(()=>{}),Intl,Date:D,Math,JSON};
vm.createContext(c); vm.runInContext(main+'\n;globalThis.__S=state;globalThis.__E=code=>eval(code);',c); c.window={};
const S=c.__S, E=c.__E, W=(x,y)=>assert(Math.abs(x-y)<1e-6, x+' ≠ '+y);
E("globalThis.__orig=personelCritOran");
c.window={};
const sam={email:'s@x',displayName:'Sam',department:'stok'};
let SAY=[];
E("_cumMarginPct=()=>18; personelCritOran=(k,n,per,d,ev,p)=>k.kod==='sayim_dogruluk'?globalThis.__orig(k,n,per,d,ev,p):0.9; perfKpiFor=()=>globalThis.__K;");
const kur=(sayimlar, user=sam)=>{ E('globalThis.__K='+(sayimlar===null?'null':JSON.stringify({stock:{counts:sayimlar.map(t=>({approvedAt:t+'T10:00:00Z',by:'s@x',lines:10,exact:8}))},projects:{}})));
  Object.assign(S,{users:[user],tasks:[],proposals:[],services:[],maintenances:[],visits:[],appointments:[],fieldReports:[],primLedger:{},opportunities:[],profitStatus:'ok',perfKpiStatus:{2027:'ok'},
  evalConfig:{stok:{primBase:2000}},targetsByYear:{2027:{company:1000000,reps:{},serviceReps:{},profitReps:{},activityReps:{}}},
  evaluations:[3,6,9,12].map(m=>({id:'e'+m,personEmail:user.email,personName:user.displayName,period:'2027-'+String(m).padStart(2,'0'),qScore:3,updatedAt:'2027-01-01'}))}); };
const item=(ceyrekSonu, now)=>{ NOW=now; const p=c.personelPrim(sam,'2027-'+ceyrekSonu); return {p, i:p.kalemler.find(x=>x.kod==='sayim_dogruluk')}; };
let r;
// vadesi Ç1'de değil: sayım yoksa hesaptan çıkar
kur([]); r=item('03','2027-04-05'); assert.strictEqual(r.i.durum,'yok');
// Ç2 sonunda 6 aylık dönemde sayım yoksa sıfır (ağırlık hesapta kalır)
kur([]); r=item('06','2027-07-05'); assert.strictEqual(r.i.durum,'sifir'); assert.strictEqual(r.i.oran||0,0); W(r.p.coverage,1);
// Ç1'de yapılan sayım Ç2'de de geçerli; Ç3'te yeni yarıyıl başlar
kur(['2027-02-10']); r=item('06','2027-07-05'); W(r.i.oran,0.8);
kur(['2027-02-10']); r=item('09','2027-10-05'); assert.strictEqual(r.i.durum,'yok');
kur(['2027-02-10']); r=item('12','2028-01-05'); assert.strictEqual(r.i.durum,'sifir');
kur(['2027-08-10']); r=item('12','2028-01-05'); W(r.i.oran,0.8);
// çeyrek bitmeden sıfır yazılmaz
kur([]); r=item('06','2027-06-15'); assert.notStrictEqual(r.i.durum,'sifir');
// Teklif Programı verisi yoksa sıfır değil, bekler
kur(null); r=item('06','2027-07-05'); assert.strictEqual(r.i.durum,'bekliyor');
// prim almayan yönetici (kişiye özel 0 €): yönetici puanı istenmez
const yon={email:'y@x',displayName:'Yon',department:'stok',isAdmin:true,primBaseByYear:{2027:0}};
kur(['2027-02-10'],yon); S.evaluations=[]; NOW='2027-07-05'; let p=c.personelPrim(yon,'2027-06');
assert(!p.kalemler.some(x=>x.kod==='yonetici')); assert(!p.bekliyor.some(x=>/yönetici çeyrek puanı/.test(x)));
assert.strictEqual(c._puanMuaf(yon,2027),true);
S.users=[{...yon,primBaseByYear:{}}]; assert.strictEqual(c._puanMuaf(S.users[0],2027),false,'açıkça 0 girilmeli');
S.users=[{...yon,isAdmin:false}]; assert.strictEqual(c._puanMuaf(S.users[0],2027),false,'yalnız yönetici');
S.users=[yon];
assert.strictEqual(c._puanMuaf(yon,2026),false);
// hatırlatma görevi: yalnız yönetici oturumunda, ölçüm verisi hazırken, sayımı olmayan depo payına
(async()=>{ const acilan=[]; c.__ac=acilan; E("autoCreateTask=async o=>{ globalThis.__ac.push(o); }");
  const patronA={email:'y@x',displayName:'Yon',department:'satis',isAdmin:true,primBaseByYear:{2027:0}};
  const hazir=(sayimlar, users=[sam], cu=patronA)=>{ kur(sayimlar); S.users=users; S.currentUser=cu; acilan.length=0; NOW='2027-06-03'; };
  const calis=async()=>{ await c.p27SayimHatirlat(); return acilan.length; };
  hazir([]); assert.strictEqual(await calis(),1); const g=acilan[0]; assert.strictEqual(g.id,'sayim_s@x_2027H1'); assert.strictEqual(g.dedupeKey,g.id); assert.strictEqual(g.dueDate,'2027-06-30'); assert.strictEqual(g.extra.perfDisi,true);
  hazir(['2027-03-01']); assert.strictEqual(await calis(),0,'sayımı olana görev yok');
  hazir([]); NOW='2027-05-20'; assert.strictEqual(await calis(),0,'Haziran/Aralık dışında yok');
  hazir([], [sam], sam); assert.strictEqual(await calis(),0,'personel oturumunda çalışmaz');
  hazir([], [{...sam,isAdmin:true,primBaseByYear:{2027:0}}]); assert.strictEqual(await calis(),0,'prim almayan yönetici');
  hazir([], [{...sam,department:'satis',extraDepts:['stok']}]); S.tasks=[{id:'x',assignedTo:sam.displayName,dept:'stok',status:'yapilacak',createdAt:'2027-05-01',dueDate:'2027-05-20'}]; assert.strictEqual(await calis(),1,'paylı hesapta depo payı');
  // ölçüm verisi yüklü değil: önce yüklenir, yüklenemezse görev açılmaz
  E("globalThis.__y=0; loadPerfKpi=async y=>{ globalThis.__y++; if(globalThis.__yukle){ state.perfKpiStatus[y]='ok'; } else state.perfKpiStatus[y]='fail'; };");
  hazir(['2027-03-01']); S.perfKpiStatus={}; c.__yukle=false; assert.strictEqual(await calis(),0,'veri alınamadı → görev yok'); assert.strictEqual(c.__y,1);
  hazir([]); S.perfKpiStatus={}; c.__yukle=true; assert.strictEqual(await calis(),1,'yüklenince açılır');
  // onaylanan sayım açık hatırlatmayı kapatır
  c.__yukle=true; hazir(['2027-06-02']); S.testMode=true; S.tasks=[{id:'k',dedupeKey:'sayim_s@x_2027H1',autoGenerated:true,status:'yapilacak'}]; assert.strictEqual(await calis(),0); assert.strictEqual(S.tasks[0].status,'onaylandi'); S.testMode=false;
  console.log('✅ sayım hatırlatma testleri geçti'); })().catch(e=>{ process.stdout.write('Error '+e.message+'\n'); process.exit(1); });
console.log('✅ sayım ve muafiyet testleri geçti');
