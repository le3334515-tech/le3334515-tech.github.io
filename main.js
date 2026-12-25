'use strict';
const $ = (sel, el=document) => el.querySelector(sel);
const $$ = (sel, el=document) => [...el.querySelectorAll(sel)];
const icon = key => '<svg aria-hidden="true"><use href="#i-'+key+'"/></svg>';
const file = path => window.portfolioAssets?.[path] || path;
const imageSrc = (name,proof=false) => file('assets/'+(name.startsWith('@')?name.slice(1):(proof?'proof/':'projects/')+name)+(/\.(?:jpe?g|png|webp)$/i.test(name)?'':'.webp'));
const two = i => String(i).padStart(2,'0');
const body = document.body, hero=$('#home'), nav=$('#nav'), menu=$('#menu'), detail=$('#detail'), zoom=$('#zoom');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const allScenes=['月下远征','湾区暮色','云海问道'];
const sceneTabs=$$('button[data-scene]');
function changeScene(n){
 n=(n+allScenes.length)%allScenes.length;
 body.dataset.scene=n;
 $$('.world').forEach((el,i)=>el.classList.toggle('chosen',i===n));
 sceneTabs.forEach((el,i)=>el.setAttribute('aria-pressed',i===n));
 $('.scenename').innerHTML='<small>'+two(n+1)+'</small> '+allScenes[n];
}
sceneTabs.forEach((el,i)=>el.onclick=()=>changeScene(i));
function changeTheme(light){
 body.classList.toggle('light',light);
 $('#theme').innerHTML=icon(light?'moon':'sun');
 $('#theme').title=light?'切换深色主题':'切换浅色主题';
 $('#theme').setAttribute('aria-label',$('#theme').title);
 changeScene(light?2:0);
}
try{ if(localStorage.getItem('yf-theme')==='light') changeTheme(true); }catch{}
$('#theme').onclick=()=>{
 changeTheme(!body.classList.contains('light'));
 try{localStorage.setItem('yf-theme',body.classList.contains('light')?'light':'dark')}catch{}
};
function toggleMenu(open){
 nav.classList.toggle('open',open);
 menu.innerHTML=icon(open?'x':'menu');
 menu.setAttribute('aria-expanded',open);
 menu.setAttribute('aria-label',open?'收起导航':'展开导航');
}
menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!e.composedPath().includes(menu))toggleMenu(false)});
const navLinks=$$('nav a');
function track(){
 $('#topbar').classList.toggle('filled',scrollY>35);
 const active=scrollY+innerHeight>=document.documentElement.scrollHeight-4?navLinks.at(-1):navLinks.filter(a=>$(a.hash).getBoundingClientRect().top<=innerHeight*.35).at(-1);
 for(const a of navLinks){a.classList.toggle('active',a===active);if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}
}
addEventListener('scroll',track,{passive:true});addEventListener('resize',track);track();
// 打开带章节的分享链接时，等动态内容布局完成后再定位，避免浏览器恢复旧滚动位置。
const startSection=navLinks.find(link=>link.hash===location.hash);
if(startSection){
 const alignSection=()=>{
  if(location.hash!==startSection.hash||detail.open)return;
  document.getElementById(startSection.hash.slice(1)).scrollIntoView({block:'start',behavior:'instant'});
  track();
 };
 alignSection();
 addEventListener('pageshow',e=>{
  if(!e.persisted)document.fonts.ready.then(()=>requestAnimationFrame(alignSection));
 },{once:true});
}
function swipe(el,callback){
 let sx=0,sy=0;
 el.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 el.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
  if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(dy)) callback(dx<0?1:-1)
 },{passive:true})
}
swipe(hero,d=>changeScene(+body.dataset.scene+d));
let noticeTimer;
function notice(text){
 $('#notice').textContent=text;$('#notice').classList.add('on');
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').classList.remove('on'),2400)
}
async function copyText(value,message,label){
 try{await navigator.clipboard.writeText(value)}catch{
  const field=document.createElement('textarea');field.value=value;field.style.cssText='position:fixed;top:0;opacity:0';body.append(field);field.select();
  let ok=false;try{ok=document.execCommand('copy')}catch{}finally{field.remove()}if(!ok)return prompt(label,value)
 }
 notice(message)
};

