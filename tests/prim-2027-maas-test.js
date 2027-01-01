// Maaş bazlı 2027 primi (1.1.2027 kararı): 4/2 maaş, tek eğri, yönetici ölçeği, satış aşımı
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
const opp=(id,who,value,ay)=>({id,assignedTo:who,value,stage:'KAZANILDI',wonAt:'2027-'+ay+'-10',createdAt:'2027-'+ay+'-01',fiscalYear:2027,salesType:'proje',title:id});
const kur=(u,extra)=>{ Object.assign(S,{users:[u],tasks:[],proposals:[],services:[],maintenances:[],visits:[],appointments:[],fieldReports:[],primLedger:{},profitStatus:'ok',perfKpiStatus:{2027:'ok'},
  evalConfig:{satis:{primBase:2000},proje:{primBase:2000},teknik:{primBase:2000}},
  targetsByYear:{2027:{company:1000000,serviceCompany:0,reps:{Ali:100000},serviceReps:{},profitReps:{Ali:20},karOran:20,activityReps:{}}},
  opportunities:[opp('a','Ali',44000,'05'),opp('b','Veli',366000,'05')],
  evaluations:[3,6].map(m=>({id:'e'+m,personEmail:u.email,personName:'Ali',period:'2027-0'+m,qScore:3,updatedAt:'2027-07-01'}))}, extra||{}); return u; };
const T=(a,b,m)=>assert(Math.abs(a-b)<1e-6, (m||'')+' '+a+' ≠ '+b);
// eğri (ciro ve kalite aynı) ve yönetici ölçeği
for(const [r,v] of [[0.79,0],[0.80,0.25],[0.85,0.4375],[0.90,0.625],[0.95,0.8125],[1,1],[1.4,1]]){ T(c.p27CiroKademe(r),v,'ciro '+r); T(c.p27KaliteKademe(r),v,'kalite '+r); }
assert.deepStrictEqual([1,2,3,4,5].map(c.p27PuanOran),[0,0.4,0.75,0.9,1]); T(c.p27PuanOran(3.5),0.825,'ara puan');
// dört başlık ve %25 ayrı pay
assert.strictEqual(E("p27BaslikOrt({kural:4,sorumluluk:3,sirket:5,deger:3})"),3.75); assert.strictEqual(E("p27BaslikOrt({kural:4,sorumluluk:3,sirket:5})"),null);
for(const d of ['satis','teknik','proje','saha','muhasebe','stok']){ const k=c.evalCriteriaFor(d,2027); T(k.find(x=>x.kod==='yonetici').weight,0.25,d); T(k.reduce((a,x)=>a+x.weight,0),1,d+' toplam'); }
T(c.evalCriteriaFor('satis',2026).find(x=>x.kod==='yonetici').weight,0.10,'2026 değişmez');
{ const kk=c.p27Kalite(4,0.30,[{kod:'yonetici',w:0.25,oran:0.75,durum:'ok'},{kod:'x',w:0.05,oran:0.5,durum:'ok'}]); T(kk.tutar,4*0.25/4*0.75,'diğerleri eşik altında olsa da yönetici payı ödenir'); T(kk.puan,0.5); }
// aşım: yalnız satış hedefi; %125'te +1 maaş; kalite ve kârlılık şartı
for(const [r,v] of [[1,0],[1.05,0.2],[1.10,0.4],[1.25,1],[1.6,1]]) T(c.p27Asim(4,r,0.9,true),v,'asim '+r);
T(c.p27Asim(4,1.25,0.79,true),0,'kalite şartı'); T(c.p27Asim(4,1.25,0.9,false),0,'kârlılık şartı'); T(c.p27Asim(4,null,0.9,true),0); T(c.p27Asim(0,1.25,0.9,true),0);
// Tam Prim ana göreve göre: satış (hedefli) 4 · proje sorumlusu saha yöneticisi 3 · diğer herkes 2 · 0 = prim yok
const ali={email:'a@x',displayName:'Ali',department:'satis'};
const tp=(u,own,extra)=>{ const x={...u, primBaseByYear:own===undefined?undefined:{2027:own}}; kur(x,extra); return c.p27TamPrim(x,2027).base; };
T(tp(ali),4,'satış'); for(const d of ['proje','teknik','saha','muhasebe','stok']) T(tp({...ali,department:d},undefined,{opportunities:[]}),2,d);
const saha={...ali,department:'saha'}, is=(o)=>({opportunities:[{...opp('s','Veli',1000,'02'),execSiteLead:'Ali',...o}]});
T(tp(saha,undefined,is({})),3,'saha sorumlusu'); T(tp(saha,undefined,is({salesType:'servis'})),2,'servis işi şantiye sayılmaz');
T(tp(saha,undefined,is({execClosedAt:'2026-12-01',wonAt:'2026-05-01'})),2,'geçen yıl kapanan'); T(tp(saha,undefined,is({execSiteLead:'Veli'})),2,'sorumlu başkası');
T(tp({...ali,department:'proje'},undefined,is({})),2,'proje grubu 2');
T(tp({...ali,hasTarget:false}),2,'hedefsiz işaretli'); T(tp(ali,0),0,'prim almaz'); T(tp(ali,3),3,'elle maaş sayısı');
// uçtan uca: satışçı, yıl sonu, hedefin %125'i, yöneticiden 5 → 4 + 1 = 5 maaş
const yil=(value,qs,own)=>{ const u={...ali, ...(own!==undefined?{primBaseByYear:{2027:own}}:{})}; NOW='2028-01-03';
  kur(u,{evaluations:[3,6,9,12].map((m,i)=>({id:'e'+m,personEmail:'a@x',personName:'Ali',period:'2027-'+String(m).padStart(2,'0'),qScore:qs,updatedAt:'2028-01-01'}))});
  S.opportunities=[opp('a','Ali',value,'02'),opp('b','Veli',1000000,'02')]; return c.personelPrim(u,'2027-12'); };
