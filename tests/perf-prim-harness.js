// TARAYICI DÜZENEĞİ: Node ile çalışmaz. Canlı CRM'de yönetici olarak giriş yapıp bu dosyanın tamamını geliştirici konsoluna yapıştırın
// (ya da Claude Chrome'da javascript ile çalıştırır). Veritabanına yazmaz: db.collection engellenir, state ve saat her senaryodan sonra geri yüklenir.
// Sonuç JSON: pass / fail / restoreOk (canlı veri değişmedi mi) / failures.
(function(){
if(typeof state==='undefined' || typeof db==='undefined'){ console.log('Bu düzenek canlı CRM sayfasında (tarayıcı konsolu) çalışır; Node ile çalışmaz. Dosyanın başındaki nota bakın.'); return 'TARAYICI_GEREKLI'; }
const RD=Date;
const KEYS=['users','tasks','opportunities','proposals','services','maintenances','visits','appointments','fieldReports','evaluations','targetsByYear','profitByRep','revenueByRep','profitStatus','perfKpi','perfKpiStatus','primLedger','strategy','evalConfig','testMode','sandbox'];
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
    perfKpi:{[Y]:kpi},perfKpiStatus:{[Y]:'ok'},primLedger:{[Y]:{[E('S1')]:{quarters:{1:{amount:300},2:{amount:2000}}}}},
    strategy:{targetSectors:['Enerji'],targetSegment:'',minProjectSize:50000},evalConfig:cfg};
}
function run(Y,mo,day,fn){
  const F=fixture(Y);
  KEYS.forEach(k=>{ if(k in F) state[k]=F[k]; });
  state.testMode=true; state.sandbox=true;
  db.collection=function(){ throw new Error('ZT: veritabanı erişimi engellendi'); };
  setNow(Y,mo,day);
  try{ fn(F); }catch(e){ fail++; res.push(Y+'-'+mo+' HATA: '+e.message); }
  finally{
    window.Date=RD; db.collection=dbColl;
    KEYS.forEach(k=>{ if(had[k]) state[k]=saved[k]; else delete state[k]; });
  }
}
const Uf=k=>state.users.find(u=>u.displayName===N[k]);
function crit(per,k,exp){
  const sc=personelScore(Uf(k),per);
  sc.rows.forEach(r=>{ if(!(r.kod in exp)){ fail++; res.push(per+' '+k+' '+r.kod+' beklenmeyen kriter'); return; } chk(per+' '+k+' '+r.kod, exp[r.kod], r.oran); });
  Object.keys(exp).forEach(kd=>{ if(!sc.rows.find(r=>r.kod===kd)){ fail++; res.push(per+' '+k+' '+kd+' kriter yok'); } });
  chk(per+' '+k+' Σetkin ağırlık',1,sc.rows.reduce((a,r)=>a+r.weightEff,0));
  let es=0,eg=0,ec=0; sc.rows.forEach(r=>{ const e=exp[r.kod]; if(e!=null){ es+=r.weight*e; eg+=r.weight*Math.min(e,1); ec+=r.weight; } });
  chk(per+' '+k+' skor',es,sc.skor); chk(per+' '+k+' eşik skoru',eg,sc.skorGate); chk(per+' '+k+' kapsam',ec,sc.coverage);
  return {es,eg,ec};
}
const GD=.4*.8+.4*.6+.2/3;
const E27={
    S1:{birey_hedef:.5,karlilik:.75,sirket_hedef:.475,teklif_takip:.5,aktivite:19/24,hedefe_yonelim:.6,gorev_disiplin:GD,yonetici:.7},
    H1:{termin_uyum:.2/((4+1/7)/8),proje_butce:.85,isg_disiplin:.5,iscilik_kalite:2/3,saha_rapor:.6,malzeme_verim:.9,gorev_disiplin:GD,yonetici:.6},
    T1:{servis_hedef:.75,cozum_suresi:.5,periyodik_bakim:.5,acik_servis:.75,ilk_cozum:.5,gorev_disiplin:GD,yonetici:.8},
    P1:{teklif_katki:.5,km_tasi:.5,kesif_sure:.5,teknik_dogruluk:.75,gorev_disiplin:GD,yonetici:.6},
    M1:{tahsilat:.5,faturalama:1,siparis_takip:.5,yasal_takvim:.5,gorev_disiplin:GD,evrak_duzen:.9,yonetici:1},
    D1:{sayim_dogruluk:.8,sevk_sure:1/3,mal_kabul:.5,depo_duzen:.7,gorev_disiplin:GD,evrak_duzen:.6,yonetici:.8},
  };
