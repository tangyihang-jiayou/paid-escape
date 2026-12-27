// Tiny indexed sprites shared by the flight HUD, HTML controls and postcard.
const INK='#122149', PAPER='#fffae6', GOLD='#ffda38';
const PALETTE={'#':INK,'w':'#fff','c':PAPER,'r':'#fb474d','R':'#ab2240','o':'#ff8b1d','y':GOLD,'g':'#30d39a',
  'G':'#068b75','b':'#3183ef','B':'#1b4697','a':'#76d6ff','s':'#adbedd','t':'#ad704f','p':'#feb789'};
const MAP={
book:[
  '...#########.',
  '..#cccccccc#.',
  '.###########.',
  '.#R#rrrrrrr#.',
  '.#R#ryyyyyr#.',
  '.#R#ryrrryr#.',
  '.#R#ryryryr#.',
  '.#R#ryrrryr#.',
  '.#R#ryyyyyr#.',
  '.#R#rrrrrrr#.',
  '.###########.',
  '.#wwwwwwwww#.',
  '..#########..'],
question:['.#####.','#######','##...##','....###','...###.','..###..','..##...','.......','..##...','..##...'],
volume:['.....#.......','....##....#..','...###.....#.','..####..#..#.','######...#..#','######...#..#','######...#..#','######...#..#','..####..#..#.','...###.....#.','....##....#..','.....#.......'],
mute:['.....#.......','....##.......','...###.......','..####..#...#','######...#.#.','######....#..','######....#..','######...#.#.','..####..#...#','...###.......','....##.......','.....#.......'],
play:['##........','####......','######....','########..','##########','##########','########..','######....','####......','##........'],
pause:['###..###','###..###','###..###','###..###','###..###','###..###','###..###','###..###','###..###'],
close:['##.....##','###...###','.###.###.','..#####..','...###...','..#####..','.###.###.','###...###','##.....##'],
pin:['...#####...','..#rrrrr#..','.#rwrrrrr#.','#rwr###rrr#','#rr#www#rr#','#rr#www#rr#','#rr#www#rR#','#Rrr###rrR#','.#RrrrrrR#.','..#RrrrR#..','...#RrR#...','....#R#....','.....#.....'],
cup:['..#########..','###wyyyyyo###','#y#wyyyyyo#y#','#y#wyyyyyo#y#','#y#yyyyyyo#y#','.##oyyyyyo##.','..##oyyyo##..','....#ooo#....','.....#y#.....','....##y##....','...#yyyyy#...','..#########..','..#ttttttt#..','..#########..'],
up:['....##....','...#yy#...','..#yyyy#..','.#yyyyyy#.','#yyyyyyyy#','####yy####','...#yy#...','...#yy#...','...#oo#...','...####...'],
coin:['...######...','..#oyyyyo#..','.#ywwyyyyo#.','#ywyooooyyo#','#ywoywoyoyo#','#yyoywoyoyo#','#yyoyyoyoyo#','#oyoyyoyoyo#','#oyooyyooyo#','#oyyooooyyo#','.#oyyyyyyo#.','..#oooooo#..','...######...'],
heart:['..###...###..','.#rrr#.#rrr#.','#rwwrr#rrrrr#','#rwrrrrrrrrr#','#rrrrrrrrrrr#','#rrrrrrrrrrR#','.#rrrrrrrrR#.','..#rrrrrrR#..','...#rrrrR#...','....#rrR#....','.....#R#.....','......#......'],
boss:['...#######...','..#########..','.###########.','.###pppp####.','.#ppppppptp#.','.#p##ppp##p#.','.#ppp#p#ppp#.','.#pp##p##pp#.','.##ppppppp##.','..#pp###pp#..','...#######...','..#BwwrwwB#..','.#BB#wrw#BB#.','#BBB#wrw#BBB#'],
bolt:['......####','.....#yy#.', '....#yy#..','...#yy#...','..#yyy###.','.#yyyyyy#.','####yyy#..','...#yy#...','..#yy#....','..#y#.....','..##......'],
mail:['.##########.','#rwwwwwwwwr#','#wrwwwwwwrw#','#wwrwwwwrww#','#wwwrwwrwww#','#wwwwrrwwww#','#wwwwwwwwww#','#wwwwwwwwww#','#wwwwwwwwww#','.##########.'],
star:['....#....','...#y#...','...#y#...','.##ywy##.','#yywwwyy#','.##ywy##.','...#y#...','...#y#...','....#....']
};
MAP.down=MAP.up.slice().reverse();
MAP.empty=MAP.heart.map(row=>row.replace(/[rwR]/g,'s'));
const ICON={};
for(const [name,rows] of Object.entries(MAP)){
  const sprite=document.createElement('canvas'),ctx=sprite.getContext('2d');
  sprite.width=Math.max(...rows.map(r=>r.length));sprite.height=rows.length;
  rows.forEach((row,y)=>[...row].forEach((color,x)=>{
    if(PALETTE[color]){ctx.fillStyle=PALETTE[color];ctx.fillRect(x,y,1,1)}
  }));
  ICON[name]=sprite;
}
function applyIcons(root){
  root.querySelectorAll('[data-icon]').forEach(node=>{
    node.style.backgroundImage='url('+ICON[node.dataset.icon].toDataURL()+')';
    node.setAttribute('aria-hidden','true');
  });
}
function icon(name){return '<i data-icon="'+name+'"></i>'}
function pict(ctx,name,x,y,size){
  const img=ICON[name], k=size/Math.max(img.width,img.height);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(img,Math.round(x-img.width*k/2),Math.round(y-img.height*k/2),Math.round(img.width*k),Math.round(img.height*k));
  ctx.restore();
}
