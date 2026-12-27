// Coordinates are fractions of the flight corridor. Objects are scheduled by the
// time they cross the pilot, so portrait and landscape have the same reaction time.
const ROUTE = [
  {city:'镰仓',country:'日本',photo:'coast',en:'KAMAKURA',focus:.38,
    treasures:['江之电','绣球花','草莓刨冰'],
    diary:['下错了站，刚好赶上一场日落。','窗外的花开了。我没看日历。','老板问我进度，冰还剩半碗。'],
    events:[['海边租小屋','睡到自然醒，回满爱心',19],['去车站摆摊','卖掉两张照片，旅费 +4',0]]},
  {city:'大理',country:'中国',photo:'dali',en:'DALI',focus:.59,
    treasures:['鲜花饼','洱海鸥','风铃'],
    diary:['今天的饼，闻起来像整座花市。','它叼走了我的早餐，也叼走了周一。','屋檐下的风，比消息提示音好听。'],
    events:[['包下湖景房','躺平两天，回满爱心',23],['跟海鸥学飞','下一站自动吸取附近的金币',0]]},
  {city:'特罗姆瑟',country:'挪威',photo:'tromso',en:'TROMSØ',focus:.76,
    treasures:['热可可','驯鹿','极光球'],
    diary:['窗外零下，杯里是融化的云。','遇见了当地最忙的快递员。','我关掉屏幕，天却亮了起来。']}
];
const MESSAGES = [
  ['在吗？','周报呢','回个电','发定位','改一版','速回！','开个会'],
  ['急急急','人呢？','要原图','看群！','对一下','发日报','先别走'],
  ['已读？','开视频','马上改','来加班','再一版','撤假！','回公司']
];
const TRIP = 15, CHARGE = 7, RUSH = 2.1;
function randomStream(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed / 4294967296;
  };
}
class Flight {
  constructor(seed, feedback=()=>{}, hard=false) {
    this.rand = randomStream(seed);
    this.feedback = feedback;
    this.hard = hard;
    this.hp=3;
    this.earned=this.cash=this.charge=this.broken=this.dodged=this.hits=0;
    this.items=[];
    this.magnet=false;
    this.enter(0);
  }
  enter(stop) {
    this.stop=stop;
    this.time=this.speed=this.safety=this.rush=this.stun=0;
    this.y=.5;
    this.objects=[];
    this.call=null;
    this.outcome='';
    this.approach= (this.hard ? 1.65 : 2.05) - stop*.16;
    const rand=this.rand;
    const add=(kind,t,y,prop={})=>this.objects.push({kind,t,y,...prop});
    const mail=(t,y,i)=>add('mail',t,y,{label:MESSAGES[stop][i%7]});
    const lane=(except=-1)=>{
      const choices=[.055,.235,.41,.59,.765,.945].filter(y=>Math.abs(y-except)>.25);
      return choices[Math.floor(rand()*choices.length)];
    };
    // A string of coins marks an open lane. The other lanes can carry messages.
    const offset=Math.floor(rand()*6);
    for(let i=0;i<9;i++) {
      const t=1.6+i*1.45;
      const y=i===0 ? .29 : lane();
      if(i!==6) for(let j=0;j<4;j++) add('coin',t+j*.235,y+Math.sin(j*1.2)*.046);
      if(i%3===1) add('item',t+.95,y,{id:3*stop+Math.floor(i/3)});
      if(i===0 && !stop && !this.hard) {mail(t+.9,.89,0);continue}
      if(i===6) continue;
      const first=lane(y);
      mail(t+.32,first,i+offset);
      if(this.hard || (stop===2 && i%3!==0) || (stop===1 && i%3===2) || (stop===0 && i===5)){
        const other=[.055,.31,.55,.78,.945].filter(yy=>Math.abs(yy-first)>.2 && Math.abs(yy-y)>.2);
        if(other.length)mail(t+.38,other[Math.floor(rand()*other.length)],i+offset+2);
      }
    }
    // A final gate catches pilots who leave the van parked at either edge.
    mail(14.1,.04,5);
    mail(14.1,.96,3);
    for(let i=0;i<3;i++) add('coin',13.8+i*.23,.47);
  }
  get day(){return this.stop*10+Math.min(10,1+Math.floor(this.time*10/TRIP))}
  get cleared(){return this.outcome==='win'}
  choose(i) {
    if (this.outcome!=='stay' || ![0,1].includes(i)) return false;
    const cost=ROUTE[this.stop].events[i][2];
    if (this.cash<cost) return false;
    this.cash-=cost;
    if (i===0) this.hp=3;
    else if(this.stop===0) {this.cash+=4;this.earned+=4}
    else this.magnet=true;
    this.enter(this.stop+1);
    return true;
  }
  hit(cause,y) {
    if(this.rush>0){
      this.broken++;
      this.feedback('crush',{y});
    }else if(this.safety===0){
      this.hp--;
      this.hits++;
      this.safety=1.55;
      this.stun=.16;
      this.lastHit=cause;
      this.charge=Math.max(0,this.charge-2);
      this.feedback('hit',{y});
      if(!this.hp) this.outcome='fail';
    }
  }
  step(dt,held,box){
    if(this.outcome)return;
    if(this.stun>0){this.stun-=dt;return}
    this.time=Math.min(TRIP,this.time+dt);
    this.safety=Math.max(0,this.safety-dt);
    this.rush=Math.max(0,this.rush-dt);
    // Damped thrust: reverse within ~100 ms. Ceiling/floor are safe.
    this.speed+=((held ? -1.04 : .96)-this.speed)*(1-Math.exp(-7.7*dt));
    this.y=Math.max(0,Math.min(1,this.y+this.speed*dt));
    if(this.y===0 || this.y===1) this.speed=0;
    if(!this.call && this.time>=9.05){
      this.call={y:this.y,fire:10.58-this.stop*.095,done:false};
      this.feedback('alarm',this.call);
    }
    if(this.call && !this.call.done && this.time>=this.call.fire){
      this.call.done=true;
      if(Math.abs(this.y-this.call.y)<.16+this.stop*.026) this.hit('老板来电',this.call.y);
      else {this.dodged++;this.feedback('miss',this.call)}
    }
    if(this.outcome)return;
    for(const o of this.objects){
      const diff=o.t-this.time;
      if(o.gone || o.passed || diff>1)continue;
      const dy=Math.abs(this.y-o.y);
      if(o.kind==='mail') {
        if(diff < -box.mailT) {o.passed=true;this.dodged++;continue}
        if(diff <= box.mailT && dy < box.mailY){
          o.gone=true;
          this.hit(o.label,o.y);
          if(this.outcome)return;
        }
      } else {
        const magnet=o.kind==='coin' && (this.magnet || this.rush>0);
        if(Math.abs(diff) > box.pickT || dy > (magnet ? .35 : box.pickY)) continue;
        o.gone=true;
        if(o.kind==='coin'){
          this.earned++;this.cash++;
          if(!this.rush)this.charge++;
          this.feedback('coin',o);
          if(this.charge===CHARGE){
            this.rush=RUSH;
            this.charge=0;
            this.feedback('boost',o);
          }
        }else{
          this.items.push(o.id);
          this.feedback('item',o);
        }
      }
    }
    if(this.time>=TRIP)this.outcome=this.stop===2?'win':'stay';
  }
  ending(){
    if(!this.cleared) return [
      ['试用期逃兵','刚看见海，工位就追上来了。'],
      ['洱海在逃员工','人还在大理，心已经开始写周报。'],
      ['极圈失联人口','北极圈也有信号，失算了。']
    ][this.stop];
    if(this.hard)return ['全司查无此猫','连周一都找不到我。'];
    if(this.items.length===9)return ['旅居收藏家','世界装满了，邮箱也满了。'];
    if(this.hits===0)return ['已读不回大师','全程零工伤，消息全靠风吹走。'];
    if(this.earned>=92)return ['带薪旅行首富','环游一圈，居然攒下了房租。'];
    if(this.hp===1)return ['极限续假王','只剩一颗心，还是要看完极光。'];
    return ['自由职业猫','请假三十天，找到了生活。'];
  }
}
if(typeof module!=='undefined') module.exports={Flight,TRIP,CHARGE,ROUTE};
