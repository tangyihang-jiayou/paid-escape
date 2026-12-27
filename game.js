'use strict';
const $=s=>document.querySelector(s);
const home=$('#home'),modal=$('#modal'),cockpit=$('#cockpit'),guide=$('#guidance');
const SAVE='paid-escape-v1';
let book={best:0,hardBest:0,won:false,seen:[],new:false,sound:true};
try {Object.assign(book,JSON.parse(localStorage.getItem(SAVE)))} catch{}
function save(){
  try{localStorage.setItem(SAVE,JSON.stringify(book))}catch{}
}
let state='loading', f, held=false, hard=false, origin='home',lastTime=0;
let beforePause, targetPointer=null, space=false, delay=0, newRecord=false;
function clearInput(){held=space=false;targetPointer=null}
function feedback(name,obj){
  const y=topY+range*obj.y;
  switch(name){
    case 'hit':
      burst(X,y,['#fff','#ff625c','#ffb347'],31);
      toast('-1 爱心','#ff8487',X+U*16,y);
      shake=.29;flash=.32;break;
    case 'boost':
      burst(X,y,hue,42,1.8);
      toast('免打扰开启！',GOLD,W*.5,H*.42,.74);
      break;
    case 'coin':burst(X+V*.37,y,[GOLD,'#fff3b3'],7,.65);break;
    case 'item':
      if(!book.seen.includes(obj.id)){
        book.seen.push(obj.id);
        book.new=true;save();
      }
      toast('+ '+ROUTE[f.stop].treasures[obj.id%3],PAPER,W*.52,y,.95);
      burst(X,y,hue,23);
      name='stamp';break;

    case 'miss':
      toast('拒接成功！','#6fffd2',W*.56,y);name='tap';break;
    case 'crush':
      burst(X,y,hue,22);
      toast('已读不回！',GOLD,W*.52,y,.62);name='stamp';break;
  }
  SFX.play(name);
}
function refreshSound(){
  $('#sound').innerHTML=icon(book.sound?'volume':'mute');
  $('#sound').setAttribute('aria-label',book.sound?'关闭声音':'开启声音');
  applyIcons($('#sound'));SFX.setEnabled(book.sound);
}
function toggleSound(){
  SFX.unlock();book.sound=!book.sound;refreshSound();save();SFX.play('tap');

}
function refresh(){
  $('#best').textContent=hard?book.hardBest:book.best;
  $('#new').hidden=!book.new;$('#mode').hidden=!book.won;
  $('#mode').textContent=hard?'周一地狱':'普通模式';
  $('#tag').textContent=hard?'周一地狱，消息双倍！':'躲开老板，带薪旅居 30 天！';
}
function screen(id){
  clearInput();
  state=id;home.hidden=id!=='home';cockpit.hidden=!['ready','play'].includes(id);
  guide.hidden=id!=='ready';
  modal.hidden=true;
  modal.replaceChildren();
}
function menu(){
  f=null;screen('home');refresh();SFX.pause(false);SFX.music(false);
}
function ready(){
  screen('ready');arrival=.32;shake=flash=0;particles=[];toasts=[];
  $('#stage').textContent='第 '+(f.stop+1)+' 站 · '+ROUTE[f.stop].city;
  $('#tip').textContent=['躲开消息，吃 7 枚金币开无敌','老板来电时，飞出红色区域','最后 10 天，冲向极光！'][f.stop];
  SFX.pause(false);SFX.music(true);
}
function start(){
  SFX.unlock();
  f=new Flight(Math.random()*4294967296,feedback,hard);
  newRecord=false;
  ready();
  SFX.play('start');
}
function dialog(id,content,description){
  screen(id);modal.hidden=false;
  modal.setAttribute('aria-label',description);
  modal.innerHTML='<div class="sheet">'+content+'</div>';
  applyIcons(modal);
  modal.scrollTop=0;
}
const closeBtn='<button class="slab square close" aria-label="关闭" data-do="back">'+icon('close')+'</button>';
function action(id,txt,primary=false){
  return '<button class="slab action '+(primary?'gold':'')+'" data-do="'+id+'">'+txt+'</button>';
}
function showHelp(){
  dialog('help',closeBtn+'<h2>出逃指南</h2>'+
    [['up','长按上升，松开下降','按住屏幕、鼠标或空格键控制房车。'],
     ['boss','躲开工作消息','撞上扣一颗心。老板来电时，赶紧飞出红色区域！'],
     ['coin','攒 7 枚金币开免打扰','短暂无敌，撞碎消息！挨撞会掉两格能量。'],
     ['book','环游 3 站，住满 30 天','收集纪念品，花旅费回血。通关解锁更难的周一地狱。']]
    .map(([i,t,s])=>'<div class="rule">'+icon(i)+'<div><b>'+t+'</b><span>'+s+'</span></div></div>').join('')+
    '<div class="row">'+action('start','出发！',true)+'</div>','出逃指南');
}
function showAlbum(){
  origin=state;book.new=false;save();
  const rows=ROUTE.map((loc,s)=>{
    const cells=loc.treasures.map((title,i)=>{
      const id=s*3+i,owned=book.seen.includes(id);
      return '<button data-do="gift" data-id="'+id+'" class="gift '+(owned?'':'locked')+'"><i style="background-image:url('+ART.items+');background-size:300% 300%;background-position:'+i*50+'% '+s*50+'%"></i>'+(owned?title:'???')+'</button>';
    });
    return '<div class="route"><h3>'+loc.country+' · '+loc.city+'</h3><div class="shelves">'+cells.join('')+'</div></div>';
  });
  dialog('album',closeBtn+'<h2>旅居手账 '+book.seen.length+'/9</h2>'+rows.join('')+
    '<div class="memo" aria-live="polite">'+(book.seen.length?'点开纪念品，读读那天的日记。':'飞行中碰到纪念品，就能带回家。')+'</div>','旅居手账');
}
function pause(){
  if(!['ready','play'].includes(state))return;
  beforePause=state;SFX.pause(true);
  pausePanel();
}
function pausePanel(){
  dialog('pause','<h2>旅途暂停</h2><p>'+ROUTE[f.stop].city+' · 第 '+f.day+' 天</p>'+
    '<div class="row">'+action('resume','继续飞行',true)+'</div>'+
    '<div class="row">'+action('sound',icon(book.sound?'volume':'mute')+(book.sound?'关闭声音':'开启声音'))+action('menu','回首页')+'</div>','暂停');
}
function resume(){
  SFX.pause(false);screen(beforePause);lastTime=0;
}
function scene(){
  const loc=ROUTE[f.stop];
  return '<div class="pic" style="background-image:url('+ART[loc.photo]+')"><img class="van" alt="" src="'+ART.van+'"><div class="outline">'+loc.city+' · '+loc.en+'</div></div>';
}
function stats(){
  return '<div class="stats"><span>'+icon('heart')+f.hp+' / 3</span><span>'+icon('coin')+'旅费 '+f.cash+'</span><span>'+icon('book')+'收集 '+f.items.length+'/9</span></div>';
}
function stay(){
  const loc=ROUTE[f.stop];
  const choices=loc.events.map(([title,body,cost],i)=>{
    const heal=i===0;
    const full=heal&&f.hp===3;
    const poor=f.cash<cost;
    const text=full?'爱心已满':poor?'还差 '+(cost-f.cash)+' 枚金币':body;
    return '<button class="slab choice '+(i===1?'gold':'')+'" data-do="choose" data-id="'+i+'" '+(full||poor?'disabled':'')+'>'+
      icon(heal?'heart':f.stop?'bolt':'coin')+'<span>'+title+'<small>'+text+'</small></span><em>'+(cost?icon('coin')+cost:'免费')+'</em></button>';
  });
  dialog('stay',scene()+'<h2>'+loc.city+'的最后一晚</h2><p>'+(f.stop?'洱海的风吹来了下一张机票。':'末班电车开走了，今晚怎么过？')+
    '</p>'+stats()+choices.join('')+'<div class="next">'+icon('pin')+'选好后前往 '+ROUTE[f.stop+1].city+'</div>','旅居选择');
}
function report(){
  const [name,copy]=f.ending();
  dialog('end',scene()+'<h2>'+name+'</h2><p>'+copy+'</p>'+
    '<div class="award">'+(newRecord?'新纪录！':'')+'旅居 '+f.day+' 天 · '+(f.cleared?'出逃成功':'被抓回工位')+'</div>'+
    '<p>'+(f.cleared && !hard?'已解锁「周一地狱」':'躲过 '+f.dodged+' 条，撞碎 '+f.broken+' 条消息')+'</p>'+stats()+
    '<div class="row">'+action('share','晒出结局')+action('start','再飞一次',true)+'</div>'+
    '<button data-do="album" class="text">旅居手账 '+book.seen.length+'/9</button><button data-do="menu" class="text">回首页</button>','旅居结局');
}
function share(){
  let src;
  try{src=postcard(f)}catch{
    dialog('share',closeBtn+'<h2>保存旅居报告</h2><p>本地浏览器限制了图片导出。请在单文件版或在线版打开，或直接截图保存结局。</p>','保存提示');return;
  }
  dialog('share','<img id="postcard" alt="我的旅居报告，可长按保存" src="'+src+'">'+
    '<div class="row">'+action('back','返回')+
    '<a class="slab action gold" download="带薪出逃-'+f.day+'天.png" href="'+src+'">保存图片</a></div>'+
    '<p class="text">也可以长按图片保存，发给朋友挑战。</p>','分享旅居报告');
}
function back(){
  if(state==='pause')resume();
  else if(state==='share' || (state==='album'&&origin==='end'))report();
  else if(['help','album'].includes(state))menu();
}
function finish(){
  SFX.music(false);
  clearInput();state='settle';delay=f.outcome==='fail'?.55:.48;
  const stat=hard?'hardBest':'best';
  if(f.day>book[stat]) {newRecord=true;book[stat]=f.day}
  if(f.cleared)book.won=true;
  save();
  if(f.outcome==='fail'){SFX.play('fail')}
  else{
    SFX.play(f.cleared?'finish':'stamp');
    burst(W*.5,H*.45,hue,85,2.1);
  }
}
modal.addEventListener('click',e=>{
  const btn=e.target.closest('[data-do]');
  if(!btn||btn.disabled)return;
  const act=btn.dataset.do,id=Number(btn.dataset.id);
  SFX.unlock();SFX.play('tap');
  switch(act){
    case 'start':start();break;
    case 'menu':menu();break;
    case 'resume':resume();break;
    case 'back':back();break;
    case 'sound':toggleSound();pausePanel();break;
    case 'choose':if(f.choose(id)){SFX.play('whoosh');ready()}break;
    case 'share':share();break;
    case 'album':showAlbum();break;
    case 'gift':{
      const loc=ROUTE[Math.floor(id/3)];
      $('.memo').textContent=book.seen.includes(id)?loc.diary[id%3]:'在'+loc.city+'附近，第 '+(Math.floor(id/3)*10+3+3*(id%3))+' 天找找看。';break;
    }
  }
});
$('#start').onclick=start;
$('#sound').onclick=toggleSound;
for(const [selector,cb] of [['#album',showAlbum],['#help',showHelp],['#pause',pause],['#mode',()=>{hard=!hard;refresh()}]]){
  $(selector).onclick=()=>{SFX.unlock();SFX.play('tap');cb()};
}
function thrust(){
  if(state==='ready'){state='play';guide.hidden=true;lastTime=0;SFX.play('whoosh')}
  held=space||targetPointer!==null;
}
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||targetPointer!==null||!['play','ready'].includes(state))return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  targetPointer=e.pointerId;thrust();
});
function lift(e){
  if(e.pointerId===targetPointer){targetPointer=null;held=space}
}
window.addEventListener('pointerup',lift);
window.addEventListener('pointercancel',lift);
canvas.addEventListener('lostpointercapture',lift);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
  if(e.code==='Escape'||e.code==='KeyP'){
    if(!e.repeat){if(['ready','play'].includes(state))pause();else back()}
    return;
  }
  if(e.code!=='Space'&&e.code!=='ArrowUp')return;
  if(['play','ready'].includes(state)){
    e.preventDefault();if(!e.repeat){space=true;thrust()}
  }else if(state==='home'&&e.target===document.body&&!e.repeat){
    e.preventDefault();start();
  }
});
window.addEventListener('keyup',e=>{
  if(['Space','ArrowUp'].includes(e.code)){space=false;held=targetPointer!==null}
});
window.addEventListener('blur',()=>{if(state==='play')pause()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(state==='play')pause();SFX.pause(true)}
  else if(state!=='pause'){SFX.pause(false);lastTime=0}
});
function frame(now){
  const dt=lastTime?clamp((now-lastTime)/1000,0,.07):0;
  lastTime=now;
  if(state!=='pause')clock+=dt;
  if(!f) landing();
  else{
    if(state==='play'){
      const hitbox=bounds(f);
      for(let left=dt;left>0;left-=1/120)f.step(Math.min(1/120,left),held,hitbox);
      if(f.outcome)finish();
    }
    if(state==='settle'&&(delay-=dt)<=0){
      if(f.outcome==='stay')stay();else report();
    }
    race(f,state==='pause'?0:dt,held,state==='ready'||(state==='pause'&&beforePause==='ready'));
  }
  requestAnimationFrame(frame);
}
async function boot(){
  try{
    let count=0;
    const advance=()=>{$('#packing').value=++count};
    await Promise.all([loadArt(['title','van','coast'],advance),document.fonts.load('24px Pixel').then(advance)]);
    loadArt(['qr','items','dali','tromso']).catch(()=>console.warn('部分资源未载入'));
    fit();window.addEventListener('resize',fit);
    applyIcons(document);refreshSound();
    $('#loading').hidden=true;menu();
    requestAnimationFrame(frame);
  }catch(e){
    console.error(e);
    $('#loading').innerHTML='<button onclick="location.reload()">装载失败，点此重试</button>';
  }
}
boot();
