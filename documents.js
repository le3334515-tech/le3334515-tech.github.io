'use strict';

// 文档名与预览分开管理。三份通知书共用一个荣誉条目，各自对应独立的文件。
const originalFiles=(()=>{
 const documents={
  patent:['专利申请受理通知书','pdf'],
  published:['发明专利申请公布通知书','pdf'],
  exam:['发明专利申请进入实质审查阶段通知书','pdf'],
  route:['专利技术交底书-一种基于桥梁三维模型的无人机航线智能规划系统','docx'],
  cloud:['专利技术交底书-一种桥梁巡检点云与结构底图自动匹配融合处理系统','docx'],
  modeling:['2026年全国大学生数学建模竞赛广东赛区-李逸枫-本科组三等奖','pdf']
 };
 const codes=new Map();
 const panel=document.getElementById('access');
 const form=panel.querySelector('form');
 const field=document.getElementById('file-code');
 const status=document.getElementById('access-status');
 const submit=document.getElementById('unlock');
 const copy=document.getElementById('public-download');
 let selected='',attempt;
 const word=id=>documents[id][1]==='docx';
 const publicTitle=id=>word(id)?'下载首页 PDF':'下载公开版 PDF';
 const name=id=>documents[id].join('.');
 const valid=id=>Object.hasOwn(documents,id);
 const asset=path=>window.portfolioAssets?.[path]||path;
 function publicFile(link,id){
  link.href=asset('assets/proof/'+id+'.pdf');
  link.download=documents[id][0]+(word(id)?'-首页公开版':'-公开版')+'.pdf';
  link.querySelector('span').textContent=publicTitle(id);
 }
 function badge(id){
  if(!valid(id))return '';
  return '<span class="format">'+(id==='patent'?'3 份 PDF':documents[id][1].toUpperCase())+'</span>'
 }
 function render(host,id,icon){
  if(!host)return;
  host.replaceChildren();
  if(!valid(id))return;
  const direct=id==='modeling';
  const ready=codes.has(id);
  if(!word(id)&&!direct){
   const documentName=document.createElement('span');
   documentName.className='document-name';
   documentName.setAttribute('aria-live','polite');
   documentName.textContent=documents[id][0];
   host.append(documentName);
  }
  const row=document.createElement('div');
  row.className='doc-actions';
  const button=document.createElement(direct?'a':'button');
  button.className='btn primary original';
  button.dataset.original=id;
  button.innerHTML=icon(direct||ready?'dl':'lock')+'下载原件 <small>'+documents[id][1].toUpperCase()+'</small>';
  button.setAttribute('aria-label','下载原件 · '+name(id));
  button.title=name(id);
  row.append(button);
  if(direct){
   button.download=name(id);
   button.href=asset('assets/proof/'+id+'.pdf');
  }else{
   button.setAttribute('aria-haspopup','dialog');
   button.onclick=()=>request(id,button);
   const pdf=document.createElement('a');
   pdf.className='public-doc';
   pdf.innerHTML=icon('dl')+'<span></span>';
   pdf.dataset.public=id;
   publicFile(pdf,id);
   row.append(pdf);
  }
  host.append(row);
  if(!direct){
   const hint=document.createElement('small');
   hint.className='doc-note';
   hint.textContent=ready?'已获取这份文件的提取码，可直接下载原件。':(word(id)?'公开预览为交底书首页，完整 Word 原件需提取码。':'公开版已隐藏联系信息，原件需提取码。');
   host.append(hint);
  }
 }
 function promptCode(id,message=''){
  selected=id;
  document.getElementById('access-title').textContent=documents[id][0];
  publicFile(copy,id);
  form.reset();
  status.textContent=message;
  if(!panel.open)panel.showModal();
  field.focus({preventScroll:true});
 }
 async function request(id,control){
  if(codes.has(id)){
   control.disabled=true;
   try{await download(id,codes.get(id))}
   catch(error){
    codes.delete(id);
    if(control.isConnected)promptCode(id,reason(error));
   }finally{control.disabled=false}
  }else promptCode(id);
 }
 function reason(error){
  if(error.name==='AbortError')return '';
  if(error.name==='OperationError'||error.name==='DataError')return '提取码不匹配，请核对当前文件和提取码。';
  return '未能读取原件，请用浏览器打开线上主页后重试。'
 }
 async function download(id,code){
  if(!/^[A-Za-z0-9_-]{22}$/.test(code))throw new DOMException('Code format','DataError');
  attempt?.abort();
  const task=attempt=new AbortController();
  const data=await fetch(asset('assets/originals/'+id+'.bin'),{signal:task.signal});
  if(!data.ok)throw new Error('File unavailable');
  const packet=new Uint8Array(await data.arrayBuffer());
  const bytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')+'=='),ch=>ch.charCodeAt(0));
  const key=await crypto.subtle.importKey('raw',bytes,{name:'AES-GCM'},false,['decrypt']);
  const original=await crypto.subtle.decrypt({
   name:'AES-GCM',iv:packet.slice(0,12),additionalData:new TextEncoder().encode('portfolio/original/'+id)
  },key,packet.subarray(12));
  task.signal.throwIfAborted();
  const type=word(id)?'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'application/pdf';
  const href=URL.createObjectURL(new Blob([original],{type}));
  const link=document.createElement('a');
  link.href=href;
  link.download=name(id);
  link.hidden=true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(href),60000);
 }
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(submit.disabled)return;
  const code=field.value.trim();
  if(!code){status.textContent='请先粘贴文件提取码。';field.focus();return}
  submit.disabled=true;
  status.textContent='正在准备文件…';
  try{
   await download(selected,code);
   codes.set(selected,code);
   panel.close();
   const note=document.querySelector('.doc-note');
   if(note)note.textContent='已验证这份原件。本次浏览可直接下载。';
   const button=document.querySelector('[data-original] use');
   if(button)button.setAttribute('href','#i-dl');
  }catch(error){
   status.textContent=reason(error);
   if(panel.open)field.select();
  }finally{submit.disabled=false}
 });
 document.getElementById('cancel-access').onclick=()=>panel.close();
 panel.addEventListener('close',()=>{
  attempt?.abort();
  field.value='';
  status.textContent='';
  copy.removeAttribute('href');
 });
 function followLink(openEntry){
  const params=new URLSearchParams(location.hash.slice(1));
  const id=params.get('doc');
  if(!valid(id))return;
  // 只在当前页面内存中使用，不把提取码放在请求、复制的主页链接或本地存储中。
  const code=params.get('code');
  if(code){
   try{history.replaceState(null,'','#doc='+id)}catch{}
   if(/^[A-Za-z0-9_-]{22}$/.test(code))codes.set(id,code);
  }
  const record=honors.find(h=>h.id===id||h.docs?.includes(id));
  document.getElementById('honors').scrollIntoView({behavior:'instant'});
  openEntry('proof',record.id,record.docs?.indexOf(id)??0);
 }
 return {render,badge,followLink};
})();
