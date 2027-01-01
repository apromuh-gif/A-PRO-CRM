// Dashboard yıl geçişi: devreden açık fırsat pipeline'da, kayıp kapandığı yılda, faturalanmamış iş yılla sıfırlanmaz (1.1.2027).
const fs=require('fs'), vm=require('vm');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=n=>{ const m=html.match(new RegExp('^function '+n+'\\(','m')); if(!m) throw new Error('yok: '+n);
  const rest=html.slice(m.index); const one=rest.slice(0,rest.indexOf('\n'));
  return /\}\s*(\/\/.*)?$/.test(one) ? one : rest.slice(0,rest.indexOf('\n}')+2); };
const line=n=>html.match(new RegExp('^const '+n+' *=.*$','m'))[0];
const ctx={state:{}}; vm.createContext(ctx);
vm.runInContext([line('_LOST_STAGES'),line('_HESAP_DISI'),line('_CARRY_OPEN_STAGES'),line('_HK_FATURA_SONRASI'),
  'const normTask=t=>t, taskIsClosed=t=>t.status==="onaylandi"||t.status==="tamamlandi"||t.status==="iptal";',
  ...['winYear','recFY','_svcIsWon','_isSalesOpp','_postponedIn','oppsForFY','projIsActive','hesapDisiTeklif','dashOpps','faturaDurumu'].map(fn)].join('\n'), ctx);
let fail=0, pass=0;
const eq=(ad,b,o)=>{ const a=JSON.stringify(b), c=JSON.stringify(o); if(a===c) pass++; else { fail++; console.log('✗',ad,'beklenen',a,'bulunan',c); } };
const O=(id,stage,x)=>Object.assign({id,stage,fiscalYear:2026,value:100},x||{});
ctx.state.opportunities=[
  O('acik','SICAK-1'), O('ertelendi','ERTELENDİ',{stageAt:'2026-05-01'}), O('tasinan','ERTELENDİ',{stageAt:'2027-01-01'}),
  O('kayip26','KAÇTI',{closedAt:'2026-06-01'}), O('kayip27','KAÇTI',{closedAt:'2027-01-03'}), O('kayipTarihsiz','NO GO'),
  O('kaz26','KAZANILDI',{wonAt:'2026-03-01'}), O('kaz27','KAZANILDI',{wonAt:'2027-01-02'}),
  O('nogo','NO GO',{closedAt:'2027-01-01',fiscalYear:2027}), O('olu','FIRSAT ÖLDÜ',{fiscalYear:2027}), O('bakim','TEKLİF',{salesType:'bakim'}), O('yeni','TEKLİF',{fiscalYear:2027}),
];
const ids=l=>l.map(o=>o.id);
eq('2027 paneli: ertelenen, NO GO, ölü girmez',['acik','kayip27','kaz27','yeni'],ids(ctx.dashOpps(2027)));
eq('2027de kaybedilen 2026 fırsatı 2026 kaybı sayılmaz',false,ids(ctx.dashOpps(2026)).includes('kayip27'));
eq('2026 kendi kayıpları (yalnız KAÇTI)',['kayip26'],ids(ctx.dashOpps(2026)).filter(i=>i.startsWith('kayip')));

const W=(id,x)=>O(id,'KAZANILDI',Object.assign({wonAt:'2026-03-01'},x||{}));
const T=(linkId,status,x)=>Object.assign({linkType:'opportunity',linkId,status,title:'🧾 Fatura kesimi — x'},x||{});
ctx.state.opportunities=[W('hic'),W('tam'),W('acikGorev'),W('ikinciFatura'),W('ikinciSevk'),W('hkSuren',{execActive:true,hakedisler:[{status:'tahsil',amount:10}]}),
  W('hkBekleyen',{hakedisler:[{status:'onaylandi',amount:10}]}),W('hkBitti',{execActive:true,execClosedAt:'2026-12-01',hakedisler:[{status:'tahsil',amount:10}]}),
  W('iptalFatura'), W('gelecek',{wonAt:'2028-01-01'}), W('servis',{salesType:'servis'})];
