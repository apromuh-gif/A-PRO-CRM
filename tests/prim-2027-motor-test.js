// 2027 motoru GERÇEK uygulama koduyla: politika örneği, ödeme/devir, eksik veri, çeyrek süzgeci, paylar.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const main=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].sort((a,b)=>b[1].length-a[1].length)[0][1];
const el=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':(k==='length'?0:el()),apply:()=>el(),construct:()=>el(),set:()=>true});
let NOW='2027-07-20';
class D extends Date{ constructor(...a){ a.length?super(...a):super(NOW+'T12:00:00'); } static now(){ return new D().getTime(); } }
const c={console:{log(){},warn(){},error(){}},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},window:el(),document:el(),navigator:el(),localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},firebase:el(),location:el(),fetch:()=>new Promise(()=>{}),Intl,Date:D,Math,JSON};
vm.createContext(c); vm.runInContext(main+'\n;globalThis.__S=state;globalThis.__E=code=>eval(code);',c); c.window={};
c.__E("p27SirketMarj=()=>100");   // kâr kapısı açık (ayrı test edilir)
const S=c.__S, E=c.__E, W=(x,y)=>assert(Math.abs(x-y)<1e-6, x+' ≠ '+y);
E("_cumMarginPct=()=>18; globalThis.__q=0.76; personelCritOran=(k,n,per,d)=>k.kod==='km_tasi'?null:globalThis.__q;");
const opp=(id,who,value,ay)=>({tahsilat:{odemeler:[{tarih:'2027-01-02',tutar:value}]},id,assignedTo:who,value,stage:'KAZANILDI',wonAt:'2027-'+ay+'-10',createdAt:'2027-'+ay+'-01',fiscalYear:2027,salesType:'proje',title:id});
const kur=(u,extra)=>{ Object.assign(S,{users:[u],tasks:[],proposals:[],services:[],maintenances:[],visits:[],appointments:[],fieldReports:[],primLedger:{},profitStatus:'ok',perfKpiStatus:{2027:'ok'},
  evalConfig:{satis:{primBase:2000},proje:{primBase:2000},teknik:{primBase:2000}},
  targetsByYear:{2027:{company:1000000,serviceCompany:0,reps:{Ali:100000},serviceReps:{},profitReps:{Ali:20},karOran:20,activityReps:{}}},
  opportunities:[opp('a','Ali',44000,'05'),opp('b','Veli',366000,'05')],
  evaluations:[3,6].map(m=>({id:'e'+m,personEmail:u.email,personName:'Ali',period:'2027-0'+m,qScore:3,updatedAt:'2027-07-01'}))}, extra||{}); return u; };
const ali={email:'a@x',displayName:'Ali',department:'satis'};
// 1) politika örneği: 2. çeyrek = 761 € (1. çeyrekte ciro yok, kalitesi ayrı)
kur(ali);
E("__q=0.94"); let p=c.personelPrim(ali,'2027-06'); assert.strictEqual(p.kural,2027); W(p.base,4);
W(p.ciroKum,0.7625); W(p.kaliteCeyrek,0.22625); W(p.thisQuarterPayable,0.7625+0.22625*2);   // Ç1 kalitesi henüz ödenmediyse Ç2'de birlikte ödenir
 W(p.coverage,1); assert.strictEqual(p.bekliyor.length,0);
