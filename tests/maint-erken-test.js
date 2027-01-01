// Erken bakım penceresi: vadeye 15 gün kala herkes açar; daha erkeni admin onayı ister
const assert=require('assert'), fs=require('fs'), path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const line=a=>{const i=src.indexOf(a); assert(i>=0,a); return src.slice(i, src.indexOf('\n',i));};
const day=864e5, diff=d=>Math.round((Date.parse(d)-Date.parse('2026-12-21'))/day);
const add=(d,n)=>new Date(Date.parse(d)+n*day).toISOString().slice(0,10);
const {early,msg}=new Function('_diffDays','_addDay','_toTR',
  line('const MAINT_TASK_LEAD_DAYS')+'\n'+line('const MAINT_WINDOW_DAYS')+'\n'+line('function maintTooEarly')+'\n'+line('function maintEarlyMsg')+'\nreturn {early:maintTooEarly,msg:maintEarlyMsg};')(diff,add,d=>d);
assert.strictEqual(early('2026-12-30'),false,'9 gün önce açılmalı');
assert.strictEqual(early('2027-01-05'),false,'15 gün önce açılmalı');
assert.strictEqual(early('2027-01-06'),true,'16 gün önce admin onayı');
assert.strictEqual(early('2026-12-01'),false,'geciken açılır');
assert.strictEqual(early(''),false);
assert(msg('2027-03-01').includes('2027-02-14'),'en erken tarih');
assert(!/today\(\) < (due|recordDue|maintNextDue\(m\)|mtDue)/.test(src),'eski vade kapısı kalmış');
console.log('✅ erken bakım penceresi testleri geçti');
