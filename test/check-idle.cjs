'use strict';
// How long he sits or stands awake with empty hands while nothing happens.
// "Nothing" means no pose change, no sound, no step, no moving thing.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const source=name=>fs.readFileSync(path.join(__dirname,`../app/${name}.js`),'utf8');
const files=['episodes','acting','staging','stories','moves','wardrobe','keepsake-art','scene-checkpoint','pastimes','camp','costumes'];
if(fs.existsSync(path.join(__dirname,'../app/quiet-time.js'))) files.push('thoughts','quiet-time','sea-chest','lighting','nightfall');
const context=vm.createContext({console,module:{exports:{}},performance,ground:390,width:960,palmStash:{x:196,y:333}});
const {pastimes,createPastime,emptyWorld,camp,costumes,episodes}=vm.runInContext(files.map(source).join('\n')+
  '\n({pastimes,createPastime,emptyWorld,camp,costumes,episodes})',context);
function rng(seed) {let s=seed>>>0;return ()=>(s=(1664525*s+1013904223)>>>0)/2**32;}
function walker() {
  const controller={x:291,y:390,facing:1};let from,to,seconds;
  return {controller,begin(x,y,pace) {from={x:controller.x,y:controller.y};to={x,y};seconds=Math.hypot(x-from.x,y-from.y)/(58*pace)+.3;},
    advance(time) {const p=Math.min(1,time/seconds);controller.x=from.x+(to.x-from.x)*p;controller.y=from.y+(to.y-from.y)*p;
      return {arrivedAt:p===1 ? time : null,moving:p<1};}};
}
const limit=Number(process.argv[2] ?? 8), rows=[];
for(const title of pastimes.keys()) {
  const [,mark]=episodes.find(event=>event[0]===title);
  let total=0, blank=0, longest=0, gaze=0, worst='';
  for(let run=0;run<24;run++) {
    const ids=Object.keys(camp);
    const world={...emptyWorld(),round:20,fish:3,trunk:title==='Something to wear',vanity:run%2===0,treasure:run%2 ? 0 : null,
      finds:run%3===0 ? ['shells','coconuts'] : title==='Something for the collection' ? ids.slice(0,run%ids.length) : ids.slice(0,2+run%12)};
    if(title==='Something to wear') world.wanted=Object.keys(costumes)[run%Object.keys(costumes).length];
    if(title==='Housewarming') world.finds=ids;
    if(title==='Somebody wants the chest') world.chest={x:[690,516,470][run%3],y:355,at:Date.now()-9e7,until:Date.now()-1,end:['breaks','saucer','gulls','tentacles'][run%4]};
    if(title==='A quiet while' && run%2) world.chest={x:470,y:352,at:Date.now(),until:Date.now()+9e7,end:'gulls'};
    if(title==='A roof of his own') world.hut=run%11;
    if(title==='A quiet while') world.hut=run%2 ? 10 : 0;
    if(!(pastimes.get(title).when?.(world,0) ?? true)) continue;
    const scene=createPastime(title,{rig:walker(),world,pace:1,darkness:0,random:rng(run*7919+3),mark,palm:{x:196,y:333},leftovers:[],wear() {}});
    let quiet=0, was='';
    const limitTime=3000;
    while(!scene.done && scene.t<limitTime) {
      scene.advance(scene.t+.25);
      total+=.25;
      const asleep=scene.lying || scene.pose==='sleep' || scene.breathAt!==null;
      const now=[scene.pose,scene.face,Math.round(scene.x),Math.round(scene.dy),scene.held.map(h=>h.p+h.a.toFixed(1)),scene.hidden,
        scene.things.filter(q=>!q.bob).map(q=>q.p+Math.round(q.x)+','+Math.round(q.y))].join('|');
      const busy=asleep || scene.walking || scene.hidden || scene.held.length || scene.cues.length || now!==was;
      if(scene.pose==='sit' && !asleep && !scene.held.length) gaze+=.25;
      scene.cues.length=0;
      was=now;
      if(busy) {if(quiet>=limit) blank+=quiet;quiet=0;}
      else {quiet+=.25;if(quiet>longest) {longest=quiet;worst=`run ${run} at ${scene.t.toFixed(0)}s, ${scene.pose}`;}}
    }
  }
  rows.push({title,minutes:+(total/60).toFixed(0),'% frozen':+(100*blank/total).toFixed(1),'longest s':longest,'% sitting empty':+(100*gaze/total).toFixed(1),worst});
}
console.table(rows);