W(p.earnedToDate,0.7625+0.22625*2); W(p.rows.reduce((a,r)=>a+r.amt,0),0.98875);
// 2) kaydedilen çeyrek kesin; ciro düşse kalite kesilmez, fazla ciro devreder; üst kademede fark ödenir
S.primLedger={2027:{'a@x':{quarters:{1:{amount:0.22625,ciro:0,kalite:0.22625,date:'2027-04-12'},2:{amount:0.98875,ciro:0.7625,kalite:0.22625,date:'2027-07-12'}}}}};
S.primLedger[2027]['a@x'].quarters[2]={amount:3.22625,ciro:3,kalite:0.22625,date:'x'};   // ciro fazlası devreder
S.opportunities=[opp('a','Ali',62000,'05'),opp('b','Veli',366000,'05')];
S.evaluations.push({id:'e9',personEmail:'a@x',personName:'Ali',period:'2027-09',qScore:3,updatedAt:'2027-10-01'});
NOW='2027-10-20';
p=c.personelPrim(ali,'2027-09'); W(p.thisQuarterPayable,0.22625); assert(p.carry>0);
S.primLedger[2027]['a@x'].quarters[2].ciro=0.7625; S.opportunities=[opp('a','Ali',75000,'08'),opp('b','Veli',800000,'05')];
p=c.personelPrim(ali,'2027-09'); W(p.ciroKum, 4*0.75*(0.35+0.25*0.625+0.10)); W(p.thisQuarterPayable, p.ciroKum-0.7625+0.22625);
NOW='2027-07-20';
// 3) yönetici puanı yoksa çeyrek bekler; hedef yoksa bekler
kur(ali,{evaluations:[]}); p=c.personelPrim(ali,'2027-06'); assert(!p.pass && p.thisQuarterPayable===0 && /yönetici çeyrek puanı/.test(p.failReason));
kur(ali); S.targetsByYear[2027].reps={}; p=c.personelPrim(ali,'2027-06'); assert(/hedefi girilmemiş/.test(p.failReason) && p.thisQuarterPayable===0);
// 4) personel eksiği (aktivite): uyarısız sıfır yazılmaz; uyarı + 10 gün sonra sıfır
E("__q=null"); kur(ali); p=c.personelPrim(ali,'2027-06'); assert(/uyarısı gönderilmeli/.test(p.failReason), p.failReason);
S.tasks=[{dedupeKey:'veri_uyari_a@x_2027Q2',createdAt:'2027-07-18',assignedTo:'Ali',perfDisi:true,status:'acik'}];
p=c.personelPrim(ali,'2027-06'); assert(/tarihine kadar/.test(p.failReason), p.failReason);
S.tasks[0].createdAt='2027-07-01'; p=c.personelPrim(ali,'2027-06'); assert.strictEqual(p.bekliyor.length,0);
// aktivite 0 (0,05) + yönetici 0,9 (0,10) → %60; diğerleri olay yok → hesaptan çıkar, ölçülen %50 → yönetim kararı
W(p.skorGate,0); W(p.coverage,0.25); assert(p.kararGerekli); W(p.kaliteCeyrek,4*0.25/4*0.75);
E("__q=0.94");
// 5) ağırlıklar ve teklif hedefi
assert.strictEqual(c.evalCriteriaFor('teknik',2027).find(x=>x.kod==='birey_hedef').weight,0.20);
assert(!c.evalCriteriaFor('teknik',2026).some(x=>x.kod==='birey_hedef'),'2026 değişmez');
for(const d of ['satis','teknik','proje','saha','muhasebe','stok']) W(c.evalCriteriaFor(d,2027).reduce((a,x)=>a+x.weight,0),1);
kur(ali,{users:[ali,{email:'p1@x',displayName:'P1',department:'proje'},{email:'p2@x',displayName:'P2',department:'proje'}]});
W(c._teklifHedef(2027,'P1'),1000000*0.8/2); W(c._teklifHedef(2026,'Ali'),0);
S.targetsByYear[2027].teklifKisi=4; W(c._teklifHedef(2027,'P1'),200000);
// 6) çeyrek süzgeci: geç kapanan görev yalnız vade çeyreğinde sayılır
S.tasks=[{id:'t',assignedTo:'Ali',dueDate:'2027-03-10',completedAt:'2027-05-02',status:'onaylandi',createdAt:'2027-03-01'}];
assert.strictEqual(E("_QW={from:'2027-04',ay:3}; try{ personelTaskStats('Ali','2027-06',true).total }finally{ _QW=null }"),0);
assert.strictEqual(c.personelTaskStats('Ali','2027-06',true).total,1,'süzgeç kapalıyken yıl başından');
assert.strictEqual(E('_QW'),null);
// 7) paylar otomatik: ana %70, yan %30; sonuç = Σ pay × departman sonucu (iki pay da eşik üstünde)
const u={email:'a@x',displayName:'Ali',department:'satis',extraDepts:['proje'],primBaseByYear:{2027:3}};
const yanIs=aylar=>aylar.map(m=>({id:'y'+m,assignedTo:'Ali',dept:'proje',status:'onaylandi',createdAt:'2027-'+m+'-01',dueDate:'2027-'+m+'-20',completedAt:'2027-'+m+'-19'}));
const run=(dept,ek,tasks)=>{ const x={...u,department:dept,extraDepts:ek}; kur(x,{tasks}); S.users.push({email:'p@x',displayName:'P',department:'proje'}); return c.personelPrim(x,'2027-06'); };
const k=run('satis',['proje'],yanIs(['02','05'])); W(k.base,3); assert.strictEqual(k.parts.length,2);
assert.deepStrictEqual(JSON.parse(JSON.stringify(c.payPartsAt(S.users[0],2027,2))),{satis:0.7,proje:0.30000000000000004});
assert.strictEqual(c.payPartsAt(S.users[0],2027,3),null,'görev olmayan çeyrek: %100 ana');
assert.strictEqual(c.payPartsAt(S.users[0],2026,2),null,'2027 öncesi pay yok');
S.users=[{...u,extraDepts:[]}]; assert.strictEqual(c.payPartsAt(S.users[0],2027,2),null,'ek departman yoksa pay yok');
// 7b) yan görev bir çeyrekte var diğerinde yok: geçmiş çeyreğin kalitesi kendi payıyla kalır
E("globalThis.__d={satis:0.9,proje:0.85}; personelCritOran=(k,n,per,d)=>globalThis.__d[d];");
const iki=aylar=>{ const x={...u,primBaseByYear:undefined}; kur(x,{opportunities:[],tasks:yanIs(aylar)}); S.users.push({email:'p@x',displayName:'P',department:'proje'}); return c.personelPrim(x,'2027-06'); };
const a1=iki(['02','05']), a2=iki(['02']);
W(a1.kaliteToplam-a1.kaliteCeyrek, a2.kaliteToplam-a2.kaliteCeyrek); assert(Math.abs(a1.kaliteCeyrek-a2.kaliteCeyrek)>0.01);
assert.strictEqual(a2.parts,undefined);
E("globalThis.__q=0.94; personelCritOran=(k,n,per,d)=>k.kod==='km_tasi'?null:globalThis.__q;");
// 8) 2026 eski formül
assert.strictEqual(c.personelPrim(kur(ali),'2026-06').kural,undefined);
console.log('✅ 2027 motor testleri geçti');
// 9) kırılım toplamı: satırlar + ek satırlar = taban (Ç1 kalitesi sıfır değilken, sonra ciro düşerken)
NOW='2027-07-20'; kur(ali); E("globalThis.__q=0.94");
const topla=x=>x.rows.reduce((a,r)=>a+r.amt,0)+x.ekSatirlar.reduce((a,r)=>a+r[1],0);
p=c.personelPrim(ali,'2027-06'); assert(p.kaliteToplam>p.kaliteCeyrek); W(topla(p),p.baseAmount);
NOW='2027-10-20'; S.evaluations.push({id:'e9',personEmail:'a@x',period:'2027-09',qScore:3});
S.primLedger={2027:{'a@x':{quarters:{1:{amount:0.22625,ciro:0,kalite:0.22625,date:'x'},2:{amount:0.98875,ciro:0.7625,kalite:0.22625,date:'x'}}}}}; S.primLedger[2027]['a@x'].quarters[2].ciro=3; S.opportunities=[opp('a','Ali',62000,'05'),opp('b','Veli',366000,'05')];
p=c.personelPrim(ali,'2027-09'); W(topla(p),p.baseAmount); assert(p.carry>0); W(p.thisQuarterPayable,p.kaliteCeyrek);
assert.strictEqual(c._evalManagerAvg('Ali','2027-09'),3,'2027 ortalaması çeyrek puanından');
console.log('✅ kırılım toplamı testleri geçti');
