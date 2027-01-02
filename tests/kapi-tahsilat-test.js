// 2027 motoru GERÇEK uygulama koduyla: politika örneği, ödeme/devir, eksik veri, çeyrek süzgeci, paylar.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const main=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].sort((a,b)=>b[1].length-a[1].length)[0][1];
const el=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':(k==='length'?0:el()),apply:()=>el(),construct:()=>el(),set:()=>true});
let NOW='2027-07-20';
class D extends Date{ constructor(...a){ a.length?super(...a):super(NOW+'T12:00:00'); } static now(){ return new D().getTime(); } }
const c={console:{log(){},warn(){},error(){}},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},window:el(),document:el(),navigator:el(),localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},firebase:el(),location:el(),fetch:()=>new Promise(()=>{}),Intl,Date:D,Math,JSON};
vm.createContext(c); vm.runInContext(main+'\n;globalThis.__S=state;globalThis.__E=code=>eval(code);',c); c.window={};
const S=c.__S, E=c.__E, W=(x,y)=>assert(Math.abs(x-y)<1e-6, x+' ≠ '+y);
E("_cumMarginPct=()=>18; globalThis.__q=0.76; personelCritOran=(k,n,per,d)=>k.kod==='km_tasi'?null:globalThis.__q;");
const opp=(id,who,value,ay)=>({tahsilat:{odemeler:[{tarih:'2027-01-02',tutar:value}]},id,assignedTo:who,value,stage:'KAZANILDI',wonAt:'2027-'+ay+'-10',createdAt:'2027-'+ay+'-01',fiscalYear:2027,salesType:'proje',title:id});
const kur=(u,extra)=>{ Object.assign(S,{users:[u],tasks:[],proposals:[],services:[],maintenances:[],visits:[],appointments:[],fieldReports:[],primLedger:{},profitStatus:'ok',perfKpiStatus:{2027:'ok'},
  evalConfig:{satis:{primBase:2000},proje:{primBase:2000},teknik:{primBase:2000}},
  targetsByYear:{2027:{company:1000000,serviceCompany:0,reps:{Ali:100000},serviceReps:{},profitReps:{Ali:20},karOran:20,activityReps:{}}},
  opportunities:[opp('a','Ali',44000,'05'),opp('b','Veli',366000,'05')],
  evaluations:[3,6].map(m=>({id:'e'+m,personEmail:u.email,personName:'Ali',period:'2027-0'+m,qScore:3,updatedAt:'2027-07-01'}))}, extra||{}); return u; };
const ali={email:'a@x',displayName:'Ali',department:'satis'};
// 2027 şirket kâr kapısı, %80 alt sınırı ve tahsilat (1.1.2027)
const odeme=(o,tutar,tarih)=>{ o.tahsilat={odemeler:tutar?[{tarih:tarih||'2027-03-01',tutar}]:[]}; return o; };
const marj=(liste)=>{ S.profitStatus='ok'; S.revenueByRep={X:{}}; S.profitByRep={X:{}}; S.svcProfit={}; liste.forEach((m,i)=>{ const k='2027-'+['02','05','08','11'][i]; S.revenueByRep.X[k]=1000; S.profitByRep.X[k]=m; }); };
const kum=(oranlar)=>{ let onceki=0; return oranlar.map((o,i)=>{ const t=o*10*(i+1), ay=t-onceki; onceki=t; return ay; }); };   // yıl başından %oran olacak aylık kârlar
const prim=(q)=>c.personelPrim(ali,'2027-'+['03','06','09','12'][q-1]);
const kurQ=()=>{ kur(ali,{evaluations:[3,6,9,12].map(m=>({id:'e'+m,personEmail:'a@x',personName:'Ali',period:'2027-'+String(m).padStart(2,'0'),qScore:3,updatedAt:'2027-01-01'}))});
  S.opportunities=[odeme(opp('a','Ali',100000,'02'),100000),odeme(opp('b','Veli',900000,'02'),900000)]; };
const kaydet=(q,p)=>{ const y=(S.primLedger[2027]=S.primLedger[2027]||{}), a=(y['a@x']=y['a@x']||{quarters:{}}); a.quarters[q]={amount:p.thisQuarterPayable, ciro:p.ciroOdenecek, kalite:p.kaliteOdenecek, kaliteHak:p.kaliteCeyrek, bekleyenIsler:p.bekleyenIsler, gecmis:p.gecmis}; };
const yil=(kapilar)=>{ kurQ(); S.currentUser={isAdmin:true}; S.sirketKarDurum='ok'; S.sirketKar={2027:{oran:25}}; const ayKar=kum(kapilar.map(g=>g===1?25:g===0.5?10:-5)); let top=0, son=[];
  kapilar.forEach((g,i)=>{ const q=i+1; NOW=['2027-04-05','2027-07-05','2027-10-05','2027-12-31'][i]; marj(ayKar.slice(0,q)); const p=prim(q); kaydet(q,p); top+=p.thisQuarterPayable; son.push(p.thisQuarterPayable); }); return {top,son}; };
