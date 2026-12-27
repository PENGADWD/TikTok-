'use strict';
const colors=[
 ['#ececd6','#202f21','#597044'],['#f3f0e9','#302d24','#947143'],['#e9e6fc','#2f214a','#6742ac'],['#e1eef9','#132e48','#1f6691'],['#ffdfc8','#461e09','#bc4b17'],['#222330','#fffefd','#d3bbff'],['#ffffff','#17171b','#555563'],['#ffdf54','#231817','#7b2821']
];
function keep(n,min,max){return Math.max(min,Math.min(n,max))}
function canvas(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function toBlob(c,fmt='image/png',q=.94){return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('无法编码图片')),fmt,q))}
function textBlock(ctx,str,x,y,maxW,size,min,weight,face,maxRows=2,align='center'){
 if(!str)return 0;
 let rows=[];
 for(;size>=min;size-=2){
   ctx.font=weight+' '+size+'px '+face;
   rows=[''];
   for(const word of str.trim().split(/\s+/)){
    let line=rows[rows.length-1];
    if(ctx.measureText((line+' '+word).trim()).width>maxW&&line)rows.push(word);
    else rows[rows.length-1]=(line+' '+word).trim();
   }
   if(rows.length<=maxRows&&rows.every(v=>ctx.measureText(v).width<=maxW))break;
 }
 if(size<min)ctx.tooLong=true;
 ctx.textBaseline='middle';ctx.textAlign=align;
 rows.slice(0,maxRows).forEach((r,i)=>ctx.fillText(r,x,y+(i-(Math.min(rows.length,maxRows)-1)/2)*size*1.08,maxW));
 return rows.length;
}
function photo(ctx,img,r,p,bg,demo){
 const [x,y,w,h]=r,iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 const scale=(p.fit==='cover'?Math.max:Math.min)(w/iw,h/ih)*p.zoom;
 const W=iw*scale,H=ih*scale;
 const X=x+(w-W)/2+Math.abs(w-W)*p.x/2,Y=y+(h-H)/2+Math.abs(h-H)*p.y/2;
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
 ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);
 ctx.drawImage(img,X,Y,W,H);
 ctx.restore();
 // Extend only blank background of the included hero asset, never user product pixels.
 if(demo&&p.kind===0&&p.photo===0&&!p.clean&&!p.palette&&p.style==='life'&&p.zoom===1&&Math.abs(W-w)<2){
  ctx.drawImage(img,0,0,iw,1,0,0,w,Y+.2);
  let grad=ctx.createLinearGradient(0,0,0,Y+63);
  grad.addColorStop(0,'#fbfae9');grad.addColorStop(.44,'#f2f1dff7');grad.addColorStop(.79,'#efeed6e6');grad.addColorStop(1,'#efeed300');ctx.fillStyle=grad;ctx.fillRect(0,0,w,Y+63);
 }
}
function render(c,p,img,demo=false,thumb=false){
 const [W,H]=sizes[p.ratio];
 c.width=thumb?174:W;c.height=thumb?Math.round(174*H/W):H;
 const ctx=c.getContext('2d');ctx.scale(c.width/1000,c.width/1000);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const w=1000,h=1000*H/W,sq=W===H,tall=H/W>1.7;
 const [bg,ink,accent]=colors[p.palette]||colors[0];
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 c.dataset.overflow='';
 if(!img)return;
 if(p.clean){photo(ctx,img,[0,0,w,h],p,bg,demo);return}
 const bold=p.style==='bold',serif=p.style==='life';
 const align=p.kind===1||p.kind===4||bold?'left':'center',x=align==='left'?73:500;
 let panel=sq?275:tall?480:h-1000,ph=h-panel,py=0,ty=0;
 if(p.kind===0||p.kind===3||p.kind===4){py=panel;}
 else ty=ph;
 if(p.kind===4&&tall){py=482;ph=h-py-170}
 // Reserve the caption area; the original picture is never covered by new labels.
 let pw=Math.min(w,ph*1.24);
 if(sq||p.fit==='cover')pw=w;
 if(p.kind===2&&p.fit!=='cover'){
  pw=Math.min(pw,904);py+=48;ph-=48;
 }
 const xx=(w-pw)/2;
 photo(ctx,img,[xx,py,pw,ph],p,bg,demo);
 if(p.kind===4&&tall){
  ctx.fillStyle=accent;ctx.fillRect(74,h-94,210,5);
  ctx.fillStyle=ink;textBlock(ctx,p.tag.toUpperCase(),927,h-92,570,29,20,600,'Arial',1,'right');
 }
 let title=badText(p.title)?'':p.title,sub=badText(p.sub)?'':p.sub,tag=badText(p.tag)?'':p.tag.toUpperCase();
 const y=ty+panel*(tall?.53:.5),ts=sq?87:tall?135:112;
 const kickerY=ty+panel*(tall?.218:.182);
 ctx.fillStyle=accent;
 if(p.kind===4&&tall)tag='';
 if(bold){
  ctx.fillRect(0,ty,23,panel);
  if(tag){ctx.fillRect(w-108,kickerY-14,25,25);ctx.fillRect(w-145,kickerY-14,25,25)}
 }else if(p.style==='studio'&&align==='center'){
  ctx.globalAlpha=.35;ctx.fillRect(68,kickerY,80,2);ctx.fillRect(852,kickerY,80,2);ctx.globalAlpha=1;
 }
 if(tag){
  ctx.letterSpacing=bold?'3px':'5px';
  textBlock(ctx,tag,x,kickerY,690,sq?21:25,17,600,'Arial, sans-serif',1,align);
  if(align==='center'&&tag.length<23){
   const line=Math.min(325,ctx.measureText(tag).width/2+28);
   ctx.fillRect(500-line-60,kickerY,60,1.7);ctx.fillRect(500+line,kickerY,60,1.7);
  }
  ctx.letterSpacing='0px';
 }
 ctx.fillStyle=ink;
 let titleSize=ts;
 if(title.length>17)titleSize=sq?53:tall?88:68;
 if(title.length>32)titleSize=sq?47:tall?74:59;
 const limit=sq?49:tall?97:65;
 if(title.length>17)titleSize=Math.min(limit,titleSize);
 if(serif&&title==='Tumbler Sage'&&p.kind===0){
  ctx.font='500 '+ts+'px Georgia, "Times New Roman", serif';ctx.textAlign='left';ctx.textBaseline='middle';
  const m=ctx.measureText('Tumbler ').width;ctx.font='italic '+ts+'px Georgia, "Times New Roman", serif';
  const start=(w-m-ctx.measureText('Sage').width)/2;
  ctx.fillText('Sage',start+m,y);ctx.font='500 '+ts+'px Georgia, "Times New Roman", serif';ctx.fillText('Tumbler ',start,y);
 }else{
  const n=bold?title.toUpperCase():title;
  const face=serif?'Georgia, "Times New Roman", serif':'Arial, sans-serif';
  ctx.font=(serif?'500 ':'bold ')+titleSize+'px '+face;
  if(ctx.measureText(n).width>850)titleSize=Math.min(limit,titleSize);
  textBlock(ctx,n,x,y,850,titleSize,32,serif?'500':bold?'900':'bold',face,2,align);
 }
 ctx.fillStyle=ink;
 textBlock(ctx,sub,x,ty+panel*(tall?.841:.828),858,sq?30:tall?40:35,21,'400','Arial, sans-serif',1,align);
 c.dataset.overflow=ctx.tooLong?'1':'';
}
function fitStage(){
 const paper=document.getElementById('paper'),stage=document.getElementById('stage'),prev=document.getElementById('preview');
 const available=stage.clientWidth-2*document.getElementById('prev').offsetLeft-2*document.getElementById('prev').offsetWidth-30;
 const scale=Math.min(Math.max(1,available)/prev.width,stage.clientHeight/prev.height);
 paper.style.width=Math.floor(prev.width*scale)+'px';paper.style.height=Math.floor(prev.height*scale)+'px';
}

// Low-resolution local colour analysis for palettes only, never infers product features.
function photoTone(im){
 const c=canvas(24),ctx=c.getContext('2d');ctx.drawImage(im,0,0,24,24);
 const data=ctx.getImageData(0,0,24,24).data,votes=[0,0,0,0,0,0,0];
 for(let i=0;i<data.length;i+=4){
  const [r,g,b,a]=data.slice(i,i+4);
  if(a<180)continue;
  const hi=Math.max(r,g,b),lo=Math.min(r,g,b),span=hi-lo;
  const tone=span<22?(hi<70?5:hi<200?1:6):
    b===hi?(r>g?2:3):g===hi?(b>r+20?3:0):g>b+12&&r<g+35?0:r>g+48?4:1;
  votes[tone]+=span>32?2:1;
 }
 return votes.reduce((s,v,i)=>v>votes[s]?i:s,6);
}
