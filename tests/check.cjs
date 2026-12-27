const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const root=path.join(__dirname,'..','dist');
for (const file of fs.readdirSync(root).filter(s=>s.endsWith('.js')))new vm.Script(fs.readFileSync(path.join(root,file),'utf8'));
const ctx=vm.createContext({URL,Blob,TextEncoder});
const run=s=>vm.runInContext(s,ctx);
run(fs.readFileSync(path.join(root,'core.js'),'utf8'));
const {linkInfo,analyze,plan,lint,parseProductText,archive,requestText}=run('({linkInfo,analyze,plan,lint,parseProductText,archive,requestText})');
assert.equal(linkInfo('https://detail.1688.com/offer/12345678.html?spm=unused').id,'12345678');
assert.equal(linkInfo('【淘宝】 https://item.taobao.com/item.htm?id=1234 【手持风扇】').title,'手持风扇');
assert.equal(linkInfo('https://mobile.yangkeduo.com/goods.html?goods_id=1234').vendor,'拼多多');
assert.equal(linkInfo('https://mobile.pinduoduo.com/goods.html?goods_id=22').id,'22');
assert.equal(linkInfo('https://m.tb.cn/h.short').vendor,'淘宝');
assert.equal(linkInfo('https://taobao.com.fake.example/'),null);
assert.equal(linkInfo('https://1688.com@example.org/'),null);
assert.equal(parseProductText('商品名称：手持风扇\n特点：轻便').facts,'轻便');
const p={name:'手持风扇',facts:'便携\n可折叠',lang:'ms',style:'auto',photos:['a','b'],palette:null,ratio:'3:4'};
assert.equal(analyze(p).style,'bold');
assert.equal(analyze(p).name,'Kipas tangan');
assert.equal(analyze({...p,lang:'en'}).name,'Handheld fan');
assert.equal(analyze({...p,facts:'专属图案'}).issues.length,1);
for(let i=0;i<6;i++){
 const page=plan(p,i);
 assert(page.photo>=0&&page.photo<2);
 assert.equal(lint(page,p.lang).length,0);
 assert.equal(page.ratio,i===4?'9:16':'3:4');
 for(const t of ['中文','𠀀','�','，','tebaik','with handle','你好\u200b']){
 assert(lint({...page,title:t},'ms').length)}
}
const ref=requestText({...p,source:{url:'https://example.org/private'}},plan(p,0),'scene');
assert(!ref.includes('example.org'));
(async()=>{
 const z=await archive([['test.txt','hello'],['sample.png',new Blob(['test'])]]);
 const b=Buffer.from(await z.arrayBuffer());
 assert.equal(b.readUInt32LE(0),0x04034b50);
 assert.equal(b.readUInt32LE(14),0x3610a686);
 assert.equal(b.readUInt16LE(b.length-12),2);
 console.log('Link parsing, locales, photo assignment, copy checks, privacy and ZIP checks passed.');
})();