$('#copy').onclick=()=>copyText(base,'已复制个人主页链接','复制个人主页链接');
$('#copy-douyin').onclick=()=>copyText($('#copy-douyin b').textContent,'已复制抖音号','复制抖音号');

let category='全部',filter='全部',expanded=false,filtered=[],awards=[],mode,current,mediaIndex=0;
const matchProject=(p,key)=>key==='全部'||p.type===key||(key==='应用'&&p.type==='AI 应用');
function listProjects(){
 const q=$('#search').value.trim().toLowerCase();
 const matches=portfolio.filter(p=>[p.id,p.name,p.type,p.desc,p.tag,...p.tech].join(' ').toLowerCase().includes(q));
 filtered=matches.filter(p=>matchProject(p,category));
 $('#categories').innerHTML=['全部','游戏','应用','工程'].map(c=>'<button data-type="'+c+'" aria-pressed="'+(category===c)+'">'+(c==='应用'?'AI 与应用':c)+'<small>'+matches.filter(p=>matchProject(p,c)).length+'</small></button>').join('');
 const truncate=category==='全部'&&!q&&filtered.length>6;
 const visible=truncate&&!expanded?filtered.slice(0,6):filtered;
 $('#portfolio').innerHTML=visible.map(p=>`<button class="project" data-project="${p.id}" aria-label="查看项目 ${p.name}">
 <span class="cover ${p.img}"><img loading="lazy" src="${imageSrc(p.img)}" alt="${p.alt}"></span>
 <span class="titleline">${p.name}${icon('link')}</span><span class="desc">${p.desc}</span>${p.tag?'<small class="project-tag">'+p.tag+'</small>':''}</button>`).join('')||'<div class="empty">没有找到匹配作品<br><button data-reset>清空筛选</button></div>';
 $('#showmore').innerHTML=truncate?'<button class="btn glass" aria-expanded="'+expanded+'">'+(expanded?'收起作品':'查看全部 '+filtered.length+' 个项目')+icon('down')+'</button>':'';
 if(truncate&&expanded) $('#showmore svg').style.transform='rotate(180deg)';
}
$('#search').addEventListener('input',()=>{category='全部';expanded=false;listProjects()});
$('#categories').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 category=b.dataset.type;expanded=false;listProjects();
 $('#categories [aria-pressed=true]').focus({preventScroll:true})
};
$('#showmore').onclick=e=>{
 if(!e.target.closest('button'))return;
 expanded=!expanded;listProjects();
 if(!expanded) $('#projects').scrollIntoView();
 else if(!e.detail) $$('.project')[6]?.focus();
};
function listAwards(){
 awards=honors.filter(h=>filter==='全部'||h.type===filter);
 $('#honorfilter').innerHTML=['全部','竞赛','专利','学业'].map(c=>'<button aria-pressed="'+(filter===c)+'">'+c+'</button>').join('');
 $('#awards').innerHTML=awards.map(h=>`<button class="honor" data-proof="${h.id}">
 <img loading="lazy" src="${imageSrc(h.docs?.at(-1)||h.img||h.id,true)}" alt="">
 <span><strong>${h.name}</strong><small>${h.note}${originalFiles.badge(h.id)}</small></span>
 <em>${h.award}</em><time>${h.year}</time>${icon('link')}</button>`).join('');
}
$('#honorfilter').onclick=e=>{
 if(e.target.tagName!=='BUTTON')return;
 filter=e.target.textContent;listAwards();$('#honorfilter [aria-pressed=true]').focus({preventScroll:true})
};
listProjects();listAwards();
function external(url,name,sym,main=false){
 return '<a target="_blank" rel="noopener" class="btn '+(main?'primary':'glass')+'" href="'+url+'">'+icon(sym)+name+'</a>'
}
function collection(){
 const items=mode==='proof'?awards:filtered;
 return items.includes(current)?items:(mode==='proof'?honors:portfolio)
}
function openEntry(type,id,initial){
 mode=type;const proof=mode==='proof';
 const item=current=(proof?honors:portfolio).find(i=>i.id===id);
 if(!item)return;
 const items=collection(),position=items.indexOf(item)+1;
 mediaIndex=initial??(item.docs?item.docs.length-1:0);
 const project=portfolio.find(p=>p.id===item.project),award=honors.find(h=>h.id===item.proof);
 const url=item.demo===true?base+item.id+'/':item.demo?.startsWith('https')?item.demo:base+item.demo+'/';
 let info=proof?
 `<div class="result">${item.award}</div><div class="downloads"></div><p>${item.body}</p>${item.ref?'<span class="num">'+item.ref+'</span>':''}
 ${project?'<button class="smalllink" data-project="'+project.id+'">了解项目 · '+project.name+icon('arrow')+'</button>':''}`:
 `<div class="tech">${item.tech.map(t=>'<small>'+t+'</small>').join('')}</div><p>${item.text}</p>
 ${award?'<button class="smalllink" data-proof="'+award.id+'">'+icon('star')+(award.proofLabel||(award.id==='patent'?'SLAM 定位 · 三份专利通知书':award.id==='bayhack'?'查看成绩截图':'查看获奖证书'))+icon('arrow')+'</button>':''}
 ${(item.moreProof||[]).map(id=>'<button class="smalllink" data-proof="'+id+'">'+icon('star')+(id==='route'?'航线智能规划':'点云匹配融合')+' · 技术交底书'+icon('arrow')+'</button>').join('')}
 <div class="cta">${item.demo?external(url,item.type==='游戏'?'开始游戏':'在线体验','play',true):''}
 ${item.repo===false?'':external(github+item.id,item.repoLabel||'查看源码','github',!item.demo)}</div>`;
 detail.innerHTML=`<div class="modalnav">
 <span class="eyebrow">${proof?(item.year||(item.type==='专利'?'技术交底':item.type)):item.type}</span>
 ${items.length>1?`<button class="circle prev" data-turn="-1" aria-label="上一项">${icon('arrow')}</button><small>${two(position)} / ${two(items.length)}</small><button class="circle" data-turn="1" aria-label="下一项">${icon('arrow')}</button>`:''}
 <button autofocus id="close" class="circle" aria-label="关闭">${icon('x')}</button></div>
 <div class="modalbody"><div class="mediabox"></div><div class="info"><h3 id="detailtitle">${item.name}</h3>${info}</div></div>`;
 drawMedia();
 if(!detail.open)detail.showModal();
 detail.scrollTop=0;$('#close').focus({preventScroll:true});
}
function drawMedia(){
 const proof=mode==='proof';
 const media=proof?(current.docs||[current.img||current.id,current.second]):[current.img,current.extra];
 const captions=proof?(current.captions||['证书合影','奖杯实拍']):['主图','更多画面'];
 const alt=current.alts?.[mediaIndex]|| (proof?(mediaIndex?'T-Rex 杯奖杯与奖牌':current.name+' · '+current.award):(mediaIndex?current.name+'项目图':current.alt));
 $('.mediabox').innerHTML=`<button class="media" title="放大查看" aria-label="放大查看 · ${alt}"><img class="${media[mediaIndex]}" src="${imageSrc(media[mediaIndex],proof)}" alt="${alt}"><span class="zoom-action">${icon('zoom')}放大查看</span></button>
 ${media[1]?'<div class="mediaswitch">'+captions.map((c,i)=>'<button data-media="'+i+'" aria-pressed="'+(i===mediaIndex)+'">'+c+'</button>').join('')+'</div>':''}`;
 if(proof&&current.download){
  const link=document.createElement('a');
  link.href=imageSrc(media[mediaIndex],true);
  link.download=current.download;
  link.className='public-doc';
  link.innerHTML=icon('dl')+'<span>下载提名原图 · PNG</span>';
  $('.downloads',detail).replaceChildren(link);
 }else if(proof)originalFiles.render($('.downloads',detail),media[mediaIndex],icon);
}
function turn(step){
 const group=collection(),pos=group.indexOf(current);
 openEntry(mode,group[(pos+step+group.length)%group.length].id)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 const d=b.dataset;
 if(d.project)openEntry('project',d.project);
 if(d.proof)openEntry('proof',d.proof);
 if(d.turn)turn(+d.turn);
 if(b.id==='close')detail.close();
 if(d.media!==undefined){mediaIndex=+d.media;drawMedia();$('.mediaswitch [aria-pressed=true]').focus({preventScroll:true})}
 if(b.matches('.media'))showZoom();
 if(d.reset!==undefined){$('#search').value='';category='全部';expanded=false;listProjects();$('#search').focus()}
});
swipe(detail,turn);
detail.addEventListener('click',e=>{
 if(e.target!==detail)return;
 const b=detail.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)detail.close()
});
const box=$('#zoomimg');
let scale=1;
function scaleImage(factor,reset=false){
 const im=$('img',box);if(!im||!im.naturalWidth)return;
 scale=reset?1:Math.min(7,Math.max(1,scale*factor));
 const x=(box.scrollLeft+box.clientWidth/2)/Math.max(1,box.scrollWidth),y=(box.scrollTop+box.clientHeight/2)/Math.max(1,box.scrollHeight);
 const fit=Math.min((box.clientWidth-16)/im.naturalWidth,(box.clientHeight-16)/im.naturalHeight);
 im.style.width=im.naturalWidth*scale*fit+'px';im.style.height='auto';
 box.scrollLeft=box.scrollWidth*(reset ? .5 : x)-box.clientWidth/2;box.scrollTop=box.scrollHeight*(reset ? .5 : y)-box.clientHeight/2;
 $('#fit').textContent=scale===1?'适应屏幕':Math.round(scale*100)+'% · 重置'
}
function showZoom(){
 const original=$('.media img'),im=new Image();im.alt=original.alt;
 box.replaceChildren(im);zoom.showModal();im.onload=()=>scaleImage(1,true);im.src=mode==='project'&&current.zoom&&!mediaIndex?imageSrc(current.zoom):original.src;
}
zoom.onclose=()=>box.replaceChildren();
$('#exitzoom').onclick=()=>zoom.close();
$('#fit').onclick=()=>scaleImage(1,true);
$$('[data-scale]').forEach(b=>b.onclick=()=>scaleImage(1.55**Number(b.dataset.scale)));
addEventListener('resize',()=>{if(zoom.open)scaleImage(1,true)});
box.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();scaleImage(e.deltaY<0?1.12:1/1.12)}},{passive:false});
box.ondblclick=()=>scaleImage(2,scale>1);
let drag;
box.onpointerdown=e=>{if(e.pointerType==='mouse'){box.setPointerCapture(e.pointerId);drag=[e.clientX+box.scrollLeft,e.clientY+box.scrollTop]}};
box.onpointermove=e=>{if(drag){box.scrollLeft=drag[0]-e.clientX;box.scrollTop=drag[1]-e.clientY}};
box.onlostpointercapture=()=>drag=null;
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&nav.classList.contains('open'))toggleMenu(false);
 if(zoom.open||$('#access').open||e.target.matches('input,textarea'))return;
 const d=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
 if(!d)return;
 if(detail.open)turn(d);
 else if(scrollY<innerHeight*.4)changeScene(+body.dataset.scene+d)
});

