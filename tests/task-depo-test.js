// Depo / Sevkiyat görev bağlamı: liste, eski kayıt eşlemesi, simge/renk
const assert=require('assert'), fs=require('fs'), path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const grab=(a,b)=>{const i=src.indexOf(a); assert(i>=0,a); return src.slice(i, src.indexOf(b,i)+b.length);};
const {C,f}=new Function(grab('const TASK_CONTEXTS = [','\n];')+grab('function _taskCtx(t){','\n}')+';return {C:TASK_CONTEXTS,f:_taskCtx};')();
assert(C.some(c=>c.v==='depo'),'listede depo yok');
assert.strictEqual(f({context:'idari',dedupeKey:'sevk_talebi_1'}),'depo');
assert.strictEqual(f({context:'idari',dedupeKey:'sevkiyat_o1_1'}),'depo');
assert.strictEqual(f({context:'idari',title:'Sevkiyat / teslim takibi'}),'depo');
assert.strictEqual(f({context:'idari',title:'Araç sigortası'}),'idari');
assert.strictEqual(f({context:'proje',dedupeKey:'p2_o1_sevkiyat2'}),'proje');
assert.strictEqual(f({context:'depo',ctxV:2}),'depo');
for(const n of ['const CTX_ICON = {','const CTX_COLOR = {']) assert(/depo:/.test(grab(n,'};')),n);
console.log('✅ depo bağlamı testleri geçti');
