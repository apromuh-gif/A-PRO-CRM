// İcra planı v2 + aşama kilidi: görev açılışı, iş günü hesabı, kilitler, yönetici istisnası, kapatma, kontrol maddeleri.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const between=(a,b)=>{ const i=html.indexOf(a), j=html.indexOf(b,i); assert(i>=0&&j>i,a); return html.slice(i,j); };
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const one=re=>{ const m=html.match(re); assert(m,String(re)); return m[0]+'\n'; };
// 23.12.2026: onay yetkisi (taskCanApprove) taskApprove/taskRevise içinde kullanılır.
const _onayDeps=(h=>{ const L=n=>{ const i=h.indexOf('function '+n+'('); return h.slice(i,h.indexOf('\n',i)+1); }; const F=n=>{ const i=h.indexOf('function '+n+'('); return h.slice(i,h.indexOf('\n}\n',i)+3); }; return L('_normName')+L('_sameName')+L('_taskGiver')+F('taskCanApprove'); })(html);
const src=[ one(/^const PROJECT_STAGES = .*$/m), between('const PROJECT_STAGE_META','const PROJECT_STAGE_TEMPLATES'), between('const TR_DINI_TATIL','const IP_MAX_HAFTA'),
  between('// AŞAMA KAPISI','const PROJECT_STAGES'), between('// ================= İCRA PLANI v2','// ================= /İCRA PLANI v2'),
  between('// ================= PROJE UYARILARI','// ================= /PROJE UYARILARI'),
  between('// ================= SIRALI İCRA','// ================= /SIRALI İCRA'),
  between('// ================= PROJE SORUMLULARI','// ================= /PROJE SORUMLULARI'),
  between('function ipRevSt','async function _ipSetRev'), ...['taskDueLimit','ipNormPlan','ipNewRow','ipProgress','ipRowWeeks','ipWeeks','ipSaveRevision','_taskFormGate','_taskRevGate','taskApprove','ipRemindApproval','ipLabel','ipApplies','ipZorunlu','_ipSetRev','_ipTasks','ipApprove','ipReturn','ipList','ipNextDue','hkDay','_retiredStageTask','projAdvance','projClose','projStart','projSetSiteLead','autoCreateTask','_toDate','_addDays','_ymd','_isSaneISODate','normTask','_taskCtx','taskIsClosed','taskIsOverdue'].map(n=>n==='_ymd'?one(/^function _ymd\(.*$/m):n==='_addDays'?one(/^function _addDays\(.*$/m):fn(n)), fn('_toISO'),
  between('const TASK_STATUS_META','const TASK_KANBAN_COLUMNS'),
].join('\n')+'\nthis.PLAN_ITEMS=PLAN_ITEMS;'+'\n'+_onayDeps;

function mk({tasks=[], opp={}, now='2027-01-04', admin=false, confirmAns=true, promptAns=''}={}){
  const log={alerts:[], prompts:[], saved:[]};
  const o=Object.assign({id:'p', title:'Rivulis', stage:'KAZANILDI', execActive:true, execStage:'satinalma', execSiteLead:'Servet', hakedisGunu:15, execStartedAt:'2027-01-04', isProgramiRevs:[{no:0, st:'onayli', date:'2027-01-04'}]}, opp);
  const ctx={ console, window:{}, today:()=>now, sorumluTutarsizlikSync:()=>{}, _isSaneISODate:null,
    state:{tasks, opportunities:[o], users:[{displayName:'Erkan', isAdmin:true}], currentUser:{displayName:admin?'Erkan':'Servet', isAdmin:admin}, testMode:true, trash:{tasks:[]}},
    projStage:x=>x.execStage||'teknik', _diffDays:d=>Math.round((new Date(d)-new Date(ctx.today()))/864e5), _projStageIndex:s=>['teknik','satinalma','saha','montaj','hakedis'].indexOf(s), projIsActive:x=>x.execActive===true&&!x.execClosedAt, IP_OZELLIK_TARIHI:'2026-11-01', IP_MAX_HAFTA:104, IP_PH_KEYS:['A'], genId0:0, IP_ILK_PROGRAM_GUN:7, IP_REVIZYON_GUN:15,
    _custName:()=>'', leastBusyInDept:d=>'kisi-'+d, deptParent:d=>d, defaultNeedsApproval:()=>true, activeFiscalYear:()=>2027, recordYear:()=>2027, genId:()=>'g'+Math.random(), stamp:()=>({}), showToast:()=>{},
    alert:m=>log.alerts.push(m), confirm:()=>confirmAns, prompt:m=>{log.prompts.push(m); return promptAns;},
    _oppPatch:async(x,p)=>{ ctx.state.opportunities=ctx.state.opportunities.map(y=>y.id===x.id?Object.assign({},y,p):y); },
    ensureSiteLead:async x=>x.execSiteLead, suggestStageTasks:async()=>{ log.suggested=true; }, projectScheduleSync:async()=>{},
    clHasFreshCompleted:()=>true, sfHasFreshCompleted:()=>true, _addMonth:d=>d, _bizOffsetDay:()=>'2027-01-11', _offsetDay:()=>'2027-01-11', _hkCur:()=>ctx.state.opportunities[0], hkList:x=>x.hakedisler||[], hkDay:x=>x.hakedisGunu||0, hkPeriodLabel:x=>x, ipList:x=>x.isProgramiRevs||[], ipApplies:x=>x.execActive===true&&!x.execClosedAt, tl:v=>v, hkSummary:()=>({count:0,total:0,paid:0,pending:0}), tl:v=>String(v),
    showNotification:()=>{}, playBeep:()=>{}, _triggerTaskChain:()=>{}, _taskParentClosed:()=>false, render:()=>{}, _toTR:d=>d, taskReassign:async()=>{},
    personelSaveDoc:async(c,d)=>{ log.saved.push(d); const a=(ctx.state[c]||[]).filter(x=>x.id!==d.id); ctx.state[c]=a.concat([d]); },
    setState:p=>Object.assign(ctx.state,p) };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return {ctx, log, o:()=>ctx.state.opportunities[0]};
}
const task=(title, extra)=>Object.assign({id:title, title, assignedTo:'Emrah', linkType:'opportunity', linkId:'p', execStage:'satinalma', status:'yapilacak'}, extra);
const sevk=()=>task('Sevkiyat / teslim takibi');
const stages=r=>r.log.saved.filter(x=>x.execStage && x.stage).map(x=>x.execStage);

(async()=>{
  // Rivulis (eski plan): sevkiyat saha hazırlığı durdurmaz, montajı durdurur (devreden görev dahil)
  let r=mk({tasks:[sevk()]}); await r.ctx.projAdvance(r.o()); assert.deepStrictEqual(stages(r),['saha']);
  r=mk({tasks:[sevk()], opp:{execStage:'saha'}}); await r.ctx.projAdvance(r.o()); assert.deepStrictEqual(stages(r),[]);
  // Engel varsa alert yerine "Ne yapılmalı" penceresi açılır: her iş için sorumlu + adımlar
  assert.strictEqual(r.ctx.state.modal.type,'projGecis'); assert.strictEqual(r.ctx.state.modal.target,'montaj');
  { const it=r.ctx.projGateItems(r.o(),'montaj'); assert.strictEqual(it.length,1); assert.strictEqual(it[0].title,'Sevkiyat / teslim takibi'); assert.strictEqual(it[0].who,'Emrah');
    assert(it[0].steps.some(s=>s.includes('Emrah görev penceresinde "✓ Tamamladım"'))); assert(!it[0].steps.some(s=>s.includes('✅ Onayla')),'onay gerekmeyen görevde onay adımı yok'); assert.strictEqual(it[0].taskId,'Sevkiyat / teslim takibi'); }
  assert.strictEqual(r.log.alerts.length+r.log.prompts.length,0,'alert/prompt yok');
  // Tanınmayan elle görev kendi aşamasından sonrakini kilitler; kesin kabul hiç kilitlemez
  r=mk({tasks:[task('Özel iş')]}); await r.ctx.projAdvance(r.o()); assert.deepStrictEqual(stages(r),[]);
  r=mk({tasks:[task('Kesin kabul',{execStage:'hakedis'})], opp:{execStage:'hakedis'}}); await r.ctx.projClose(r.o()); assert(!r.ctx.state.modal,'engel yoksa pencere açılmaz');
  r=mk({tasks:[sevk()], opp:{execStage:'hakedis'}}); await r.ctx.projClose(r.o()); assert.strictEqual(r.ctx.state.modal.target,'kapat'); assert(r.ctx.projGateItems(r.o(),'kapat').every(x=>x.hard),'kapanışta gerekçeyle geçiş yok');
  { const x=mk({opp:{execStage:'hakedis'}}); x.ctx.clHasFreshCompleted=()=>false; x.ctx.sfHasFreshCompleted=()=>false; await x.ctx.projClose(x.o());
    const it=x.ctx.projGateItems(x.o(),'kapat'); assert.strictEqual(JSON.stringify(it.map(i=>i.title)),JSON.stringify(['Test / Devreye Alma Checklist (imzalı)','Servis-Devreye Alma Formu (imzalı)']));
    assert(it[0].steps[0].includes('📋 Formlar') && it[1].steps[1].includes('müşteri imzası')); assert.strictEqual(x.ctx.state.modal.target,'kapat'); }
  r=mk({tasks:[task('Fatura kesimi',{dedupeKey:'fatura_x', execStage:''})]}); await r.ctx.projAdvance(r.o()); assert.deepStrictEqual(stages(r),['saha'],'fatura aşamayı kilitlemez');
  // Yönetici istisnası: gerekçe zorunlu ve kayda geçer
  r=mk({tasks:[sevk()], opp:{execStage:'saha'}, admin:true}); await r.ctx.projAdvance(r.o()); assert.deepStrictEqual(stages(r),[]); assert.strictEqual(r.ctx.state.modal.type,'projGecis');
  r=mk({tasks:[sevk()], opp:{execStage:'saha'}}); await r.ctx.projAdvance(r.o(),'kaçak'); assert.deepStrictEqual(stages(r),[],'yönetici değilse gerekçe işlemez');
  r=mk({tasks:[sevk()], opp:{execStage:'saha', hakedisGunu:0}, admin:true}); await r.ctx.projAdvance(r.o(),'x'); assert.deepStrictEqual(stages(r),[],'hakediş günü gerekçeyle atlanmaz');
  r=mk({tasks:[sevk()], opp:{execStage:'saha'}, admin:true}); await r.ctx.projAdvance(r.o(),'işveren talebi');
  assert.strictEqual(r.log.saved[0].execStageHistory[0].override,'işveren talebi');

  // İş günü: hafta sonu ve 08–11.03.2027 (arife + bayram) sayılmaz
  r=mk();
  assert.strictEqual(r.ctx.bizAdd('2027-03-05',1),'2027-03-12');
  assert.strictEqual(r.ctx.bizAdd('2027-01-04',15),'2027-01-25');
  assert.strictEqual(r.ctx.bizAdd('2027-03-12',-1),'2027-03-05');

  // Yeni plan: kazanım günü yalnız ofis/saha başlangıç görevleri; iş başı girilmeden İSG/mobilizasyon açılmaz
  r=mk({opp:{execActive:false, execStartedAt:'', execStage:''}}); await r.ctx.projStart(r.o());
  assert.strictEqual(r.o().planV,2); assert(!r.log.suggested);
  const keys=()=>r.ctx.state.tasks.map(t=>t.planKey).sort();
  assert.deepStrictEqual(keys(),['baslangic','sahaplan','satinalma','tasarim']);
  const byKey=k=>r.ctx.state.tasks.find(t=>t.planKey===k);
  assert.strictEqual(byKey('tasarim').dueDate,'2027-01-25'); assert.strictEqual(byKey('tasarim').lockStage,'montaj');
  assert.strictEqual(byKey('tasarim').needsApproval,false); assert.strictEqual(byKey('satinalma').needsApproval,true);
  assert.strictEqual(byKey('sahaplan').assignedTo,'Servet'); assert(byKey('tasarim').checklist.length===5);
  await r.ctx.planSync(); assert.strictEqual(r.ctx.state.tasks.length,4,'tekrar çalışınca çift görev yok');
  // Henüz açılmamış plan görevi de kilitler; kapsam dışı olan kilitlemez
  const missing=t=>r.ctx.projBlockers(r.o(),t).filter(x=>x.missing).map(x=>x.title);
  assert(missing('saha').includes('İSG ve saha mobilizasyonu'));
  assert(missing('montaj').includes('Sevkiyat ve teslim takibi') && !missing('montaj').includes('İmalat ve montaj'));
  await r.ctx._oppPatch(r.o(),{planNA:{isg:true}}); assert(!missing('saha').includes('İSG ve saha mobilizasyonu'));
  // Kontrol maddeleri ve iş başı tarihi olmadan kapatılamaz
  assert(r.ctx._planTaskGate(byKey('tasarim')).includes('5 kontrol'));
  const bas=Object.assign({}, byKey('baslangic'), {checklist:[]});
  assert(r.ctx._planTaskGate(bas).includes('sorumluları'),'önce sorumlu onayı');
  await r.ctx._oppPatch(r.o(),{planOwnersOk:true}); assert(r.ctx._planTaskGate(bas).includes('iş başı'));
  // İş başı girilince: İSG açılış penceresi (İB−10) gelmeden açılmaz, gelince açılır
  await r.ctx._oppPatch(r.o(),{planNA:{}, planIB:'2027-03-01', planMB:'2027-03-15'}); await r.ctx.planSync(); assert(!byKey('isg'));
  r.ctx.today=()=>'2027-02-15'; await r.ctx.planSync();
  assert.strictEqual(byKey('isg').dueDate,'2027-02-25'); assert(!byKey('sevkiyat'),'satın alma bitmeden sevkiyat açılmaz');
  // Satın alma kapanınca sevkiyat açılır
  r.ctx.state.tasks=r.ctx.state.tasks.map(t=>t.planKey==='satinalma'?Object.assign({},t,{status:'onaylandi'}):t);
  await r.ctx.planSync(); assert.strictEqual(byKey('sevkiyat').dueDate,'2027-03-05');
  // Silinen plan görevi kapsam dışı yazılır: çöp boşalsa da kilitlemez ve yeniden açılmaz
  await r.ctx.planMarkWaived(byKey('test')||{planKey:'kabul', linkId:'p'}); r.ctx.state.trash={tasks:[]};
  assert(!missing('kapat').includes('Teslim ve geçici kabul'));
  // Yeni planda hakediş günü ilk aşama geçişinde istenmez, sahaya çıkarken istenir
  r=mk({opp:{planV:2, execStage:'teknik', hakedisGunu:0, planNA:{baslangic:true}}}); await r.ctx.projAdvance(r.o()); assert(!r.ctx.state.modal);
  r=mk({opp:{planV:2, execStage:'satinalma', hakedisGunu:0}}); await r.ctx.projAdvance(r.o()); { const it=r.ctx.projGateItems(r.o(),'saha'); assert.strictEqual(it[0].title,'Hakediş günü seçilmemiş'); assert(it[0].hard && it[0].steps[0].includes('HAKEDİŞ GÜNÜ')); assert.strictEqual(r.ctx.state.modal.type,'projGecis'); }
  // Yeni plana geçiş: eski görevler taşınır, yapıldı/kapsam dışı sayılanlar açılmaz, aşama ve performans etkilenmez
  { const old=(id,title,x={})=>Object.assign({id, title, linkType:'opportunity', linkId:'p', status:'yapilacak', assignedTo:'Emrah', dueDate:'2026-12-01', needsApproval:false}, x);
    r=mk({admin:true, opp:{execStage:'satinalma', hakedisGunu:5}, tasks:[ old('s','Sözleşme / iş emri açılışı',{status:'onaylandi'}), old('h','Hidrolik hesap / sistem tasarımı',{status:'onaylandi'}),
      old('v','Sevkiyat / teslim takibi',{execStage:'satinalma'}), old('hk','Hakediş dosyası — X',{dedupeKey:'hakedis_p_1', execStage:'hakedis'}) ]});
    const c=r.ctx, o=()=>r.o(), d=c.planGecSuggest(o());
    assert.strictEqual(d.items.baslangic.status,'done'); assert.strictEqual(d.items.tasarim.status,'done'); assert.strictEqual(d.items.sevkiyat.status,'ongoing'); assert.strictEqual(d.items.sevkiyat.owner,'Emrah');
    assert.strictEqual(d.items.sahaplan.status,''); assert.strictEqual(d.items.montaj.status,'later'); assert(d.items.sevkiyat.due>=c.today());
    assert(c.planGecError(o(),d).includes('İş başı')); d.ib='2027-01-25'; d.mb='2027-02-01'; assert(c.planGecError(o(),d).includes('durum seçilmelidir'));
    d.items.satinalma.status='done'; d.items.sahaplan.status='done'; d.items.isg.status='na'; d.items.teslim.status='done';
    d.items.sevkiyat.status='later'; assert(c.planGecError(o(),d).includes('açık eski görev')); d.items.sevkiyat.status='ongoing';
    assert.strictEqual(await c.planGecApply('p',d), true);
    const L=()=>c.state.tasks, moved=L().find(t=>t.id==='v'), neu=L().find(t=>t.planKey==='sevkiyat');
    assert(moved.status==='onaylandi' && moved.planMoved); assert.strictEqual(L().find(t=>t.id==='hk').status,'yapilacak');
    assert(neu.assignedTo==='Emrah' && neu.lockStage==='montaj' && neu.checklist.some(x=>x.t.startsWith('Eski görev:')));
    assert.deepStrictEqual(Array.from(L().filter(t=>t.planKey), t=>t.planKey), ['sevkiyat']);
    assert.strictEqual(o().planV,2); assert.strictEqual(o().execStage,'saha','engel kalmayınca aşama kendiliğinden ilerler');
    assert.deepStrictEqual(Array.from(c.projBlockers(o(),'saha')),[]); assert.strictEqual(c.projBlockers(o(),'montaj').length,1);
    assert.strictEqual(await c.planGecApply('p',d), false, 'ikinci kez uygulanmaz'); }
  // Eski mobilizasyon görevi İSG'ye taşınır; üstten sorumlu değişimi satıra yansır; bitmiş-onaysız iş performansta kalır
  { r=mk({admin:true, opp:{execStage:'satinalma'}, tasks:[
      task('Şantiye mobilizasyonu',{id:'m', dedupeKey:'mobilizasyon_p', assignedTo:'Ayca'}), task('Malzeme siparişi',{id:'ms', status:'tamamlandi', needsApproval:true, completedAt:'2026-12-30'}) ]});
    const c=r.ctx, d=c.planGecSuggest(r.o());
    assert.deepStrictEqual(Array.from(d.items.isg.olds, t=>t.id),['m']); assert.strictEqual(d.items.isg.status,'ongoing'); assert.strictEqual(d.items.satinalma.status,'done');
    c.planGecSetRole(d,'idari','Yeni'); assert.strictEqual(d.items.isg.owner,'Yeni');
    d.ib='2027-01-25'; d.mb='2027-02-01'; for(const k of ['baslangic','tasarim','sahaplan','sevkiyat']) d.items[k].status='done';
    d.items.teslim.status='later';   // İSG açıkken saha teslimi "yapıldı" seçilemez
    assert.strictEqual(await c.planGecApply('p',d), true);
    const L=c.state.tasks;
    assert(L.find(t=>t.id==='m').planMoved); assert(!L.find(t=>t.id==='ms').planMoved && L.find(t=>t.id==='ms').status==='onaylandi' && L.find(t=>t.id==='ms').completedAt==='2026-12-30');
    assert.strictEqual(L.find(t=>t.planKey==='isg').assignedTo,'Yeni'); }
  // Yeni planda iş programı güncellemesi 15 günlük değil, aylık hakediş gününe bağlı
  r=mk({opp:{planV:2, hakedisGunu:28, isProgramiRevs:[{no:0,date:'2026-12-01'},{no:1,date:'2026-12-09'}]}}); assert.strictEqual(r.ctx.ipNextDue(r.o()),'2026-12-24');
  r=mk({opp:{planV:2, hakedisGunu:0, isProgramiRevs:[{no:0,date:'2027-01-05'}]}}); assert.strictEqual(r.ctx.ipNextDue(r.o()),'2027-01-20');
  r=mk({opp:{planV:2, isProgramiRevs:[]}}); assert.strictEqual(r.ctx.ipNextDue(r.o()),'2027-01-18');
  // İş programı yönetici onayı: saha sorumlusu onaylayamaz; iade gerekçeli; içerik değişince onay düşer; Saha planı onaysız kapanmaz
  { const plan={start:'2027-01-04', end:'2027-02-01', rows:[{phase:'A', name:'Kazı', sel:[0]}]};
    const mkIp=(admin)=>mk({admin, opp:{planV:2, isProgramiRevs:[{no:0, date:'2027-01-05', by:'Servet', plan}]}, tasks:[task('İş programı hazırla',{id:'ipt', dedupeKey:'is_programi_p_0', status:'tamamlandi', needsApproval:true})]});
    r=mkIp(false); assert.strictEqual(r.ctx.ipRevSt(r.o().isProgramiRevs[0]),'onay'); assert.strictEqual(await r.ctx.ipApprove('p',0), false); assert(!r.ctx.ipHasApproved(r.o()));
    assert(r.ctx._planTaskGate({planKey:'sahaplan', linkId:'p', checklist:[]}).includes('yönetici onayından'));
    r=mkIp(true); assert.strictEqual(await r.ctx.ipReturn('p',0,' '), false); assert.strictEqual(await r.ctx.ipReturn('p',0,'bitiş tarihi'), true);
    assert.strictEqual(r.o().isProgramiRevs[0].st,'iade'); assert.strictEqual(r.ctx.state.tasks.find(x=>x.id==='ipt').status,'devam');
    r=mkIp(true); assert.strictEqual(await r.ctx.ipApprove('p',0), true); assert.strictEqual(r.ctx.state.tasks.find(x=>x.id==='ipt').status,'onaylandi');
    assert(r.ctx.ipApprovalOf(r.o(), plan)); assert(!r.ctx.ipApprovalOf(r.o(), Object.assign({}, plan, {end:'2027-03-01'})));
    assert.strictEqual(r.ctx._planTaskGate({planKey:'sahaplan', linkId:'p', checklist:[]}), ''); }
  // Eski (durumsuz, anlık görüntüsüz) kayıt tek onayla onaylı olur; iade sonrası yeniden gönderim aynı numarayla; görev onayı yalnız bekleyeni onaylar
  { const plan={start:'2027-01-04', end:'2027-02-01', rows:[{id:'r', phase:'A', name:'Kazı', sel:[0], pct:0}], workHol:{}, extraHol:[]};
    r=mk({admin:true, opp:{isProgramiPlan:plan, isProgramiRevs:[{no:0,date:'2026-12-01',by:'Servet'},{no:1,date:'2026-12-09',by:'Servet', plan:Object.assign({},plan,{end:'2027-01-20'})}]}});
    assert.strictEqual(await r.ctx.ipApprove('p',1), true); assert.strictEqual(r.o().isProgramiRevs.length,2); assert(r.ctx.ipApprovalOf(r.o(), r.ctx.ipNormPlan(r.o())), 'ekrandaki kayıtlı program onaylı sayılır');
    r=mk({admin:false, opp:{isProgramiRevs:[]}}); const send=()=>r.ctx.ipSaveRevision('p',{date:'2027-01-04', progress:'0', plan});
    await send(); r.ctx.state.currentUser={displayName:'Erkan',isAdmin:true}; await r.ctx.ipReturn('p',0,'eksik'); r.ctx.state.currentUser={displayName:'Servet',isAdmin:false}; await send();
    const R=r.o().isProgramiRevs; assert.strictEqual(R.length,1); assert.strictEqual(R[0].no,0); assert.strictEqual(R[0].st,'onay'); assert.strictEqual(R[0].history[0].returnNote,'eksik');
    r=mk({admin:true, opp:{isProgramiRevs:[{no:0,date:'2027-01-04',st:'iade',plan}]}, tasks:[task('İş programı hazırla',{id:'ipt', dedupeKey:'is_programi_p_0', status:'devam', needsApproval:true}), task('Normal iş',{id:'n', linkType:'', linkId:'', status:'tamamlandi', needsApproval:true})]});
    await r.ctx.taskApprove(r.ctx.state.tasks[0]); assert.strictEqual(r.o().isProgramiRevs[0].st,'iade'); assert.strictEqual(r.ctx.state.tasks.find(x=>x.id==='ipt').status,'devam');
    await r.ctx.taskApprove(r.ctx.state.tasks.find(x=>x.id==='n')); assert.strictEqual(r.ctx.state.tasks.find(x=>x.id==='n').status,'onaylandi');
    r=mk({admin:true, opp:{isProgramiRevs:[{no:0,date:'2027-01-04',st:'onay',plan}]}, tasks:[task('İş programı hazırla',{id:'ipt', dedupeKey:'is_programi_p_0', status:'tamamlandi', needsApproval:true})]});
    await r.ctx.taskApprove(r.ctx.state.tasks[0]); assert.strictEqual(r.o().isProgramiRevs[0].st,'onayli'); }
  // İcra görevi olan eski proje yeniden başlatılırsa eski düzende kalır
  r=mk({tasks:[sevk()], opp:{execActive:false, execStartedAt:'', execStage:''}}); await r.ctx.projStart(r.o()); assert(!r.o().planV); assert(r.log.suggested);
  // İSG şartı: İSG açıkken saha teslimi / montaj / test / kabul kapatılamaz; bitince ya da kapsam dışı sayılınca açılır
  { const pt=(k,extra)=>task(k,Object.assign({planKey:k, dedupeKey:'p2_p_'+k}, extra));
    let r=mk({opp:{planV:2}, tasks:[pt('isg'), pt('montaj'), pt('sevkiyat')]});
    for(const k of ['teslim','montaj','test','kabul']) assert(r.ctx._planTaskGate(pt(k)).includes('İSG'),k);
    assert.strictEqual(r.ctx._planTaskGate(pt('sevkiyat')),'','sevkiyat İSG beklemez');
    r=mk({opp:{planV:2}, tasks:[pt('isg',{status:'onaylandi'})]}); assert.strictEqual(r.ctx._planTaskGate(pt('montaj')),'');
    r=mk({opp:{planV:2, planNA:{isg:true}}}); assert.strictEqual(r.ctx._planTaskGate(pt('montaj')),''); }
  // İSG açıkken saha teslimi / montaj açılmaz; İSG bitince en az 2 iş günü vadeyle açılır
  { const r=mk({now:'2027-03-12', admin:true, opp:{planV:2, planIB:'2027-03-01', planMB:'2027-03-08', planDone:{baslangic:true, tasarim:true, satinalma:true, sahaplan:true}}});
    const c=r.ctx, key=k=>c.state.tasks.find(t=>t.planKey===k);
    await c.planSync(); assert(key('isg') && key('sevkiyat')); assert(!key('teslim') && !key('montaj'));
    c.state.tasks=c.state.tasks.map(t=>t.planKey==='isg'?Object.assign({},t,{status:'onaylandi'}):t);
    await c.planSync(); assert(key('teslim').dueDate>=c.bizAdd('2027-03-12',2)); assert(key('montaj').dueDate>=c.bizAdd('2027-03-12',2)); }
  // Geçişte İSG yapılmadıysa saha işleri "yapıldı" seçilemez; geçmiş iş başı tarihi onay ister
  { const gec=(confirmAns)=>{ const r=mk({now:'2026-12-14', admin:true, confirmAns, opp:{execStartedAt:'2026-11-16'}}); const d=r.ctx.planGecSuggest(r.o()); d.id='p'; d.ib='2026-01-15'; d.mb='2026-01-15';
      r.ctx.PLAN_ITEMS.forEach(it=>{ d.items[it.k].status='later'; }); d.items.isg.status='ongoing'; d.items.isg.owner='Ayça'; d.items.isg.due='2026-12-18'; return {r,d}; };
    let {r,d}=gec(true); d.items.teslim.status='done'; assert(r.ctx.planGecError(r.o(),d).includes('İSG'));
    d.items.teslim.status='ongoing'; assert(r.ctx.planGecError(r.o(),d).includes('İSG bitmeden açılamaz'));
    d.items.teslim.status='later'; d.items.teslim.olds=[{id:'x'}]; assert.strictEqual(r.ctx.planGecError(r.o(),d),'','açık eski görev olsa da sırası gelince seçilebilir'); d.items.teslim.olds=[];
    ({r,d}=gec(false)); assert.strictEqual(await r.ctx.planGecApply('p',d), false); assert(!r.o().planV, 'onaylanmadan geçiş uygulanmaz');
    ({r,d}=gec(true)); assert.strictEqual(await r.ctx.planGecApply('p',d), true);
    r=mk({now:'2026-12-14', admin:true, confirmAns:false, opp:{planV:2}}); assert.strictEqual(await r.ctx.planSave('p',{ib:'2026-01-15', mb:'', owners:{}}), false); assert(!r.o().planIB);
    assert.strictEqual(await r.ctx.planSave('p',{ib:'2027-01-15', mb:'', owners:{}}), true,'ileri tarih onay istemez'); }
  // PROJE SORUMLULARI: yönetici icrayı başlatınca önce sorumlu penceresi açılır; görevler seçilen kişilere açılır
  { const fresh={execActive:false, execStartedAt:'', execStage:'', execSiteLead:''};
    let r=mk({admin:true, opp:fresh});
    assert.strictEqual(await r.ctx.projStart(r.o()), 'pencere'); assert(!r.o().execActive); assert.strictEqual(r.ctx.state.tasks.length,0);
    assert.strictEqual(r.ctx.state.modal.type,'projSorumlu'); const d=r.ctx.state._sorDraft;
    assert.strictEqual(d.saha,'kisi-saha'); assert.strictEqual(d.owners.satinalma,'kisi-satinalma'); assert.strictEqual(d.owners.yonetici,'Erkan');
    assert.strictEqual(await r.ctx.projStart(r.o(), {saha:'Ayşe', owners:{satinalma:'Ali', proje:'Pelin'}, ib:'2027-01-11', mb:'', hk:'5'}), 'basladi');
    const o=r.o(), byKey=k=>r.ctx.state.tasks.find(t=>t.planKey===k);
    assert.strictEqual(o.planV,2); assert.strictEqual(o.execSiteLead,'Ayşe'); assert.strictEqual(o.planOwnersOk,true); assert.strictEqual(o.hakedisGunu,5);
    assert.strictEqual(o.planIB,'2027-01-11'); assert.strictEqual(o.planMB,'2027-01-18');
    assert.strictEqual(byKey('satinalma').assignedTo,'Ali'); assert.strictEqual(byKey('tasarim').assignedTo,'Pelin'); assert.strictEqual(byKey('sahaplan').assignedTo,'Ayşe');
    // Yönetici dışında başlatılırsa önerilerle başlar; sorumlular onaylanmadan İş başlangıcı kapanmaz
    r=mk({admin:false, opp:fresh}); assert.strictEqual(await r.ctx.projStart(r.o()), 'basladi');
    assert.strictEqual(r.o().planOwnersOk,false); assert(r.ctx._planTaskGate({planKey:'baslangic', linkId:'p', checklist:[]}).includes('sorumluları'));
    // Sorumlu değişikliği: o rolün açık görevleri sorusuz yeni kişiye geçer; kapalı ve elle başkasına devredilmiş görevler kalır
    r=mk({admin:true, opp:{planV:2, execSiteLead:'Servet', planOwners:{satinalma:'Ali', depo:'Emrah'}, planOwnersOk:false}, tasks:[
      task('Saha planı',{id:'s1', planKey:'sahaplan', assignedTo:'Servet', autoGenerated:true}),
      task('Kazı',{id:'s2', ipRowId:'x', dedupeKey:'ipr_p_x', assignedTo:'Servet', autoGenerated:true}),
      task('Hakediş',{id:'s3', dedupeKey:'hakedis_p_2027_01', department:'saha', assignedTo:'Servet', autoGenerated:true}),
      task('Saha teslimi',{id:'s4', planKey:'teslim', assignedTo:'Servet', autoGenerated:true, status:'onaylandi'}),
      task('İmalat',{id:'s5', planKey:'montaj', assignedTo:'Üçüncü', autoGenerated:true}),
      task('Malzeme',{id:'b1', planKey:'satinalma', assignedTo:'Ali', autoGenerated:true}),
      task('Sevkiyat 2',{id:'d2', dedupeKey:'p2_p_sevkiyat2', assignedTo:'Emrah', autoGenerated:true}) ]});
    // Gerçek yol: tarihçe girdisi → devirUygula (yazma boğazı burada sade yamayla taklit edilir)
    const uyg=require('fs').readFileSync(__dirname+'/../index.html','utf8');
    const al=n=>{ const k=uyg.search(new RegExp('(async )?function '+n+'\\(')); return uyg.slice(k, uyg.indexOf('\n}\n',k)+3); };
    const sb=uyg.indexOf('const SORUMLU_ALANLARI =');
    Object.assign(r.ctx,{ devirSorAc:()=>{}, DEVIR_REASONS:[], taskPeople:()=>[], userInDept:()=>true, window:{}, taskPerfYear:()=>2027 }); r.ctx.state.testMode=false;
    vm.runInContext(uyg.slice(sb, uyg.indexOf('\n};\n',sb)+4).replace('const ','var ')+['sorumluDegeri','sorumluFarki','devirKaydi','devirGorevleri','devirUygula'].map(al).join(''), r.ctx);
    const yalin=r.ctx._oppPatch;
    r.ctx._oppPatch=async(x,y)=>{ const ek=r.ctx.sorumluFarki('opportunities',r.o(),y,'E','2027-01-04T09:00:00.000Z'); await yalin(x,y); await r.ctx.devirUygula('opportunities',{id:x.id},ek); };
    const kimde=()=>['s1','s2','s3','s4','s5','b1','d2'].map(id=>r.ctx.state.tasks.find(t=>t.id===id).assignedTo);
    await r.ctx.projSetOwners('p',{saha:'Mehmet', owners:{satinalma:'Veli', depo:'Emrah'}});
    assert.deepStrictEqual(kimde(), ['Mehmet','Mehmet','Mehmet','Servet','Üçüncü','Veli','Emrah']);
    assert(r.ctx.state.tasks.every(t=>!t.talep && !t.perfDisi), 'sistem devri: talep yok');
    assert.strictEqual(r.o().execSiteLead,'Mehmet'); assert.strictEqual(r.o().planOwners.satinalma,'Veli'); assert.strictEqual(r.o().planOwnersOk,true);
    // Saha sorumlusu seçimi soru sormaz
    r.log.prompts.length=0; let asked=0; r.ctx.confirm=()=>{ asked++; return true; };
    await r.ctx.projSetSiteLead(r.o(),'Servet'); assert.strictEqual(asked,0); assert.deepStrictEqual(kimde().slice(0,3), ['Servet','Servet','Servet']); }

  // ---- "Ne yapılmalı" adımları (17.12.2026) ----
  { const o2={planV:2, execStage:'montaj', planIB:'2027-01-11', planMB:'2027-01-18', isProgramiPlan:{}};
    const x=mk({opp:o2, tasks:[
      task('🔧 KESME — Rivulis',{id:'r1', ipRowId:'R1', execStage:'montaj', lockStage:'hakedis', needsApproval:false, assignedTo:'Servet'}),
      task('Test ve devreye alma — Rivulis',{id:'t1', planKey:'test', dedupeKey:'p2_p_test', execStage:'montaj', lockStage:'hakedis', needsApproval:true, assignedTo:'Servet', assignedBy:'sistem',
        checklist:[{id:'a',t:'Basınç testi tutanağı',done:false,na:false},{id:'b',t:'Devreye alma kontrol listesi',done:true,na:false}]}),
      task('Satın alma — Rivulis',{id:'s1', planKey:'satinalma', dedupeKey:'p2_p_satinalma', execStage:'satinalma', lockStage:'montaj', status:'tamamlandi', needsApproval:true, assignedTo:'Ali', assignedBy:'Erkan'}),
      task('Rev asil',{id:'v0', status:'revizyon', execStage:'montaj', lockStage:'hakedis', assignedTo:'Can'}),
      task('↩ Revizyon 1: Rev asil',{id:'v1', revOf:'v0', execStage:'montaj', lockStage:'yok', assignedTo:'Can', dueDate:'2027-01-12'}) ]});
    x.ctx.ipSahaRows=()=>[{row:{id:'R1',name:'KESME'}, start:'2027-01-11', end:'2027-01-15', pct:40}];
    x.ctx.ipSahaKalan=()=>[{row:{id:'R1',name:'KESME'}, pct:40}];
    x.ctx.planIsgPending=()=>false; x.ctx.ipHasApproved=()=>true;
    const it=x.ctx.projGateItems(x.o(),'hakedis'), by=t=>it.find(i=>i.title.indexOf(t)>=0);
    const kesme=by('KESME');
    assert(kesme.steps[0].includes('Saha Raporu') && kesme.steps[0].includes('"KESME"') && kesme.steps[0].includes('%40'), kesme.steps[0]);
    assert(kesme.steps[1].includes('kendiliğinden kapanır') && !kesme.steps.some(s=>s.includes('Tamamladım"a basmalı')),'satır görevi elle kapatılmaz');
    const test=by('Test ve devreye');
    assert(test.steps.some(s=>s.includes('1 saha işi %100') && s.includes('KESME %40')));
    assert(test.steps.some(s=>s.includes('Basınç testi tutanağı') && !s.includes('Devreye alma kontrol listesi')),'yalnız işaretlenmemiş madde');
    assert(test.steps.some(s=>s.startsWith('Sonra Servet')) && test.steps.some(s=>s.includes('Ardından yönetici "✅ Onayla"')),'sistem görevi: onaylayan yönetici');
    const rev=by('Rev asil');
    assert.strictEqual(rev.durum,'Revizyonda'); assert.strictEqual(rev.taskId,'v1','revizyon görevine yönlendirir'); assert(rev.steps[0].includes('Revizyon 1'));
    assert(!by('↩ Revizyon 1'),'revizyon görevi kilitlemez (lockStage yok)');
    const sa=x.ctx.projGateItems(x.o(),'hakedis').find(i=>i.title.indexOf('Satın alma')===0);
    assert(sa.steps.some(s=>s.includes('Ali görevi tamamladı') && s.includes('görevi veren (Erkan)') && s.includes('✅ Onayla')), JSON.stringify(sa.steps));
    // Henüz açılmamış plan görevi: neden açılmadığı + açılınca kontrol maddeleri
    const miss=x.ctx.projGateItems(x.o(),'hakedis').find(i=>i.missing && i.k==='kabul');
    assert(!miss,'kabul kapanışı kilitler, hakedişi değil');
    const y=mk({opp:{planV:2, execStage:'saha', planIB:'2027-01-11'}, tasks:[]});
    const t2=y.ctx.projGateItems(y.o(),'montaj'), sev=t2.find(i=>i.k==='sevkiyat');
    assert(sev && sev.missing && sev.durum==='Görev henüz açılmadı');
    assert(sev.steps[0].includes('Önce "Malzeme satın alma" işi bitmeli') && sev.steps.some(s=>s.includes('İrsaliye, Sayım')), JSON.stringify(sev.steps));
    const tes=t2.find(i=>i.k==='teslim'); assert(tes.steps.some(s=>s.includes('İSG ve saha mobilizasyonu')),'İSG önce');
    const z=mk({opp:{planV:2, execStage:'saha'}, tasks:[]}); const tz=z.ctx.projGateItems(z.o(),'montaj').find(i=>i.k==='teslim');
    assert(tz.steps.some(s=>s.includes('İŞ BAŞI tarihi girilmeli')),'iş başı yoksa söylenir');
  }

  // ---- Onaylı iş programı aşama kapısı (17.12.2026) ----
  { const noIp=(revs,x)=>mk(Object.assign({opp:{planV:2, execStage:'satinalma', planDone:{baslangic:true,tasarim:true,satinalma:true,sahaplan:true,isg:true}, isProgramiRevs:revs}, admin:true}, x||{}));
    let q=noIp([]); let it=q.ctx.projGateItems(q.o(),'saha');
    assert.strictEqual(it[0].title,'İş programı (yönetici onaylı)'); assert(it[0].hard && it[0].ipBtn); assert.strictEqual(it[0].durum,'Hazırlanmadı');
    assert(it[0].steps[0].includes('📆 İş Programı') && it[0].steps[1].includes('📌 Onaya gönder'));
    await q.ctx.projAdvance(q.o(),'gerekçe'); assert.strictEqual(q.o().execStage,'satinalma','yönetici gerekçesiyle de geçilmez');
    q=noIp([{no:0, st:'onay', by:'Servet', date:'2027-01-04'}]); it=q.ctx.projGateItems(q.o(),'saha'); assert.strictEqual(it[0].durum,'Onay bekliyor'); assert(it[0].steps[1].includes('✓ Onayla'));
    q=noIp([{no:0, st:'iade', returnNote:'haftalar eksik', date:'2027-01-04'}]); it=q.ctx.projGateItems(q.o(),'saha'); assert.strictEqual(it[0].durum,'Düzeltmede'); assert(it[0].steps[0].includes('haftalar eksik'));
    assert(!q.ctx.projBlockers(q.o(),'satinalma').some(x=>x.ip),'teknik → satın alma geçişinde program aranmaz');
    q=noIp([{no:0, st:'onayli', date:'2027-01-04'}]); assert(!q.ctx.projBlockers(q.o(),'montaj').some(x=>x.ip));
    q=noIp([], {opp:{planV:2, execStage:'satinalma', salesType:'servis', isProgramiRevs:[]}}); assert(!q.ctx.projBlockers(q.o(),'saha').some(x=>x.ip),'servis/bakımda iş programı yok');
    assert(q.ctx._gateLines([{title:'İş programı (yönetici onaylı)', ip:true}]).includes('hazırlanıp onaylanmalı'));
  }

  // Ürün-malzeme satışı iş programı şartından muaf
  { const q=mk({opp:{planV:2, execStage:'satinalma', salesType:'urun', isProgramiRevs:[], planDone:{baslangic:true,tasarim:true,satinalma:true,sahaplan:true,isg:true}}, admin:true});
    assert(!q.ctx.projBlockers(q.o(),'saha').some(x=>x.ip)); assert(!q.ctx.projBlockers(q.o(),'kapat').some(x=>x.ip));
    assert.strictEqual(q.ctx.projProgramUyari(q.o()).length,0); assert(!q.ctx.projKapanisUyarilari(q.o()).some(x=>x.includes('İş programı')));
    { const s=mk({opp:{planV:2, execStage:'satinalma', salesType:'sistem', isProgramiRevs:[]}}); assert(!s.ctx.projBlockers(s.o(),'saha').some(x=>x.ip)); assert.strictEqual(s.ctx.projProgramUyari(s.o()).length,0); }
    for(const st of ['anahtar','']){ const z=mk({opp:{planV:2, execStage:'satinalma', salesType:st, isProgramiRevs:[]}}); assert(z.ctx.projBlockers(z.o(),'saha').some(x=>x.ip),'zorunlu: '+st); }
  }
  console.log('✅ proje aşama kapısı ve icra planı testleri geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
