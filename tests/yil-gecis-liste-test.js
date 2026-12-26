// Yıl geçişi: önceki yıldan açık kalan işler yeni yılın listelerinde görünür; hesap merceği (filterFY) değişmez.
const fs=require('fs'), vm=require('vm');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=n=>{ const m=html.match(new RegExp('^function '+n+'\\(','m')); if(!m) throw new Error('yok: '+n);
  const rest=html.slice(m.index); const one=rest.slice(0,rest.indexOf('\n'));
  return /\}\s*(\/\/.*)?$/.test(one) ? one : rest.slice(0,rest.indexOf('\n}')+2); };
const line=n=>html.match(new RegExp('^const '+n+' *=.*$','m'))[0];
const ctx={state:{}}; vm.createContext(ctx);
vm.runInContext([line('_LOST_STAGES'),'function activeFiscalYear(){return 2027;}',
  ...['_toISO','winYear','recFY','filterFY','projIsActive','projIsAwaiting','projIsClosed','_svcIsWon','servIsActive','servIsAwaiting','servIsClosed',
      '_postponedIn','quoteIsOpen','proposalsForFY','servicesForFY','projectsForFY','datedForFY','listForFY'].map(fn)].join('\n'), ctx);
let fail=0, pass=0;
const eq=(ad,beklenen,bulunan)=>{ const a=JSON.stringify(beklenen), b=JSON.stringify(bulunan); if(a===b) pass++; else { fail++; console.log('✗',ad,'beklenen',a,'bulunan',b); } };
const ids=l=>l.map(x=>x.id);
const Y=2026;
ctx.state.opportunities=[
  {id:'acik',stage:'SICAK-1',fiscalYear:Y},
  {id:'kazanildi',stage:'KAZANILDI',fiscalYear:Y},
  {id:'kayip',stage:'KAÇTI',fiscalYear:Y},
  {id:'suren',stage:'KAZANILDI',fiscalYear:Y,execActive:true},
  {id:'bekleyen',stage:'KAZANILDI',fiscalYear:Y,salesType:'anahtar'},
  {id:'kapanan26',stage:'KAZANILDI',fiscalYear:Y,execActive:true,execClosedAt:'2026-12-01'},
  {id:'kapanan27',stage:'KAZANILDI',fiscalYear:Y,execActive:true,execClosedAt:'2027-01-20'},
  {id:'yeni',stage:'TEKLİF',fiscalYear:2027},
];
const P=(id,status,x)=>Object.assign({id,status,fiscalYear:Y},x||{});
ctx.state.proposals=[P('haz','Hazırlanıyor'),P('gon','Gönderildi'),P('rev','Revize'),P('onay','Onaylandı'),P('red','Reddedildi'),
  P('tpOnay','Gönderildi',{quotationStatus:'APPROVED'}),P('tpRed','Gönderildi',{quotationStatus:'REJECTED'}),
  P('frsKaz','Gönderildi',{opportunityId:'kazanildi'}),P('frsKayip','Gönderildi',{opportunityId:'kayip'}),P('frsAcik','Gönderildi',{opportunityId:'acik'}),
  {id:'p27',status:'Onaylandı',fiscalYear:2027}];
eq('teklifler 2027',['haz','gon','rev','frsAcik','p27'],ids(ctx.proposalsForFY(2027)));
eq('teklifler 2026 aynen',11-1,ctx.proposalsForFY(2026).length);
ctx.state.services=[
  {id:'aktif',fiscalYear:Y,execActive:true,status:'Randevu'},
  {id:'bekle',fiscalYear:Y,status:'Kazanıldı'},
  {id:'teklif',fiscalYear:Y,status:'Gönderildi'},
  {id:'kacti',fiscalYear:Y,status:'Kaçtı'},
  {id:'eskiArsiv',fiscalYear:Y,status:'Gönderildi',source:'serviceOpp'},
  {id:'kap26',fiscalYear:Y,execActive:true,execClosedAt:'2026-11-01',status:'Kazanıldı'},
  {id:'kap27',fiscalYear:Y,execActive:true,execClosedAt:'2027-01-05',status:'Kazanıldı'},
];
eq('servis 2027',['aktif','bekle','teklif','kap27'],ids(ctx.servicesForFY(2027)));
eq('projeler 2027',['kazanildi','suren','bekleyen','kapanan27','yeni'],ids(ctx.projectsForFY(2027)));
ctx.state.visits=[{id:'v-ocak',fiscalYear:Y,visitDate:'2027-01-08'},{id:'v-tr',fiscalYear:Y,visitDate:'08.01.2027'},{id:'v-eski',fiscalYear:Y,visitDate:'2026-12-08'}];
ctx.state.appointments=[{id:'r-ocak',fiscalYear:Y,apptDate:'2027-01-08'},{id:'r-eski',fiscalYear:Y,apptDate:'2026-12-08'}];
eq('ziyaret 2027',['v-ocak','v-tr'],ids(ctx.listForFY('visits',2027)));
eq('randevu 2027',['r-ocak'],ids(ctx.listForFY('appointments',2027)));
// Hesap merceği değişmedi: ciro/prim süzgeci yalnız yılın kendi kayıtlarını görür.
eq('filterFY değişmedi (teklif)',['p27'],ids(ctx.filterFY(ctx.state.proposals,2027)));
eq('filterFY değişmedi (fırsat)',['yeni'],ids(ctx.filterFY(ctx.state.opportunities,2027)));
ctx.state.opportunities=[{id:'zErt',stage:'ERTELENDİ',fiscalYear:2026}];
const _t={status:'Gönderildi',opportunityId:'zErt',fiscalYear:2026};
if(ctx.quoteIsOpen(_t,2027)!==false) throw new Error('ertelenen fırsatın teklifi 2027ye gelmemeli');
ctx.state.opportunities[0].stageAt='2027-02-01';
if(ctx.quoteIsOpen(_t,2027)!==true) throw new Error('2027de ertelenenin teklifi 2027de görünmeli');
delete ctx.state.opportunities[0].stageAt;
ctx.state.opportunities[0].fiscalYear=2027;
if(ctx.quoteIsOpen(_t,2027)!==true) throw new Error('elle taşınan ertelenenin teklifi görünmeli');
console.log((fail?'✗ ':'✓ ')+pass+' geçti, '+fail+' kaldı'); process.exit(fail?1:0);