E("globalThis.__q=1; _cumMarginPct=()=>20");
let p=yil(125000,5); T(p.base,4); T(p.overAmount,1,'aşım'); T(p.earnedToDate,5,'toplam');
p=yil(100000,5); T(p.overAmount,0); T(p.earnedToDate,4,'tam hedef');
p=yil(90000,5); T(p.earnedToDate, 4*(0.35*0.625+0.25+0.10+0.30),'%90 satış');
E("globalThis.__q=0.5"); p=yil(125000,3); T(p.overAmount,0,'kalite %80 altı');
E("globalThis.__q=1"); p=yil(125000,5,0); T(p.earnedToDate,0,'prim almaz');
// satır toplamı = taban
E("globalThis.__q=0.9"); p=yil(100000,3); T(p.rows.reduce((a,r)=>a+r.amt,0)+p.ekSatirlar.reduce((a,r)=>a+r[1],0), p.baseAmount,'kırılım');
// kesirli maaş kayıtta korunur ve biçimlenir
assert.strictEqual(c.primFmt(0.4375,2027),'0,44 maaş'); assert(/€/.test(c.primFmt(10,2026)));
assert.strictEqual(c.p27KayitEk(p,ali).birim,'maas');
// N/A satış kriteri → hedefsiz (2)
kur({...ali,evalNA:{2027:{birey_hedef:'destek rolü'}}}); T(c.p27TamPrim(ali,2027).base,2,'satış N/A');
// diğer bölümlerde aşım
E("globalThis.__q=1");
const bolum=(dept,hedef,extra,yan)=>{ const u={...ali,department:dept, ...(yan?{extraDepts:[yan]}:{})}; NOW='2028-01-03';
  kur(u,{evaluations:[3,6,9,12].map(m=>({id:'e'+m,personEmail:'a@x',personName:'Ali',period:'2027-'+String(m).padStart(2,'0'),qScore:5,updatedAt:'2028-01-01'})),
    tasks:yan?['02','05','08','11'].map(m=>({id:'t'+m,assignedTo:'Ali',dept:yan,status:'onaylandi',createdAt:'2027-'+m+'-01',dueDate:'2027-'+m+'-20',completedAt:'2027-'+m+'-19'})):[], ...extra});
  S.users.push({email:'p@x',displayName:'P',department:'proje'}); Object.assign(S.targetsByYear[2027], hedef); return c.personelPrim(u,'2027-12'); };