const tam=yil([1,1,1,1]).top; assert(tam>3);
W(yil([0.5,0.5,0.5,0.5]).top, tam/2);
W(yil([0.5,0.5,0.5,1]).top, tam);
const z=yil([0,1,1,1]); W(z.son[0],0); W(z.top,tam);
// kâr girilmemiş → bekler; personel oturumunda kapı uygulanmaz ve kâr görünmez
kurQ(); NOW='2027-04-05'; S.sirketKar={}; let p=prim(1); assert(!p.pass && /kâr kapısı/.test(p.failReason), p.failReason);
S.currentUser={isAdmin:false}; p=prim(1); assert(p.pass);
S.currentUser={isAdmin:true}; S.sirketKar={2027:{oran:25}}; marj([]); assert(/onaylı teklif yok/.test(prim(1).failReason)); S.profitStatus='fail'; assert(/alınamadı/.test(prim(1).failReason));
// gerçekleşen: satış + servis, yalnız o yılın çeyrek sonuna kadar
S.profitStatus='ok'; S.revenueByRep={X:{'2027-02':1000,'2027-07':9000,'2026-05':9000}}; S.profitByRep={X:{'2027-02':300,'2027-07':0,'2026-05':0}}; S.svcProfit={revenueByRep:{Y:{'2027-03':1000}},profitByRep:{Y:{'2027-03':100}}};
W(c.p27SirketMarj(2027,1),20); W(c.p27SirketKapi(2027,1),1); S.sirketKar={2027:{oran:26}}; W(c.p27SirketKapi(2027,1),0.5); S.svcProfit={};
S.currentUser={isAdmin:true}; S.sirketKar={2027:{oran:25}}; marj([250,250,250,250]);
// %80 alt sınırı: Q1'de altında → hiç; Q2'de yakalayınca Q1'in kalite ve yönetici payı da ödenir
kurQ(); S.opportunities=[odeme(opp('a','Ali',15000,'02'),15000)]; p=prim(1); assert.strictEqual(p.altSinir,0); W(p.thisQuarterPayable,0); assert(p.kesintiSatirlar.some(x=>/%80 altında/.test(x[0]))); kaydet(1,p);
const q1Hak=p.kaliteCeyrek; NOW='2027-07-05'; S.opportunities.push(odeme(opp('c','Ali',85000,'05'),85000,'2027-05-20'));
p=prim(2); assert.strictEqual(p.altSinir,1); assert(q1Hak>0); W(p.kaliteOdenecek, p.kaliteToplam);
// tahsilat: 0, %30, %100
const t=(tutar,tarih)=>{ kurQ(); NOW='2027-04-05'; odeme(S.opportunities[0],tutar,tarih); return prim(1); };
const t0=t(0), t30=t(30000), t100=t(100000);
assert(t0.ciroOdenecek<0.15, 'yalnız şirket hedefi payı'); assert(t100.ciroOdenecek>t0.ciroOdenecek+0.5); assert(t30.ciroTahsil>0 && t30.ciroTahsil<t100.ciroTahsil);
W(t0.kaliteOdenecek,t100.kaliteOdenecek); assert.strictEqual(t0.altSinir,1,'hedef kazanılınca sayılır');
// çeyrek sonundan sonraki ödeme o çeyreğe sayılmaz
W(t(100000,'2027-04-02').ciroOdenecek,t0.ciroOdenecek);
// hakediş: yalnız € ve "tahsil edildi"; ₺ sayılmaz; elle girilenle toplanmaz
W(c.tahsilEdilen({hakedisler:[{currency:'EUR',status:'tahsil',amount:20,paidAt:'2027-02-01'},{currency:'EUR',status:'faturalandi',amount:50},{currency:'TRY',status:'tahsil',amount:900}]},'2027-03-31'),20);
W(c.tahsilEdilen({tahsilat:{odemeler:[{tarih:'2027-02-01',tutar:30}]},hakedisler:[{currency:'EUR',status:'tahsil',amount:20,paidAt:'2027-02-01'}]},'2027-03-31'),30);
// 180 gün: vadesinden sonra hiç tahsilat yoksa ciroya sayılmaz
kurQ(); NOW='2027-10-05'; S.opportunities[0].tahsilat={faturalar:[{tarih:'2027-02-15',tutar:100000,vade:'2027-03-15'}],odemeler:[]};
p=prim(3); assert.strictEqual(p.altSinir,0,'180 gün geçince hedeften çıkar'); assert.strictEqual(E('_YAZ'),'');
S.opportunities[0].tahsilat.faturalar[0].vade='2027-06-01'; p=prim(3); assert.strictEqual(p.altSinir,1);
// 2027 kazanımı 2028'de tahsil edilirse bir kez ödenir
kurQ(); NOW='2027-12-31'; odeme(S.opportunities[0],0); p=prim(4); assert(p.bekleyenIsler.length===1); kaydet(4,p); const bekleyen=p.bekleyenIsler[0].tutar; assert(bekleyen>0.5);
NOW='2028-04-05'; odeme(S.opportunities[0],50000,'2028-02-01'); let g=c.p27Gecmis({email:'a@x',displayName:'Ali'},2028,1); W(Object.values(g)[0], bekleyen/2);
S.primLedger[2028]={'a@x':{quarters:{1:{amount:bekleyen/2,gecmis:g}}}};
W(Object.keys(c.p27Gecmis({email:'a@x',displayName:'Ali'},2028,2)).length,0);
odeme(S.opportunities[0],100000,'2028-05-01'); W(Object.values(c.p27Gecmis({email:'a@x',displayName:'Ali'},2028,2))[0], bekleyen/2);
console.log('✅ kâr kapısı, alt sınır ve tahsilat testleri geçti');
// Firestore kuralı: `tahsilat` alanını yalnız yönetici / muhasebe / fatura yazar (kural metni dosyadan okunur)
const rules=fs.readFileSync(__dirname+'/../firestore.rules','utf8');
const i=rules.indexOf('    function tahsilYetki('), j=rules.indexOf('    match /customers/{id}');
assert(i>0 && j>i, 'kural bölümü');
const R={}; vm.createContext(R);
vm.runInContext(`var __u={}, request={auth:{token:{email:'x'}},resource:{data:null}}, resource={data:null}, database='d';
var get=()=>({data:__u});
`+rules.slice(i,j).replace(/\/\/[^\n]*/g,'').replace(/get\(\/databases[^\n]*\.data;/,'get().data;').replace(/u\.get\('extraDepts', \[\]\)\.hasAny\(\['muhasebe', 'fatura'\]\)/,"['muhasebe','fatura'].some(d=>u.get('extraDepts', []).includes(d))").replace(/u\.get\('department', ''\) in \['muhasebe', 'fatura'\]/,"['muhasebe','fatura'].includes(u.get('department', ''))"), R);
const DK=o=>{ const x=Object.assign({},o); Object.defineProperty(x,'get',{value:(k,d)=>k in x?x[k]:d}); return x; };
const dene=(u,eski,yeni)=>{ R.__u=DK(u); R.resource.data=DK(eski); R.request.resource.data=DK(yeni); return R.tahsilatAyni(); };
const T={tahsilat:'a'};
assert.strictEqual(dene({department:'satis'},{},T), false, 'satışçı tahsilat yazamaz');
assert.strictEqual(dene({department:'satis'},T,{tahsilat:'a',title:'y'}), true, 'diğer alanlar serbest');
assert.strictEqual(dene({department:'satis'},T,{}), false, 'satışçı silemez');
for(const u of [{isAdmin:true},{department:'muhasebe'},{department:'fatura'},{department:'satis',extraDepts:['fatura']}]) assert.strictEqual(dene(u,{},T), true, JSON.stringify(u));
for(const k of ['match /opportunities/{id}','match /services/{id}','match /maintenances/{id}']){ const b=rules.slice(rules.indexOf(k)).split('allow delete')[0]+rules.slice(rules.indexOf(k)).split('\n    }')[0]; assert(/allow update:[^;]*tahsilatAyni\(\)/.test(b), k); }
console.log('✅ tahsilat erişim kuralı testleri geçti');

// Yıl sonu bekleyen prim her ölçütün KENDİ işlerine bağlanır (toplam = tahsilat bekleyen ciro primi)
S.currentUser={isAdmin:true}; S.sirketKarDurum='ok'; S.sirketKar={2027:{oran:25}}; marj([250,250,250,250]);
const bekleyenTop=p=>p.bekleyenIsler.reduce((a,x)=>a+x.tutar,0);
const acikCiro=p=>-(p.kesintiSatirlar.find(x=>/Tahsilatı bekleyen/.test(x[0]))||['',0])[1];
kurQ(); NOW='2027-12-31'; odeme(S.opportunities[1],0); p=prim(4);   // kendi işi tam tahsil, başkasınınki hiç
assert(acikCiro(p)>0); W(bekleyenTop(p), acikCiro(p)); assert(p.bekleyenIsler.length===1 && p.bekleyenIsler[0].key==='opportunities/b');
kurQ(); odeme(S.opportunities[0],40000); odeme(S.opportunities[1],300000); p=prim(4); W(bekleyenTop(p), acikCiro(p)); assert.strictEqual(p.bekleyenIsler.length,2);
// proje personeli: hazırladığı teklif tahsil edilince ödenir
const pu={email:'p@x',displayName:'Pro',department:'proje',evalNA:{2027:{birey_hedef:{reason:'x'},servis_hedef:{reason:'x'}}}};
const proje=tutar=>{ kur(pu,{evaluations:[{id:'e',personEmail:'p@x',personName:'Pro',period:'2027-03',qScore:3}]}); NOW='2027-04-05'; S.users=[pu]; S.targetsByYear[2027].company=100000;
  S.opportunities=[odeme(opp('a','Veli',100000,'02'),tutar)]; S.proposals=[{id:'q',opportunityId:'a',preparedBy:'Pro',status:'Gönderildi'}]; return c.personelPrim(pu,'2027-03'); };
E("globalThis.__q=0.76"); W(proje(100000).ciroOdenecek,0);   // kalite %80 altı: teklif katkısı da ödenmez
E("globalThis.__q=0.9"); const p0=proje(0), p1=proje(100000); assert(p1.ciroOdenecek>0.05,'teklif katkısı ödenir: '+p1.ciroOdenecek); W(p0.ciroOdenecek,0);
// teknik: servis ve bakım 0 / %100
const tek={email:'t@x',displayName:'Tek',department:'teknik'};
const teknik=(sv,mt)=>{ kur(tek,{evaluations:[{id:'e',personEmail:'t@x',personName:'Tek',period:'2027-03',qScore:3}]}); NOW='2027-04-05'; S.users=[tek]; S.targetsByYear[2027].serviceReps={Tek:20000}; S.targetsByYear[2027].reps={}; S.opportunities=[];
  S.services=[odeme({id:'s',assignedTo:'Tek',status:'Kazanıldı',amount:10000,wonAt:'2027-02-01'},sv)];
  S.maintenances=[odeme({id:'m',assignedTo:'Tek',amount:10000,mtTermYear:2027,mtTermDate:'2027-02-01',createdAt:'2027-02-01'},mt)]; return c.personelPrim(tek,'2027-03'); };
const k0=teknik(0,0), k1=teknik(10000,0), k2=teknik(10000,10000);
W(k0.ciroOdenecek,0); assert(k1.ciroOdenecek>0, 'servis tahsilatı'); W(k2.ciroOdenecek, 2*k1.ciroOdenecek);
// bakım: ödeme önce eski döneme sayılır
const mrec=odeme({id:'m'},10000);
W(E("p27IsOrani")({rec:mrec,deger:10000,payda:10000,once:0},'2028-03-31'),1); W(E("p27IsOrani")({rec:mrec,deger:10000,payda:10000,once:10000},'2028-03-31'),0);
assert.strictEqual(c._toISO('05.01.2027'),'2027-01-05');
// kaydı tümden yazan formlar tahsilatı ezemez ve kopyaya taşımaz
(async()=>{
  const k=html.indexOf('function _kopyalar('), son0=html.indexOf('async function saveDoc('), son=html.indexOf('\n}\n',son0)+3; let yazilan;
  const C={window:{}, state:{opportunities:[{id:'z',tahsilat:{n:1}},{id:'y'}]}, db:{collection:()=>({doc:()=>({set:async d=>{ yazilan=d; }})})}}; vm.createContext(C); vm.runInContext(html.slice(k,son),C);
  await C.saveDoc('opportunities','z',{id:'z',title:'t'}); assert.strictEqual(yazilan.tahsilat.n,1,'eski form silemez');
  await C.saveDoc('opportunities','z',{id:'z',tahsilat:{n:9}}); assert.strictEqual(yazilan.tahsilat.n,1,'eski değerle ezemez');
  await C.saveDoc('opportunities','y',{id:'y',tahsilat:{n:9}}); assert(!('tahsilat' in yazilan),'kopyadan taşınmaz');
  console.log('✅ bekleyen prim, bölüm, bakım ve kayıt koruması testleri geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
