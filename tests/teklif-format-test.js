// Teklif türü penceresi: dil Türkçe seçili gelir; para birimi seçilince düğme açılır.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const i=html.indexOf('function selectTeklifFormat('), src=html.slice(i, html.indexOf('\n}\n',i)+3);
const buttons=[];
const el=tag=>{ const e={tag, style:{}, appendChild(){}, remove(){}, textContent:'', innerHTML:'', disabled:false}; if(tag==='button') buttons.push(e); return e; };
const ctx={ document:{createElement:el, body:{appendChild(){}}}, openLoadingTab:()=>null, Promise };
vm.createContext(ctx); vm.runInContext(src, ctx);
ctx.selectTeklifFormat('SERVICE', false);
const confirm=buttons.find(b=>/seçin|Oluştur/.test(b.textContent));
assert.strictEqual(confirm.disabled,true);
assert.strictEqual(confirm.textContent,'Para birimi seçin');
buttons.find(b=>b.innerHTML.includes('>TRY<')).onclick();
assert.strictEqual(confirm.disabled,false);
assert.strictEqual(confirm.textContent,'Teklif Oluştur →');
console.log('✅ teklif türü penceresi testi geçti');