const satis=v=>({opportunities:[opp('a','Ali',v,'02'),opp('b','Veli',1000000,'02')]});
E("globalThis.__k=1.6; globalThis.__s=1; _teklifKatkiWonYtd=(n,per)=>_teklifHedef(2027,n)*globalThis.__k; _svcRepWonYtd=(n,per)=>globalThis.__s;");
// aşım yalnız ana görevi satış olanda; yan görevi varsa ana payı kadar
E("__s=100000"); p=bolum('teknik',{reps:{Ali:100000},serviceReps:{Ali:50000}},satis(100000)); T(p.base,2); T(p.overAmount,0,'teknikte aşım yok');
p=bolum('proje',{reps:{Ali:100000},serviceReps:{Ali:50000}},satis(100000)); T(p.overAmount,0,'proje grubunda aşım yok');
p=bolum('satis',{reps:{Ali:100000}},satis(125000)); T(p.base,4); T(p.overAmount,1,'tek görev: +1 maaş');
p=bolum('satis',{reps:{Ali:100000}},satis(125000),'proje'); T(p.overAmount,0.7,'yan görevli: +0,7 maaş'); assert.strictEqual(p.parts.length,2);
// Ahsen örneği (satış %70 + proje %30, yönetici puanı tam): 4 · 2,8+0,3×yönetici · 0,6 · 0
const senaryo=(satisCiro,q,qs)=>{ E("personelCritOran=()=>globalThis.__q; globalThis.__q="+q+"; _teklifKatkiWonYtd=(n,per)=>_teklifHedef(2027,n)*"+(q>=0.8?0.3:0)+";"); return bolum('satis',{reps:{Ali:100000}},satis(satisCiro),'proje'); };
const toplam=x=>x.bekliyor.length?NaN:x.earnedToDate;
p=senaryo(100000,1); T(toplam(p),4,'ikisi de başarılı');
p=senaryo(100000,0.5); T(p.parts.find(x=>x.dept==='proje').earned,0,'eşik altı yan paya yönetici puanı da ödenmez');
T(p.thisQuarterPayable<=2.8+1e-9?1:0,1,'en çok ana pay');
E("globalThis.__q=1; _teklifKatkiWonYtd=(n,per)=>_teklifHedef(2027,n)*0.3;");
p=bolum('satis',{reps:{Ali:100000}},satis(50000),'proje');
assert(p.kesintiSatirlar.some(x=>/ana pay ödenmez, yan pay yarım/.test(x[0])),'satış eşiği altında');
T(p.thisQuarterPayable, 0.5*1.2*(0.60+0.25), 'ana pay 0, yan payın yarısı (kalite %60 + yönetici %25)');
// yan bölümde o çeyrek görev yoksa %100 ana görev
p=bolum('satis',{reps:{Ali:100000}},{...satis(100000),tasks:[]},'proje'); assert.strictEqual(p.parts,undefined);
// ── pay regresyonları ──
E("personelCritOran=()=>globalThis.__q; globalThis.__q=1; _teklifKatkiWonYtd=(n,per)=>_teklifHedef(2027,n)*0.3;");
const ev=[3,6,9,12].map(m=>({id:'e'+m,personEmail:'a@x',personName:'Ali',period:'2027-'+String(m).padStart(2,'0'),qScore:5,updatedAt:'2028-01-01'}));
const gorev=(m,o)=>({id:'t'+m,assignedTo:'Ali',assignedBy:'Yon',department:'satis',context:'proje',status:'onaylandi',createdAt:'2027-'+m+'-01',dueDate:'2027-'+m+'-20',completedAt:'2027-'+m+'-19',...o});
const yanli={...ali,extraDepts:['proje']};
const hazir=(tasks,now,ledger)=>{ NOW=now; kur(yanli,{evaluations:ev,tasks,opportunities:[opp('a','Ali',100000,'02'),opp('b','Veli',1000000,'02')]}); S.targetsByYear[2027].reps={Ali:100000}; if(ledger) S.primLedger=ledger; };
// elle görev: departman alanı atananın ana departmanıdır, bağlam belirler; kendine açılan sayılmaz
hazir([gorev('02')],'2027-04-05'); assert(c.payPartsAt(yanli,2027,1),'bağlamdan tanınır');
hazir([gorev('02',{assignedBy:'Ali'})],'2027-04-05'); assert.strictEqual(c.payPartsAt(yanli,2027,1),null,'kendine açılan görev');
hazir([gorev('02',{context:'genel',department:'proje',autoGenerated:true,assignedBy:'sistem'})],'2027-04-05'); assert(c.payPartsAt(yanli,2027,1),'otomatik görevin bölümü');
// yan görev yalnız Q1'de: Q2'de proje payında satış hedefi tekrar sayılmaz
hazir([gorev('02')],'2027-07-05'); p=c.personelPrim(yanli,'2027-06'); assert(!p.rows.some(r=>r.dept==='proje'&&r.kod==='birey_hedef'),'satış iki kez sayılmaz');
// kaydedilen çeyreğin payı donar: görev sonradan silinse de sonraki çeyrek değişmez
hazir([gorev('02')],'2027-04-05'); const q1=c.personelPrim(yanli,'2027-03'); const kayit={2027:{'a@x':{quarters:{1:{amount:0,...c.p27KayitEk(q1,yanli)}}}}};
hazir([gorev('02'),gorev('05')],'2027-07-05',kayit); const once=c.personelPrim(yanli,'2027-06');
hazir([gorev('05')],'2027-07-05',kayit); const sonra=c.personelPrim(yanli,'2027-06'); T(sonra.ciroKum,once.ciroKum,'donmuş pay'); T(sonra.kaliteToplam,once.kaliteToplam);
// ana görevi proje: bir çeyreğin kalitesi yalnız o çeyreğin ciro payını keser
const pro={email:'a@x',displayName:'Ali',department:'proje'};
const dort=q=>{ NOW='2028-01-03'; E("globalThis.__yil="+JSON.stringify(q)+"; personelCritOran=(k,n,per)=>globalThis.__yil[Math.ceil(Number(per.slice(5,7))/3)-1]; _teklifKatkiWonYtd=(n,per)=>_teklifHedef(2027,n);");
  kur(pro,{evaluations:ev,opportunities:[]}); S.targetsByYear[2027].reps={}; S.targetsByYear[2027].teklifKisi=1; S.users=[pro]; S.users.push({email:'p@x',displayName:'P',department:'proje'});
  Object.assign(S.targetsByYear[2027],{reps:{Ali:100000},serviceReps:{Ali:1000}}); return c.personelPrim(pro,'2027-12').ciroKum; };
