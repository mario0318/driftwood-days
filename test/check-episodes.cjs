const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const scripts = ['episodes.js','props.js','castaway-landmarks.js','castaway-controller.js','locomotion.js','acting.js','staging.js','shadows.js','stories.js','frame-standard.js','moves.js','story-beats.js','interactions.js','scene-polish.js','wardrobe.js','keepsake-art.js','scene-checkpoint.js','pastimes.js','camp.js','costumes.js','thoughts.js','quiet-time.js','sea-chest.js','holidays.js','lighting.js','nightfall.js','additions.js','added.js','environment.js','water.js','palm.js','raft.js','island-record.js','shore.js'].map(name => fs.readFileSync('app/'+name,'utf8')).join('\n');
const renderer = new vm.Script(scripts);
const { episodes, makeDirector } = require('../app/episodes.js');

const { holidayAt } = require('../app/episodes.js');
const tagOn = (y,m,d) => holidayAt(new Date(y,m-1,d,12))?.tag;
assert.deepEqual([[2026,12,10],[2026,12,11],[2026,12,25],[2026,12,26],[2026,12,27],[2026,12,31],[2027,1,2],[2027,1,3],[2026,4,5],[2027,3,28],[2026,11,26],[2027,11,25],[2026,10,22],[2026,7,4],[2026,6,1]].map(d=>tagOn(...d)),
  [undefined,'12-25','12-25','12-25',undefined,'01-01','01-01',undefined,'easter','easter','thanksgiving','thanksgiving','10-31','07-04',undefined]);
// Every scene of a holiday comes round on that holiday and on no other day. How often is in check-director-variety.
for(const date of [[2026,12,25],[2026,12,31],[2026,2,14],[2026,3,17],[2026,4,5],[2026,7,4],[2026,10,31],[2026,11,26],[2026,6,1]]) {
  const day=new Date(date[0],date[1]-1,date[2],20), tag=holidayAt(day)?.tag;
  let clock=day.getTime();
  const pick=makeDirector(Math.random,()=>day,'relaxed',episodes,{},undefined,()=>true,()=>clock);
  const seen=Array.from({length:700},()=>{clock+=15*6e4;return pick();}), festive=seen.filter(e=>e[6] && !['rare','sleep','long','camp'].includes(e[6]));
  assert(festive.every(e=>e[6]===tag));
  assert.equal(new Set(festive.map(e=>e[0])).size,episodes.filter(e=>tag && e[6]===tag).length);
}
let clock=Date.now();
const noon=makeDirector(Math.random,()=>new Date(2026,6,4,12),'relaxed',episodes,{},undefined,()=>true,()=>clock);
for(let i=0;i<600;i++) {clock+=15*6e4;assert.notEqual(noon(0)[0],'Rockets red glare');}

(async () => {
  // PART=1/3 plays every third scene, so that several of these can run side by side.
  const [part,parts]=(process.env.PART ?? '1/1').split('/').map(Number);
  for(let episode=part-1; episode<episodes.length; episode+=parts) {
    for(const phase of [0,1,4,8,12,17,21,23.9,32,40,48,56,64,72,80,90]) {
      let animation, calls=0;
      const caption = {};
      const gradient = {addColorStop() {}};
      const context = new Proxy({}, {
        get(target, key) {
          if(key==='globalAlpha') return target[key] ?? 1;
          if(key==='getTransform') return () => ({a:1,b:0,c:0,d:1,e:0,f:0});
          if(key==='canvas') return {width:960,height:540};
          if(key==='createRadialGradient' || key==='createLinearGradient') return () => gradient;
          return (...args) => {
            assert(args.every(arg => typeof arg !== 'number' || Number.isFinite(arg)),String(key));
            calls++;
          };
        },
      });
      const blank=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
      const pad=new Proxy({},{get:(_,key)=>key==='getImageData' ? (_x,_y,w,h)=>blank(w,h) : key==='createImageData' ? blank : context[key]});
      const document = {createElement:()=>({width:960,height:540,getContext:type=>type==='2d' ? pad : null}),documentElement:{dataset:{}},querySelector:selector=>selector==='canvas'?{width:960,getContext:()=>context}:caption};
      renderer.runInNewContext({
        document, window:{dd:{get:async()=>{throw new Error('preferences unavailable');}}},
        console:{warn(){},error:error=>{throw error}}, URLSearchParams,
        location:{search:'?inspect='+episode+'&phase='+phase+'&hour='+(phase>10?0:12)+'&weather='+(phase>10?55:0)},
        // No WebGL here, so the palm stands still, as on a computer without it.
        OffscreenCanvas:class {constructor(width,height) {Object.assign(this,{width,height});} getContext(type) {return type==='2d' ? pad : null;} transferToImageBitmap() {return {close() {}};}},
        Path2D:class {roundRect() {}}, performance, paintedObjects:new Map(['palm-mat','mat-roll'].map(name=>[name,{image:{},left:0,top:0,width:100,height:40,displayWidth:90,displayHeight:36,anchorX:.5,anchorY:1}])),
        innerWidth:960,innerHeight:540,devicePixelRatio:1,addEventListener(){},
        loadFlipbook:async () => Object.assign(() => {calls++;}, {
          sheet: {}, scale:.45, frames: Array.from({length:48},()=>({sx:0,sy:0,sw:40,sh:84,drawScale:1,
            anchors:{foot:{x:20,y:84},hip:{x:20,y:42}}})),
        }),
        worldArtwork:async () => {},
        renderPaintedObject:()=>false, drawFire:()=>false, bitten:kind=>kind, carvedPumpkin:()=>'pumpkin', pumpkinFace:[],
        Image: class { naturalWidth=1184; naturalHeight=1328; decode(){return Promise.resolve();} },
        requestAnimationFrame:fn=>{animation=fn;},
      });
      await new Promise(resolve=>setImmediate(resolve));
      animation(1000);
      assert.equal(caption.textContent,episodes[episode][0]);
      assert(calls>50);
    }
  }
  console.log((parts>1 ? 'Part '+part+' of '+parts+' of the ' : 'All ')+episodes.length+' episode definitions rendered at 16 checkpoints with finite drawing coordinates.');
})().catch(error=>{console.error(error); process.exitCode=1;});
