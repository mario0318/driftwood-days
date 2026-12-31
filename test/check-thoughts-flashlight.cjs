'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../app'),read=n=>fs.readFileSync(path.join(root,n+'.js'),'utf8');
const files=['episodes','acting','staging','stories','moves','shadows','wardrobe','keepsake-art','scene-checkpoint','pastimes','camp','costumes','thoughts','quiet-time','sea-chest','lighting','nightfall','additions','added'];
const baseline=read('quiet-time');
function load(old=false){
 const c=vm.createContext({console,performance,module:{exports:{}},ground:390,width:960,paintedObjects:new Map(),ease:x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);}});
 const api=vm.runInContext(files.filter(n=>!old||n!=='thoughts').map(n=>old&&n==='quiet-time'?baseline:read(n)).join('\n')+'\n({thoughtPictures:typeof thoughtPictures===\'undefined\'?[]:thoughtPictures,chooseThought:typeof chooseThought===\'undefined\'?null:chooseThought,showThought:typeof showThought===\'undefined\'?null:showThought,drawThoughtBubble:typeof drawThoughtBubble===\'undefined\'?null:drawThoughtBubble,torchGeometry,drawNightLight,drawNightGlow,nightLights,nightSpots,pastimes,createPastime,emptyWorld,sceneCheckpoint,added,additionProblems,farAway,bigIdea})',c);
 return {api,c};
}
const {api,c}=load(),old=load(true).api;assert.equal(api.additionProblems.length,0);assert(api.added.objects.size>=9);
for(const p of api.thoughtPictures){const item=api.added.objects.get('thought-'+p);assert(item?.art?.sheet&&item.light&&!item.hold,'thoughts must be painted, weightless pictures');}
const scene={title:'A quiet while',t:0,now:()=>Date.UTC(2026,11,22)+137000,held:[],pose:'ponder',x:470};
assert(api.showThought(scene,'shore'));assert.equal(scene.thought.until,6.2);assert(!api.showThought(scene,'supper'),'thought cooldown');scene.t=90;assert(api.showThought(scene,'supper'));
for(const flag of ['walking','hidden','lying']){const s={...scene,t:200,[flag]:true};assert(!api.showThought(s,'shore'));}
assert(!api.showThought({...scene,t:200,breathAt:0},'shore'));assert(!api.showThought({...scene,t:200,held:[{p:'book'}]},'shore'));
const counts=new Map(),chooser={title:'A quiet while',now:()=>0};
for(let i=0;i<3000;i++){chooser.now=()=>Date.UTC(2026,11,22)+i*137;const p=api.chooseThought(chooser);assert.notEqual(p,chooser.lastThought);chooser.lastThought=p;counts.set(p,(counts.get(p)||0)+1);}
assert.equal(counts.size,9);const magic=['winged-fish','sky-whale','bottle-planet'].reduce((n,p)=>n+counts.get(p),0)/3000;assert(magic>.08&&magic<.22,'magic should be occasional');
const paints=[];c.drawProp=(ctx,p,x,y,s,a,o)=>paints.push({p,x,y,s,a,o});
for(const p of api.thoughtPictures)c.paintedObjects.set('thought-'+p,{});
const shown={...scene,t:2,thought:{p:'thought-shore',at:0,until:6.2},held:[],x:470},head={headAt:{x:475,y:310}};
api.drawThoughtBubble({},shown,head);assert.equal(paints.length,1);assert.equal(paints[0].x,520);assert.equal(paints[0].y,298);assert.equal(paints[0].o,1);
for(const edit of [{t:6.2},{hidden:true},{walking:true},{lying:{}},{pose:'sleep'},{pose:'meditate'},{held:[{p:'book'}]},{x:300},{breathAt:0}]){paints.length=0;api.drawThoughtBubble({},{...shown,...edit},head);assert.equal(paints.length,0);}
c.paintedObjects.set('flashlight',{displayWidth:25,displayHeight:13,anchorY:1});c.castShadow=(ctx,key,draw)=>draw(ctx);c.glow=()=>{};c.shimmerOnWater=()=>{};
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} differs from ${b}`);let poses=0;
for(const {x,y} of api.nightSpots)for(const aim of [-.45,0,.35]){
 const lamp={kind:'battery',x,y,aim,lit:true,held:false},g=api.torchGeometry(lamp);paints.length=0;api.drawNightLight({}, {nightLight:lamp},0);assert.equal(paints.length,2);
 const body=paints.at(-1);near(body.x,g.x);near(body.y,g.y);near(body.s,g.scale);near(body.a,g.angle);
 const tx=(lx,ly)=>({x:body.x+Math.cos(body.a)*body.s*lx-Math.sin(body.a)*Math.abs(body.s)*ly,y:body.y+Math.sin(body.a)*body.s*lx+Math.cos(body.a)*Math.abs(body.s)*ly});
 const lens=tx(25*.48,-13*.5);near(lens.x,g.lens.x);near(lens.y,g.lens.y);
 const bottom=Math.max(...[-12.5,12.5].flatMap(px=>[-13,0].map(py=>tx(px,py).y)));near(bottom,y);
 const lights=api.nightLights({nightLight:lamp},1,0,{rain:0});near(lights[0].x,lens.x);near(lights[0].y,lens.y);assert(lights.slice(1).every(l=>(l.x-lens.x)*g.way>0));
 const transforms=[],pen=new Proxy({globalAlpha:1},{get(o,k){return k in o?o[k]:(...args)=>{transforms.push([k,...args]);return {addColorStop(){}};};}});
 api.drawNightGlow(pen,{nightLight:lamp},1,0,{rain:0});const scale=transforms.findIndex(t=>t[0]==='scale'&&t[1]===g.way&&t[2]===1);assert(scale>0);near(transforms[scale-1][1],lens.x);near(transforms[scale-1][2],lens.y);near(transforms[scale+1][1],g.aim);
 assert.equal(api.nightLights({nightLight:{...lamp,held:true}},1,0,{}).length,0);poses++;
}
function walker(right){const controller={x:right?640:430,y:390,facing:right?-1:1};let from,to,span;return {controller,begin(x,y,speed=1){from={...controller};to={x,y};span=Math.hypot(x-from.x,y-from.y)/(58*speed)+.3;},advance(t){const p=Math.min(1,t/span);controller.x=from.x+(to.x-from.x)*p;controller.y=from.y+(to.y-from.y)*p;return {moving:p<1,arrivedAt:p===1?t:null};}};}
function replay(a,seed,right,dark){let draws=0;const random=a.sceneCheckpoint.sceneRandom(seed).random;a.pastimes.set('Thought check',{length:{relaxed:2,lively:2,wild:2},*play(s){yield* a.farAway(s);yield* a.bigIdea(s);}});const s=a.createPastime('Thought check',{rig:walker(right),world:a.emptyWorld(),mark:470,palm:{x:195,y:350,route:2},pace:1,darkness:dark,evenings:false,startedAt:Date.UTC(2026,11,22),random:()=>{draws++;return random();}});while(!s.done&&s.t<300)s.advance(s.t+.1);assert(s.done);return JSON.stringify({time:s.t,pose:s.pose,world:s.world,cues:s.cues,things:s.things,draws});}
let runs=0;for(let seed=1;seed<=20;seed++)for(const right of [false,true])for(const dark of [0,1]){assert.equal(replay(api,seed,right,dark),replay(old,seed,right,dark),'thoughts changed an existing activity');runs++;}
const page=fs.readFileSync(path.join(root,'island.html'),'utf8'),build=JSON.parse(fs.readFileSync(path.join(root,'../package.json'))).build.files;assert(page.includes('src="thoughts.js"'));assert(build.includes('app/thoughts.js'));assert(fs.existsSync(path.join(root,'assets/added/thoughts.png')));
console.log(`${poses} flashlight positions/aims, nine painted thoughts, cooldown and visibility guards passed. ${runs} activity replays kept their original timing, dice, sounds and ending.`);
