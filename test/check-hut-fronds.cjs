'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../app'),files=['episodes','acting','stories','moves','wardrobe','keepsake-art','scene-checkpoint','pastimes','camp','costumes','thoughts','quiet-time','sea-chest','lighting','nightfall'];
const ctx=vm.createContext({console,performance,module:{exports:{}},ground:390,width:960,palmPoint:(x,y)=>[196+(x-196)*1.32,342+(y-342)*1.32]});
const api=vm.runInContext(files.map(n=>fs.readFileSync(path.join(root,n+'.js'),'utf8')).join('\n')+'\n({pastimes,createPastime,emptyWorld,hutStages,sceneCheckpoint})',ctx);
assert.equal(api.hutStages.length,10);for(const n of [2,3,4,5,7]){assert.equal(api.hutStages[n].from,'palm');assert.equal(api.hutStages[n].bring,'dry-frond');assert(api.hutStages[n].jobs.every(j=>!j.bring||j.bring==='dry-frond'));}
assert(api.hutStages.slice(0,2).every(s=>s.bring==='drift-pole'));assert(!api.hutStages.some(s=>s.jobs.some(j=>[...(j.front||[]),...(j.rear||[])].some(p=>p[0]==='board'))));
function walker(right){const controller={x:right?769:291,y:390,facing:right?-1:1};let from,to,span;return {controller,begin(x,y,speed=1){from={...controller};to={x,y};span=Math.hypot(x-from.x,y-from.y)/(58*speed)+.3;},advance(t){const p=Math.min(1,t/span);controller.x=from.x+(to.x-from.x)*p;controller.y=from.y+(to.y-from.y)*p;return {moving:p<1,arrivedAt:p===1?t:null};}};}
let runs=0,leaves=0;const longest={};
for(let level=0;level<=10;level++)for(const right of [false,true])for(const dark of [0,1]){
 const world={...api.emptyWorld(),hut:level,nextHut:0},s=api.createPastime('A roof of his own',{rig:walker(right),world,pace:1,darkness:dark,evenings:false,mark:604,palm:{x:195,y:350,route:2},startedAt:Date.UTC(2026,11,22),random:api.sceneCheckpoint.sceneRandom(level*997+right*17+dark+1).random});
 const seen=new Set();let gathered=0,falling=false;
 while(!s.done&&s.t<1100){s.advance(s.t+.15);for(const leaf of s.things.filter(o=>o.p==='dry-frond'&&o.x<400)){
   if(!seen.has(leaf)){seen.add(leaf);assert(leaf.y<160,'a harvested frond must start at the crown');gathered++;}
   if(leaf.y>170&&leaf.y<379)falling=true;
  }
  const fronds=s.things.filter(o=>o.p==='dry-frond').length+s.held.filter(o=>o.p==='dry-frond').length;
  assert(fronds<=gathered,'carried or piled fronds must come from visible gathering');
  if(s.x<262&&(s.y<=350||s.palmPassing&&s.y<370))assert.equal(s.story().poseName,'ready','must stay upright behind the palm');
 }
 assert(s.done,'hut work did not finish');assert.equal(world.hut,Math.min(10,level+1));assert.equal(s.held.length,0);assert(!s.hidden);assert(!s.things.some(t=>t.p==='dry-frond'),'unused fronds left behind');assert(Number.isSafeInteger(world.nextHut)&&world.nextHut>s.now());
 if([2,3,4,5,7,10].includes(level)){assert(gathered>=(level===10?1:2));assert(falling);}
 leaves+=gathered;longest[level]=Math.max(longest[level]||0,s.t);runs++;
}
console.log(`${runs} construction/repair runs finished, including ${leaves} visible palm-frond collections. Ten stages, driftwood frame, empty hands, storage posture and future build dates passed.`);
console.log(JSON.stringify({longest}));
