// TARAYICI DÜZENEĞİ — 1 Ocak 2027 sonrasında ekranlar yalnız 2027'ye ait (ve devreden açık) kayıtları mı gösteriyor? HİÇBİR KAYIT YAZILMAZ.
// Yalnız localhost. index.html açılır, konsola: await eval(await (await fetch('/tests/yil-2027-harness.js')).text())
// Tüm 2026 kayıtları "ZB<tür>" (bitmiş) ya da "ZO<tür>" (hâlâ açık) adlıdır. Her ekran bitmiş 2026 kayıtları VARKEN ve YOKKEN çizilir; fark, 2026'nın 2027'ye sızdığı yerdir.
(async function(){
if(typeof window==='undefined' || typeof state==='undefined') return 'tarayıcıda çalışır';
if(!['localhost','127.0.0.1'].includes(location.hostname)) return 'yalnız localhost';
const RD=Date, f=new RD('2027-01-05T10:00:00').getTime();
window.Date=class extends RD{ constructor(...a){ if(!a.length) super(f); else super(...a); } static now(){ return f; } };
const A={email:'a@t.local',displayName:'ZT Yonetici',isAdmin:true,department:'satis',active:true};
const users=[A,{email:'s@t.local',displayName:'ZT Satis',department:'satis',active:true},{email:'sv@t.local',displayName:'ZT Servis',department:'servis',active:true},{email:'m@t.local',displayName:'ZT Pazarlama',department:'pazarlama',active:true},{email:'p@t.local',displayName:'ZT Proje',department:'proje',active:true}];
const who=['ZT Satis','ZT Servis','ZT Pazarlama','ZT Proje','ZT Yonetici'];
const all={opportunities:[],proposals:[],services:[],tasks:[],visits:[],appointments:[],maintenances:[],leads:[],checklists:[],serviceForms:[],fieldReports:[]};
who.forEach((w,i)=>{
  const base={customerId:'c1',assignedTo:w,salesRep:w,preparedBy:w,createdBy:w,fiscalYear:2026,createdAt:'2026-05-10',updatedAt:'2026-06-10'};
  const add=(k,n,x)=>all[k].push(Object.assign({id:n+i,title:n+i,name:n+i,subject:n+i,projectName:n+i,description:'',notes:''},base,x));
  add('opportunities','ZBkazanilan',{stage:'KAZANILDI',wonAt:'2026-06-01',value:111111,quotationId:'q',dueDate:'2026-06-01',execActive:true,execClosedAt:'2026-09-01'});
  add('opportunities','ZBkacan',{stage:'KAÇTI',closedAt:'2026-06-02',lostAt:'2026-06-02',value:222222});
  add('opportunities','ZOacik',{stage:'SICAK-1',value:333333,probability:50,dueDate:'2027-03-01'});
  add('opportunities','ZOdevamproje',{stage:'KAZANILDI',wonAt:'2026-11-01',value:444444,quotationId:'q2'});
  add('proposals','ZBteklif',{status:'Onaylandı',amount:555555,value:555555,sentDate:'2026-05-12',validUntil:'2026-05-20',wonAt:'2026-06-02'});
  add('proposals','ZBredteklif',{status:'Reddedildi',amount:555555,sentDate:'2026-05-12',validUntil:'2026-05-20'});
  add('fieldReports','ZBsaha',{status:'tamam',date:'2026-06-10',reportDate:'2026-06-10',completedAt:'2026-06-10',projectId:'ZBkazanilan'+i,workItems:[{}]});
  add('checklists','ZBcheck',{status:'tamam',date:'2026-06-10',completedAt:'2026-06-10'});
  add('services','ZBservis',{status:'Kazanıldı',wonAt:'2026-06-03',stage:'TAMAMLANDI',completedAt:'2026-06-03',closedAt:'2026-06-03',date:'2026-06-01',amount:666666});
  add('tasks','ZBgorev',{status:'onaylandi',completedAt:'2026-06-04',approvedAt:'2026-06-04',dueDate:'2026-06-05'});
  add('tasks','ZOgorev',{status:'yapilacak',dueDate:'2026-12-20'});
  add('visits','ZBziyaret',{date:'2026-06-06',visitDate:'2026-06-06',person:w,owner:w});
  add('appointments','ZBrandevu',{date:'2026-06-07',status:'Tamamlandı',time:'10:00',person:w,owner:w});
  add('maintenances','ZBbakim',{status:'Tamamlandı',date:'2026-06-08',contractStart:'2026-01-01',contractEnd:'2026-12-31',nextDate:'2026-06-08',lastDate:'2026-06-08',price:777777});
  add('leads','ZBpotansiyel',{status:'Kapandı',stage:'Kapandı',closedAt:'2026-06-09'});
});
const eski=Object.assign({},state), rp=window.loadPerfKpi, rs=window.render;
const out={};
try{
  const T={company:100000,serviceCompany:50000,reps:{'ZT Satis':50000,'ZT Servis':40000},serviceReps:{'ZT Servis':30000,'ZT Satis':20000},profitReps:{},activityReps:{}};
  window.loadPerfKpi=async()=>null;
  Object.assign(state,JSON.parse(JSON.stringify(all)),{testMode:true,currentUser:A,users,view:'app',loading:false,modal:null,activeFiscalYear:2027,fiscalYear:2027,viewYear:null,customers:[{id:'c1',firmName:'ZTfirma',name:'ZTfirma',contacts:[]}],suppliers:[],serviceOpps:[],evaluations:[],primLedger:{},trash:{},yearCloses:[],targetsByYear:{2026:T,2027:T},targets:T,profitStatus:'ok',profitActuals:{},profitByRep:{},revenueByRep:{},svcProfit:{},perfKpi:{2027:{}},perfKpiStatus:{2027:'ok'},marginByRep:{}});
  const tabs=['dashboard','opportunities','leads','proposals','services','servisicra','appointments','visits','maintenance','projeler','gorevler','personel','perfme','customers','suppliers'];
  const metinler=()=>{ const r=[]; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ const p=n.parentElement; if(!p||p.closest('script,style,select,datalist')) continue; const t=n.textContent.trim(); if(t) r.push((p.parentElement?p.parentElement.textContent.trim().slice(0,40):'')+' » '+t); } return r; };
  const yalin=a=>a.map(x=>x.split(' » ')[1]);
  const ciz=()=>{ render(); return metinler(); };
  const AB=(k,uret)=>{
    try{
      const tam=uret(), sakla={};
      Object.keys(all).forEach(c=>{ sakla[c]=state[c]; state[c]=(state[c]||[]).filter(r=>!String(r.id).startsWith('ZB')); });
      let sade; try{ sade=uret(); }finally{ Object.assign(state,sakla); }
      const say={}; yalin(sade).forEach(t=>say[t]=(say[t]||0)+1);
      const fazla=tam.filter(x=>{ const t=x.split(' » ')[1]; if(say[t]>0){ say[t]--; return false; } return true; });
      out[k]={uzunluk:tam.join('').length, fark:fazla.length?fazla.slice(0,14):null};
    }catch(e){ out[k]={HATA:e.message+' '+String(e.stack).split('\n')[1]}; }
  };
  const kisiler=[A,users[1],users[2],users[3],users[4]];
  for(const u of kisiler){
    const ad=u.displayName.slice(3); state.currentUser=u;
    for(const tab of tabs){
      if(u!==A && tab==='personel') continue;
      if(tab==='dashboard'){ for(const d of (u===A?['admin','sales','marketing']:['sales','marketing'])) AB(ad+':dashboard-'+d, ()=>{ state.tab=tab; state.dashTab=d; state.modal=null; return ciz(); }); continue; }
      AB(ad+':'+tab, ()=>{ state.tab=tab; state.modal=null; return ciz(); });
    }
  }
  state.currentUser=A; state.tab='customers';
  AB('pencere:musteri-karti', ()=>{ state.modal={type:'customer',item:state.customers[0]}; try{ return ciz(); }finally{ state.modal=null; } });
  for(const pt of ['performans','prim','veri']) AB('personel-alt:'+pt, ()=>{ state.tab='personel'; state.personelTab=pt; state.modal=null; return ciz(); }); state.personelTab=null;
  // Kazanılmış 2026 işi (devam eden dâhil) 2027 cirosuna girmemeli
  const D0=window.Date, sub=new RD('2027-02-05T10:00:00').getTime(); window.Date=class extends RD{ constructor(...a){ if(!a.length) super(sub); else super(...a); } static now(){ return sub; } };
  const rr=prepareReportData(); out['rapor-subat-2027']={fark:['year','totalWon','totalLost','propWon','targetPct'].map(k=>k+'='+rr[k])}; window.Date=D0;
  // Ocak'ın ilk günlerinde üretilen rapor biten yılı anlatmalı
  const Fn=window.Date; const ocak3=new RD('2027-01-03T10:00:00').getTime(); window.Date=class extends RD{ constructor(...a){ if(!a.length) super(ocak3); else super(...a); } static now(){ return ocak3; } };
  const ro=prepareReportData(); out['rapor-ocak3']={fark:['year='+ro.year,'totalWon='+ro.totalWon,'ay='+ro.ref.toLocaleString('tr-TR',{month:'long',year:'numeric'})]}; window.Date=Fn;
  // Pozitif kontrol: 2027 kaydı hesapları oynatıyor mu
  const olc=()=>JSON.stringify(users.map(u=>[personelScore(u,'2027-03'), personelPrim(u,'2027-03')]));
  const once=olc();
  state.opportunities.push({id:'yeni',title:'yeni',stage:'KAZANILDI',wonAt:'2027-01-04',value:30000,assignedTo:'ZT Satis',fiscalYear:2027,createdAt:'2027-01-02',quotationId:'q9',customerId:'c1'});
  state.tasks.push({id:'yg',title:'yg',status:'onaylandi',assignedTo:'ZT Satis',dueDate:'2027-01-04',completedAt:'2027-01-04',approvedAt:'2027-01-04',fiscalYear:2027,createdAt:'2027-01-02'});
  out['pozitif-kontrol']={fark:['2027 kaydi puani degistirdi: '+(olc()!==once)]};
  state.opportunities.pop(); state.tasks.pop(); state.tab='customers';
  for(const t of ['targets','backup','reports','fiscalyear','bakimformlar','trash','dups','carryover','proplist']) AB('pencere:'+t, ()=>{ state.modal={type:t}; try{ return ciz(); }finally{ state.modal=null; } });
  const duz=o=>{ const r=[]; (function g(x,p){ if(x&&typeof x==='object') Object.keys(x).forEach(k=>g(x[k],p+'.'+k)); else r.push('hesap » '+p+'='+x); })(o,''); return r; };
  AB('rapor:aylik-ceyreklik', ()=>duz(prepareReportData()));
  for(const u of users) for(const per of ['2027-01','2027-03']){
    AB('performans:'+u.displayName.slice(3)+':'+per, ()=>duz({skor:personelScore(u,per), prim:personelPrim(u,per), gorev:personelTaskStats(u.displayName,per,true)}));
  }
}finally{ window.Date=RD; window.loadPerfKpi=rp; Object.keys(state).forEach(k=>{ if(!(k in eski)) delete state[k]; }); Object.assign(state,eski); }
const sorunlu={}; Object.entries(out).forEach(([k,v])=>{ if(v.HATA||v.fark) sorunlu[k]=v.HATA||v.fark; });
return {kontrol:Object.keys(out).length, sorunlu};
})();
