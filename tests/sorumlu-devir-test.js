// Sorumlu geçmişi 2. aşama: görev devri kuralı, gecikme sayımı, hangi görev taşınır.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const line=name=>{ const i=html.indexOf('function '+name+'('); assert(i>=0,name); return html.slice(i, html.indexOf('\n',i)+1); };
const plain=v=>JSON.parse(JSON.stringify(v));
const ctx={ console, window:{}, Date,
  DEVIR_REASONS:[{v:'diger',l:'Diğer'},{v:'performans',l:'Yetersiz performans'}],
  normTask:t=>Object.assign({assignmentHistory:[],comments:[]}, t),
  taskIsClosed:t=>t.status==='onaylandi'||t.status==='iptal'||(t.status==='tamamlandi'&&!t.needsApproval),
  taskDueLimit:t=>t.dueDate, taskPerfYear:t=>Number(String(t.dueDate).slice(0,4)),
  today:()=>'2027-02-15', PUAN_DUZELTME_YIL:2027, _PAY:null, _periodYear:p=>p };
vm.createContext(ctx);

// ── 1) Devir kaydı ──
vm.runInContext(fn('devirKaydi'), ctx);
const t={id:'t1', assignedTo:'A', dueDate:'2027-02-10', status:'yapilacak', assignmentHistory:[], comments:[]};
const o={reason:'diger', who:'Y', at:'2027-02-15', bizDue:'2027-02-18'};
const r=ctx.devirKaydi(t,'B',o);
assert.deepStrictEqual([r.assignedTo,r.dueDate,r.devirVade], ['B','2027-02-18','2027-02-18']);
assert.deepStrictEqual(plain(r.assignmentHistory[0]), {from:'A',to:'B',at:'2027-02-15',by:'Y',reason:'diger',note:'',overdue:true,dueYear:2027,gecikme:'eski'});
assert.strictEqual(r.talep, undefined); assert.strictEqual(r.comments.length, 1);
assert.strictEqual(ctx.devirKaydi(t,'B',{...o,newDue:'2027-02-01'}).dueDate,'2027-02-18','geçmiş tarih kabul edilmez');
assert.strictEqual(ctx.devirKaydi(t,'B',{...o,newDue:'2027-03-09'}).dueDate,'2027-03-09');
const z=ctx.devirKaydi({...t,dueDate:'2027-03-01'},'B',o);
assert.deepStrictEqual([z.dueDate, z.devirVade, z.assignmentHistory[0].overdue, z.assignmentHistory[0].gecikme], ['2027-03-01', undefined, false, undefined]);
assert.strictEqual(ctx.devirKaydi({...t,perfDisi:true},'B',o).assignmentHistory[0].overdue, false);

// ── 2) Gecikme eski kişide ──
vm.runInContext(fn('_selfDroppedCount'), ctx);
const h=(ek)=>Object.assign({from:'A',to:'B',at:'2027-02-15',by:'Y',overdue:true,dueYear:2027,reason:'diger'}, ek);
const say=(task,donem=2027)=>{ ctx.state={tasks:[task]}; return ctx._selfDroppedCount('A', donem, ()=>true); };
const devredilen={assignedTo:'B', dueDate:'2027-02-18', status:'yapilacak', assignmentHistory:[h({gecikme:'eski'})]};
assert.strictEqual(say(devredilen),1,'yöneticinin devrettiği gecikmiş görev');
assert.strictEqual(say({...devredilen, assignmentHistory:[h()]}),0,'bu sürümden önceki girdi (başkası devretmiş)');
assert.strictEqual(say({...devredilen, assignmentHistory:[h({by:'A'})]}),1,'kendi devrettiği (eski kural)');
assert.strictEqual(say({...devredilen, assignmentHistory:[h({gecikme:'eski',reason:'performans'})]}),0);
assert.strictEqual(say({...devredilen, assignedTo:'A', dueDate:'2027-02-10'}),0,'A\'ya döndü, açık ve gecikmiş: bir kez sayılır');
assert.strictEqual(say({...devredilen, assignedTo:'A', status:'onaylandi', completedAt:'2027-02-25'}),0,'döndü, geç bitirdi: bir kez');
assert.strictEqual(say({...devredilen, assignedTo:'A'}),1,'döndü, yeni vadesinde: eski gecikme sayılır');
assert.strictEqual(say(devredilen,2026),0,'2026 değişmez');

console.log('sorumlu-devir: OK');
