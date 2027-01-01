// Revizyon: yönetici gerekçeyle revizyon ister → asıl görev "Revizyon" durumunda bekler, aynı kişiye yeni revizyon görevi açılır;
// revizyon görevi tamamlanıp onaylanınca asıl görev kapanır. Zamanında teslim asıl görevin vadesine ve yeniden teslim tarihine göre ölçülür.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
// 23.12.2026: onay yetkisi (taskCanApprove) taskApprove/taskRevise içinde kullanılır.
const _onayDeps=(h=>{ const L=n=>{ const i=h.indexOf('function '+n+'('); return h.slice(i,h.indexOf('\n',i)+1); }; const F=n=>{ const i=h.indexOf('function '+n+'('); return h.slice(i,h.indexOf('\n}\n',i)+3); }; return L('_normName')+L('_sameName')+L('_taskGiver')+F('taskCanApprove'); })(html);
const src=['_taskCtx','normTask','taskIsClosed','_perfTasks','_revizyonSonGun','taskDueLimit','_closedForPerf','_selfDroppedCount','personelTaskPunctual','taskSetStatus','taskApprove','taskRevise','_taskRevGate','taskCanRevise'].map(fn).join('\n')+'\n'+_onayDeps+'\nvar REVIZYON_EK_GUN=2;';

(async()=>{
  let now='2026-12-09', answers=[];
  const log={toasts:[], chain:[]};
  const ctx={ today:()=>now, stamp:()=>({}), prompt:()=>answers.shift(), showToast:m=>log.toasts.push(m), playBeep:()=>{}, genId:()=>'rev'+Math.random().toString(36).slice(2,6),
    _bizOffsetDay:n=>'is+'+n, _addDays:(s,n)=>{ const p=s.split('-').map(Number), d=new Date(p[0],p[1]-1,p[2]+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }, activeFiscalYear:()=>2026, recordYear:()=>2026, _toTR:d=>d,
    _pYtdInPeriod:()=>true, _pInPeriod:()=>true, _periodYear:()=>2026, recFY:()=>2026, taskPerfYear:()=>2026,
    _taskFormGate:()=>'', _planTaskGate:()=>'', projUyariOnay:()=>true, _taskParentClosed:()=>false, _taskServiceRelated:()=>false, _triggerTaskChain:r=>log.chain.push(r.id), TASK_STATUS_META:{},
    state:{ currentUser:{displayName:'Veren'}, tasks:[{id:'1', title:'Çizim', assignedTo:'x', assignedBy:'Veren', dueDate:'2026-12-10', status:'devam', needsApproval:true, linkType:'opportunity', linkId:'p', lockStage:'montaj', planKey:'tasarim'}] },
    personelSaveDoc:async(c,d)=>{ ctx.state.tasks=ctx.state.tasks.filter(x=>x.id!==d.id).concat([d]); } };
  ctx.PUAN_DUZELTME_YIL=2027; ctx._PAY=null; ctx._QW=null; vm.createContext(ctx); vm.runInContext(src, ctx);
  const T=id=>ctx.state.tasks.find(x=>x.id===id), rev=()=>ctx.state.tasks.filter(x=>x.revOf==='1'), oran=()=>ctx.personelTaskPunctual('x','p',true);

  await ctx.taskSetStatus(T('1'),'tamamlandi'); assert.strictEqual(T('1').completedAt,'2026-12-09');
  // Gerekçe zorunlu
  answers=['  ']; await ctx.taskRevise(T('1')); assert.strictEqual(rev().length,0); assert.strictEqual(T('1').status,'tamamlandi');
  // Revizyon: asıl görev bekler, yeni görev aynı kişiye, yöneticinin onayına bağlı, yeni vade
  answers=['ölçüler eksik','2']; await ctx.taskRevise(T('1'));
  assert.strictEqual(T('1').status,'revizyon'); assert.strictEqual(T('1').completedAt,null); assert.strictEqual(T('1').revisionCount,1);
  assert.strictEqual(rev().length,1); const r1=rev()[0];
  assert.strictEqual(r1.assignedTo,'x'); assert.strictEqual(r1.assignedBy,'Veren'); assert.strictEqual(r1.needsApproval,true); assert.strictEqual(r1.dueDate,'is+2');
  assert(r1.title.startsWith('↩ Revizyon 1: Çizim')); assert(r1.desc.includes('ölçüler eksik')); assert.strictEqual(r1.linkId,'p'); assert.strictEqual(r1.lockStage,'yok'); assert(!r1.planKey);
  assert.strictEqual(T('1').revOpen, r1.id);
  // Asıl görev revizyondayken elle kapatılamaz / onaylanamaz
  await ctx.taskSetStatus(T('1'),'tamamlandi'); assert.strictEqual(T('1').status,'revizyon');
  await ctx.taskApprove(T('1')); assert.strictEqual(T('1').status,'revizyon'); assert(log.toasts.some(m=>m.includes('Revizyon 1')));
  // Revizyon görevi performansa ayrıca sayılmaz
  assert(!ctx._perfTasks().some(x=>x.revOf));
  // Yeniden revizyon: önceki revizyon görevi kabul edilmeden kapanır, ikinci revizyon açılır (asıl görev sayacı 2)
  now='2026-12-15'; await ctx.taskSetStatus(T(r1.id),'tamamlandi'); assert.strictEqual(T('1').status,'revizyon','revizyon tamamlanınca asıl görev onay bekler');
  answers=['renk kodları yanlış','']; await ctx.taskRevise(T(r1.id));
  assert(T(r1.id).revRejected && T(r1.id).status==='onaylandi'); assert.strictEqual(T('1').revisionCount,2);
  const r2=rev().find(x=>!x.revRejected); assert(r2.title.startsWith('↩ Revizyon 2: Çizim')); assert.strictEqual(r2.dueDate,'is+2','boş süre → 2 iş günü'); assert.strictEqual(T('1').firstDoneAt,'2026-12-09','ilk teslim tarihi saklanır');
  // Revizyon 2 tamamlanıp onaylanınca asıl görev kapanır; teslim tarihi = revizyonun teslimi; zincir tetiklenir
  T(r2.id).dueDate='2026-12-17'; T(r1.id).dueDate='2026-12-15';   // stub 'is+2' yerine gerçek ek süre vadeleri
  now='2026-12-20'; await ctx.taskSetStatus(T(r2.id),'tamamlandi'); await ctx.taskApprove(T(r2.id));
  assert.strictEqual(T(r2.id).status,'onaylandi'); assert.strictEqual(T('1').status,'onaylandi'); assert.strictEqual(T('1').completedAt,'2026-12-20');
  assert(!T('1').revOpen); assert(log.chain.includes('1'));
  assert.strictEqual(oran(),0,'geç yeniden teslim zamanında sayılmaz');
  T(r2.id).dueDate='2027-01-04'; assert.strictEqual(oran(),1,'ek süre içinde yeniden teslim zamanında'); T(r2.id).dueDate='2026-12-17';
  // Kapanmış görevde 30 gün içinde revizyon istenebilir; sonra istenemez; reddedilen revizyon görevinde istenemez
  assert.strictEqual(ctx.taskCanRevise(T('1')),true);
  now='2027-01-25'; assert.strictEqual(ctx.taskCanRevise(T('1')),false);
  assert.strictEqual(ctx.taskCanRevise(T(r1.id)),false);
  console.log('OK revizyon');
})().catch(e=>{ console.error(e); process.exit(1); });