const tam=dort([1,1,1,1]); assert(tam>0); T(dort([1,0.5,1,0.5]), tam/2, 'iki çeyrek geçen: yarı ciro'); T(dort([1,1,1,0.5]), tam*0.75, 'son çeyrek yalnız kendi payını keser');
// satış N/A: ciro eşiği yerine kalite eşiği
hazir([],'2027-04-05'); S.users=[{...ali,evalNA:{2027:{birey_hedef:'x'}}}]; E("personelCritOran=()=>0.5;"); T(c.personelPrim(S.users[0],'2027-03').earnedToDate,0,'N/A satışta kalite eşiği');
// kârlılık hedefi 2027+ şirket oranıdır; kişi bazındaki eski değer okunmaz
kur(ali); S.targetsByYear[2027].karOran=10; S.targetsByYear[2027].profitReps={Ali:99}; T(c.karHedef(2027,'Ali'),10,'şirket oranı');
delete S.targetsByYear[2027].karOran; S.sirketKar={2027:{oran:12}}; T(c.karHedef(2027,'Ali'),12,'yöneticide kapı oranı'); S.sirketKar={}; T(c.karHedef(2027,'Ali'),0);
// aktivite hedefi: boşsa 20, yan görevli çeyrekte ana payı kadar
hazir([gorev('02')],'2027-04-05'); T(c.aktiviteHedef('Ali','2027-03'),14,'20 × %70'); hazir([],'2027-04-05'); T(c.aktiviteHedef('Ali','2027-03'),20);
// kâr kapısı personel ekranında da yönetici ekranıyla aynı (hedef: targets.karOran)
{ const gor=(admin,marj)=>{ E("p27SirketMarj=()=>"+marj); S.currentUser={isAdmin:admin}; S.profitStatus='ok'; S.sirketKarDurum=admin?'ok':'fail'; S.sirketKar=admin?{2027:{oran:25}}:{}; S.targetsByYear={2027:{karOran:25}}; return c.p27SirketKapi(2027,1); };
  for(const [m,beklenen] of [[-1,0],[17.5,0.5],[20,1],[30,1]]){ T(gor(true,m),beklenen,'yönetici '+m); T(gor(false,m),beklenen,'personel '+m); }
  gor(false,30); delete S.targetsByYear[2027].karOran; assert.strictEqual(c.p27SirketKapi(2027,1),null,'oran yoksa personelde de bekler'); }
console.log('✅ maaş bazlı prim testleri geçti');
