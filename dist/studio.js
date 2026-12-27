'use strict';
const paths={
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 folder:'M2 7V6a2 2 0 0 1 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM2 10h20',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01',
 plus:'M5 12h14M12 5v14',link:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8',
 stars:'M10 4c1 6 2 7 8 8-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-8Z M19 2v6m-3-3h6M19 16v5m-2.5-2.5h5',
 wand:'m3 18 12-12 3 3L6 21z M12 9l3 3M6 2v6M3 5h6M19 14v6M16 17h6M20 2v3M18.5 3.5h3',
 down:'m6 9 6 6 6-6',edit:'M15 5l4 4M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1z',undo:'M3 5v6h6M3 11l4-4c6-5 15-1 14 7a8 8 0 0 1-8 7h-2',
 redo:'M21 5v6h-6m6 0-4-4C11 2 2 6 3 14a8 8 0 0 0 8 7h2',expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',photo:'M3 3h18v18H3z M3 17l5-5 4 4 4-6 5 7M11 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 type:'M4 7V4h16v3M12 4v16m-4 0h8',crop:'M6 2v14q0 2 2 2h14M2 6h14q2 0 2 2v14M16 8l5-5',
 palette:'M12 2a10 10 0 0 0 0 20q3 0 2-3c-1-3 0-4 3-4 8 1 6-13-5-13ZM7 11h.2M10 7h.2M15 7h.2M18 11h.2',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4',copy:'M9 9h12v12H9zM15 6V3H3v12h3',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',external:'M14 3h7v7M21 3 10 14M10 5H5Q3 5 3 7v12q0 2 2 2h12q2 0 2-2v-5',close:'M5 5l14 14M19 5 5 19',check:'M4 12l5 5L20 6',saved:'M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13-1 5.5 5.5 0 0 1 0 11M9 15l3 3 5-6'
};
const $=id=>document.getElementById(id),$$=s=>[...document.querySelectorAll(s)];
const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]}"/></svg>`;
for(const el of $$('[data-i]'))el.outerHTML=icon(el.dataset.i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const modal=$('modal'),current=()=>p.pages[p.selected];
let p,db,undo=[],redo=[],images=[],historyToken='',toastTimer,version=0,renderVersion=0;
let empty=()=>({id:id(),label:'',sample:false,name:'',facts:'',style:'auto',lang:'ms',palette:null,ratio:'3:4',photos:[],pages:[],selected:0,source:null,dirty:false});
function show(title,html,mode=''){
 modal.className=mode;
 modal.innerHTML=`<div class="dialogHead"><h2 id="dialogTitle">${esc(title)}</h2><div class="spacer"></div><button class="iconbtn close" aria-label="关闭">${icon('close')}</button></div><div class="content">${html}<div id="msg" role="alert" class="errors"></div></div>`;
 modal.querySelector('.close').onclick=()=>modal.close();if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function foot(caption='确定',other=''){return `<div class="foot">${other}<button class="primary" id="ok">${caption}</button></div>`}
function notify(t){
 if(modal.open&&$('msg')){$('msg').textContent=t;return}
 clearTimeout(toastTimer);$('toast').textContent=t;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3300);
}
function verify(title,msg,action,txt='确认'){
 show(title,'<p>'+esc(msg)+'</p>'+foot(txt,'<button id="cancel" class="outline">取消</button>'));
 $('cancel').onclick=()=>modal.close();$('ok').onclick=()=>{modal.close();action()};
}
function openDB(){
 return new Promise((ok,no)=>{
 const req=indexedDB.open('rupa-my',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'id'});
 req.onerror=()=>no(req.error);req.onsuccess=()=>{db=req.result;ok()};
 });
}
function database(method,arg){
 return new Promise((ok,no)=>{
 if(!db)return no(Error('无法访问本机存储'));
 const tx=db.transaction('projects',method.startsWith('get')?'readonly':'readwrite');
 const o=tx.objectStore('projects'),q=arg===undefined?o[method]():o[method](arg);
 tx.oncomplete=()=>ok(q.result);tx.onabort=()=>no(tx.error);
 });
}
async function save(){
 const n=++version;
 $('saveState').textContent='正在保存到本机…';
 try{
 p.updated=Date.now();await database('put',p);
 if(n===version)$('saveState').innerHTML=icon('saved')+'已保存到本机';
 }catch{if(n===version)$('saveState').textContent='未保存，请检查本机存储空间'}
}
function snapshot(data){return {...data,photos:[...data.photos],pages:data.pages.map(x=>({...x}))}}
function checkpoint(token=''){
 if(!token||token!==historyToken){undo.push(snapshot(p));if(undo.length>22)undo.shift()}
 redo.length=0;historyToken=token;
}
function histButtons(){$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function travel(from,to){
 if(!from.length)return;to.push(snapshot(p));p=from.pop();historyToken='';refresh();save();
}
function loadPic(src){return new Promise((ok,no)=>{let im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('读取图片失败'));im.src=src})}
async function sample(){
 const im=await loadPic(DEMO),w=Math.floor(im.width/2),h=Math.floor(im.height/2),q=empty();
 Object.assign(q,{sample:true,label:'鼠尾草绿随行杯',name:'Tumbler Sage',facts:'Dengan penutup dan penyedut minuman\nPemegang yang selesa',palette:0});
 for(let i=0;i<4;i++){
 const c=canvas(w-8,h-8);c.getContext('2d').drawImage(im,-(i%2*w+4),-(Math.floor(i/2)*h+4));
 q.photos.push(c.toDataURL('image/webp',.96));
 }
 q.pages=types.slice(0,5).map((_,i)=>plan(q,i));
 return q;
}
function openProject(q,saveIt=true){p=q;undo=[];redo=[];historyToken='';images=[];modal.close();refresh();if(saveIt)save()}
function title(){return p.label||p.name||((p.source&&p.source.vendor+' 商品')||'未命名项目')}
function settings(){
 $('sample').hidden=!p.sample;$('title').textContent=title();
 $('style').options[0].textContent='智能匹配 · '+styleNames[analyze({...p,style:'auto'}).style];
 for(const b of $$('[data-lang]'))b.setAttribute('aria-pressed',b.dataset.lang===p.lang);
 for(const b of $$('[data-ratio]'))b.setAttribute('aria-pressed',b.dataset.ratio===p.ratio);
 $('make').innerHTML=icon('stars')+(p.dirty&&p.pages.length?'更新套图':'生成套图');
 $('factNote').hidden=!p.dirty&&!analyze(p).issues.length;
 $('factNote').textContent=analyze(p).issues.length?'有待本地化的内容，请点「智能分析」处理。':p.pages.length?'资料已修改，更新套图后再导出。':'填写资料后点击「生成套图」。';
 histButtons();
}
function renderStage(){
 let pg=current(),ok=!!pg;
 $('paper').hidden=!ok;$('blank').hidden=ok;
 $('blank').querySelector('h3').textContent=p.photos.length?'准备生成商品套图':'从一张商品照片开始';
 $('blank').querySelector('p').textContent=p.photos.length?'确认名称和卖点，再预览套图方案。':'拖入实拍图，或粘贴商品截图';
 $('pick').textContent=p.photos.length?'预览方案':'选择照片';
 for(const b of $$('#editbar button, #expand, #duplicate, #remove, #single, #export'))b.disabled=!ok;
 $('add').disabled=!p.photos.length;
 $('prev').disabled=$('next').disabled=p.pages.length<2;
 if(ok){
 const [w,h]=sizes[pg.ratio];render($('preview'),pg,images[pg.photo],p.sample);
 $('info').textContent=`${p.selected+1} / ${p.pages.length}　 ·　 ${w} × ${h} px　 ·　 ${pg.ratio}`;
 }else $('info').textContent='';
 for(const b of $$('.entry'))b.setAttribute('aria-pressed',+b.dataset.index===p.selected);
 fitStage();
}
function draw(){
 $('count').textContent=p.pages.length;
 $('pages').innerHTML=p.pages.map((pg,i)=>`<button class="entry" data-index="${i}"><div class="mini"><canvas></canvas></div><div><b>${types[pg.kind]}</b><small>${pg.ratio} · ${pg.clean?'无字':p.lang==='ms'?'马来语':'英语'}</small></div><span class="num">${String(i+1).padStart(2,'0')}</span></button>`).join('')||'<div class="hint">生成后可逐张编辑、复制或删除。</div>';
 for(const b of $$('.entry')){
 const i=+b.dataset.index,pg=p.pages[i];render(b.querySelector('canvas'),pg,images[pg.photo],p.sample,true);
 b.onclick=()=>select(i);
 }
 renderStage();settings();
}
function select(n){
 if(!p.pages.length)return;
 p.selected=(n+p.pages.length)%p.pages.length;renderStage();save();
 const active=document.querySelector('.entry[aria-pressed=true]');
 if(active){const r=active.getBoundingClientRect(),par=$('pages'),wrap=par.parentElement,s=wrap.getBoundingClientRect();if(r.top<s.top||r.bottom>s.bottom)wrap.scrollTop+=r.top-s.top-72;if(par.scrollWidth>par.clientWidth)par.scrollLeft=active.offsetLeft-52}
}
async function refresh(){
 const n=++renderVersion;
 $('product').value=p.name;$('facts').value=p.facts;$('style').value=p.style;
 $('picCount').textContent=p.photos.length+' / 12';
 $('source').innerHTML=p.source?`<a target="_blank" rel="noreferrer" href="${esc(p.source.url)}">${icon('link')}${p.source.vendor} · ${p.source.id||'查看商品'} ${icon('external')}</a>`:'';
 $('fromLink').querySelector('span').textContent=p.source?'管理链接':'导入链接';
 $('photos').innerHTML=p.photos.map((s,i)=>`<div class="pic"><img src="${s}" alt="素材 ${i+1}"><button data-pic="${i}" title="查看或删除素材 ${i+1}" aria-label="查看或删除素材 ${i+1}"></button></div>`).join('')+
 (p.photos.length<12?`<button id="upload" class="upload ${p.photos.length?'':'large'}" title="上传图片" aria-label="上传图片">${icon(p.photos.length?'plus':'photo')}${p.photos.length?'':'上传或拖入商品照片'}</button>`:'');
 if(p.source&&!p.photos.length){
 $('source').insertAdjacentHTML('beforeend','<button class="textbtn" style="margin-top:8px" id="aiLink">'+icon('stars')+'AI 整理公开链接</button>');
 $('aiLink').onclick=()=>aiJob('analysis');
 }
 for(const b of $$('[data-pic]'))b.onclick=()=>inspect(+b.dataset.pic);
 if($('upload'))$('upload').onclick=()=>$('files').click();
 settings();
 let ims=await Promise.all(p.photos.map((src,i)=>images[i]?.src===src?images[i]:loadPic(src)));if(n!==renderVersion)return;
 images=ims;
 if(!p.sample&&p.photos.length)p.tone=photoTone(ims[0]);
 draw();
}
function inspect(i){
 show('商品原图 '+(i+1),`<img id="before" src="${p.photos[i]}" alt="商品原图"><p class="hint">检查包装、角落和背景中的中文。删除后，使用这张照片的画面将改用首图，请重新核对。</p>${foot('设为首图','<button class="outline" id="dropPic">删除这张</button>')}`);
 $('ok').onclick=()=>{checkpoint();[p.photos[0],p.photos[i]]=[p.photos[i],p.photos[0]];p.dirty=true;modal.close();refresh();save()};
 $('dropPic').onclick=()=>verify('删除这张素材？','删除操作可通过工作台上方的撤销按钮恢复。',()=>{
 checkpoint();p.photos.splice(i,1);if(!p.photos.length){p.pages=[];p.selected=0}else p.pages.forEach(pg=>pg.photo=pg.photo===i?0:pg.photo>i?pg.photo-1:pg.photo);
 refresh();save()
 },'删除');
}
async function decode(file){
 if(!/^image\/(png|jpe?g|webp)$/.test(file.type)||file.size>22*1024*1024)throw Error('请使用 22 MB 以内的 JPG、PNG 或 WebP 图片');
 const url=URL.createObjectURL(file);
 try{
 const im=await loadPic(url),k=Math.min(1,2400/Math.max(im.width,im.height));
 const c=canvas(Math.round(im.width*k),Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 return c.toDataURL('image/webp',.96);
 }finally{URL.revokeObjectURL(url)}
}
async function upload(files){
 const start=p,limit=p.sample?12:12-p.photos.length;
 const list=[...files].slice(0,limit);if(!list.length)return notify('每个项目最多 12 张照片。');
 const pics=[];
 try{for(const f of list)pics.push(await decode(f))}
 catch(e){return notify(e.message)}
 if(p!==start)return;
 if(p.sample)openProject(empty(),false);
 checkpoint();p.photos.push(...pics);
 await refresh();save();notify('已导入 '+pics.length+' 张实拍图'+(files.length>limit?'，已达到 12 张上限':''));
}
$('files').onchange=e=>{upload(e.target.files);e.target.value=''};
document.addEventListener('dragover',e=>{e.preventDefault();if(!modal.open)$('photos').classList.add('drag')});
document.addEventListener('dragleave',()=>$('photos').classList.remove('drag'));
document.addEventListener('drop',e=>{e.preventDefault();$('photos').classList.remove('drag');if(!modal.open&&e.dataTransfer.files.length)upload(e.dataTransfer.files)});
document.addEventListener('paste',e=>{if(!modal.open&&e.clipboardData.files.length){e.preventDefault();upload(e.clipboardData.files)}});
for(const [field,k] of [['product','name'],['facts','facts']]){
 $(field).oninput=e=>{checkpoint(k);p[k]=e.target.value;p.dirty=true;settings();save()};
 $(field).onblur=()=>historyToken='';
}
$('style').onchange=()=>{checkpoint();p.style=$('style').value;p.dirty=true;settings();save()};
for(const b of $$('[data-lang]'))b.onclick=()=>{
 if(p.lang===b.dataset.lang)return;checkpoint();p.lang=b.dataset.lang;
 for(const k of ['name','facts'])p[k]=p[k].split('\n').map(t=>translate(t,p.lang)).join('\n');
 p.dirty=true;refresh();save()
};
for(const b of $$('[data-ratio]'))b.onclick=()=>{
 checkpoint();p.ratio=b.dataset.ratio;p.pages.forEach(pg=>pg.ratio=pg.kind===4?'9:16':p.ratio);draw();save();
 notify('商品图已切换为 '+p.ratio+'，短视频封面保留 9:16')
};
$('undo').onclick=()=>travel(undo,redo);$('redo').onclick=()=>travel(redo,undo);
$('prev').onclick=()=>select(p.selected-1);$('next').onclick=()=>select(p.selected+1);
$('pick').onclick=()=>p.photos.length?generate():$('files').click();
$('new').onclick=()=>{if(!db&&p.photos.length)return verify('新建空白项目？','本机存储不可用，当前内容会丢失。',()=>openProject(empty()));openProject(empty());$('product').focus()};
$('home').onclick=()=>{modal.close();window.scrollTo(0,0)};
$('title').parentElement.onclick=()=>{
 show('修改项目名称',`<input aria-label="项目名称" maxlength="60" id="rename" value="${esc(title())}">${foot('保存')}`);
 $('ok').onclick=()=>{checkpoint();p.label=$('rename').value.trim();settings();modal.close();save()}
};
$('library').onclick=async()=>{
 let all=[];try{all=await database('getAll')}catch{return notify('本机存储不可用，请检查浏览器隐私设置。')}
 all.sort((a,b)=>b.updated-a.updated);
 show('项目库',`<p class="hint">仅保存在这个浏览器中。清除站点数据会删除项目。</p><div id="libraryList">${all.map((q,i)=>`<div>${q.photos[0]?'<img alt="" src="'+q.photos[0]+'">':icon('folder')}<button class="openProj" data-open="${i}">${esc(q.label||q.name||'未命名项目')}${q.sample?' · 示例':''}<br><small>${new Date(q.updated).toLocaleString('zh-CN')} · ${q.pages.length} 张</small></button><button aria-label="删除项目" class="iconbtn" data-del="${i}">${icon('trash')}</button></div>`).join('')}</div>${foot('新建项目','<button class="outline" id="example">加载示例</button>')}`);
 for(const b of $$('[data-open]'))b.onclick=()=>openProject(all[b.dataset.open]);
 for(const b of $$('[data-del]'))b.onclick=()=>{
 const q=all[b.dataset.del];
 verify('删除项目？','项目图片和编辑记录将从本机删除，无法恢复。',async()=>{await database('delete',q.id);if(p.id===q.id)openProject(empty());$('library').click()},'永久删除')
 };
 $('example').onclick=async()=>openProject(await sample());$('ok').onclick=()=>$('new').click();
};

$('fromLink').onclick=()=>{
 show('导入商品链接',`<label for="srcUrl">1688、淘宝或拼多多链接 / 分享口令</label><textarea id="srcUrl" rows="3" maxlength="3500" placeholder="粘贴带 https:// 链接的分享内容">${esc(p.source?.url)}</textarea>
 <div class="hint" id="srcHint"></div>
 <label for="srcText">商品页文字（选填）</label><textarea rows="4" id="srcText" maxlength="16000" placeholder="复制商品标题和属性，例如&#10;商品名称：随行杯&#10;卖点：带吸管"></textarea>
 <p class="hint">仅识别链接、编号和粘贴的文字，不读取登录信息。可打开原页复制资料，回到工作台粘贴图片。${p.sample?'导入时会新建项目，不沿用示例商品。':''}</p>
 ${foot('导入资料',p.source?'<button id="unlink" class="outline">移除链接</button>':'')}`);
 const update=()=>{
 const r=linkInfo($('srcUrl').value);
 $('srcHint').innerHTML=r?`${r.vendor} · ${r.id||'分享链接'}　<a target="_blank" rel="noreferrer" href="${esc(r.url)}">打开商品页</a>`:'';
 };
 $('srcUrl').oninput=update;update();
 if($('unlink'))$('unlink').onclick=()=>{checkpoint();p.source=null;modal.close();refresh();save()};
 $('ok').onclick=()=>{
 const r=linkInfo($('srcUrl').value);
 if(!r)return notify('请粘贴受支持平台的完整商品链接。');
 const d=parseProductText($('srcText').value);
 let separate=p.sample||!!(p.source&&p.source.url!==r.url);
 if(separate)openProject(empty(),false);
 checkpoint();p.source=r;
 if(!p.name&&(d.name||r.title)){p.name=d.name||r.title;p.dirty=true}
 if(!p.facts&&d.facts){p.facts=d.facts;p.dirty=true}
 modal.close();refresh();save();
 notify('已关联'+r.vendor+'商品。请核对资料并补充实拍图。')
 };
};
function analysis(){
 const a=analyze(p);
 show('智能分析',`<p class="note">根据商品词匹配 · ${styleNames[a.style]}\n建议受众　${esc(a.audience)}\n${esc(a.scene)}</p>
 <p class="hint">本地词库仅转换能确认的短语。更多商品可用「AI 识图」分析实拍图，导入后请核实每项描述。</p>
 <label for="locName">商品名称（${p.lang==='ms'?'马来语':'英语'}）</label><input id="locName" maxlength="80" value="${esc(a.name)}">
 <label for="locFacts">已核对的卖点 · 每行一条</label><textarea rows="3" maxlength="500" id="locFacts">${esc(p.facts.split('\n').map(t=>translate(t,p.lang)).join('\n'))}</textarea>
 ${foot('应用文案','<button class="outline" id="aiRead">'+icon('stars')+' AI 识图</button>')}`);
 $('aiRead').onclick=()=>aiJob('analysis');
 $('ok').onclick=()=>{
 const name=$('locName').value.trim(),facts=$('locFacts').value.trim();
 if(!name||badText(name+facts))return notify('请填写目标语言名称，并将未识别的中文短语替换为马来语或英文。');
 checkpoint();p.name=name;p.facts=facts;p.dirty=true;modal.close();refresh();save()
 };
}
$('analyze').onclick=analysis;
function generate(){
 if(!p.photos.length){notify('请先上传一张真实商品照片。');$('files').click();return}
 const a=analyze(p);
 if(!p.name.trim()||a.issues.length){analysis();return notify('商品名不能为空。请先处理未翻译的文字。')}
 const suggested=types.slice(0,5).map((t,i)=>plan(p,i));
 if(p.palette===null&&p.tone!==undefined&&a.style!=='bold')suggested.forEach(pg=>pg.palette=p.tone);
 if(p.photos.length===2){suggested[1].photo=1;suggested[3].photo=0}
 if(p.photos.length===3)suggested[3].photo=2;
 if(p.photos.length===1)suggested[3].clean=true;
 show('确认套图方案',`<p>${styleNames[a.style]} · ${p.lang==='ms'?'马来语':'英语'} · 商品图 ${p.ratio} / 封面 9:16</p>
 <div class="note">${esc(a.audience)}\n${esc(a.scene)}</div>
 <p class="hint">用已有照片排版，不改变实物。${a.facts.length>3?'本次采用前三条卖点，其他可通过新增画面补充。':''}勾选所需画面。需要全新背景可用「AI 场景创作」。</p>
 ${suggested.map((pg,i)=>`<label class="check"><input type="checkbox" data-kind="${i}" checked>${types[i]}　<small>${esc(pg.clean?'无字原图':pg.title)} · 素材 ${pg.photo+1}</small></label>`).join('')}
 <p class="hint">${p.pages.length?'生成将重新排版当前列表，可撤销。':''}生成前请核对商品名称、规格、颜色、数量及卖点。</p>${foot('确认生成')}`);
 $('ok').onclick=()=>{
 const tasks=$$('[data-kind]:checked').map(b=>suggested[b.dataset.kind]);
 if(!tasks.length)return notify('请至少勾选一个画面。');
 checkpoint();p.pages=tasks;p.selected=0;p.dirty=false;modal.close();draw();save();notify('已完成 '+tasks.length+' 张本地排版，请核查文字和外观。')
 };
}
$('make').onclick=generate;
function expand(){
 if(!current())return;
 show('放大预览','','view');
 modal.querySelector('.dialogHead').style.cssText='position:absolute;padding:0';modal.querySelector('.content').remove();
 const c=canvas(1);modal.append(c);render(c,current(),images[current().photo],p.sample);c.onclick=()=>modal.close()
}
$('paper').onclick=$('expand').onclick=expand;
$('duplicate').onclick=()=>{
 if(p.pages.length>=16)return notify('每个项目最多 16 张。');
 checkpoint();p.pages.splice(p.selected+1,0,{...current()});p.selected++;draw();save();editPage('text')
};
$('remove').onclick=()=>{checkpoint();p.pages.splice(p.selected,1);p.selected=Math.max(0,Math.min(p.selected,p.pages.length-1));draw();save();notify('已删除，可撤销。')};
$('add').onclick=()=>{
 if(p.pages.length>=16)return notify('每个项目最多 16 张。');
 show('新增画面',`<div class="options" style="flex-wrap:wrap">${types.map((v,i)=>`<button style="flex:1 1 40%" data-extra="${i}">${v}</button>`).join('')}</div><p class="hint">用规格展示制作多个 SKU，可单独修改名称并替换实拍图。</p>`);
 for(const b of $$('[data-extra]'))b.onclick=()=>editPage('text',plan(p,+b.dataset.extra));
};
function editPage(mode,added){
 const q={...(added||current())};
 const ui={
 text:`<label for="t">标题</label><input id="t" maxlength="76" value="${esc(q.title)}"><label for="s">副标题</label><input id="s" maxlength="100" value="${esc(q.sub)}"><label for="k">小标签</label><input id="k" maxlength="40" value="${esc(q.tag)}"><label class="check"><input type="checkbox" id="clean" ${q.clean?'checked':''}>隐藏全部文字</label><p class="hint">仅使用核实过的${p.lang==='ms'?'马来语':'英语'}文案。请核对当地表达与拼写。</p>`,
 crop:`<div class="strip">${p.photos.map((s,i)=>`<button data-n="${i}"><img src="${s}" alt="素材 ${i+1}"></button>`).join('')}</div><label for="shape">当前图比例</label><div id="shape" class="options">${Object.keys(sizes).map(k=>`<button data-shape="${k}">${k}</button>`).join('')}</div><div class="label">填充方式</div><div class="options"><button data-fit="contain">完整显示</button><button data-fit="cover">铺满裁切</button></div>${['zoom','x','y'].map((k,i)=>`<label for="${k}">${['缩放','横向位置','纵向位置'][i]}</label><input id="${k}" type="range" min="${i?-1:1}" max="${i?1:3}" step=".01" value="${q[k]}">`).join('')}<small>有裁切或留白时可调整位置。请确保商品完整。</small>`,
 paint:`<h3>当前配色</h3><div class="swatches">${colors.map((c,i)=>`<button aria-label="${['鼠尾草','奶油','丁香','晴空','杏桃','夜色','纯白','亮黄'][i]}" style="background:linear-gradient(135deg,${c[0]} 65%,${c[1]} 65%)" data-palette="${i}"></button>`).join('')}</div><label class="check"><input type="checkbox" id="setAll">应用到整套图片</label><p class="hint">只修改文字和画布底色，保留商品原色。</p>`
 };
 show((added?'新增':'编辑')+' · '+types[q.kind],`<div class="panel"><div><canvas id="live"></canvas></div><div>${ui[mode]}</div></div>${foot('保存修改')}`,'wide');
 const update=()=>{
 render($('live'),q,images[q.photo],p.sample);
 for(const [sel,k] of [['n','photo'],['shape','ratio'],['fit','fit'],['palette','palette']])for(const b of $$('[data-'+sel+']'))b.classList.toggle('active',b.dataset[sel]===String(q[k]));
 const problems=lint(q,p.lang);
 if($('live').dataset.overflow)problems.push('文字太长，请缩短。');
 $('msg').textContent=problems.join('。');$('ok').disabled=!!problems.length&&mode==='text';
 };
 if(mode==='text'){
 for(const [i,k] of [['t','title'],['s','sub'],['k','tag']]){
 $(i).lang=p.lang==='ms'?'ms-MY':'en-MY';$(i).spellcheck=true;$(i).oninput=()=>{q[k]=$(i).value;update()}
 }
 $('clean').onchange=()=>{q.clean=$('clean').checked;update()}
 }
 if(mode==='crop'){
 for(const k of ['zoom','x','y'])$(k).oninput=()=>{q[k]=+$(k).value;update()};
 for(const b of $$('[data-n]'))b.onclick=()=>{q.photo=+b.dataset.n;update()};
 for(const b of $$('[data-fit]'))b.onclick=()=>{q.fit=b.dataset.fit;update()};
 for(const b of $$('[data-shape]'))b.onclick=()=>{q.ratio=b.dataset.shape;update()};
 }
 if(mode==='paint')for(const b of $$('[data-palette]'))b.onclick=()=>{q.palette=+b.dataset.palette;update()};
 $('ok').onclick=()=>{
 checkpoint();if(added){p.selected=p.pages.length;p.pages.push(q)}else p.pages[p.selected]=q;
 if($('setAll')?.checked){p.palette=q.palette;p.pages.forEach(pg=>pg.palette=q.palette)}
 modal.close();draw();save()
 };
 update();
}
$('edit').onclick=()=>editPage('text');$('adjust').onclick=()=>editPage('crop');$('paint').onclick=()=>editPage('paint');
document.addEventListener('keydown',e=>{
 if(modal.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if(e.key==='ArrowLeft')$('prev').click();if(e.key==='ArrowRight')$('next').click();
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
});
new ResizeObserver(fitStage).observe($('stage'));
async function init(){
 let q;
 try{await openDB();const all=await database('getAll');q=all.sort((a,b)=>b.updated-a.updated)[0]}catch{}
 openProject(q||await sample());
}
init().catch(e=>notify('载入失败，请检查工作台文件。'+e.message));