const EXP={2026:E27,2027:E27};
// Bu düzeneğin beklenen değerleri 2026 formülüdür. 2027+ kuralları (kademe, kalite eşiği, çeyrek puanı, eksik veri)
// gerçek kodla tests/prim-2027-*.js içinde sınanır.
[2026].forEach(Y=>{
  // Aralık (yıl sonu): tüm kriterler + prim
  run(Y,12,31,()=>{
    const per=Y+'-12';
    Object.keys(EXP[Y]).forEach(k=>{
      const x=crit(per,k,EXP[Y][k]);
      const pr=personelPrim(Uf(k),per);
      const base=k==='S1'?3000:2000;
      const passE=x.eg>=0.5 && x.ec>=0.70;
      chk(per+' '+k+' prim kapısı',passE?1:0,pr.pass?1:0);
      chk(per+' '+k+' taban',base,pr.base);
      const earned=passE?base*x.eg:0;
      chk(per+' '+k+' hak ediş',earned,pr.earnedToDate);
      if(k==='S1'){ chk(per+' S1 kişiye özel taban', 1, pr.baseSource==='kisi'?1:0); chk(per+' S1 önceki ödeme',2300,pr.paidBefore); chk(per+' S1 bu çeyrek',Math.max(0,earned-2300),pr.thisQuarterPayable); chk(per+' S1 devir',Math.max(0,2300-earned),pr.carry); }
      else chk(per+' '+k+' bu çeyrek',earned,pr.thisQuarterPayable);
      chk(per+' '+k+' kpiMissing',0,pr.kpiMissing?1:0); chk(per+' '+k+' profitMissing',0,pr.profitMissing?1:0);
    });
    // S2: N/A + aşım (Aralık'ta hak edilir)
    const s2=personelPrim(Uf('S2'),per), wB=.35/.45, wY=.10/.45;
    chk(per+' S2 N/A sayısı',6,s2.naRows.length);
    chk(per+' S2 Σetkin ağırlık',1,s2.rows.reduce((a,r)=>a+r.weightEff,0));
    chk(per+' S2 birey etkin ağırlık',wB,s2.rows.find(r=>r.kod==='birey_hedef').weightEff);
    chk(per+' S2 skor (ham)',wB*1.5+wY,s2.skor); chk(per+' S2 eşik skoru (tavanlı)',1,s2.skorGate); chk(per+' S2 kapsam',1,s2.coverage);
    chk(per+' S2 taban hak ediş',2000,s2.baseAmount); chk(per+' S2 aşım primi',2000*wB*.5,s2.overAmount); chk(per+' S2 toplam',2000+2000*wB*.5,s2.earnedToDate);
  });
  // Kasım: aşım yalnız tahmin, yönetici puanı henüz yok
  run(Y,11,30,()=>{
    const per=Y+'-11', wB=.35/.45;
    const s2=personelPrim(Uf('S2'),per);
    chk(per+' S2 birey (pace tavan 1.5)',1.5,s2.rows.find(r=>r.kod==='birey_hedef').oran);
    chk(per+' S2 yönetici yok',null,s2.rows.find(r=>r.kod==='yonetici').oran);
    chk(per+' S2 kapsam',wB,s2.coverage); chk(per+' S2 prim kapısı',1,s2.pass?1:0);
    chk(per+' S2 hak ediş',2000*wB,s2.earnedToDate); chk(per+' S2 aşım (hak ediş)',0,s2.overAmount); chk(per+' S2 aşım tahmini',2000*wB*.5,s2.overForecast);
  });
  // Haziran: geçen süre oranı (6/12), pace tavanı, eşik skoru tavanı
  run(Y,6,30,()=>{
    const per=Y+'-06';
    const e=Y>=2026
      ? {servis_hedef:1.5,cozum_suresi:.5,periyodik_bakim:.5,acik_servis:2/3,ilk_cozum:.5,gorev_disiplin:.4*1+.4*.75+.2/3,yonetici:null}
      : {servis_hedef:1.5,cozum_suresi:.5,periyodik_bakim:.5,acik_servis:2/3,ilk_cozum:null,gorev:1,gorev_dogruluk:1/3,yonetici:null};
    const x=crit(per,'T1',e);
    const pr=personelPrim(Uf('T1'),per);
    let ratio=0; pr.rows.forEach(r=>{ const v=e[r.kod]; if(v==null) return; ratio+= r.kod==='servis_hedef' ? r.weight*.75 : r.weight*Math.min(v,1)*.5; });
    chk(per+' T1 prim kapısı',(x.eg>=.5&&x.ec>=.7)?1:0,pr.pass?1:0);
    chk(per+' T1 hak ediş',2000*ratio,pr.earnedToDate);
  });
  // 23.12.2026: "📋 Saha raporu gir" görevi (perfDisi) ve yeni plana taşınan görev (planMoved) Görev disiplinine girmez
  run(Y,12,31,()=>{
    const per=Y+'-12', extra=(x)=>Object.assign({fiscalYear:Y,createdAt:Y+'-01-01',assignedTo:N.H1,title:'Saha raporu gir',dueDate:Y+'-12-01',completedAt:null,status:'yapilacak',context:'proje',lockStage:'yok'},x);
    state.tasks=state.tasks.concat([extra({id:'zt-sr1',dedupeKey:'saha_rapor_zt-ph_'+Y+'-11-28',perfDisi:true}), extra({id:'zt-sr2',dedupeKey:'saha_rapor_zt-ph_'+Y+'-11-20',perfDisi:true,status:'tamamlandi',completedAt:Y+'-12-20',dueDate:Y+'-11-21'}), extra({id:'zt-pm',planMoved:true,status:'onaylandi',completedAt:Y+'-12-10',dueDate:Y+'-11-01'})]);
    chk(per+' H1 görev disiplini: saha raporu görevi sayılmaz',GD,personelScore(Uf('H1'),per).rows.find(r=>r.kod==='gorev_disiplin').oran);
    state.tasks=state.tasks.map(t=>t.id==='zt-sr1'?Object.assign({},t,{perfDisi:false}):t);
    const g=personelScore(Uf('H1'),per).rows.find(r=>r.kod==='gorev_disiplin').oran;
    if(g!=null && g<GD-1e-4) pass++; else { fail++; res.push(per+' H1 kontrol: perfDisi olmayan geciken görev disiplini düşürmeli ('+g+')'); }
  });
  // Teklif Programı verisi yüklenemedi → prim kaydı kapalı
  run(Y,12,31,()=>{
    state.perfKpiStatus={[Y]:'fail'};
    const pr=personelPrim(Uf('D1'),Y+'-12');
    chk(Y+' KPI yok → D1 kpiMissing',1,pr.kpiMissing?1:0);
    chk(Y+' KPI yok → D1 sayım boş',null,pr.rows.find(r=>r.kod==='sayim_dogruluk').oran);
    chk(Y+' KPI yok → D1 kapsam',.45,pr.coverage); chk(Y+' KPI yok → D1 prim kapısı',0,pr.pass?1:0);
  });
  // Kâr verisi yüklenemedi → prim kaydı kapalı
  run(Y,12,31,()=>{ state.profitStatus='loading'; chk(Y+' kâr verisi yok → S1 profitMissing',1,personelPrim(Uf('S1'),Y+'-12').profitMissing?1:0); });
  // Proje bütçesi: harcama yoksa ölçülmez
  run(Y,12,31,()=>{
    state.perfKpi[Y].projects.QH.shippedCostEur=0; state.fieldReports=state.fieldReports.map(f=>Object.assign({},f,{budgetSpent:0}));
    chk(Y+' bütçe: harcama yok → null',null,personelScore(Uf('H1'),Y+'-12').rows.find(r=>r.kod==='proje_butce').oran);
  });
  // Proje bütçesi: ilerlemeye göre (plan 10000 × %20 = 2000; sevk 1000; saha 1500 → 2500/2000 = 1,25 → 0,75)
  run(Y,12,31,()=>{
    state.perfKpi[Y].projects.QH.shippedCostEur=1000;
    chk(Y+' bütçe: ilerlemeye göre aşım',.75,personelScore(Uf('H1'),Y+'-12').rows.find(r=>r.kod==='proje_butce').oran);
    const b=projBudgetInfo(state.opportunities.find(o=>o.id==='zt-ph'),Y+'-12-31');
    chk(Y+' bütçe: beklenen',2000,b.expected); chk(Y+' bütçe: gerçekleşen',2500,b.actual);
  });
  // Proje bütçesi: erken malzeme sevki aşım sayılmaz (sevk 8000 > plan×%20 → beklenen = 8000; 8000+1500 → 9500/8000)
  run(Y,12,31,()=>{
    state.perfKpi[Y].projects.QH.shippedCostEur=8000;
    chk(Y+' bütçe: erken sevk tabanı',2-9500/8000,personelScore(Uf('H1'),Y+'-12').rows.find(r=>r.kod==='proje_butce').oran);
  });
});
// Tasarım ağırlıkları toplamı = 1
Object.keys(DEFAULT_EVAL_CONFIG).forEach(dp=>{
  chk('2026 '+dp+' ağırlık toplamı',1,(DEFAULT_EVAL_CONFIG[dp].criteria||[]).reduce((a,c)=>a+c.weight,0));
  chk('2027 '+dp+' ağırlık toplamı',1,(EVAL_CRITERIA_2027[dp]||[]).reduce((a,c)=>a+c.weight,0));
});
const after={opp:(state.opportunities||[]).length,tasks:(state.tasks||[]).length,ev:(state.evaluations||[]).length,users:(state.users||[]).length};
const restoreOk=JSON.stringify(before)===JSON.stringify(after) && window.Date===RD && db.collection===dbColl && !(state.users||[]).some(u=>/^ZT /.test(u.displayName||''));
const cfgDiff=[]; const live=saved.evalConfig||{};
Object.keys(live).forEach(dp=>{ const lc=(live[dp]&&live[dp].criteria)||[], dc=(DEFAULT_EVAL_CONFIG[dp]||{}).criteria||[];
  const s=a=>a.map(c=>c.kod+':'+c.weight).join(','); if(lc.length && s(lc)!==s(dc)) cfgDiff.push(dp+' | canlı: '+s(lc)+' | kod: '+s(dc)); });
return JSON.stringify({pass,fail,restoreOk,before,after,failures:res.slice(0,80),cfgDiff},null,1);
})()
