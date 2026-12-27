const test=require('node:test');
const assert=require('node:assert/strict');
const {Flight,CHARGE,TRIP}=require('../flight.js');
const box={mailT:.40,mailY:.048,pickT:.34,pickY:.085};
const tick=f=>f.step(1/120,false,box);
test('replays are reproducible and each station has three distinct treasures',()=>{
  const f=new Flight(32);
  assert.deepEqual(f.objects,new Flight(32).objects);
  assert.notDeepEqual(f.objects,new Flight(2).objects);
  for(let s=0;s<3;s++){
    f.enter(s);
    assert.deepEqual(f.objects.filter(o=>o.kind==='item').map(o=>o.id),[0,1,2].map(i=>i+3*s));
    assert.ok(f.objects.every(o=>o.y>=0 && o.y<=1 && o.t>0 && o.t<TRIP));
    assert.equal(f.day,s*10+1);
  }
});
test('the seventh coin enables immunity without spending travel money',()=>{
  const f=new Flight(12);
  f.objects=Array.from({length:CHARGE},()=>({kind:'coin',y:.5,t:.01}));
  f.objects.push({kind:'mail',y:.5,t:.02});
  tick(f);
  assert.equal(f.cash,CHARGE);assert.equal(f.charge,0);
  assert.equal(f.broken,1);assert.equal(f.hp,3);
  tick(f);assert.equal(f.cash,CHARGE);
});
test('damage has a grace period, and losing the last heart ends the flight',()=>{
  const f=new Flight(0);f.charge=5;
  f.hit('a');f.hit('b');
  assert.equal(f.hp,2);assert.equal(f.charge,3);
  f.safety=0;f.hit('c');f.safety=0;f.hit('d');
  assert.equal(f.outcome,'fail');assert.equal(f.lastHit,'d');
  const t=f.time;tick(f);assert.equal(f.time,t);assert.equal(f.choose(1),false);
});
test('cannot overspend, choose twice, or reuse a benefit in the next round',()=>{
  const f=new Flight(5);
  assert.equal(f.choose(0),false);
  f.outcome='stay';f.hp=1;
  assert.equal(f.choose(0),false);assert.equal(f.cash,0);
  f.cash=21;assert.ok(f.choose(0));assert.equal(f.hp,3);assert.equal(f.cash,2);
  assert.equal(f.stop,1);assert.equal(f.choose(1),false);
  f.outcome='stay';assert.ok(f.choose(1));assert.ok(f.magnet);
  assert.equal(new Flight(5).magnet,false);
});
test('calls lock position, only hit once and can be dodged',()=>{
  for(const dodge of [false,true]){
    const f=new Flight(123);f.objects=[];f.time=9.05;
    tick(f);assert.equal(f.call.done,false);
    f.time=f.call.fire; if(dodge) f.y=.95;
    tick(f);tick(f);assert.equal(f.hp,dodge?3:2);
    assert.ok(f.call.done);assert.equal(f.dodged,dodge?1:0);
  }
});
test('a full trip has a reachable win and terminal state',()=>{
  const f=new Flight(123);
  for(let i=0;i<3;i++){
    for(let frame=0;frame<2400 && !f.outcome;frame++){
      const next=f.objects.find(o=>!o.gone && o.kind==='coin' && o.t>f.time);
      const goal=f.call&&!f.call.done ? (f.call.y>.5?.18:.82) : next?.y??.5;
      f.step(1/120,f.y+f.speed*.09>goal,box);
    }
    if(i<2){
      assert.equal(f.outcome,'stay');
      if(f.hp===3||!f.choose(0))assert.ok(f.choose(1));
    }
  }
  assert.equal(f.day,30);assert.ok(f.cleared);assert.equal(f.choose(1),false);
  const hp=f.hp;tick(f);assert.equal(f.hp,hp);
});