function openSharedEntry(){
 const id=new URLSearchParams(location.hash.slice(1)).get('honor');
 const honor=honors.find(h=>h.id===id);
 if(!honor)return originalFiles.followLink(openEntry);
 if(!awards.includes(honor)){filter='全部';listAwards()}
 const row=$('#awards [data-proof="'+honor.id+'"]');
 row.scrollIntoView({block:'center',behavior:'instant'});
 row.focus({preventScroll:true});
 openEntry('proof',honor.id);
}
detail.addEventListener('close',()=>{
 if(location.hash.startsWith('#honor=')){
  try{history.replaceState(null,'','#honors')}catch{}
 }
});
openSharedEntry();
addEventListener('hashchange',openSharedEntry);

// 星光只在首屏可见时绘制。粒子独立运动，背景画面保持不变。
(()=>{
 const c=$('#stardust'),ctx=c.getContext('2d');if(!ctx)return;
 let w,h,points=[],trails=[],sparks=[],next=0,last=0,raf=0,active=false;
 function size(){
  w=c.clientWidth;h=c.clientHeight;
  const ratio=Math.min(2,devicePixelRatio||1);
  c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  points=Array.from({length:Math.min(145,Math.floor(w*.13))},()=>[Math.random()*w,Math.random()*h,Math.random()*8,.3+Math.random()*1.05])
 }
 function draw(t){
  raf=requestAnimationFrame(draw);if(t-last<30)return;last=t;ctx.clearRect(0,0,w,h);
  const night=body.dataset.scene==='0';
  for(const [x,y,p,r] of points){
   if(!night&&y<h*.48)continue;
   const glow=(Math.sin(t*.0017+p*9)+1)*.32;
   ctx.fillStyle=y<h*.63&&night?'rgba(196,234,255,'+glow+')':'rgba(255,224,148,'+(glow+.12)+')';
   ctx.beginPath();ctx.arc(x+Math.sin(t*.00042+p)*5,y+Math.sin(p+t*.00053)*8,r,0,7);ctx.fill()
  }
  if(night&&t>next){
   trails.push([w*(.35+Math.random()*.68),h*(.045+Math.random()*.22),t]);next=t+3800+Math.random()*3800
  }
  trails=trails.filter(a=>night&&t-a[2]<1230);
  for(const [sx,sy,birth] of trails){
   const d=(t-birth)/1230,x=sx-d*w*.27,y=sy+d*w*.15;
   const grad=ctx.createLinearGradient(x,y,x+115,y-64);
   grad.addColorStop(0,'rgba(205,250,255,'+Math.sin(Math.PI*d)+')');grad.addColorStop(1,'#65cfff00');
   ctx.strokeStyle=grad;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+115,y-64);ctx.stroke()
  }
  sparks=sparks.filter(a=>t-a[4]<900);
  for(const [x,y,vx,vy,start] of sparks){
   const d=(t-start)/900;if(d<0)continue;
   ctx.fillStyle='rgba(181,243,255,'+(1-d)+')';ctx.beginPath();ctx.arc(x+vx*d,y+vy*d+22*d*d,1.8*(1-d),0,7);ctx.fill()
  }
 }
 hero.addEventListener('click',e=>{
  if(!active||e.target.closest('a,button'))return;
  const b=c.getBoundingClientRect();
  for(let i=0;i<22;i++){let a=Math.random()*6.28,r=20+Math.random()*64;sparks.push([e.clientX-b.left,e.clientY-b.top,Math.cos(a)*r,Math.sin(a)*r,performance.now()])}
 });
 let inView=false;
 function sync(){
  active=inView&&!document.hidden&&!reduced.matches;
  cancelAnimationFrame(raf);if(active)raf=requestAnimationFrame(draw);else ctx.clearRect(0,0,w,h)
 }
 size();new ResizeObserver(size).observe(c);
 new IntersectionObserver(([e])=>{inView=e.isIntersecting;sync()}).observe(c);
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync)
})();

