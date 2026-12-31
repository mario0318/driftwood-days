'use strict';
// Plays every long scene to its end, many times over, without drawing it. The scripts
// make choices as they go, so one run would only ever see a few of the branches.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=name=>fs.readFileSync(path.join(__dirname,`../app/${name}.js`),'utf8');
const cases=name=>new Set([...source(name).matchAll(/case '([^']+)':/g)].map(match=>match[1]));
const context=vm.createContext({console,module:{exports:{}},performance,ground:390,width:960,palmStash:{x:196,y:333}});
const {pastimes,createPastime,emptyWorld,storyPoses,keepsakeArt,outfits,episodes,camp,costumes,minutesFor}=vm.runInContext(
  ['episodes','acting','staging','stories','moves','wardrobe','keepsake-art','scene-checkpoint','pastimes','camp','costumes','thoughts','quiet-time','sea-chest','lighting','nightfall'].map(source).join('\n')+
  '\n({pastimes,createPastime,emptyWorld,storyPoses,keepsakeArt,outfits,episodes,camp,costumes,minutesFor})',context);
const sounds=cases('soundscape'), props=new Set([...cases('props'),...Object.keys(keepsakeArt)]);
const listed=episodes.filter(event=>['long','camp'].includes(event[6])).map(event=>event[0]);
assert.deepEqual([...pastimes.keys()].sort(),[...listed].sort());

function rng(seed) {let s=seed>>>0;return ()=>(s=(1664525*s+1013904223)>>>0)/2**32;}
function walker(swims=()=>false) {
  const controller={x:291,y:390,facing:1};
  let from,to,seconds;
  return {controller,begin(x,y,pace) {
    // He walks on the sand. Only in a scene that has him in the sea does he wade, and no deeper than that.
    assert([x,y,pace].every(Number.isFinite) && x>90 && x<790 && y>=330 && y<=(swims() ? 412 : 392),`He was sent to ${x}, ${y}`);
    from={x:controller.x,y:controller.y};to={x,y};
    seconds=Math.hypot(x-from.x,y-from.y)/(58*pace)+.3;
  },advance(time) {
    const p=Math.min(1,time/seconds);
    controller.x=from.x+(to.x-from.x)*p;controller.y=from.y+(to.y-from.y)*p;
    return {arrivedAt:p===1 ? time : null,moving:p<1};
  }};
}

const endings=new Map();
let robbed=0;
for(const title of listed) {
  const [,mark]=episodes.find(event=>event[0]===title), [low,high]=[Infinity,0];
  let shortest=low, longest=high;
  for(let run=0;run<(title==='Something to wear' || title==='Something for the collection' ? 90 : 60);run++) {
    const pace=[1,.765,.6,.35][(run+Math.floor(run/4))%4], random=rng(run*7919+title.length);
    const world={...emptyWorld(),round:20,fish:2+run%9,tablet:Math.floor(run/3)%3,vanity:run%2===0,trunk:run%4<2 || title==='Something to wear',
      treasure:[null,0,'gone',19][run%4]};
    // Every costume and every find gets its turn.
    const ids=Object.keys(camp);
    if(title==='Something to wear') world.wanted=Object.keys(costumes)[run%Object.keys(costumes).length];
    if(title==='Something for the collection') world.finds=ids.filter(id=>id!==ids[run%ids.length] && camp[id].on!==ids[run%ids.length]);
    if(title==='Housewarming') world.finds=ids;
    if(title==='Somebody wants the chest') world.chest={x:[690,516,470][run%3],y:355,at:Date.now()-9e7,until:Date.now()-1,end:['breaks','saucer','gulls','tentacles'][run%4]};
    if(title==='A quiet while' && run%2) {world.finds=ids;world.chest={x:[690,516,470][run%3],y:355,at:Date.now(),until:Date.now()+9e7,end:'gulls'};}
    // Every stage of the hut, and the mending once it stands.
    if(title==='A roof of his own') world.hut=run%11;
    if(title==='Lines in the sand' && run%2) world.drawing={kind:'sun',at:Date.now()-run*36e5/4};
    const owned=world.finds.length, built=world.hut;
    if(!(pastimes.get(title).when?.(world,0) ?? true)) continue;
    const had=world.treasure;
    let scene;scene=createPastime(title,{rig:walker(()=>scene?.swim),world,pace,darkness:run%2,random,mark,
      palm:run%2 ? {x:195,y:350,route:2} : {x:196,y:333},
      leftovers:run%3 ? [{p:'coconut',x:520,y:385,s:.9,a:0},{p:'castle',x:470,y:386,s:1,a:0},{p:'piano',x:560,y:391,s:1.1,a:0},{p:'plank',x:610,y:386,s:1,a:.1},{p:'shell',x:640,y:386,s:.7,a:0}] : [],
      wear:name=>assert(!name || outfits[name],`Unknown outfit ${name}`)});
    // Taking a whole piano apart first is a few minutes' work at any pace.
    const limit=minutesFor(title,pace)*60*1.6+60+(title==='A quiet while' ? 480 : 0);
    while(!scene.done) {
      scene.advance(scene.t+.5);
      assert(storyPoses[scene.pose],`Unknown pose ${scene.pose} in ${title}`);
      for(const [,cue] of scene.cues) assert(sounds.has(cue),`Unknown sound ${cue} in ${title}`);
      scene.cues.length=0;
      for(const {p} of [...scene.held,...(scene.hat ? [scene.hat] : [])]) assert(props.has(p),`Unknown prop ${p} in ${title}`);
      for(const thing of scene.things) {
        assert(thing.draw || props.has(thing.p),`Unknown prop ${thing.p} in ${title}`);
        assert([thing.x,thing.y,thing.s,thing.a,thing.o].every(Number.isFinite),`${thing.p} is nowhere in ${title}`);
      }
      assert(scene.t<limit,`${title} never ends (run ${run})`);
    }
    assert(world.fish>=0 && world.fish<=12 && [0,1,2].includes(world.tablet),`Impossible island after ${title}: ${JSON.stringify(world)}`);
    if(title==='Something for the collection') assert(world.finds.length===owned+1 && world.nextFind-Date.now()>29*36e5 && Number.isInteger(world.nextFind));
    if(title==='A roof of his own') assert(world.hut===Math.min(10,built+1) && world.nextHut-Date.now()>15*36e5 && Number.isInteger(world.nextHut),'The hut did not get any further');
    if(title==='Lines in the sand') assert(world.drawing?.kind,'The drawing was lost');
    if(title==='Something to wear') assert(world.nextCostume-Date.now()>35*36e5 && Number.isInteger(world.nextCostume) && !scene.costume);
    if(title==='A chest in the water') assert(world.chest.until-Date.now()>19*36e5 && world.chest.until-Date.now()<65*36e5 && world.chest.end && Number.isInteger(world.chest.until),'No chest on the beach');
    if(title==='Somebody wants the chest') assert(world.chest===null && world.lastChest.end && world.nextChest-Date.now()>35*36e5,'The chest is still there');
    assert(scene.held.length===0 && !scene.hidden && !scene.lying,`${title} ended with something unfinished`);
    const solid=scene.things.filter(thing=>thing.o>.05 && thing.x>-30 && thing.x<990 && thing.y<462 && !thing.draw && !['dust','puff','splash','paper'].includes(thing.p));
    assert(solid.length===0,`${title} left ${solid.map(thing=>thing.p)} behind (run ${run})`);
    if(title==='Dead to the world' && had===0) {assert.equal(world.treasure,'gone');robbed++;}
    if(had==='gone' && ['The long cast','Chapter after chapter'].includes(title)) assert.notEqual(world.treasure,'gone');
    if(pace===1) {shortest=Math.min(shortest,scene.t);longest=Math.max(longest,scene.t);}
  }
  endings.set(title,`${(shortest/60).toFixed(1)} to ${(longest/60).toFixed(1)} minutes`);
}
assert(robbed>0);
for(const [title,length] of endings) console.log(title.padEnd(24),length);
console.log('Every long scene reached its end, put everything away and left a sensible island.');