ctx.state.tasks=[T('tam','onaylandi'),T('acikGorev','yapilacak'),T('ikinciFatura','onaylandi'),T('ikinciFatura','yapilacak'),
  T('ikinciSevk','onaylandi'),T('ikinciSevk','yapilacak',{title:'🚛 Sevkiyat / teslim takibi',dedupeKey:'sevkiyat_ikinciSevk_2'}),
  T('hkSuren','onaylandi'),T('hkBekleyen','onaylandi'),T('hkBitti','onaylandi'),T('iptalFatura','iptal')];
const d=ctx.faturaDurumu(2027);
eq('faturasız: yılı geçse de görünür',['hic','acikGorev','iptalFatura'],ids(d.yok));
eq('kısmi faturalı',['ikinciFatura','ikinciSevk','hkSuren','hkBekleyen'],ids(d.kismi));
eq('toplam kazanılmış satış işi',9,d.toplam);
eq('tarih süzgeci uygulanır',['hic'],ids(ctx.faturaDurumu(2027,o=>o.id==='hic').yok));
['renderDashboardAdmin','renderDashboardSales','renderDashboardMarketing'].forEach(n=>eq(n+' devreden işleri kullanır',true,/dashOpps\(/.test(fn(n))));
// Yazdırılan raporlar panellerle aynı kuralı kullanır
vm.runInContext([line('STAGES'),'function reportRefDate(){return new Date(2027,5,30);} function targetsForYear(){return {company:1000,reps:{}};} function filterFY(l,y){return (l||[]).filter(r=>recFY(r)===y);}',
  ...['quoteIsOpen','proposalsForFY','prepareReportData'].map(fn)].join('\n'), ctx);
Object.assign(ctx.state,{users:[{displayName:'A'}],customers:[],services:[],opportunities:[
  O('acik','SICAK-1',{assignedTo:'A',value:500}),O('kayip27','KAÇTI',{closedAt:'2027-01-03',value:40}),O('kaz26','KAZANILDI',{wonAt:'2026-03-01',value:900}),O('kaz27','KAZANILDI',{wonAt:'2027-02-01',value:200,assignedTo:'A'})],
  proposals:[{id:'p26',fiscalYear:2026,status:'Gönderildi',amount:70},{id:'p26won',fiscalYear:2026,status:'Onaylandı',amount:999},{id:'p27',fiscalYear:2027,status:'Onaylandı',amount:30}]});
const r=ctx.prepareReportData();
eq('rapor: pipeline devredeni sayar',500,r.totalPipe);
eq('rapor: devreden kayıp',40,r.totalLost);
eq('rapor: ciro yalnız o yılın',200,r.totalWon);
ctx.state.opportunities.push(O('ng','NO GO',{fiscalYear:2027,value:5000}));
ctx.state.proposals.push({id:'png',fiscalYear:2027,status:'Gönderildi',amount:5000,opportunityId:'ng'});
const r2=ctx.prepareReportData();
eq('rapor: NO GO fırsat ve teklifi hiçbir toplamda yok',[500,40,70],[r2.totalPipe,r2.totalLost,r2.propPending]);
eq('kayıp bildirimi yalnız KAÇTI',true,/o\.stage==='KAÇTI' && o\.stageAt[^\n]*\n\s*showNotification\('opp_lose_'/.test(html));
eq('rapor: bekleyen teklif devreder, onaylanan devretmez',[70,30],[r.propPending,r.propWon]);
console.log((fail?'✗ ':'✓ ')+pass+' geçti, '+fail+' kaldı'); process.exit(fail?1:0);

// 💶 Tahsilat'a girilen fatura esastır: tamamı → listeden çıkar, eksik → kısmi
{ const o=ctx.state.opportunities.find(x=>x.id==='hic'), v=o.value;
  o.value=451; o.tahsilat={faturalar:[{tutar:451}]}; let r=ctx.faturaDurumu(2027);
  require('assert').ok(!r.yok.some(x=>x.id==='hic') && !r.kismi.some(x=>x.id==='hic'));
  o.tahsilat={faturalar:[{tutar:100}]}; r=ctx.faturaDurumu(2027);
  require('assert').ok(r.kismi.some(x=>x.id==='hic') && !r.yok.some(x=>x.id==='hic'));
  delete o.tahsilat; o.value=v; console.log('✅ tahsilat faturası listesi testi geçti'); }
