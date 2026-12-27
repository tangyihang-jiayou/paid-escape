const ART={
  coast:'assets/coast.webp',dali:'assets/dali.webp',tromso:'assets/tromso.webp',
  items:'assets/items.webp',van:'assets/van.webp',title:'assets/title.webp',qr:'assets/qr.png'
};
const IMG={};
// Only wait for the title scene. The later stops can load during the first flight.
async function loadArt(keys,progress=()=>{}){
  return Promise.all(keys.map(async id=>{
    const image=new Image();
    for(let attempt=0;attempt<3;attempt++){
      try{
        await new Promise((resolve,reject)=>{
          image.onload=resolve;image.onerror=reject;image.src=ART[id];
        });
        IMG[id]=image;
        progress();
        return;
      }catch(err){
        if(attempt===2)throw err;
        await new Promise(resolve=>setTimeout(resolve,750*(attempt+1)));
      }
    }
  }));
}
function cover(ctx,img,x,y,w,h,fx=.5,fy=.5,zoom=1){
  const size=Math.max(w/img.width,h/img.height)*zoom;
  const W=img.width*size, H=img.height*size;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.drawImage(img,x+(w-W)*fx,y+(h-H)*fy,W,H);ctx.restore();
}
function label(ctx,str,x,y,size,fill='white',align='center',outline=INK){
  ctx.lineJoin='round';ctx.font=Math.round(size)+'px Pixel,sans-serif';
  ctx.textAlign=align;ctx.textBaseline='middle';
  if(outline){
    ctx.lineWidth=Math.max(3,size*.18);ctx.strokeStyle=outline;ctx.strokeText(str,x,y+size*.048);
    ctx.strokeText(str,x,y);
  }
  ctx.fillStyle=fill;ctx.fillText(str,x,y);
}
function treasure(ctx,id,x,y,size){
  if(!IMG.items){pict(ctx,'star',x,y,size);return}
  ctx.drawImage(IMG.items,id%3*192,Math.floor(id/3)*192,192,192,x-size/2,y-size/2,size,size);
}
function box(ctx,x,y,w,h,color,t=3,border=INK){
  x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);t=Math.round(t);
  ctx.fillStyle=border;
  ctx.fillRect(x+t,y,w-2*t,h);ctx.fillRect(x,y+t,w,h-2*t);
  ctx.fillStyle=color;
  ctx.fillRect(x+2*t,y+t,w-4*t,h-2*t);ctx.fillRect(x+t,y+2*t,w-2*t,h-4*t);
}
const clamp=(a,min,max)=>Math.max(min,Math.min(max,a));
const wrap=(v,n)=>((v%n)+n)%n;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas=document.getElementById('sky'), c=canvas.getContext('2d',{alpha:false});
let W,H,X,V,topY,range,U,portrait,button,margin,bubble,coin,safe,field,barY;
function fit(){
  W=canvas.clientWidth;H=canvas.clientHeight;
  const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(4200000/(W*H)));
  canvas.width=W*dpr;canvas.height=H*dpr;
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  portrait=W<=H;
  U=clamp(Math.min(W,H)/520,.73,1.8);
  button=parseFloat(getComputedStyle(document.querySelector('#pause')).width);
  const rail=getComputedStyle(document.querySelector('.rail'));
  margin=parseFloat(rail.left);
  safe=parseFloat(rail.top);
  barY=safe+button/2+2;
  X=W*(portrait?.219:.197);
  V=Math.min(W*.214,H*.187,220);
  if(!portrait)V=Math.min(W*.145,H*.19,239);
  bubble=Math.min(W*.28,U*130,H*.27);
  coin=Math.min(W*.074,U*33,H*.069);
  topY=safe+button+Math.max(U*26,16)+V*.36;
  range=H-topY-Math.max(V*.51,H*.083);
  field=U*2.5;
}
function bounds(f){
  const secondsPerPixel=f.approach/(W-X);
  return {
    mailT:(bubble*.42+V*.29)*secondsPerPixel,
    mailY:(bubble*.154+V*.178)/range,
    pickT:(coin*.57+V*.49)*secondsPerPixel,
    pickY:(V*.35+coin*.85)/range
  };
}
let clock=0,particles=[],toasts=[],shake=0,flash=0,arrival=0;
const hue=['#ff5466','#ffa529','#ffe351','#49eca5','#57d8ff','#b28cff'];
const r=randomStream(901);
const motes=Array.from({length:104},()=>[r(),r(),r(),r(),r()]);
function spark(x,y,s,color){
  c.fillStyle=color;
  c.fillRect(Math.round(x-s),Math.round(y-s*4),s*2,s*8);
  c.fillRect(Math.round(x-s*3),Math.round(y-s),s*6,s*2);
  c.fillRect(Math.round(x-s*2),Math.round(y-s*2),s*4,s*4);
}
function background(stop,moving,progress){
  const loc=ROUTE[stop];
  const fx=moving ? (portrait?.09+progress*.81:progress) : loc.focus;
  cover(c,IMG[loc.photo]||IMG.coast,0,0,W,H,fx,.54,moving?1.14:1.003);
  const t=clock*(reduced?.17:1);
  for(let i=0;i<motes.length;i++){
    const [u,v,a,b,d]=motes[i];
    const x=wrap(u*W-t*(moving?43:8)*d*U,W);
    const y=(stop===0?.66:stop===1?.786:.723)*H+H*v*.094;
    const pulse=Math.sin(t*(2+a*3)+d*52);
    if(pulse>.45){
      c.globalAlpha=(pulse-.45)*1.44;
      c.fillStyle='#fffae4';c.fillRect(x,y,(2+7*a)*U,U*1.35);
      if(a>.68)spark(x,y,U*(a+.19),'#fff');
    }
    if(stop===2){
      c.globalAlpha=.37+.2*pulse;
      const q=Math.max(1,Math.floor(U*2*a));
      c.fillStyle='white';c.fillRect(x,wrap(v*H+b*t*48,H),q,q);
    }
    c.globalAlpha=1;
  }
  if(stop!==2){
    // Gulls fold each wing independently against the bright sky.
    for(let k=0;k<6;k++){
      const x=wrap(W*(k<3?.81:.1)+k%3*26*U-t*U*(moving?104:12),W+140)-50;
      const y=H*(k<3?.33:.49)+[0,14,-7][k%3]*U+Math.sin(t+k)*4*U;
      const q=U*(k===0?1.9:1.25);
      const flap=Math.round(1.6*Math.sin(4*t-k));
      c.fillStyle='#fffdf1';
      for(let i=-5;i<=5;i++)c.fillRect(x+i*q,y+Math.round(Math.abs(i)*flap*.4)*q,q+1,q*1.5);
    }
  }
  if(moving){
    for(let i=0;i<26;i++){
      const [u,v,a,b]=motes[i];
      const len=W*(a+.2)*.09;
      c.fillStyle='rgba(255,255,255,'+(.05+b*.2)+')';
      c.fillRect(wrap(u*W-clock*(b+.4)*W*.6,W+len)-len,v*H,len,1.6*U);
    }
  }
}
function vapor(x,y,w,boost,held){
  const t=clock,unit=w*.017;
  const fire=w*(.12+(held?.15:0)+.034*Math.sin(27*t));
  for(let i=0;i<24;i++){
    const [a,b,d,k]=motes[i+8];
    const phase=wrap(a+t*(.93+k*.41),1);
    const px=x-phase*w*(boost?1:.68),py=y+(b-.5)*w*(.05+phase*.28)+w*.04*phase;
    const z=unit*(3+3*k)*(1-phase*.87);
    c.globalAlpha=(1-phase)*.91;
    c.fillStyle=boost?hue[i%6]:d>.58?'#c8f9ff':'white';
    c.fillRect(px-z*1.5,py-z*.5,z*3,z);
    if(k>.4)c.fillRect(px-z*.8,py-z,z*1.6,z*2);
  }
  c.globalAlpha=1;
  c.fillStyle='#ff8224';c.fillRect(x-fire,y-unit*1.6,fire,unit*3.2);
  c.fillStyle='#ffdb41';c.fillRect(x-fire*.74,y-unit*2.2,fire*.78,unit*4.4);
  c.fillStyle='white';c.fillRect(x-fire*.75,y-unit*.85,fire*.78,unit*1.7);
}
function vehicle(x,y,w,angle,boost=false,held=false,blink=false){
  c.save();c.translate(x,y);c.rotate(angle);
  vapor(-w*.46,w*.139,w,boost,held);
  if(blink)c.globalAlpha=.53;
  c.imageSmoothingQuality='high';
  c.drawImage(IMG.van,-w*.5,-w*.322,w,w*.644);
  c.restore();
}
function landing(){
  background(0,false,0);
  const w=portrait?Math.min(W*.665,H*.38):Math.min(W*.35,H*.398);
  const y=H*(portrait?.5:.527)+Math.sin(clock*2.5)*w*(reduced?.004:.031);
  const x=W*.5+Math.sin(clock*1.54)*w*.01;
  vehicle(x,y,w,-.082+Math.sin(clock*2.55-.7)*.031,false,true);
  for(let j=0;j<11;j++){
    const phase=wrap(j*.618+clock*.54,1);
    const sz=w*.009*Math.sin(phase*Math.PI);
    const dx=[-.58,.56,-.43,.29,.49,-.57,.66,-.26,.09,-.66,.38][j];
    const dy=[-.16,.08,-.27,-.28,.21,.23,-.19,.32,.37,.03,.292][j];
    const px=x+w*dx,py=y+w*(dy-phase*.03);
    if(j%3===0)pict(c,'star',px,py,sz*11);
    else spark(px,py,sz*.87,j%2?'white':GOLD);
  }
}
function hazard(x,y,o){
  const w=bubble,h=bubble*.395,b=Math.max(2,Math.round(w*.024));
  c.save();c.translate(Math.round(x-w/2),Math.round(y-h/2));
  box(c,0,0,w,h,'#fff6e5',b,'#550f2a');
  c.fillStyle='#ff5158';c.fillRect(b*2,b,w*.325,h-b*2);
  c.fillStyle='#550f2a';c.fillRect(b*4,h-1,b*4,b*2);c.fillRect(b*4,h,b*2,b*4);
  pict(c,'boss',w*.2,h*.48,w*.282);
  label(c,o.label,w*.657,h*.49,w*.173,'#8d152d','center',null);
  box(c,w-b*4,-b*3,b*6,b*6,'#fd344a',1,'#fff');
  label(c,'!',w-b,-.4,b*5,'#fff','center',null);
  c.restore();
}
function danger(f){
  const call=f.call;
  if(!call)return;
  const left=call.fire-f.time;
  if(left<-.32)return;
  const y=topY+range*call.y,h=range*(.16+f.stop*.026);
  const p=left<=0?1:Math.max(0,1-left/1.54);
  c.fillStyle=left>0?'rgba(255,31,48,'+(.26+p*.25)+')':'#ff3a50ad';
  c.fillRect(0,y-h,W,2*h);
  c.fillStyle='#ff354d';
  for(const dy of [-h,h]){
    for(let x=-40*U+wrap(clock*100,40)*U;x<W;x+=40*U)c.fillRect(x,y+dy,27*U,4*U);
  }
  if(left>0){
    pict(c,'boss',W*.59-118*U,y,39*U);
    label(c,'! 老板来电  '+left.toFixed(1)+'s',W*.59,y-13*U,24*U,'#fff','center','#850e2c');
    label(c,call.y<.5?'往下躲 ↓':'往上躲 ↑',W*.59,y+14*U,20*U,GOLD,'center','#850e2c');
  }else{
    c.fillStyle='#ffedac';
    c.fillRect(0,y-6*U,W,12*U);
  }
}
function drawObject(f,o){
  if(o.gone)return;
  let x=X+(o.t-f.time)/f.approach*(W-X),y=topY+o.y*range;
  if(o.kind==='mail'){
    if(x>W+bubble*.53||x<-bubble*.54)return;
    hazard(x,y,o);
  }else if(x>-coin*1.5 && x<W+coin*1.5){
    if(o.kind==='item'){
      const a=clock*3;
      const s=coin*1.65;
      c.fillStyle='#fffce4c9';c.beginPath();c.arc(x,y,s*.58,0,Math.PI*2);c.fill();
      treasure(c,o.id,x,y,s);
      for(let j=0;j<3;j++)spark(x+s*.53*Math.sin(a+j*2.1),y+s*.53*Math.cos(a+j*2.1),1.6*U,'#ffe158');
    }else{
      if((f.rush || f.magnet) && Math.abs(o.y-f.y)<.35 && o.t>=f.time){
        y+=(f.y-o.y)*range*clamp(1-(o.t-f.time)/.6,0,1);
      }
      c.save();c.translate(x,y);
      c.scale(.48+.52*Math.abs(Math.cos(clock*4+o.t)),1);
      pict(c,'coin',0,0,coin);c.restore();
    }
  }
}
function hud(f){
  const sm=portrait, b=button, y=barY, l=margin;
  const size=Math.min(sm ? W*.063 : b*.64,42);
  const coinX=sm?W-l-b-size*2.56:W-l-b-size*3.65;
  const mid=sm?W*.459:W*.5;

  const g=c.createLinearGradient(0,0,0,y+b);
  g.addColorStop(0,'#06173599');g.addColorStop(1,'#06173500');
  c.fillStyle=g;c.fillRect(0,0,W,y+b);
  for(let i=0;i<3;i++)pict(c,i>=f.hp?'empty':'heart',l+size*(i*1.01+.5),y-size*.26,size*.97);
  pict(c,'coin',coinX,y-size*.2,size);
  label(c,String(f.cash),coinX+size*.66,y-size*.2,size,'white','left');
  const length=size*3;
  box(c,l,y+size*.4,length,size*.44,INK,2);
  const z=(length-6)/CHARGE;
  for(let i=0;i<CHARGE;i++){
    c.fillStyle=f.rush>0?(i/CHARGE<f.rush/RUSH?hue[i%6]:'#434e72'):i<f.charge?GOLD:'#61688b';
    c.fillRect(l+3+z*i,y+size*.4+2,z-1,size*.44-4);
  }
  const small=sm?size*.63:size*.65;
  label(c,ROUTE[f.stop].city+(sm?' ':' · 第')+f.day+'天',mid,y-size*.24,small*1.19);
  const mw=Math.min(W*.265,sm?W*.27:U*212);
  box(c,mid-mw/2,y+size*.39,mw,.4*size,INK,2);
  c.fillStyle='#49f9c9';c.fillRect(mid-mw/2+3,y+size*.39+2,(mw-6)*f.time/TRIP,.4*size-4);
  if(!sm){
    for(let i=0;i<3;i++){
      const id=i+f.stop*3,px=coinX-size*(4.48-i*1.24);
      if(f.items.includes(id))treasure(c,id,px,y,size*1.05);
      else {c.globalAlpha=.72;pict(c,'star',px,y,size*.58);c.globalAlpha=1}
    }
  }else{
    for(let i=0;i<3;i++){
      const id=i+f.stop*3,px=coinX+size*(i*.65-.17);
      if(f.items.includes(id))treasure(c,id,px,y+size*.72,size*.61);
      else {c.globalAlpha=.68;pict(c,'star',px,y+size*.72,size*.48);c.globalAlpha=1}
    }
  }
}
function burst(x,y,colors,n,speed=1){
  for(let i=0;i<(reduced?n/4:n);i++){
    const a=Math.random()*Math.PI*2, v=speed*(Math.random()+.25)*160*U;
    particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.35+Math.random()*.28,
      s:(2+Math.random()*5)*U,color:colors[i%colors.length]});
  }
}
function toast(text,color,x,y,duration=.9){
  toasts.push({text,color,x,y,duration,life:duration});
}
function effects(dt){
  for(const p of particles){
    p.x+=p.vx*dt;p.vy+=U*340*dt;p.y+=p.vy*dt;p.life-=dt;
    c.globalAlpha=clamp(p.life*5,0,1);
    c.fillStyle=p.color;c.fillRect(p.x,p.y,p.s,p.s);
  }
  particles=particles.filter(o=>o.life>0);
  for(const note of toasts){
    note.life-=dt;
    const t=1-note.life/note.duration;
    c.globalAlpha=clamp(note.life*5,0,1);
    label(c,note.text,note.x,note.y-U*50*t,26*U*(1+.15*Math.sin(Math.min(1,5*t)*Math.PI)),note.color);
  }
  toasts=toasts.filter(o=>o.life>0);
  c.globalAlpha=1;
}
function race(f,dt,held,ready){
  const progress=f.time/TRIP;
  c.save();
  if(shake>0 && !reduced){
    c.translate((Math.random()-.5)*shake*53*U,(Math.random()-.5)*shake*53*U);
    shake-=dt;
  }
  background(f.stop,true,progress);
  const glide=ready?1:Math.pow(Math.max(0,1-f.time/.46),3);
  const x=X+(W*.5-X)*glide,y=topY+range*f.y+(ready?Math.sin(clock*3)*V*.05:0);
  if(f.rush){
    const g=c.createRadialGradient(x,y,0,x,y,V);
    g.addColorStop(0,'#fffb83ad');g.addColorStop(1,'#fffb8300');
    c.fillStyle=g;c.fillRect(x-V,y-V,V*2,V*2);
    for(let i=0;i<6;i++){
      c.fillStyle=hue[i];
      for(let q=0;q<=X;q+=4){
        c.fillRect(q,y+V*(i*.07-.19+Math.sin(clock*5+q*.04)*.038),4,V*.08);
      }
    }
  }
  if(!ready){
    danger(f);
    for(const o of f.objects)drawObject(f,o);
  }
  const scale=1+glide*.38;
  vehicle(x,y,V*scale,f.speed*.2-.055,f.rush>0,held,f.safety>0&&Math.sin(clock*37)>.2);
  if(f.rush)label(c,'免打扰！',x,Math.max(2*barY,y-V*.48),21*U,GOLD);
  if(flash>0){
    c.fillStyle='rgba(255,46,58,'+flash*.84+')';
    c.fillRect(0,0,W,H);flash=Math.max(0,flash-dt);
  }
  effects(dt);
  c.restore();
  hud(f);
  if(arrival>0){
    c.fillStyle='rgba(255,255,255,'+arrival*1.9+')';c.fillRect(0,0,W,H);
    arrival=Math.max(0,arrival-dt);
  }
}
// The share image is composed locally at native vertical-video resolution.
function postcard(f){
  const cvs=document.createElement('canvas');cvs.width=1080;cvs.height=1920;
  const ctx=cvs.getContext('2d'),loc=ROUTE[f.stop];
  const txt=(str,y,s,color=INK)=>label(ctx,str,540,y,s,color,'center',null);
  ctx.fillStyle=INK;ctx.fillRect(0,0,1080,1920);
  box(ctx,20,20,1040,1880,PAPER,8);
  cover(ctx,IMG[loc.photo]||IMG.coast,54,54,972,951,loc.focus,.5);
  ctx.drawImage(IMG.title,144,78,792,264);
  label(ctx,'我躲过了 '+(f.dodged+f.broken)+' 条工作消息',540,398,56);
  ctx.save();ctx.translate(540,632);ctx.rotate(-.1);
  ctx.drawImage(IMG.van,-267,-172,534,344);ctx.restore();
  label(ctx,loc.country+' · '+loc.city,540,936,54);
  txt(f.hard?'★  周一地狱  ★':'★  我的旅居报告  ★',1084,46,'#b55322');
  txt('带薪出逃 '+f.day+' 天',1190,100);
  const [name,copy]=f.ending();
  txt('「'+name+'」',1312,72,'#c73b29');
  txt(copy,1405,43);
  for(let i=0;i<9;i++){
    const x=147+i*98;
    if(f.items.includes(i))treasure(ctx,i,x,1523,86);
    else pict(ctx,'star',x,1523,41);
  }
  for(let x=65;x<1010;x+=32){ctx.fillStyle='#ceaa69';ctx.fillRect(x,1610,17,6)}
  ctx.imageSmoothingEnabled=false;if(IMG.qr)ctx.drawImage(IMG.qr,785,1642,210,210);
  label(ctx,'你能坚持 30 天吗？',98,1712,60,INK,'left',null);
  label(ctx,'长按上升  ·  松开下降  ·  扫码挑战',98,1803,35,'#45597c','left',null);
  return cvs.toDataURL('image/png');
}
