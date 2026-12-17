// Bildirim: aynı anahtar aynı gün yalnız bir kez açılır pencere olur (sayfa yenilense de); iade hatırlatması yalnız saha sorumlusuna.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const one=re=>{ const m=html.match(re); assert(m,String(re)); return m[0]+'\n'; };
const src=[fn('showNotification'), fn('_notifSeenToday'), fn('ipRemindApproval'), one(/^function _addDays\(.*$/m), one(/^function _ymd\(.*$/m), fn('_toDate'), fn('_toISO')].join('\n');

function mk({user='Erkan', admin=true, now='2026-12-17', store={}}={}){
  const shown=[];
  const el=()=>({ style:{}, addEventListener(){}, set innerHTML(v){ shown.push(v); }, get innerHTML(){ return ''; } });
  const ctx={ console, JSON, Object, Date, Number, String,
    window:{ _notifiedKeys:new Set() }, today:()=>now,
    state:{ currentUser:{displayName:user, isAdmin:admin, email:user+'@t'}, opportunities:[] },
    localStorage:{ getItem:k=>store[k]||null, setItem:(k,v)=>{ store[k]=v; } },
    document:{ querySelectorAll:()=>[], createElement:el, body:{ appendChild(){} } },
    Notification:{ permission:'denied' }, setTimeout:()=>{}, escapeHtml:x=>x, playBeep:()=>{}, _notifHistAdd:()=>{},
    ipApplies:()=>true, ipRevSt:r=>r.st, ipLabel:n=>'Rev '+n };
  ctx.ipLastRev=o=>o.rev;
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return { ctx, shown, store };
}

// 1) Aynı gün iki "sayfa açılışı" (bellek sıfırlanır, localStorage kalır): tek pencere
const store={};
let a=mk({store}); a.ctx.showNotification('ip_iade_p_1_2026-12-17','↩ İş programı düzeltmeye döndü','x','urgent','Servet');
assert.strictEqual(a.shown.length,1);
let b=mk({store}); b.ctx.showNotification('ip_iade_p_1_2026-12-17','↩ İş programı düzeltmeye döndü','x','urgent','Servet');
assert.strictEqual(b.shown.length,0,'aynı gün yeniden açılışta tekrar çıkmaz');
// Tarihsiz anahtar ertesi gün bir kez daha hatırlatır
b=mk({store}); b.ctx.showNotification('svc_dl_s1','Servis süresi','x','warning','all'); assert.strictEqual(b.shown.length,1);
b=mk({store}); b.ctx.showNotification('svc_dl_s1','Servis süresi','x','warning','all'); assert.strictEqual(b.shown.length,0);
b=mk({store, now:'2026-12-18'}); b.ctx.showNotification('svc_dl_s1','Servis süresi','x','warning','all'); assert.strictEqual(b.shown.length,1,'ertesi gün yeniden');
// Kullanıcıya özel: başka kullanıcının kaydı etkilemez; 7 günden eski kayıtlar temizlenir
b=mk({store, user:'Ali', admin:false}); b.ctx.showNotification('svc_dl_s1','Servis süresi','x','warning','all'); assert.strictEqual(b.shown.length,1);
b=mk({store, now:'2027-01-05'}); b.ctx.showNotification('yeni','t','x','info','all');
assert(!('ip_iade_p_1_2026-12-17' in JSON.parse(store['apro_notif_seen_Erkan@t'])),'eski kayıt temizlendi');

// 2) İade hatırlatması: yalnız saha sorumlusu; yönetici (sorumlu değilse) almaz. Onay bekleyen program yöneticiye gider.
const opp=(st)=>({ id:'p', title:'Limak', execSiteLead:'Servet', rev:{no:1, st, returnNote:'düzelt'} });
let r=mk(); r.ctx.state.opportunities=[opp('iade')]; r.ctx.ipRemindApproval(); assert.strictEqual(r.shown.length,0,'yöneticiye iade hatırlatması yok');
r=mk({user:'Servet', admin:false}); r.ctx.state.opportunities=[opp('iade')]; r.ctx.ipRemindApproval(); assert.strictEqual(r.shown.length,1); assert(r.shown[0].includes('düzeltmeye döndü'));
r=mk(); r.ctx.state.opportunities=[opp('onay')]; r.ctx.ipRemindApproval(); assert.strictEqual(r.shown.length,1); assert(r.shown[0].includes('onayınızı bekliyor'));
console.log('✅ bildirim tekrar testleri geçti');