// 代表作舞台。键盘、触摸或手动选择后停止自动播放，避免打断阅读。
(()=>{
 const picks=[
  ['starhop-expedition','星跃远征','独立开发  /  2D 横版动作游戏','我想让同一关有不同的过法。玩家每次闯关都可以选择随机强化，也可以和朋友联机挑战首领。作品获首届 T-Rex 杯两项一等奖、一项二等奖。','starhop','星跃远征 · 玄阙同征游戏海报'],
  ['lingyu-bridge-bayhack','灵语桥','AI 应用  /  双人沟通','同一句话，两个人听到的意思可能很不同。我把语音识别和情绪理解放进四张画牌，让伴侣先各自表达，再一起翻牌，读懂对方。','lingyu-cards','灵语桥的四张互动牌'],
  ['qiaohang','桥航智检','决策层负责人  /  无人机巡检','一处裂缝，下一次巡检还能找到吗？我负责航线规划与点云配准，研究如何让无人机回到同一处疑点复拍。相关发明专利申请已进入实质审查。','drone-outdoor.jpg','桥航智检无人机在灰色地砖上的整机实拍'],
  ['xuyu-chuanxin','续语传心','独立开发  /  无障碍沟通','当对话还在继续，打完一整句话可能太慢。我让用户只输入几个关键词，就能选择、修改 AI 补全的句子，再用中文或英文朗读，随时可以打断。','xuyu-demo','续语传心的输入与朗读界面']
 ];
 const stage=$('.stage'),tabs=$('.slide-tabs'),toggle=$('#play-pause');
 let paused=reduced.matches,inView=false,shown=0,timer,hover=false;
 $('#slides').innerHTML=picks.map(([id,title,role,desc,img,alt],index)=>{
  const item=portfolio.find(p=>p.id===id);
  const button=item.demo?external(base+(item.demo===true?id:item.demo)+'/',item.type==='游戏'?'开始游戏':'在线体验','play',true):
     '<button class="btn primary" data-proof="patent">'+icon('star')+'查看专利</button>';
  return `<article class="feature" aria-label="${index+1} / ${picks.length}">
   <div class="feature-info"><h2>${title}</h2><span>${role}</span><p>${desc}</p><div class="cta">${button}<button class="btn glass" data-project="${id}">项目详情${icon('arrow')}</button></div></div>
   <button class="feature-img" data-project="${id}" aria-label="查看${title}详情"><img loading="lazy" src="${imageSrc(img)}" alt="${alt}"></button>
   </article>`
 }).join('');
 tabs.innerHTML=picks.map((p,i)=>'<button data-slide="'+i+'"><span>'+two(i+1)+'</span>'+p[1]+'</button>').join('');
 const slides=$$('.feature'),choices=$$('button',tabs),pauseIcon=toggle.innerHTML;
 function schedule(){
  clearTimeout(timer);
  if(!paused&&inView&&!document.hidden&&!hover&&!detail.open)
   timer=setTimeout(()=>display(shown+1),9000)
 }
 function setPaused(value){
  paused=value;toggle.innerHTML=paused?icon('play'):pauseIcon;
  toggle.setAttribute('aria-label',paused?'播放轮播':'暂停轮播');toggle.title=toggle.getAttribute('aria-label');schedule()
 }
 function display(index,manual=false){
  shown=(index+picks.length)%picks.length;
  slides.forEach((s,i)=>{
   s.classList.toggle('feature-current',i===shown);
   s.inert=i!==shown;
   s.setAttribute('aria-hidden',i!==shown);
   choices[i].setAttribute('aria-pressed',i===shown)
  });
  if(manual)setPaused(true);else schedule()
 }
 choices.forEach((b,i)=>b.onclick=()=>display(i,true));
 $('#forward').onclick=()=>display(shown+1,true);$('#back').onclick=()=>display(shown-1,true);
 toggle.onclick=()=>{hover=false;setPaused(!paused)};
 swipe($('#slides'),d=>display(shown+d,true));
 stage.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule()}});
 stage.addEventListener('pointerleave',()=>{hover=false;schedule()});
 stage.addEventListener('focusin',e=>{if(e.target!==toggle)setPaused(true)});
 stage.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.stopPropagation();display(shown+(e.key==='ArrowLeft'?-1:1),true);choices[shown].focus({preventScroll:true})}
 });
 new IntersectionObserver(([e])=>{inView=e.isIntersecting;schedule()},{threshold:.25}).observe(stage);
 document.addEventListener('visibilitychange',schedule);
 detail.addEventListener('close',schedule);
 reduced.addEventListener('change',()=>setPaused(reduced.matches));
 display(0);setPaused(paused)
})();
