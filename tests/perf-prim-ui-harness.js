// TARAYICI DÜZENEĞİ: Node ile çalışmaz. Canlı CRM'de yönetici olarak giriş yapıp bu dosyanın tamamını geliştirici konsoluna yapıştırın
// (ya da Claude Chrome'da javascript ile çalıştırır). Veritabanına yazmaz: db.collection engellenir, state ve saat her senaryodan sonra geri yüklenir.
// Sonuç JSON: pass / fail / restoreOk (canlı veri değişmedi mi) / failures.
(function(){
if(typeof state==='undefined' || typeof db==='undefined'){ console.log('Bu düzenek canlı CRM sayfasında (tarayıcı konsolu) çalışır; Node ile çalışmaz. Dosyanın başındaki nota bakın.'); return 'TARAYICI_GEREKLI'; }
const RD=Date;
const KEYS=['view','loading','currentUser','activeFiscalYear','personelTab','personelPeriod','tab','users','tasks','opportunities','proposals','services','maintenances','visits','appointments','fieldReports','evaluations','targetsByYear','profitByRep','revenueByRep','profitStatus','perfKpi','perfKpiStatus','primLedger','strategy','evalConfig','testMode','sandbox'];
const before={opp:(state.opportunities||[]).length,tasks:(state.tasks||[]).length,ev:(state.evaluations||[]).length,users:(state.users||[]).length};
const had={}, saved={}; KEYS.forEach(k=>{ had[k]=Object.prototype.hasOwnProperty.call(state,k); saved[k]=state[k]; });
const dbColl=db.collection;
const res=[]; let pass=0, fail=0;
const near=(a,b)=> (a==null&&b==null) || (a!=null&&b!=null&&Math.abs(a-b)<1e-4);
const chk=(tag,exp,act)=>{ if(near(exp,act)) pass++; else {fail++; res.push(tag+' beklenen '+(exp==null?exp:(+exp).toFixed(4))+' bulunan '+(act==null?act:(+act).toFixed(4)));} };
const N={S1:'ZT Satış1',S2:'ZT Satış2',H1:'ZT Saha',T1:'ZT Teknik',P1:'ZT Proje',M1:'ZT Muhasebe',D1:'ZT Depo',X:'ZT Dış'};
const E=k=>'zt-'+k.toLowerCase()+'@test.local';
function setNow(y,m,d){ const f=new RD(y,m-1,d,12).getTime(); class FD extends RD{constructor(...a){ if(a.length===0) super(f); else super(...a);} static now(){return f;}} window.Date=FD; }
function fixture(Y){
  const d=s=>Y+'-'+s;
  let tid=0;
  const T=(who,due,done,status,x)=>Object.assign({id:'zt-t'+(++tid),fiscalYear:Y,createdAt:d('01-01'),assignedTo:who,title:'Test görevi',dueDate:due?d(due):'',completedAt:done?d(done):null,status:status},x||{});
  const G=who=>[T(who,'03-10','03-09','tamamlandi'),T(who,'04-10','04-15','tamamlandi'),T(who,'11-01',null,'yapilacak'),
    T(who,'05-01','04-30','onaylandi',{needsApproval:true,revisionCount:0}),T(who,'06-01','06-01','onaylandi',{needsApproval:true,revisionCount:2})];
  const tasks=[...G(N.S1),...G(N.H1),...G(N.T1),...G(N.P1),...G(N.D1),...G(N.M1),
    T(N.S1,'08-10','08-09','tamamlandi',{dedupeKey:'teklif_takip_a'}),T(N.S1,'09-10','09-15','tamamlandi',{dedupeKey:'teklif_takip_b'}),
    T(N.P1,'03-25','03-24','tamamlandi',{context:'proje',ctxV:2}),T(N.P1,'04-05','04-12','tamamlandi',{context:'proje',ctxV:2}),
    T(N.D1,'11-15',null,'yapilacak',{dedupeKey:'sevk_talebi_x'}),
    T(N.M1,'02-10','02-09','tamamlandi',{title:'Tahsilat — X'}),
    T(N.M1,'03-10','03-20','tamamlandi',{title:'Tahsilat — Y'}),
    T(N.M1,'05-01','05-01','tamamlandi',{title:'Fatura kesimi — A'}),
    T(N.M1,'06-01',null,'yapilacak',{title:'Sipariş onayı — B'}),
    T(N.M1,'07-01','06-30','tamamlandi',{title:'Sipariş formu — C'}),
    T(N.M1,'07-26','07-25','tamamlandi',{title:'KDV beyannamesi',dedupeKey:'tax_kdv_'+Y+'07'}),
    T(N.M1,'07-15','07-20','tamamlandi',{title:'Çeyrek raporu',dedupeKey:'rapor_q2_'+Y})];
  const plan=(s,e,rows)=>({start:d(s),end:d(e),rows});
  const opps=[
    {id:'zt-o1',title:'ZT o1',stage:'KAZANILDI',assignedTo:N.S1,value:60000,wonAt:d('06-10'),createdAt:d('02-01'),sector:'Enerji',salesType:''},
    {id:'zt-o2',title:'ZT o2',stage:'TEKLİF',assignedTo:N.S1,value:40000,createdAt:d('03-01'),sector:'Diğer',salesType:''},
    {id:'zt-o3',title:'ZT o3',stage:'KAZANILDI',assignedTo:N.S2,value:75000,wonAt:d('09-01'),createdAt:d('08-01'),sector:'Enerji',salesType:''},
    {id:'zt-ph',title:'ZT saha projesi',stage:'KAZANILDI',assignedTo:N.X,execSiteLead:N.H1,value:200000,wonAt:d('01-20'),createdAt:d('01-10'),salesType:'anahtar',quotationId:'QH',execActive:true,execStartedAt:d('02-01'),plannedBudget:1000,reportFreqDays:2,
      execStageHistory:[{stage:'saha',at:d('03-02')},{stage:'montaj',at:d('03-09')},{stage:'teslim',at:d('03-16')}],
      isProgramiRevs:[{no:0,date:d('02-01'),progress:0,plan:plan('02-01','04-25',[{sel:[0,1,2,3]},{sel:[4,5,6,7]}])},{no:1,date:d('03-01'),progress:20}]},
    {id:'zt-pp',title:'ZT proje P',stage:'KAZANILDI',assignedTo:N.X,execSiteLead:N.X,value:140000,wonAt:d('03-15'),createdAt:d('03-01'),salesType:'anahtar',quotationId:'QP',execActive:true,execStartedAt:d('03-20'),execClosedAt:d('05-15'),
      isProgramiRevs:[{no:0,date:d('03-20'),progress:0,plan:plan('03-20','05-01',[{sel:[0,1,2,3,4,5]}])}]},
  ];
  const props=[
    {id:'zt-p1',preparedBy:N.S1,fiscalYear:Y,createdAt:d('05-01'),sentDate:d('05-10'),validUntil:d('05-15'),status:'Gönderildi'},
    {id:'zt-p2',preparedBy:N.S1,fiscalYear:Y,createdAt:d('07-01'),sentDate:d('07-20'),validUntil:d('07-10'),status:'Gönderildi'},
    {id:'zt-p3',preparedBy:N.S1,fiscalYear:Y,createdAt:d('11-01'),validUntil:d('12-01'),status:'Bekliyor'},
    {id:'zt-p4',preparedBy:N.S1,fiscalYear:Y,createdAt:d('07-20'),sentDate:d('08-01'),status:'Gönderildi'},
    {id:'zt-q1',preparedBy:N.P1,fiscalYear:Y,opportunityId:'zt-pp',createdAt:d('03-01'),sentDate:d('03-05'),validUntil:d('03-10'),status:'Onaylandı'},
    {id:'zt-q2',preparedBy:N.P1,fiscalYear:Y,createdAt:d('09-01'),sentDate:d('09-20'),status:'Gönderildi'},
  ];
  const visits=[...Array(10)].map((_,i)=>({id:'zt-v'+i,assignedTo:N.S1,date:d(String(i+1).padStart(2,'0')+'-05'),fiscalYear:Y}));
  const appts=[...Array(5)].map((_,i)=>({id:'zt-a'+i,assignedTo:N.S1,date:d(String(i+1).padStart(2,'0')+'-07'),fiscalYear:Y}));
  const services=[
    {id:'zt-s1',assignedTo:N.T1,serviceContact:N.T1,status:'Kazanıldı',amount:20000,wonAt:d('04-01'),fiscalYear:Y,createdAt:d('04-01'),customerId:'C1',execActive:true,execStartedAt:d('04-01'),execUrgency:'normal',execClosedAt:d('04-03')},
    {id:'zt-s2',assignedTo:N.T1,serviceContact:N.T1,status:'Kazanıldı',amount:10000,wonAt:d('05-01'),fiscalYear:Y,createdAt:d('05-01'),customerId:'C2',execActive:true,execStartedAt:d('05-01'),execTargetDate:d('05-02'),execClosedAt:d('05-10')},
    {id:'zt-s3',assignedTo:N.T1,serviceContact:N.T1,status:'Randevu',amount:0,fiscalYear:Y,createdAt:d('04-20'),customerId:'C1',execActive:true,execStartedAt:d('04-20'),execUrgency:'acil'},
    {id:'zt-s4',assignedTo:N.T1,serviceContact:N.T1,status:'',fiscalYear:Y,createdAt:d('12-30'),customerId:'C3',execActive:true,execStartedAt:d('12-30'),execUrgency:'dusuk'},
  ];
  const mts=[{id:'zt-m1',assignedTo:N.T1,amount:15000,createdAt:d('02-01'),fiscalYear:Y,mtHistory:[
    {by:N.T1,completedOn:d('03-01'),dueAt:d('02-27')},{by:N.T1,completedOn:d('06-10'),dueAt:d('06-01')},{by:N.X,completedOn:d('07-01'),dueAt:d('07-01')}]}];
  const frs=[
    {id:'zt-f1',projectId:'zt-ph',status:'tamam',reportDate:d('03-03'),safetyIncidents:[{desc:'Baret yok'}],safetyClosures:{i0:{at:d('03-05')}},reworkItems:[{cause:'uygulama'}],budgetSpent:1000},
    {id:'zt-f2',projectId:'zt-ph',status:'tamam',reportDate:d('03-04'),safetyIncidents:[{desc:'Emniyet kemeri'}],safetyClosures:{i0:{at:d('03-20')}},reworkItems:[{cause:'musteri'}],budgetSpent:500},
    {id:'zt-f3',projectId:'zt-ph',status:'tamam',reportDate:d('03-10'),safetyIncidents:[],reworkItems:[],budgetSpent:0},
    {id:'zt-f4',projectId:'zt-ph',status:'taslak',reportDate:d('03-11'),safetyIncidents:[{desc:'x'}],budgetSpent:9999},
  ];
  const ev=(k,per,ms,crit)=>({id:'zt-e-'+k+per,personName:N[k],personEmail:E(k),period:d(per),managerScore:ms,criteria:crit||{},updatedAt:d(per+'-28')});
  const evals=[ev('S1','06',4),ev('S1','11',3),ev('S2','12',5),ev('H1','06',4,{malzeme_verim:0.8}),ev('H1','10',2,{malzeme_verim:1.0}),
    ev('T1','07',4,{ilk_cozum:0.7}),ev('P1','05',3,{teknik_dogruluk:0.6}),ev('M1','06',5,{evrak_duzen:0.9}),
    ev('D1','08',4,{stok_takip:0.9,sevkiyat:0.8,depo_duzen:0.7,evrak_duzen:0.6})];
  const NA={}; ['karlilik','sirket_hedef','teklif_takip','aktivite','gorev','gorev_dogruluk','hedefe_yonelim','gorev_disiplin'].forEach(k=>NA[k]={reason:'test',by:'test'});
  const U=(k,dept,x)=>Object.assign({displayName:N[k],email:E(k),department:dept,active:true},x||{});
  const users=[U('S1','satis',{primBaseByYear:{[Y]:3000}}),U('S2','satis',{evalNA:{[Y]:NA}}),U('H1','saha'),U('T1','teknik'),U('P1','proje'),U('M1','muhasebe'),U('D1','stok')];
  const tg={company:1000000,serviceCompany:0,reps:{[N.S1]:120000,[N.S2]:50000,[N.P1]:280000},serviceReps:{[N.T1]:60000},profitReps:{[N.S1]:20},activityReps:{[N.S1]:2}};
  const kpi={revisions:{[N.P1]:{quotations:4,revisions:3,icHata:1,unknown:0}},
    stock:{counts:[{approvedAt:d('05-10')+'T10:00:00.000Z',lines:10,exact:8,by:E('D1')},{approvedAt:d('06-10')+'T10:00:00.000Z',lines:10,exact:0,by:'baska@test.local'}],
      requests:[{needBy:d('04-10'),fulfilledAt:d('04-09')+'T10:00:00.000Z',status:'FULFILLED'},{needBy:d('05-10'),fulfilledAt:d('05-12')+'T10:00:00.000Z',status:'FULFILLED'},
        {needBy:d('06-01'),status:'OPEN'},{needBy:d('12-31'),status:'OPEN'},{needBy:d('03-01'),status:'CANCELLED'}],
      receipts:[{receiptDate:d('02-01')+'T00:00:00.000Z',createdAt:d('02-02')+'T10:00:00.000Z',by:E('D1')},{receiptDate:d('03-01')+'T00:00:00.000Z',createdAt:d('03-05')+'T10:00:00.000Z',by:E('D1')},{receiptDate:d('04-01')+'T00:00:00.000Z',createdAt:d('04-20')+'T10:00:00.000Z',by:'baska@test.local'}]},
    projects:{QH:{plannedCostEur:10000,shippedCostEur:10000}}};
  const cfg={}; Object.keys(DEFAULT_EVAL_CONFIG).forEach(k=>cfg[k]=Object.assign({},DEFAULT_EVAL_CONFIG[k],{threshold:0.5,primBase:2000,overCap:1.5,overAccel:1}));
  return {users,tasks,opportunities:opps,proposals:props,services,maintenances:mts,visits,appointments:appts,fieldReports:frs,evaluations:evals,
    targetsByYear:{[Y]:tg},profitByRep:{[N.S1]:{[d('03')]:10000,[d('06')]:5000}},revenueByRep:{[N.S1]:{[d('03')]:50000,[d('06')]:50000}},profitStatus:'ok',
    perfKpi:{[Y]:kpi},perfKpiStatus:{[Y]:'ok'},primLedger:{[Y]:{[E('S1')]:{quarters:{1:{amount:300},2:{amount:2000}}},[E('T1')]:{quarters:{1:{amount:0},2:{amount:0},3:{amount:0}}}}},
    strategy:{targetSectors:['Enerji'],targetSegment:'',minProjectSize:50000},evalConfig:cfg};
}

const pmodSaved=JSON.stringify(PMOD.primOpen||{});
const txt=el=>(el&&el.innerText)||'';
function runUI(Y,mo,day,per,tweak,fn){
  const F=fixture(Y);
  KEYS.forEach(k=>{ if(k in F) state[k]=F[k]; });
  state.activeFiscalYear=Y; state.personelTab='prim'; state.personelPeriod=per; state.tab='personel';
  state.testMode=true; state.sandbox=true;
  // Giriş yapılmamış (yerel) sayfada render() giriş formunu çizer ve kartlar bulunamaz: uygulama ekranı taklit edilir, sonra geri yüklenir.
  if(!state.currentUser || state.view!=='app'){ state.view='app'; state.loading=false; state.currentUser={isAdmin:true, displayName:'ZT Yönetici', email:'zt-yon@test.local'}; }
  F.users.forEach(u=>PMOD.primOpen[u.email]=true);
  db.collection=function(){ throw new Error('ZT: veritabanı erişimi engellendi'); };
  setNow(Y,mo,day);
  try{ if(tweak) tweak(); render(); fn(); }
  catch(e){ fail++; res.push(per+' EKRAN HATA: '+e.message+' '+String(e.stack||'').split('\n')[1]); }
  finally{
    const ov=document.getElementById('ip-print-overlay'); if(ov) ov.remove();
    window.Date=RD; db.collection=dbColl;
    KEYS.forEach(k=>{ if(had[k]) state[k]=saved[k]; else delete state[k]; });
    PMOD.primOpen=JSON.parse(pmodSaved);
  }
}
const has=(tag,hay,needle)=>{ if(hay.indexOf(needle)>=0) pass++; else { fail++; res.push(tag+' ekranda yok: "'+needle+'"'); } };
const hasNot=(tag,hay,needle)=>{ if(hay.indexOf(needle)<0) pass++; else { fail++; res.push(tag+' ekranda olmamalı: "'+needle+'"'); } };
function cardText(name){
  const all=[...document.querySelectorAll('div')].filter(d=>d.children.length===0 && d.textContent===name);
  if(!all.length) return '';
  let c=all[0]; for(let i=0;i<6 && c;i++){ if(c.style && c.style.borderRadius==='12px') return txt(c); c=c.parentElement; }
  return '';
}
const pct=v=>Math.round((v||0)*100)+'%';
function checkCards(per, extra){
  state.users.filter(u=>/^ZT /.test(u.displayName)).forEach(u=>{
    const pr=personelPrim(u,per), t=cardText(u.displayName), tag=per+' '+u.displayName;
    if(!t){ fail++; res.push(tag+' kartı bulunamadı'); return; }
    has(tag,t,'Skor '+pct(pr.skor)); has(tag,t,'Eşik skoru '+pct(pr.skorGate)); has(tag,t,'Kapsam '+pct(pr.coverage));
    has(tag,t,pr.pass?eur(pr.thisQuarterPayable):'Prim yok');
    if(!pr.pass) has(tag,t,'Prim kapısı kapalı — '+pr.failReason);
    has(tag,t,'Tam Prim: '+eur(pr.base)+' /yıl ('+(pr.baseSource==='kisi'?'kişiye özel':'departman')+')');
    pr.avail.forEach(r=>{ has(tag+' '+r.kod,t,r.label); has(tag+' '+r.kod,t,eur(pr.breakdown[r.kod]||0)); });
    has(tag,t,'Taban (kümülatif)'); has(tag,t,eur(pr.baseAmount));
    has(tag,t,eur(pr.earnedToDate)); has(tag,t,eur(pr.paidBefore));
    if(pr.carry>0) has(tag,t,'Fazla avans → devir'); else hasNot(tag,t,'Fazla avans');
    if(pr.overAmount>0) has(tag,t,'Aşım (Aralık — hak edildi)'); else hasNot(tag,t,'Aşım (Aralık');
    if(pr.overForecast>0) has(tag,t,'Aşım tahmini'); else hasNot(tag,t,'Aşım tahmini');
    if(pr.missing.length) has(tag,t,'veri olmadığı için prime girmiyor ('+pr.missing.length+' kriter)');
    if(extra) extra(u,pr,t,tag);
  });
}
function checkBordro(per){
  state.users.filter(u=>/^ZT /.test(u.displayName)).forEach(u=>{
    const pr=personelPrim(u,per), tag=per+' bordro '+u.displayName;
    printPrimBordro(u,per);
    const ov=document.getElementById('ip-print-overlay'); const t=txt(ov);
    if(!ov){ fail++; res.push(tag+' açılmadı'); return; }
    has(tag,t,'ÇEYREKLİK PRİM BORDROSU'); has(tag,t,u.displayName); has(tag,t,pr.year+'-Q'+pr.quarter);
    const deneme=primDenemeYili(pr.year), etiket=_quarterClosed(pr.year,pr.quarter)?'Bu çeyrek ödenecek':'Bu çeyrek tahmini';
    has(tag,t,deneme?'deneme yılı — formülle prim ödenmez':(pr.pass?'Prim kapısı açık':'Prim kapısı kapalı'));
    has(tag,t,'%'+Math.round((pr.skorGate||0)*100)+' / %'+Math.round((pr.cfg.threshold||0)*100)+' · kapsam %'+Math.round((pr.coverage||0)*100));
    has(tag,t,(pr.baseSource==='kisi'?'kişiye özel':'departman tutarı'));
    pr.avail.forEach(r=>{ has(tag+' '+r.kod,t,r.label); });
    const rowsT=[...ov.querySelectorAll('tr')].map(x=>txt(x));
    pr.avail.forEach(r=>{ const row=rowsT.find(x=>x.indexOf(r.label)===0); if(!row){fail++;res.push(tag+' '+r.kod+' satırı yok');return;} has(tag+' '+r.kod,row,eur(pr.breakdown[r.kod]||0)); has(tag+' '+r.kod+' ağırlık',row,'%'+Math.round(r.weightEff*100)); });
    const sumRow=lbl=>rowsT.find(x=>x.indexOf(lbl)>=0)||'';
    has(tag,sumRow('Taban (kümülatif)'),eur(pr.baseAmount));
    has(tag,sumRow('Yıl başından hak edilen'),eur(pr.earnedToDate));
    has(tag,sumRow('Önceki çeyreklerde ödenen'),eur(pr.paidBefore));
    if(deneme){ has(tag,sumRow('ödeme yoktur'),'deneme yılı'); if(sumRow(etiket)){fail++;res.push(tag+' deneme yılında ödeme satırı var');} else pass++; }
    else has(tag,sumRow(etiket),eur(pr.pass?pr.thisQuarterPayable:0));
    if(pr.carry>0) has(tag,sumRow('Fazla avans'),eur(pr.carry));
    if(pr.overAmount>0) has(tag,sumRow('Aşım (Aralık)'),eur(pr.overAmount)); else hasNot(tag,t,'Aşım (Aralık)');
    if(pr.overForecast>0) has(tag,sumRow('Aşım tahmini'),eur(pr.overForecast));
    const pages=ov.querySelectorAll('.ipg-page, .rpg-page, .dc-page').length; if(pages>=1) pass++; else { fail++; res.push(tag+' sayfa yok'); }
    ov.remove();
  });
}
// Bu düzeneğin beklenen değerleri 2026 formülüdür. 2027+ kuralları (kademe, kalite eşiği, çeyrek puanı, eksik veri)
// gerçek kodla tests/prim-2027-*.js içinde sınanır.
[2026].forEach(Y=>{
  runUI(Y,12,31,Y+'-12',null,()=>{ checkCards(Y+'-12',(u,pr,t,tag)=>has(tag,t,'Q4 henüz kapanmadı')); checkBordro(Y+'-12'); });
  runUI(Y,11,30,Y+'-11',null,()=>{ checkCards(Y+'-11'); checkBordro(Y+'-11'); });
  runUI(Y,6,30,Y+'-06',null,()=>{ checkCards(Y+'-06'); checkBordro(Y+'-06'); });
  runUI(Y,12,31,Y+'-12',()=>{ state.profitStatus='loading'; },()=>{ const t=cardText(N.S1); has(Y+' kâr yok S1',t,'kâr verisi henüz yüklenmedi'); });
  runUI(Y,12,31,Y+'-12',()=>{ state.perfKpiStatus={[Y]:'fail'}; },()=>{
    ['H1','P1','D1'].forEach(k=>has(Y+' KPI yok '+k,cardText(N[k]),'ölçüm verisi (bütçe / revizyon / stok) alınamadı'));
    ['S1','T1','M1'].forEach(k=>hasNot(Y+' KPI yok '+k,cardText(N[k]),'ölçüm verisi'));
  });
  // Çeyrek kapandıktan sonra (ertesi yıl 5 Ocak): kayıt düğmesi açık, Kasım seçiliyken Q4 kaydı Aralık verisiyle
  runUI(Y,12,31,Y+'-12',()=>{ setNow(Y+1,1,5); },()=>{ const t=cardText(N.T1); hasNot(Y+' kapanmış çeyrek',t,'henüz kapanmadı');
    const b=[...document.querySelectorAll('button')].find(x=>x.textContent.indexOf('Çeyrek Primini Kaydet')>=0 && cardText(N.T1) && x.closest('div[style*="border-radius: 12px"]') && txt(x.closest('div[style*="border-radius: 12px"]')).indexOf(N.T1)>=0);
    // 28 Aralık 2026: 2026 deneme yılı (kayıt kapalı); 2027'de önceki çeyrekler kayıtlı olunca açılır (fikstürde T1'e Q1–Q3 eklenir)
    const beklenen=Y<2027?'0.6':'1';
    if(b && b.style.opacity===beklenen) pass++; else { fail++; res.push(Y+' kapanmış çeyrek T1 kaydet düğmesi beklenen görünümde değil'); } });
  runUI(Y,11,30,Y+'-11',()=>{ setNow(Y+1,1,5); },()=>{ const q=personelPrim(state.users.find(u=>u.displayName===N.S2),Y+'-12'); has(Y+' Kasım seçili S2',cardText(N.S2),'kaydı çeyreğin son ayı ('+Y+'-12) verisiyle yapılır: '+eur(q.thisQuarterPayable)); });
});
render();
const after={opp:(state.opportunities||[]).length,tasks:(state.tasks||[]).length,ev:(state.evaluations||[]).length,users:(state.users||[]).length};
const restoreOk=JSON.stringify(before)===JSON.stringify(after) && window.Date===RD && db.collection===dbColl && !(state.users||[]).some(u=>/^ZT /.test(u.displayName||'')) && !document.body.innerText.includes('ZT Satış') && !document.getElementById('ip-print-overlay');
return JSON.stringify({pass,fail,restoreOk,before,after,failures:res.slice(0,60)},null,1);
})()
