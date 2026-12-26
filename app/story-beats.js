'use strict';

const keyframedBeats = new Map();

// Extra staging for a beat: where he walks mid-scene, how his body is pushed
// around, and what he fetches from behind the palm.
const beatOptions = new Map();

// Walks the beach during a scene: [at, dx from the mark, pace, facing on arrival].
function moveAt(kind,time) {
  return beatOptions.get(kind)?.moves?.findLast(([at])=>time>=at);
}

function bodyOffsetAt(kind,time) {
  const keys=beatOptions.get(kind)?.body;
  return keys && sampleBeatKeys(keys.map(([at,dx,dy,lift])=>[at,dx,dy,1,0,lift]),time)?.slice(0,2) || [0,0];
}

function beatEnd(title) {
  const plan=stories.get(title);
  if(!plan) return null;
  const times=[plan[1].at(-1)[0]];
  for(const sprite of keyframedBeats.get(plan[0]) ?? []) {
    if(sprite.k) times.push(sprite.k.at(-1)[0]);
  }
  return Math.max(...times);
}

// Loose things are brought in by the surf while he walks over. Anything built or
// planted on the beach stands there already.
const planted=new Set(['castle','flagpole','sign','shamrock']);
const ashoreAt=elapsed=>ease((elapsed-.2)/2.6);
const washesIn=(sprite,dy)=>sprite.g==='ground' && dy>=-14 && dy<14 && !planted.has(sprite.p);
function stagePropsBeforeArrival(ctx,title,x,y,elapsed) {
  const kind=stories.get(title)?.[0];
  const sprites=settledSprites(kind);
  if(!sprites) return;
  const ashore=ashoreAt(elapsed);
  for(const sprite of sprites) {
    if(!sprite.pre) continue;
    const [dx,dy,scale,angle]=sampleBeatKeys(sprite.k,0);
    let px=x+dx, py=y+dy;
    const beached=washesIn(sprite,dy);
    if(beached && ashore<1) {
      px+=(1-ashore)*44;
      py+=(1-ashore)*66;
      if(ashore<.7) waterfallRipples(px,py+5,elapsed);
    // Out there it waits on the swell.
    } else if(sprite.g==='water' && dy>=12) waterfallRipples(px,py+Math.min(6,propFoot(sprite.p,scale,0)-2),elapsed);
    else if(sprite.g==='ground' && (dy>=-14 || sprite.k[0].raised)) castProp(ctx,sprite.p,px,py,sprite.flip?-scale:scale,angle,{level:y-1});
    // The surf may still be bringing it in when he gets there.
    trails.set(sprite,{x:px,y:py,scale:sprite.flip?-scale:scale,angle,seen:elapsed,staged:true});
    drawProp(ctx,sprite.p,px,py,sprite.flip?-scale:scale,angle+(beached?(1-ashore)*Math.sin(elapsed*5)*.4:0),
      beached?Math.min(1,elapsed*2):planted.has(sprite.p)?ease(elapsed/.9):1,elapsed*11);
  }
}

// ---- Everything has its own piece of sand ----
// How far his feet and seat reach behind and in front of his mark on the lowest rows of each painting.
// Nothing on the sand may stand in between.
const footSpans={ready:[-19,20],bend:[-21,20],'bend-deep':[-20,24],'half-reach':[-20,20],'brow-rise':[-20,21],'grip-close':[-30,25],rising:[-20,18],
  'lower-seat':[-31,33],'hand-to-sand':[-36,34],'throw-pull':[-30,31],'throw-through':[-29,32],'hammer-down':[-27,31],'hammer-rebound':[-30,30],
  'push-brace':[-29,30],'push-lean':[-33,32],'nod-off':[-26,32],'head-down':[-24,31],'wake-seat':[-23,32],'stretch-seat':[-24,32],'yawn-seat':[-24,32],
  'scratch-head':[-21,23],'wave-out':[-21,23],'wave-in':[-20,20],'arms-rise':[-20,20],'shrug-rise':[-20,21],reach:[-30,27],wave:[-21,21],windup:[-33,32],
  release:[-30,28],scan:[-23,25],crouch:[-24,24],sit:[-23,31],point:[-21,34],raise:[-28,29],strike:[-30,21],sleep:[-28,32],offer:[-20,20],listen:[-19,21],
  wide:[-20,20],high:[-19,21],rest:[-28,34],gaze:[-28,34],ponder:[-28,34],meditate:[-28,34],cupped:[-23,31]};
// The outline of every painting that lies or stands on the sand, as corners round its anchor at size 1. Measured from the
// pictures themselves.
const paintedOutlines={
  antennae:[-12.5,-18.5,-9.5,-21,10,-21,12,-19.5,12.5,-16.5,9.5,2,9,2.5,-9,3,-10,1.5,-12.5,-16.5],
  bird:[-15.5,-20,-14.5,-20,26.5,-12,25.5,-10.5,15.5,-5.5,0.5,0.5,-1,0.5,-3.5,-0.5,-5,-2,-15,-17.5],
  boat:[-13,-2.5,-0.5,-9,0.5,-9,13.5,-5,13.5,-4.5,8,5,0,6.5,-7.5,7,-9,5,-13,-1], bobber:[-3,0,-1,-6,1,-6.5,1.5,-5.5,3.5,0,3.5,2,0.5,6,-0.5,6,-2.5,3,-3,1.5],
  book:[-14,5.5,-11,-6,-8,-8,9,-7.5,11.5,-5.5,14,5.5,14,7,12.5,7,2,7.5,-12.5,7.5],
  boot:[-12,-5.5,-8.5,-10.5,-7,-11,11.5,-7.5,12.5,-4,10,2,8,3.5,-2,4.5,-7,3,-12.5,0.5],
  bottle:[-6.5,-4.5,-2.5,-16.5,-1,-17,3,-16.5,6.5,-4,6.5,9,5.5,10,2,10.5,-4.5,10,-6.5,8.5],
  bucket:[-10,-6.5,-8.5,-8.5,-1,-10.5,7,-9.5,9.5,-8,10,-4,6,9.5,-1.5,12,-6.5,10,-10,4],
  cake:[-10.5,-5,-4,-12,4,-12,9.5,-7,10.5,-4.5,10.5,4.5,8.5,6,2,7.5,-8,6.5,-10.5,4],
  'card-heart':[-10,-4.5,-8.5,-7.5,-4,-10,5.5,-9.5,9,-7.5,10,-1.5,8.5,1,1,8,-2,7,-8.5,1],
  castle:[-14,-15.5,-4.5,-24,-1,-25,4,-24.5,15,-16.5,22,-1.5,18,0.5,-0.5,3,-18,0.5,-22,-2],
  chess:[-16,-5.5,-2,-10,3,-11,11.5,-5.5,17,-1,16,2,-4,10.5,-5.5,10.5,-9,6.5,-16.5,-2],
  cloth:[-13.5,-7,-12,-9,-9,-10.5,-5,-10.5,13,-7.5,14,-7,14,4.5,-13,11.5,-13.5,10.5,-14,6],
  coconut:[-7,-2.5,-3,-6.5,2,-7,4.5,-6,7.5,-2,7.5,1.5,6,4.5,1.5,6.5,-3,6.5,-6.5,4],
  coin:[-4.5,-1.5,-2,-4.5,2.5,-5,4.5,-3.5,5,-0.5,3,3,0.5,4.5,-2,4.5,-4,3,-5,1.5],
  crab:[-14.5,-2,-8.5,-10,-4,-12.5,5,-11.5,8.5,-9.5,12.5,-2,12,1,8.5,2,-12,2,-14.5,0],
  crown:[-11,-10.5,-0.5,-14.5,1,-14.5,12.5,-10,12.5,-8.5,10,2.5,4.5,4,-5,4,-9.5,2.5,-12.5,-8.5],
  cup:[-7,-5,-2.5,-7,3,-7,6.5,-6,7,-4,5.5,2.5,2.5,6,-3,5.5,-5.5,3,-6.5,0.5], egg:[-5,-1,-3,-5,-1.5,-6.5,1,-7,3.5,-5.5,5,-1.5,5,1.5,3.5,5,-0.5,6,-4.5,3.5],
  'egg-blue':[-4.5,-2.5,-3,-5,-0.5,-7,1.5,-7,4.5,-3,5,1,4,3.5,1,5.5,-2.5,5,-5,1],
  'egg-gold':[-5,-3,-3,-6,1,-8,4,-6,5.5,-1.5,5.5,1.5,4,5,-1.5,6,-3.5,5,-5.5,1.5],
  'egg-red':[-5,-1,-3.5,-5,-1,-7,1,-7,3.5,-5.5,5,-1,4,3.5,1.5,5.5,-1.5,5.5,-4,3.5],
  fin:[-18.5,1.5,1,-14.5,6.5,-18,11,-19.5,14,-19.5,18.5,1.5,18.5,2,14,2,-3.5,2,-14.5,2],
  fire:[-14,-3,-6,-19.5,-1,-24.5,4.5,-21.5,7,-18,13.5,-4.5,14,-2,11,1.5,-2.5,3,-11.5,1],
  fish:[-15.5,-4,2,-7,4,-6.5,10.5,-4,15,-1.5,15.5,1,14.5,1.5,3.5,6,-15,4.5,-15,4],
  flag:[-5,-18.5,-4.5,-19,-3,-19,19,-10.5,19.5,-10,-1,6,-2,6,-2.5,5.5,-4,-4,-5.5,-17],
  flagpole:[-1.5,-25,-1,-40.5,1,-40.5,1.5,-40.5,1.5,-9,1.5,1.5,1.5,2,-0.5,2.5,-1,2,-1.5,-2.5],
  gift:[-11,-8,-8,-13.5,-5.5,-15.5,5.5,-15.5,8.5,-13,11,-8.5,10,3,1.5,7,-4,6,-10,3.5],
  'green-hat':[-12,-3.5,-7.5,-13,-1.5,-15,7.5,-13,12.5,-3,12.5,-1,8.5,1.5,-1,3,-7.5,2,-10.5,0.5],
  'gull-rest':[-13.5,-6.5,2.5,-16,3,-16,5.5,-16,9,-14,9.5,-13.5,3.5,0,-1.5,0.5,-3,0,-12.5,-5],
  hammer:[-4.5,0,9.5,-15,12,-16,14.5,-15,17.5,-13,20,-8,20,-6.5,18,-5,-2,3,-4,2.5],
  jelly:[-11.5,-5,-4,-13.5,8,-13.5,15,-7.5,15.5,-3,10,10.5,4,16.5,-5,22.5,-11,23,-15.5,19],
  'jet-engine':[-22,-21.5,-2,-36.5,14.5,-34.5,28.5,-19,29,-4.5,26,3,20,8.5,-2.5,8,-22.5,0,-29.5,-8],
  kite:[-15,1.5,-10,-7,-9.5,-7,1,-4,15,12,13.5,13.5,6.5,13.5,0,12,-0.5,11.5,-15,2],
  lamp:[-8,-10,-6.5,-17,2,-21,7,-17.5,8.5,-11,9,8.5,5,10,-3.5,10,-8,8,-9,2.5],
  nightcap:[-13,-4,-8,-12,-1.5,-16,4,-16,7,-13,13.5,-1,12,3,10,3,-5.5,1.5,-13.5,-1],
  pan:[-23,-12.5,-6.5,-7,-0.5,-3,0,1.5,-3.5,7,-7,8.5,-11.5,8.5,-15.5,7,-19,3,-26,-10],
  pancake:[-10.5,0.5,-7,-3,-2.5,-4,3,-4,9,-1.5,10,3,4,6,-2,6,-7.5,5,-10,3.5], paper:[-9,2,-7,-9.5,-6.5,-10,7,-10,10,-9,10,-7.5,8,6,6,9,-2,9,-10,8],
  pebble:[-9.5,-2.5,-7,-6,-1.5,-8.5,6,-7,9,-4.5,10,0.5,8.5,3,4.5,5,-2,5.5,-8,3.5],
  periscope:[-10,-35,-6,-36,0.5,-35.5,5,-32.5,6,-30,12,1,5,3.5,-1.5,3.5,-7.5,1.5,-12,-28.5],
  piano:[-38,-67,-34.5,-68,20.5,-74.5,31.5,-72,38,-41.5,36,-9,34,-7.5,-17.5,1.5,-20,1.5,-38,-8],
  pie:[-12.5,-3.5,-6.5,-9.5,3,-10.5,9,-8.5,12.5,-2,8.5,5,2,7,-4.5,6.5,-8.5,4.5,-11.5,0],
  plank:[-17.5,2,-14.5,-1,7,-10.5,14,-12.5,17.5,-9.5,16.5,-2.5,9.5,1.5,-10.5,9,-14,9.5,-17.5,6.5],
  pumpkin:[-11.5,-11,-8.5,-15,2,-21,4.5,-20.5,12.5,-9.5,12,-2.5,9,1,2.5,3.5,-8,1.5,-12.5,-5],
  radio:[-12,-3,-9.5,-7,9,-17,10,-16.5,12.5,-6.5,12,7,8.5,10,4.5,10.5,-9.5,9,-12.5,7.5],
  'radio-body':[-12.5,-6,-10.5,-9.5,-6,-12.5,8,-12.5,12.5,-9,12.5,3.5,8.5,7.5,6.5,8,-10.5,6.5,-12.5,4.5],
  rod:[-8,7,-1,-4.5,6.5,-15.5,13.5,-24,20,-29.5,27.5,-33.5,32.5,-35,37,-34.5,9.5,3.5,-5,9.5],
  sail:[-21,17,-11.5,-15.5,-8.5,-20,-6.5,-19.5,21,10.5,20.5,12.5,-17.5,23,-18.5,23,-19,22,-21,17.5],
  'santa-hat':[-12,-4,-6,-12.5,-2.5,-16,4.5,-17,12,-7.5,12,-4,6,2,2.5,2.5,-10,1.5,-12.5,-0.5],
  satellite:[-29.5,-1,-28.5,-8,-1.5,-21.5,1,-21.5,28,-10.5,30,-2.5,30,2.5,8.5,12,-4,13,-29.5,5],
  scope:[-4.5,-7,-2,-8.5,15,-2,19,0.5,19.5,4,18,7,14,9,10,7,5.5,4,-4,-4.5], shamrock:[-7,-6,-2.5,-11,2,-11.5,4,-10.5,7,-6,7.5,-3.5,5.5,0,-2,3,-3,3,-6.5,-1],
  shell:[-11.5,-1.5,-6,-9,0.5,-12,5,-11.5,8.5,-10,11.5,-5.5,11.5,-0.5,7.5,5,-1,9,-10.5,7],
  ship:[-44,-12.5,-27.5,-30.5,17.5,-40,19,-40,45,-16,41,-3,37,5.5,-10.5,5.5,-40.5,5,-45,-7.5],
  sign:[-13.5,-13,-11,-17,-1,-24.5,2,-24.5,11.5,-21.5,13.5,-20,13,-9,1,5.5,-2,5.5,-13,-2.5],
  spool:[-6,1,-4.5,-2,1,-4.5,2.5,-4.5,5,-3,5.5,-2.5,6,3.5,1.5,4,-2.5,3.5,-5.5,2],
  stool:[-14.5,-27.5,-11,-32,-4,-33.5,4,-33.5,13,-31,15,-27,15,-4,1.5,1,-0.5,1,-15,-4],
  'straw-hat':[-13.5,-6.5,-4,-13.5,1,-14.5,4,-13.5,14,-5,13.5,-1,5,4.5,-6,2,-9,1,-14.5,-3],
  tentacle:[-15.5,-73.5,-4,-76.5,7.5,-74,19,-63,23.5,-50,29,-3,12,2.5,-4,2.5,-19,-3.5,-23,-62.5],
  turtle:[-12.5,-8.5,-7,-13.5,-3.5,-16,0.5,-17,12.5,-16.5,15,-15.5,17.5,-2.5,15.5,2.5,-12.5,4.5,-17.5,-1.5],
  ufo:[-20,-4.5,-6,-13,3,-15,7,-13.5,24.5,-1.5,19,3.5,2.5,9,-3.5,9,-18.5,4.5,-24.5,1],
  whale:[-47,-9,-29,-26.5,-27,-27.5,20,-39,44.5,-39.5,48.5,-34.5,43,-5,10,16,-9.5,16,-48,-5],
  wizard:[-27,-76,4,-97,12,-101.5,21,-102,29.5,-8,26,-4,11,1.5,-7,2,-20,-0.5,-29.5,-69.5]};
// How far a thing reaches round its anchor: all of it, and what of it is down by the sand.
const lowBand=15;
function footprintOf(p,scale,angle=0) {
  const flat=paintedOutlines[p];
  if(!flat) return null;
  const size=Math.abs(scale), c=Math.cos(angle), n=Math.sin(angle), at=[];
  for(let i=0;i<flat.length;i+=2) {const x=flat[i]*scale, y=flat[i+1]*size;at.push([x*c-y*n,x*n+y*c]);}
  const foot=Math.max(...at.map(([,y])=>y)), line=foot-lowBand, low=[];
  at.forEach(([x,y],i)=>{
    const [nx,ny]=at[(i+1)%at.length];
    if(y>=line) low.push(x);
    if(y<line!==ny<line) low.push(x+(nx-x)*(line-y)/(ny-y));
  });
  return {left:Math.min(...at.map(([x])=>x)),right:Math.max(...at.map(([x])=>x)),top:Math.min(...at.map(([,y])=>y)),foot,low:Math.min(...low),high:Math.max(...low)};
}

// Where he stands and in which pose, piece by piece, with the actions he fits in while the story waits.
function hisPlaces(kind,poses) {
  const moves=beatOptions.get(kind)?.moves ?? [], body=beatOptions.get(kind)?.body, spans=catalogPolish.get(kind)?.spans ?? [];
  const times=[...new Set([...poses.map(([at])=>at),...(body ?? []).map(([at])=>at),...moves.map(([at])=>at)])].sort((a,b)=>a-b);
  const places=[];
  const put=(from,to,name,face)=>{
    const last=moves.findLastIndex(([at])=>at<=from), move=moves[last], before=moves[last-1]?.[1] ?? 0;
    // On his way he passes in front of things or behind them, and that is no fault.
    const there=move ? move[0]+Math.abs(move[1]-before)/(54*(move[2] ?? 1)) : -1;
    if(to<=there && from<there) return;
    const [dx,dy]=bodyOffsetAt(kind,from);
    if(dy<-14) return;
    const at=(move?.[1] ?? 0)+dx, [back,front]=footSpans[name] ?? [-24,26];
    places.push({from:Math.max(from,there),to,left:at+(face<0 ? -front : back),right:at+(face<0 ? -back : front),at});
  };
  times.forEach((from,i)=>{
    const step=poses.findLast(([at])=>at<=from) ?? poses[0];
    put(from,times[i+1] ?? Infinity,step[1],step[2] ?? 1);
  });
  for(const span of spans) {
    const face=poses.findLast(([at])=>at<=span.at)?.[2] ?? 1;
    for(const {poses:names} of span.actions) for(const name of names) put(span.at,span.at,name,face);
  }
  return places;
}

// The ways he goes during a scene: when, and from where to where.
const pastHisFeet=6;
function hisWalks(kind) {
  return (beatOptions.get(kind)?.moves ?? []).map(([at,x,speed=1],i,moves)=>{
    const before=moves[i-1]?.[1] ?? 0;
    return {from:at,to:at+Math.abs(x-before)/(54*speed),left:Math.min(x,before),right:Math.max(x,before)};
  });
}

// A script says roughly where things lie. Before a scene plays for the first time whatever would stand in his feet
// is moved aside, just far enough for the widest pose he takes while it is there. What rides on it, shines on it or
// floats over it comes along, and so does the same thing before he picked it up or after he put it down.
// "close" marks what he really sits on, stands on or leans against.
const asideAtMost=46;
// The checks that only read the scripts load no paintings.
const gullDrop=()=>typeof creatureStandard==='undefined' ? 0 : creatureStandard.bird.drop;
function clearOfHim(kind,sprites,poses) {
  if(!poses) return;
  const places=hisPlaces(kind,poses), end=poses.at(-1)[0]+3;
  const solid=sprite=>sprite.k && !sprite.line && (!sceneEffects.has(sprite.p) || sprite.p==='fire');
  const stands=(sprite,i)=>{
    const [,,y,scale,angle=0]=sprite.k[i];
    if(sprite.his?.has(i) || y<-34 || y>14) return null;
    const size=sprite.flip ? -scale : scale, gull=sprite.p==='bird', print=footprintOf(gull ? 'gull-rest' : sprite.p,size,gull ? 0 : angle);
    // Short scenes place a gull by its middle, and drawProp puts it on its feet.
    const foot=print && y+print.foot+(gull ? gullDrop()*Math.abs(scale) : 0);
    return print && Math.abs(foot)<9 ? print : null;
  };
  // Runs of keys in which it stays about where it is.
  const runs=[];
  for(const sprite of sprites) {
    if(!solid(sprite) || sprite.close) continue;
    let run=null;
    sprite.k.forEach((key,i)=>{
      const print=stands(sprite,i), next=sprite.k[i+1];
      if(!print) {run=null;return;}
      const to=next ? Math.hypot(next[1]-key[1],next[2]-key[2])<16 ? next[0] : key[0] : sprite.until ?? end;
      if(!run || Math.abs(key[1]-run.x)>16) runs.push(run={sprite,keys:[],x:key[1],from:sprite.pre && !i ? -1 : key[0],to,low:Infinity,high:-Infinity});
      run.keys.push(i);run.to=Math.max(run.to,to);
      run.low=Math.min(run.low,key[1]+print.low);run.high=Math.max(run.high,key[1]+print.high);
    });
  }
  // The same thing in the same place, before and after he had it, and what stands in, under or on it.
  const groups=[], together=(a,b)=>sameThing(a.sprite,b.sprite) ? Math.abs(a.x-b.x)<6 :
    a.from<=b.to && b.from<=a.to && Math.min(a.high,b.high)-Math.max(a.low,b.low)>.4*Math.min(a.high-a.low,b.high-b.low);
  for(const run of runs) {
    const mates=groups.filter(group=>group.some(other=>together(other,run)));
    for(const mate of mates) groups.splice(groups.indexOf(mate),1);
    groups.push([...mates.flat(),run]);
  }
  const shift=(group,dx,dy,mark)=>{
    for(const run of group) {
      const [low,high]=[run.low,run.high];
      for(const other of sprites) {
        if(other.line || !other.k || other===run.sprite || !other.k.length) continue;
        other.k.forEach((key,i)=>{
          if(runs.some(({sprite,keys})=>sprite===other && keys.includes(i)) || other.his?.has(i) || key[0]<run.from-.35 || key[0]>run.to+.35 || key[mark] || key[1]<low-6 || key[1]>high+6 || key[2]>14 || key[2]<-60) return;
          other.k[i]=Object.assign([key[0],key[1]+dx,key[2]+dy,...key.slice(3)],{aside:key.aside,[mark]:true});
        });
      }
      for(const i of run.keys) {const key=run.sprite.k[i];run.sprite.k[i]=Object.assign([key[0],key[1]+dx,key[2]+dy,...key.slice(3)],{aside:key.aside,[mark]:true});}
      run.x+=dx;run.low+=dx;run.high+=dx;
    }
  };
  for(const group of groups) {
    const near=group.flatMap(run=>places.filter(({from,to})=>from<=run.to+.01 && to>=run.from-.01).map(place=>({...place,run})));
    if(!near.length) continue;
    const middle=(Math.min(...group.map(({low})=>low))+Math.max(...group.map(({high})=>high)))/2;
    const fits=by=>near.every(({left,right,run})=>run.low+by>=right+1 || run.high+by<=left-1);
    if(fits(0)) continue;
    let by=null;
    const first=middle>=near[0].at ? 1 : -1;
    for(let step=1;step<=asideAtMost && by===null;step++) {
      if(fits(step*first)) by=step*first;
      // To the other side of him only when that is much nearer.
      else if(step>24 && fits(-(step-24)*first)) by=-(step-24)*first;
    }
    if(by===null) {(sprites.crowded ??= []).push(group.map(({sprite,x})=>sprite.p+'@'+x).join());continue;}
    shift(group,by,0,'aside');
  }
  // What lies where he comes past goes a step up the sand, and he walks by in front of it.
  const walks=hisWalks(kind);
  for(const group of groups) {
    if(!group.some(run=>walks.some(walk=>walk.from<=run.to && walk.to>=run.from && run.high>walk.left && run.low<walk.right))) continue;
    const foot=Math.max(...group.flatMap(({sprite,keys})=>keys.map(i=>sprite.k[i][2]+stands(sprite,i).foot)));
    const up=Math.min(0,-pastHisFeet-foot);
    if(up) shift(group,0,up,'raised');
    for(const {sprite,from,to} of group) if(sprite.back!==true) {
      const [first,last]=sprite.back ?? [Infinity,-Infinity];
      sprite.back=[Math.min(first,from),Math.max(last,to)];
    }
  }
}
// What rides, lies or stands on something else is always on top of it, whatever that does: its keys between "from" and
// "to" are read off the carrier's own and the two paintings. "sink" is how deep it sits, "dx" where along the top.
// "before" and "after" are its keys on its own.
function ridingKeys(p,size,under,from,to,{dx=0,sink=2,turn=0,lies=false}={}) {
  const at=(time,lift)=>{
    const [x,y,scale,angle]=sampleBeatKeys(under.k,Math.max(time,under.k[0][0]),under.flow), top=footprintOf(under.p,scale,lies ? angle : 0).top;
    const foot=p==='bird' ? footprintOf('gull-rest',size).foot+gullDrop()*size : footprintOf(p,size,turn)?.foot ?? 0;
    const c=Math.cos(lies ? 0 : angle), n=Math.sin(lies ? 0 : angle), dy=top+sink-foot;
    return [time,x+dx*c-dy*n,y+dx*n+dy*c,size,(lies ? 0 : angle)+turn,lift];
  };
  return [at(from),...under.k.filter(([time])=>time>from+.01 && time<to-.01).map(key=>at(key[0],key[5])),at(to,under.k.find(([time])=>time>=to-.01)?.[5])];
}
function riding(p,size,under,from,to,{before=[],after=[],dx,sink,turn,lies,...more}={}) {
  return {p,k:[...before,...ridingKeys(p,size,under,from,to,{dx,sink,turn,lies}),...after],on:under.p,...more};
}

// Where a rope is tied on a thing: "post:top" follows the painting, however tall it is and however it leans.
const tiePoints={flagpole:[0,-38.5],rod:[36.2,-34.6],plank:[15.5,-11]};
// Every reader of a scene's things asks here first.
function settledSprites(kind) {
  const sprites=keyframedBeats.get(kind);
  if(sprites && !sprites.settled) {
    sprites.settled=true;
    clearOfHim(kind,sprites,sprites.poses);
  }
  return sprites;
}

function beat(title, kind, poses, sounds, sprites, options) {
  stories.set(title, [kind,poses]);
  storySounds[kind] = sounds;
  if(options) beatOptions.set(kind,options);
  keyframedBeats.set(kind,oneSizeEach(kind,sprites,options).map(sprite=>{
    if(!sprite.k) return sprite;
    // Which keys are his own hand or head, so the thing is known to be his on the way there and back.
    const his=new Set(sprite.k.flatMap(([,anchor],i)=>anchor==='hand' || anchor==='head' ? [i] : []));
    const keys=sprite.k.map(key=>{
      const [time,anchor,dy,scale,angle,lift]=key;
      if(anchor!=='hand' && anchor!=='head') return key;
      const step=poses.findLast(([start])=>time>=start);
      const [book,frame]=storyPoses[step[1]];
      const face=step[2] ?? 1;
      const held=anchor==='hand' && placeHeld(sprite.p,book,frame,scale,angle*face);
      const [headX,headY]=storyHeads[step[1]], fitted=!held && hatFits[sprite.p];
      const [seatX,seatY,lean]=fitted ? seatHat(sprite.p,{pose:storyPoses[step[1]],head:storyHeads[step[1]]},{s:scale,a:angle}) : [0,dy,0];
      const [offsetX,offsetY]=held ? [held.x,held.y] : [headX+seatX,headY+seatY];
      const [bodyX,bodyY]=bodyOffsetAt(kind,time);
      const walked=moveAt(kind,time)?.[1] ?? 0;
      return [time,walked+bodyX+offsetX*face,bodyY+offsetY+(held ? dy : 0),scale,angle+lean*face,lift];
    });
    const hands=new Set(sprite.k.flatMap(([,anchor],i)=>anchor==='hand' ? [i] : []));
    return {...sprite,k:keys,his,hands,toHand:sprite.k.at(-1)[1]==='hand' && keys.at(-1)[2]>-26,toHead:sprite.k.at(-1)[1]==='head'};
  }));
  handOver(keyframedBeats.get(kind),options);
  keyframedBeats.get(kind).poses=poses;
}

// He takes a thing from where it lies and puts it back there. Two sprites that show the same thing one after
// the other belong together, and between them it travels for a moment instead of being somewhere else at once.
const handOverTime=.38;
// Seconds since that moment of the story, counting the actions he fits in while the story itself waits.
function ageOf(scene,since) {
  if(scene.elapsed===undefined) return scene.time-since;
  const waited=(catalogPolish.get(scene.kind)?.spans ?? []).reduce((sum,span)=>sum+(span.at<since ? span.duration : 0),0);
  return scene.elapsed-waited-since;
}
function handOver(sprites,options) {
  const spanOf=sprite=>sprite.hold ?? sprite.wear ?? (sprite.k && [sprite.k[0][0],sprite.until ?? Infinity]);
  for(const sprite of sprites) {
    if(sprite.line) continue;
    const start=spanOf(sprite)[0], his=sprite.hold ?? sprite.wear;
    const lead=sprites.find(other=>!other.line && other!==sprite && other.p===sprite.p && Math.abs(spanOf(other)[1]-start)<.06 &&
      (his || other.hold || other.wear));
    if(lead) {
      sprite.lead=lead;
      if(lead.k) {lead.his.add(lead.k.length-1);lead.taken=true;}
      if(sprite.k) sprite.his.add(0);
    } else if(!start && !sprite.hold && !sprite.pre && options?.palm?.prop===sprite.p && !options.palm.wear) {
      // He has just carried it here.
      sprite.lead=sprites.some(({p,hold})=>p===sprite.p && hold && !hold[0]) ? undefined :
        {p:sprite.p,hold:[0,0,sprite.k?.[0][3] ?? options.palm.scale,options.palm.angle ?? 0]};
      if(sprite.lead) sprite.his?.add(0);
    }
  }
}

// What lies on the sand stays there until his hand is at it, and comes up with that hand. A script only says when,
// and his hand is drawn a moment later than the script has it, so nothing follows the script up by itself.
const graspTime=.35, reachTime=.25;
function pickUps(sprites,poses) {
  for(const sprite of sprites) for(const i of sprite.his ?? []) {
    const key=sprite.k[i], from=sprite.k[i-1];
    // Two keys in his hand, one after the other, are one time that he picks it up.
    const still=n=>Boolean(sprite.hands?.has(n) && sprite.hands.has(n+1));
    if(still(i-1)) continue;
    let lasts=i;
    while(still(lasts)) lasts++;
    if(!from || Math.abs(from[2]+propFoot(sprite.p,from[3],from[4] ?? 0))>14 || key[2]>from[2]-14) continue;
    const down=poses.findLastIndex(([at,name])=>{
      const [book,frame]=storyPoses[name];
      return at<key[0] && placeHeld(sprite.p,book,frame,key[3],key[4] ?? 0).y>-26;
    });
    // From when his hand is on the sand until he straightens up again.
    const since=poses[down]?.[0], up=poses[down+1]?.[0] ?? Infinity;
    if(since===undefined || up<from[0]-.7) continue;
    // The way down takes him a moment.
    const at=Math.max(since+reachTime,Math.min(from[0],up-graspTime));
    const next=lasts===sprite.k.length-1 && sprites.find(other=>other.lead===sprite && other.hold);
    const taker=next || {p:sprite.p,o:sprite.o,hold:[0,0,key[3],key[4]]};
    (sprite.pickUps ??= []).push({at,up,since,by:Math.min(graspTime,Math.max(.1,Math.min(up,key[0])-at)),from,end:sprite.k[lasts][0],
      last:lasts===sprite.k.length-1,taker:{...taker,lead:undefined,hold:[-1,Infinity,...taker.hold.slice(2)]}});
  }
}

// What he sets down stays in his hand until that hand is on the sand. If he does not bend, it falls, from standing height in
// .45 seconds, and is down when the script says so.
const fallTime=high=>.45*Math.sqrt(Math.max(1,high)/45), setTime=.2;
function putDowns(sprites,poses) {
  for(const sprite of sprites) for(const i of sprite.his ?? []) {
    const key=sprite.k[i], next=sprite.k[i+1];
    if(!next || sprite.his.has(i+1) || sprite.flow || swimmers.has(sprite.p) || (next[5] ?? 0)>=12 || Math.abs(next[1]-key[1])>75) continue;
    if(Math.abs(next[2]+propFoot(sprite.p,next[3],next[4] ?? 0))>14 || key[2]>next[2]-14) continue;
    const low=poses.map(([at,name])=>{
      const [book,frame]=storyPoses[name];
      return placeHeld(sprite.p,book,frame,key[3],key[4] ?? 0).y>-26;
    });
    const down=low.findIndex((on,n)=>on && poses[n][0]<next[0]+.1 && (poses[n+1]?.[0] ?? Infinity)>key[0]+.1);
    let up=down;
    while(up>=0 && low[up]) up++;
    const falls=down<0, lasts=falls ? fallTime(next[2]-key[2]) : setTime;
    const at=falls ? Math.max(key[0],next[0]-lasts) :
      Math.max(key[0],Math.min(Math.max(next[0]-lasts,poses[down][0]+reachTime),(poses[up]?.[0] ?? Infinity)-.05));
    (sprite.putDowns ??= []).push({from:key[0],at,end:Math.max(at+lasts,next[0]),to:next,hold:{p:sprite.p,o:sprite.o,hold:[-1,Infinity,key[3],key[4]]}});
  }
}

// From the sand to his hand, 1 when he has it. A hand that is still on its way down has nothing yet.
function graspOf({at,up,since,by},t,low) {
  if(t>=up) return 1;
  return low || t>since+reachTime*2 ? ease((t-at)/by) : 0;
}

// A thing is one size for as long as he has to do with it: in his hand, on the sand beside him and on the
// way to the palm. Painted sizes are in propSize (acting.js). Things that come in many sizes, such as
// shells, keep the size this scene gives them. Something growing out of a bottle or sailing away still does.
const sceneSizes=new Map();
function oneSizeEach(kind,sprites,options) {
  // A palm fetch names the size he carries it at. Otherwise the first time it is in his hand counts.
  const sizes={};
  const inHand=sprite=>sprite.hold ? sprite.hold[2] : sprite.k?.find(([,anchor])=>anchor==='hand')?.[3];
  for(const sprite of sprites) {
    const own=inHand(sprite);
    if(own>.1) sizes[sprite.p]=propSize[sprite.p] ? Math.max(sizes[sprite.p] ?? 0,Math.abs(own)) : sizes[sprite.p] ?? Math.abs(own);
  }
  const fetched=options?.palm;
  if(fetched && (!sizes[fetched.prop] || !propSize[fetched.prop])) sizes[fetched.prop]=fetched.scale ?? .9;
  const authored={...sizes};
  for(const p in sizes) sizes[p]=propSize[p] ?? sizes[p];
  sceneSizes.set(kind,sizes);
  const fitted=(p,size)=>{
    const was=authored[p], now=sizes[p];
    if(!was) return size;
    // Shells, fish and scraps of cloth are never two alike, but one a tenth larger is the same one.
    if(!propSize[p]) return Math.abs(Math.abs(size)/was-1)<.11 ? Math.sign(size)*was : size;
    return Math.abs(Math.abs(size)/was-1)<.36 ? Math.sign(size)*now : size*now/was;
  };
  if(options?.palm) options.palm.scale=sizes[options.palm.prop];
  return sprites.map(sprite=>!authored[sprite.p] ? sprite : sprite.hold ?
    {...sprite,hold:[sprite.hold[0],sprite.hold[1],fitted(sprite.p,sprite.hold[2]),...sprite.hold.slice(3)]} :
    sprite.wear ? Math.abs(sprite.wear[2]/authored[sprite.p]-1)>.2 ? sprite :
      {...sprite,wear:[sprite.wear[0],sprite.wear[1],fitted(sprite.p,sprite.wear[2]),...sprite.wear.slice(3)]} : sprite.k ?
    {...sprite,k:sprite.k.map(([time,px,py,size,...rest])=>[time,px,py,fitted(sprite.p,size),...rest])} : sprite);
}

// In his fingers, or close enough to them and clear of the sand.
function inHisHand(scene,p,px,py,scale,angle,sand) {
  if(!scene.holdAt || scene.leftover) return false;
  const grip=scene.holdAt(p,scale,angle*(scene.flip ?? scene.face));
  return Math.hypot(grip.x-px,grip.y-py)<16 && py+propFoot(p,scale,angle)<sand-3;
}

// The sand under a thing that moves between two keys. Where a key leaves it lying on the beach, that is
// exactly where its foot is then. In the air between them it is that sand and not the height of the thing.
function sandUnder(sprite,t,y) {
  // Farther up the beach than he is, it stands there if it stays there for a while.
  const stays=at=>sprite.k[at].raised || [at-1,at+1].some(other=>sprite.k[other] && Math.hypot(sprite.k[other][1]-sprite.k[at][1],sprite.k[other][2]-sprite.k[at][2])<1);
  const footAt=at=>{
    const key=sprite.k[at];
    if(!key) return null;
    const foot=y+key[2]+(sprite.p==='bird' ? creatureStandard.bird.drop*Math.abs(key[3]) : 0)+propFoot(sprite.p,sprite.flip ? -key[3] : key[3],key[4] ?? 0);
    return Math.abs(foot-y)<14 || foot<y && foot>y-46 && stays(at) ? foot : null;
  };
  const index=sprite.k.findLastIndex(key=>key[0]<=t), key=sprite.k[index], next=sprite.k[index+1];
  const from=footAt(index), to=footAt(index+1);
  if(from===null) return to ?? y-1;
  return to===null ? from : mix(from,to,(t-key[0])/(next[0]-key[0]));
}

beat('Coconut delivery','coconut_delivery',
 [[0,'scan'],[1.8,'wave'],[2.19,'high'],[2.6,'crouch'],[4.05,'offer'],[5.4,'listen'],
  [6.8,'crouch'],[7.75,'point'],[8.8,'ready']],
 [[1.05,'palm-rustle'],[2.24,'coconut'],[2.65,'coconut-roll'],[4.18,'coconut-lift'],[7.44,'coconut']],
 [{p:'coconut',pre:true,k:[[0,-19,-192,.76,-.08],[1.05,-19,-192,.76,-.08],[1.52,-17,-186,.76,.12],
   [2.24,17,-6,.88,2.2],[2.65,28,-9,.88,3.6,11],[3.3,36,-6,.88,4.75],[4.05,36,-6,.88,4.75],
   [4.43,'hand',0,.84,.1,7]],until:4.43,g:'ground'},
  {p:'coconut',hold:[4.43,7.05,.84,.1]},
  {p:'coconut',k:[[7.05,'hand',0,.84,.1],[7.44,22,-7,.84,.25],[9.0,25,-7,.84,.49]],g:'ground'}]);

beat('Bucket spill','bucket_spill',
 [[0,'ready'],[.55,'crouch'],[1.55,'sit'],[2.36,'point'],[3.15,'crouch'],[3.48,'wide'],
  [4.35,'scan'],[4.95,'crouch'],[5.6,'reach'],[6.08,'offer'],[7.52,'crouch'],[8.2,'ready']],
 [[1.1,'bucket-sand'],[2.65,'bucket-tip'],[2.92,'shell-rattle'],[3.35,'crab'],[5.42,'shell'],
  [6.98,'shell-rattle'],[7.75,'bucket-sand']],
 [{p:'bucket',hold:[0,.62,.95]},
  {p:'bucket',k:[[.62,'hand',0,.95,0],[1.1,43,-8,.95,0],[2.36,43,-8,.95,0],
   [2.65,48,-9,.95,1.12],[3.1,53,-8,.95,1.57],[7.5,53,-8,.95,1.57],
   [7.98,'hand',0,.95,0]],until:7.98,g:'ground'},
  {p:'bucket',hold:[7.98,99,.95]},
  {p:'shell',k:[[2.65,52,-6,.58,1],[2.98,24,-5,.58,2,8],[5.04,24,-5,.58,2],
   [5.42,'hand',0,.58,0,5]],until:5.42,g:'ground'},
  {p:'shell',hold:[5.42,6.55,.58]},
  {p:'shell',k:[[6.55,'hand',0,.58,0],[6.98,58,-6,.58,2.1]],until:6.98},
  {p:'crab',k:[[2.73,60,-3,.56,0],[3.2,80,-3,.69,0,4],[3.66,84,-6,.69,-.1],
   [4.2,104,-7,.69,0],[5.64,148,25,.68,.1],[6.4,190,44,.60,.1]],until:6.4,g:'ground',fade:[5.98,6.4]}]);

beat('Beach library','beach_library',
 [[0,'ready'],[.62,'crouch'],[1.22,'sit'],[2.55,'point'],[3.85,'sit'],[5.15,'point'],
  [5.83,'high'],[6.43,'scan'],[7.4,'sit'],[9.1,'crouch'],[9.8,'ready']],
 [[1.22,'book-open'],[3.35,'gull-land'],[4.15,'paper'],[5.85,'book-close'],[6.02,'gull-alarm'],[7.46,'book-open']],
 [{p:'book',hold:[0,5.83,.9]},
  {p:'book',hold:[5.83,7.4,.72,-.67]},
  {p:'book',hold:[7.4,99,.9]},
  {p:'bird',k:[[1.65,185,-126,.67,0],[2.52,92,-53,.70,.05],[3.35,49,-6,.74,0,11],
   [3.82,49,-6,.74,0],[4.34,39,-10,.74,-.27],[4.7,52,-7,.74,0],[5.38,46,-6,.74,-.18],
   [5.85,48,-7,.74,0],[6.35,90,-61,.70,-.21],[7.22,243,-170,.64,-.09]],until:7.22}]);

beat('Return to sender','return_sender',
 [[0,'scan'],[1.5,'crouch'],[2.3,'reach'],[3.15,'offer'],[4.6,'listen'],[6.15,'offer'],
  [7.65,'crouch'],[8.4,'reach'],[9.1,'ready']],
 [[.6,'bottle'],[2.35,'bottle-cap'],[3.22,'paper'],[6.88,'paper'],[8.55,'bottle']],
 [{p:'bottle',pre:true,k:[[0,167,30,.60,.73],[.6,139,25,.65,.73],[1.9,32,-6,.81,.86],[2.36,'hand',0,.82,0]],until:2.36,g:'water'},
  {p:'bottle',hold:[2.36,3.14,.82]},
  {p:'bottle',k:[[3.14,'hand',0,.82,0],[3.63,22,-9,.82,.22]],g:'ground',until:7.6},
  {p:'paper',k:[[3.22,23,-18,.42,.9],[3.58,'hand',0,.85,0,7]],until:3.58},
  {p:'paper',hold:[3.58,6.15,.85]},
  {p:'paper',hold:[6.15,6.88,.85,Math.PI]},
  {p:'paper',k:[[6.88,'hand',0,.85,Math.PI],[7.6,22,-16,.38,.3]],until:7.6},
  {p:'bottle',k:[[7.6,22,-9,.82,.22],[8.4,'hand',0,.82,0],[8.55,44,-47,.82,0],
   [9.11,87,20,.77,.8,16],[11.3,165,32,.69,1.54]],g:'water',fade:[10.7,11.6],until:11.6}]);

beat('Supper for one','pan_flip',
 [[0,'ready'],[.65,'crouch'],[1.35,'sit'],[2.6,'offer'],[2.95,'windup'],[3.4,'release'],[3.9,'high'],[4.54,'scan'],
  [5.73,'reach'],[6.88,'scan'],[8.6,'offer'],[9.5,'ready']],
 [[1.35,'pan-sizzle'],[3.4,'pan-flip'],[4.35,'cake-sand'],[5.38,'gull-land'],[6.1,'gull-alarm']],
 [{p:'pan',hold:[0,99,.89,.14]},
  {p:'pancake',hold:[1,3.4,.72,.1],o:[-8,-3]},
  {p:'pancake',k:[[3.4,42,-63,.72,.1],[4.35,63,-4,.72,5.95,45],[5.7,63,-4,.72,5.95]],g:'ground',until:5.7},
  {p:'bird',k:[[4.45,181,-102,.67,0],[5.38,72,-7,.73,0,6],[5.75,64,-8,.72,-.19],
   [6.1,76,-13,.72,.16],[7.3,243,-118,.62,-.13,18]],until:7.3},
  {p:'pancake',k:[[5.7,63,-4,.7,0],[6.1,70,-18,.72,.16],[7.3,237,-123,.62,-.13,18]],until:7.3}]);

beat('Crab inspection','crab_inspection',
 [[0,'scan'],[.64,'crouch'],[1.7,'point'],[3.25,'crouch'],[4.9,'offer'],[5.65,'high'],
  [6.3,'scan'],[7.3,'crouch'],[8.4,'ready']],
 [[1.2,'shell'],[2.45,'crab-walk'],[3.85,'crab-walk'],[5.31,'crab-pinch'],[6.36,'shell-rattle']],
 [{p:'shell',pre:true,k:[[0,42,-4,.77,.14],[3.25,42,-4,.77,.14],[3.95,'hand',0,.77,0]],until:3.95,g:'ground'},
  {p:'shell',hold:[3.95,6.02,.77]},
  {p:'shell',k:[[6.02,'hand',0,.77,0],[6.36,37,-5,.77,4,14],[8.65,37,-5,.77,4]],g:'ground'},
  {p:'crab',flip:1,k:[[0,178,19,.65,0],[2.45,74,-3,.72,0],[3.01,66,-3,.73,0],[3.85,68,-6,.73,.05],
   [4.72,66,-3,.73,0],[5.31,35,-41,.71,-.24,24],[5.65,46,-7,.71,.12,8],
   [6.4,83,3,.71,0],[8.69,217,37,.62,0]],fade:[8.4,9.3],until:9.3}]);

beat('Antenna adjustment','antenna',
 [[0,'ready'],[1.1,'crouch'],[3.2,'sit'],[5,'crouch'],[7.1,'listen'],[10,'point'],
  [12.4,'crouch'],[14.8,'listen'],[17,'scan'],[19.5,'crouch'],[22.6,'offer'],[24.4,'ready'],
  [28.2,'crouch'],[30.9,'point'],[33,'listen'],[36.2,'crouch'],[39,'listen'],[42.5,'sit'],
  [45.5,'point'],[47.3,'high'],[49.2,'scan'],[51,'crouch'],[53.6,'listen'],[55.2,'wide'],
  [56.3,'crouch'],[58.8,'offer'],[61,'ready']],
 [[2.4,'wood-thump'],[5.4,'radio-tune'],[7.2,'radio-static'],[12.9,'antenna-click'],
  [14.9,'radio-tune'],[17.2,'radio-static'],[20,'antenna-click'],[22.8,'radio-chirp'],
  [29.4,'wood-thump'],[31.3,'radio-tune'],[33.4,'radio-static'],[36.7,'antenna-click'],
  [39.4,'radio-melody'],[43.1,'radio-melody'],[47,'radio-melody'],[49.5,'wind-gust'],
  [50.3,'antenna-click'],[50.45,'radio-static'],[52.1,'radio-tune'],[54,'radio-chirp'],
  [56.8,'antenna-click'],[59,'wood-drag']],
 [{p:'radio',hold:[0,1.55,.92]},
  {p:'radio-body',k:[[1.55,'hand',0,.92,0],[2.4,27,-7,.92,0],[19.5,27,-7,.92,0],
    [22.2,'hand',0,.92,0]],g:'ground',until:22.2},
  {p:'radio-body',hold:[22.2,28.2,.92]},
  {p:'radio-body',k:[[28.2,'hand',0,.92,0],[29.4,110,-7,.92,0],[49.5,110,-7,.92,0],
    [50.2,110,-7,.92,.10],[50.55,110,-7,.92,0],[56.6,110,-7,.92,0],[58.8,'hand',0,.92,0]],
    g:'ground',until:58.8},
  {p:'radio',hold:[58.8,61.5,.92]}],
 {moves:[[24.4,87,.83]],palm:{prop:'radio',scale:.92,angle:0},pack:61.5,safetyLimit:120});

beat('Flag wrap','flag_repair',
 [[0,'ready'],[.55,'reach'],[1.55,'crouch'],[2.35,'scan'],[3.15,'point'],[4.45,'reach'],
  [5.95,'wave'],[6.62,'wide'],[7.6,'reach'],[8.6,'crouch'],[9.74,'ready']],
 [[1.55,'pole-plant'],[3.08,'cloth-snap'],[4.95,'cloth-catch'],[6.16,'cloth-snap'],[8.8,'pole-plant']],
 [{p:'flag',hold:[0,1.15,.86,.18]},
  {p:'flag',k:[[1.15,'hand',0,.86,.18],[1.55,40,-5,.96,0],[2.75,40,-5,.96,0]],until:2.75,g:'ground'},
  {p:'flagpole',k:[[2.75,40,-1,.6,0],[8.53,40,-1,.6,0],[9.42,'hand',0,.6,.18]],until:9.42,g:'ground'},
  {p:'cloth',hangs:true,k:[[2.75,48,-16,.55,.15],[3.22,41,-15,.5,1.5],[5,41,-15,.5,1.5],
   [5.22,'hand',0,.65,0]],until:5.22},
  {p:'cloth',hold:[5.22,6.4,.67]},
  {p:'cloth',k:[[6.4,'hand',0,.67,0],[6.67,54,-57,.62,1,12],[7.18,53,-64,.6,2,8],
   [7.88,'hand',0,.58,3.5]],until:7.88},
  {p:'cloth',hold:[7.88,9.42,.49,.4]},
  {p:'flag',hold:[9.42,99,.86,.18]}]);

beat('Coconut roll','coconut_roll',
 [[0,'scan'],[1.4,'high'],[2.34,'crouch'],[3.11,'offer'],[4.65,'crouch'],[5.25,'strike'],
  [6.2,'crouch'],[7.2,'point'],[8.7,'ready']],
 [[1.05,'coconut-roll'],[2.65,'coconut-lift'],[5.55,'coconut-roll'],[6.53,'coconut']],
 [{p:'coconut',k:[[0,-78,-18,.84,0],[.8,-68,-16,.84,1],[1.62,-29,-9,.84,4],
   [2.02,16,-5,.84,7],[2.47,23,-5,.84,7.5],[3.11,'hand',0,.84,0]],g:'ground',until:3.11},
  {p:'coconut',hold:[3.11,4.9,.84]},
  {p:'coconut',k:[[4.9,'hand',0,.84,0],[5.1,22,-5,.84,.3],[5.55,31,-5,.84,.7],
   [6.53,88,-5,.84,7.7]],g:'ground'},
  {p:'pebble',pre:true,k:[[0,101,-4,.46,0]],g:'ground'}]);

beat('Driftwood prize','driftwood_prize',
 [[0,'scan'],[1.85,'point'],[2.65,'crouch'],[3.4,'reach'],[4.48,'wide'],[5.35,'crouch'],
  [6.35,'reach'],[7.22,'offer'],[8.6,'ready']],
 [[.6,'wood-water'],[2.64,'wood-drag'],[4.45,'wood-thump'],[5.73,'wood-drag'],[6.98,'wood-thump']],
 [{p:'plank',pre:true,k:[[0,166,33,.96,.36],[1.28,118,23,.98,.17],[2.32,46,6,1.03,.28],
   [2.72,46,1,1.03,.10],[3.53,'hand',0,1.02,.02],[4.68,46,-3,1.01,.21,10],
   [5.55,45,-3,1.01,.19],[6.64,'hand',0,1.01,-.18]],g:'water',until:6.64},
  {p:'plank',hold:[6.64,99,.94,-.30]}]);

beat('Sand writing','sand_writing',
 [[0,'scan'],[.65,'crouch'],[2.8,'point'],[4.20,'scan'],[5.35,'crouch'],[6.65,'wide'],
  [7.7,'crouch'],[8.6,'ready']],
 [[.76,'sand-scratch'],[1.65,'sand-scratch'],[2.5,'sand-scratch'],[4.8,'crab-walk'],
  [5.5,'sand-scratch'],[6.45,'boot-water'],[7.72,'sand-scratch']],
 [{p:'crab',flip:1,k:[[3.1,168,19,.57,0],[4.6,59,7,.59,0],[5.4,36,8,.59,0],
   [5.78,20,4,.58,0],[6.61,74,12,.57,0],[7.55,156,32,.55,.19]],until:7.55}]);

beat('Tangled line','tangled_line',
 [[0,'ready'],[.5,'windup'],[.95,'release'],[1.6,'scan'],[3.05,'reach'],[4.25,'wide'],
  [4.92,'crouch'],[5.85,'reach'],[6.62,'crouch'],[7.5,'offer'],[8.65,'scan'],[9.5,'ready']],
 [[.95,'cast-line'],[1.7,'pin-click'],[3.28,'reel-line'],[4.11,'line-twang'],[5.89,'line-twang'],
  [6.72,'cloth-catch'],[8.15,'reel-line']],
 [{p:'cloth',k:[[0,72,-5,.56,.3],[4.25,72,-5,.56,.22],[5.89,69,-6,.59,.3],
   [6.44,32,-4,.62,2.7,13],[7.12,'hand',0,.62,3,8],[7.95,60,-4,.63,3.2,12]],g:'ground',until:8.2}]);

beat('The crooked mast','crooked_mast',
 [[0,'ready'],[.6,'reach'],[1.64,'crouch'],[2.54,'reach'],[3.44,'wide'],[4.68,'reach'],
  [5.85,'point'],[6.7,'crouch'],[7.88,'reach'],[9.1,'ready']],
 [[1.44,'wood-thump'],[2.7,'rope-creak'],[3.93,'rope-creak'],[5.2,'pin-click'],[7.7,'wood-drag']],
 [{p:'plank',hold:[0,1.13,.92,-.22]},
  {p:'plank',k:[[1.13,'hand',0,.92,-.22],[1.72,43,-15,.94,-.93],[3.21,43,-14,.94,-.66],
   [4.85,38,-16,.94,-1.2],[7.5,38,-16,.94,-1.2],[7.8,'hand',0,.92,-.22]],until:7.8},
  {p:'plank',hold:[7.8,99,.92,-.22]}]);

beat('One more coconut','coconut_toss',
 [[0,'offer'],[.58,'windup'],[1.08,'release'],[1.36,'scan'],[2.1,'high'],[2.78,'offer'],
  [3.55,'windup'],[4.1,'release'],[4.6,'scan'],[5.14,'wide'],[6.38,'crouch'],[7.62,'offer'],[8.8,'ready']],
 [[1.08,'cast-line'],[2.4,'coconut-lift'],[4.1,'cast-line'],[4.95,'gull-alarm'],[5.88,'coconut'],[7.26,'coconut-lift']],
 [{p:'coconut',hold:[0,1.08,.87]},
  {p:'coconut',k:[[1.08,'hand',0,.87,0],[2.1,'hand',0,.87,3.8,42]],until:2.1},
  {p:'coconut',hold:[2.1,4.1,.87]},
  {p:'coconut',k:[[4.1,'hand',0,.87,0],[4.95,53,-102,.87,2.3,26],
   [5.88,47,-6,.87,4,7],[6.66,36,-6,.87,5.2],[7.26,'hand',0,.87,0,9]],until:7.26,g:'ground'},
  {p:'coconut',hold:[7.26,99,.87]},
  {p:'bird',flip:1,k:[[3.8,190,-182,.66,-.09],[4.95,64,-104,.75,0],
   [5.7,-19,-131,.7,-.12,15],[7.2,-214,-174,.66,0]],until:7.2}]);

beat('Sandcastle inspector','sand_castle_work',
 [[0,'ready'],[.65,'crouch'],[1.45,'offer'],[2.42,'strike'],[3.18,'crouch'],[4.12,'reach'],
  [5.22,'point'],[6.65,'wide'],[7.75,'crouch'],[9.35,'ready']],
 [[1.14,'sand-scratch'],[2.44,'bucket-tip'],[3.18,'bucket-sand'],[4.49,'bucket-sand'],
  [5.57,'gull-land'],[6.56,'sand-crumble'],[7.75,'gull-alarm']],
 [{p:'bucket',hold:[0,1.2,.94]},
  {p:'bucket',k:[[1.2,'hand',0,.94,0],[2.42,41,-10,.94,Math.PI],[3.42,41,-10,.94,Math.PI],
   [4.15,'hand',0,.92,0],[4.76,66,-9,.92,0],[7.7,66,-9,.92,0],[8.93,'hand',0,.92,0]],until:8.93,g:'ground'},
  {p:'bucket',hold:[8.93,99,.92]},
  {p:'castle',k:[[3.42,41,-2,.48,0],[6.37,41,-2,.48,0],
   [6.66,41,-2,.33,.16],[7.62,41,-2,.27,.12]],g:'ground',until:8.82},
  {p:'bird',k:[[4.32,196,-143,.68,0],[5.66,41,-19,.69,0,9],[6.4,41,-19,.69,0],[6.62,41,-13,.73,-.2],
   [7.66,72,-40,.75,.1],[8.9,145,-144,.65,-.14,16]],until:8.9}]);

beat('A brief reign','sand_reign',
 [[0,'ready'],[.62,'reach'],[1.65,'high'],[2.14,'wave'],[3.8,'point'],[4.36,'wide'],
  [5.23,'crouch'],[6.92,'offer'],[7.74,'wave'],[9.05,'ready']],
 [[1.65,'pole-plant'],[4.36,'boot-water'],[4.66,'sand-crumble'],[6.35,'cloth-catch']],
 [{p:'castle',pre:true,k:[[0,46,-3,.79,0],[4.21,46,-3,.79,0],[4.61,46,-3,.68,.12],[5.1,46,-3,.52,.16]],g:'ground',back:true},
  {p:'flag',hold:[0,1.4,.86,.18]},
  {p:'flag',on:'castle',k:[[1.4,'hand',0,.86,.18],[1.65,45,-24,.82,.14],[4.23,45,-24,.82,.12],
   [4.76,62,-5,.82,1.63,10],[5.63,62,-5,.82,1.63],[6.34,'hand',0,.82,0,9]],until:6.34,g:'ground',back:[1.65,4.5]},
  {p:'flag',hold:[6.34,99,.82]}]);

beat('Hold that pose','crab_mimic',
 [[0,'ready'],[.85,'crouch'],[1.7,'offer'],[2.5,'wide'],[4.22,'high'],[5.38,'scan'],
  [6.33,'crouch'],[7.8,'point'],[8.68,'offer'],[9.4,'ready']],
 [[1.65,'shell'],[3.06,'crab-walk'],[4.52,'crab-walk'],[5.69,'shell-rattle'],[7.2,'crab-pinch']],
 [{p:'shell',pre:true,k:[[0,22,-4,.66,0],[.85,22,-4,.66,0],[1.7,'hand',0,.66,0]],until:1.7,g:'ground'},
  {p:'shell',hold:[1.7,2.15,.66]},
  {p:'shell',k:[[2.15,'hand',0,.66,0],[2.5,1,-83,.69,.3],[4.26,1,-83,.69,.36],
   [5.38,5,-81,.69,.46],[5.69,32,-5,.67,3,17],[6.5,32,-5,.67,3],[7.32,'hand',0,.66,0]],until:7.32,g:'ground'},
  {p:'shell',hold:[7.32,99,.66]},
  {p:'crab',flip:1,k:[[1.32,179,26,.69,.1],[3.18,57,-5,.77,0],[4.4,57,-5,.77,0],
   [4.68,55,-13,.77,-.42,5],[5.52,55,-5,.77,0],[6.02,62,-4,.76,.17],
   [7.75,105,4,.76,0],[9.15,176,26,.69,.1]],until:9.15}]);

beat('The evening broadcast','beach_broadcast',
 [[0,'ready'],[.7,'crouch'],[1.46,'offer'],[2.66,'wave'],[3.65,'listen'],[4.55,'scan'],
  [5.53,'offer'],[6.66,'wave'],[7.44,'listen'],[8.76,'crouch'],[9.63,'ready']],
 [[1.25,'radio-tune'],[2.14,'radio-announce'],[3.91,'gull-alarm'],[5.66,'radio-announce'],
  [6.97,'bird'],[8.87,'pin-click']],
 [{p:'radio',hold:[0,.73,.87]},
  {p:'radio',k:[[.73,'hand',0,.87,0],[1.25,46,-6,.87,0],[8.7,46,-6,.87,0],
   [9.42,'hand',0,.87,0]],until:9.42,g:'ground'},
  {p:'radio',hold:[9.42,99,.87]},
  {p:'bird',k:[[2.05,256,-182,.66,0],[3.85,82,-8,.72,.06,15],[4.51,74,-7,.72,-.1],
   [6.82,74,-7,.72,0],[7.34,113,-68,.70,.16,12],[8.81,265,-159,.64,0]],until:8.81}]);

beat('Crab marching band','crab_band',
 [[0,'ready'],[.92,'wide'],[1.25,'high'],[1.73,'wide'],[2.22,'high'],[2.78,'wide'],[3.36,'high'],
  [4.4,'wide'],[5.1,'crouch'],[5.86,'scan'],[6.17,'wide'],[6.75,'high'],[7.4,'wide'],[8.8,'ready']],
 [[1.25,'baton-tap'],[2.22,'baton-tap'],[3.36,'crab-walk'],[4.4,'baton-tap'],[5.29,'crab-pinch'],
  [6.75,'baton-tap'],[7.24,'crab-walk'],[8.07,'shell-rattle']],
 [{p:'baton',hold:[0,99,.94,.3]},
  ...[0,1,2].map(index=>({p:'crab',flip:1,k:[
    [index*.16,168+index*24,20,.62,0],[2.08+index*.16,108+index*23,3,.65,0],
    [3.6+index*.16,50+index*21,-4,.65,0],[4.7+index*.14,42+index*23,-5,.65,0],[5.2+index*.13,42+index*23,-5,.65,0],
    [5.52+index*.13,43+index*23,-5+index*2,.65,0,index===0?14:3],
    [6.63+index*.15,73+index*21,-5,.65,0],[8.13+index*.13,153+index*22,12,.62,0],
    [9.09+index*.14,190+index*24,38,.60,0],
  ],g:'ground',fade:[8.9,9.5],until:9.5}))]);

beat('Lost kite','kite_retrieve',
 [[0,'ready'],[.62,'reach'],[1.2,'wave'],[2.45,'reach'],[3.32,'wide'],[4.34,'high'],
  [5.39,'scan'],[6.35,'reach'],[7.28,'crouch'],[8.14,'offer'],[9.58,'ready']],
 [[1.04,'cloth-snap'],[2.62,'rope-creak'],[3.35,'line-twang'],[4.46,'cloth-catch'],
  [5.04,'kite'],[8.1,'reel-line']],
 [{p:'spool',hold:[0,99,.83]},
  {p:'kite',k:[[0,60,-5,.8,-.6],[.62,60,-5,.8,-.6],[1.1,66,-52,.84,.1],[2.35,126,-130,.97,-.21,19],[3.35,134,-132,.98,-.32],
   [4.46,60,-86,.98,.65,8],[4.95,81,-80,.97,-.28],[5.6,138,-157,.91,.18,8],
   [8.2,533,-245,.62,.23]],until:8.2}]);

// Standing still between two keys that share a place. The top of a hop is not standing.
function settledAt(keys,t) {
  const index=keys.findLastIndex(key=>key[0]<=t), key=keys[index], next=keys[index+1];
  return Boolean(key) && (!next || typeof key[1]===typeof next[1] && Math.abs(next[1]-key[1])<1.5 && Math.abs(next[2]-key[2])<1.5);
}

function sampleBeatKeys(keys,t,flow) {
  if(t<keys[0][0]) return null;
  const index=keys.findLastIndex(key=>key[0]<=t);
  const [,x,y,scale,angle]=keys[index];
  const next=keys[index+1];
  if(!next) return [x,y,scale,angle];
  const [,nextX,nextY,nextScale,nextAngle,lift=0]=next;
  const fraction=(t-keys[index][0])/(next[0]-keys[index][0]);
  const progress=flow ? fraction : ease(fraction);
  return [mix(x,nextX,progress),mix(y,nextY,progress)-Math.sin(Math.PI*progress)*lift,
    mix(scale,nextScale,progress),mix(angle,nextAngle,progress)];
}

// Animals look where they are going. A script only says where they go, and "flip" is for things without a front.
function travelFace(p,keys,t) {
  const {looks}=creatureStandard[p] ?? {};
  if(!looks) return 0;
  const way=i=>i>=0 && i+1<keys.length && Math.abs(keys[i+1][1]-keys[i][1])>11 ? Math.sign(keys[i+1][1]-keys[i][1]) : 0;
  const now=keys.findLastIndex(([at])=>at<=t);
  for(let i=now;i>=0;i--) if(way(i)) return way(i)*looks;
  for(let i=now+1;i<keys.length;i++) if(way(i)) return way(i)*looks;
  return 0;
}

// Two paintings of one thing.
const otherPainting={'gull-rest':'bird','radio-body':'radio'};
const sameThing=(a,b)=>(otherPainting[a.p] ?? a.p)===(otherPainting[b.p] ?? b.p);
// Nothing is suddenly there. What flies comes in from beyond the edge, what lives in the sea or the sand comes up out of
// it, and anything small takes a moment to show, unless it carries on from the picture before it.
const entrances=new WeakMap(), softly=.2, surfacing=1.1, overTheHorizon=1.2;
function arrivalOf(sprite,sprites,anchor) {
  const known=entrances.get(sprite);
  if(known?.anchor===anchor) return known;
  const own=sprite.hold ?? sprite.wear, others=sprites.filter(other=>other!==sprite && !other.line && !sceneEffects.has(other.p));
  const span=other=>other.hold ?? other.wear;
  if(own) {
    // Something in his hand or on his head: whatever he picked it up from, or lays it down as.
    const same=others.filter(other=>sameThing(other,sprite));
    const result={anchor,follows:same.some(other=>Math.abs((span(other)?.[1] ?? other.until ?? Infinity)-own[0])<.25),
      followed:same.some(other=>Math.abs((span(other) ?? other.k[0])[0]-own[1])<.25)};
    entrances.set(sprite,result);
    return result;
  }
  const [first,second]=sprite.k, start=first[0], end=sprite.until ?? Infinity, last=sprite.k.at(-1);
  const near=(a,b,reach=46)=>Math.hypot(a[1]-b[1],a[2]-b[2])<reach;
  // A thing leaves his hand, or turns into another thing on the same spot.
  const follows=others.some(other=>span(other) ? sameThing(other,sprite) && Math.abs(span(other)[1]-start)<.3 :
    other.k && Math.abs((other.until ?? Infinity)-start)<.06 && near(other.k.at(-1),first,other.p===sprite.p ? 8 : 46));
  const followed=others.some(other=>span(other) ? sameThing(other,sprite) && Math.abs(span(other)[0]-end)<.3 :
    other.k && Math.abs(other.k[0][0]-end)<.06 && near(other.k[0],last,other.p===sprite.p ? 8 : 46));
  const alive=name=>swimmers.has(name);
  const carrier=alive(sprite.p) ? null : others.find(other=>other.k && alive(other.p) && Math.abs(other.k[0][0]-start)<.06 && near(other.k[0],first));
  const result={anchor,follows,followed,rises:null,flight:null};
  if(!follows && !sprite.pre && !sprite.grow) {
    const x=anchor+first[1];
    if((sprite.p==='bird' || sprite.p==='ufo') && first[2]<-95 && Math.abs(first[1])>55 && x>-30 && x<990 && second) {
      const heading=Math.abs(second[1]-first[1])>25 ? Math.sign(second[1]-first[1]) : x<480 ? 1 : -1;
      const edge=(heading>0 ? -40 : 1000)-anchor, speed=Math.max(60,Math.hypot(second[1]-first[1],second[2]-first[2])/(second[0]-start));
      result.flight={from:[start,edge,Math.max(first[2]-24,-340),...first.slice(3)],lead:Math.abs(edge-first[1])/speed,start,to:second};
    } else if(sprite.submerge===undefined && (alive(sprite.p) || carrier || (sprite.g==='water' || sprite.p==='bird') && first[2]>=12)) result.rises=(carrier ?? sprite).k[0];
  }
  if(result.rises) result.rises={start,of:(carrier ?? sprite).p,size:Math.abs(result.rises[3]),offset:first[2]-result.rises[2]};
  entrances.set(sprite,result);
  return result;
}
// The way in is flown by the scene's own clock, or the bird would hang in the sky while the story waits.
function flyIn(scene,{from,lead,start,to},t) {
  // No earlier than the story begins, so a bird that is wanted at once flies faster instead.
  lead=Math.min(lead,scene.elapsed-sinceStart(scene,start));
  const flown=Math.min(0,sinceStart(scene,start))+Math.max(0,t-start)+lead;
  if(flown<0) return null;
  return sampleBeatKeys([[0,...from.slice(1)],[lead+to[0]-start,...to.slice(1)]],flown);
}

// Fetched from behind the palm before the story opened.
const broughtAlong=({p,k,hold,wear})=>(k?.[0] ?? hold ?? wear)[0]<=0 && typeof carryRoute!=='undefined' && carryRoute?.prop===p;

// Where everything was in the last picture. A thing that changes hands, or is laid down, gets there from where it was.
// Pairs that handOver has linked follow his hand by themselves, so for those this only keeps the trail.
// What he throws overarm follows his hand over the top of his head, and leaves in front of it. It never passes before his face.
const throwing=new Set(['windup','throw-pull','release','throw-through'].map(name=>storyPoses[name].join('')));
function overHisHead(scene,p,x,y,scale,angle,fromBehind) {
  if(!scene.headAt || scene.walking || !scene.pose || !fromBehind && !throwing.has(scene.pose.join(''))) return y;
  const flat=paintedOutlines[p] ?? [-6,-6,6,-6,6,6,-6,6], c=Math.cos(angle), n=Math.sin(angle), size=Math.abs(scale), side=Math.sign(scale) || 1;
  let left=1e9, right=-1e9, low=-1e9;
  for(let i=0;i<flat.length;i+=2) {
    const u=flat[i]*size*side, v=flat[i+1]*size, across=(u*c-v*n)*scene.face;
    left=Math.min(left,across);right=Math.max(right,across);low=Math.max(low,u*n+v*c);
  }
  const ahead=(x-scene.headAt.x)*scene.face, behind=ease((ahead+right+12)/7), front=17-ahead-left, clear=scene.headAt.y-1-low;
  // It comes down again beyond his face.
  const over=Math.min(behind,ease(fromBehind ? 1+front/60 : front/7));
  return over>0 && y>clear && y<scene.headAt.y+45 ? mix(y,clear,over) : y;
}

// Paints a cloth on the sand as flat as it lies there, unless it `hangs` from a pole.
function layFlat(ctx,p,x,y,scale,angle,sand,paint) {
  const foot=p==='cloth' ? y+propFoot(p,scale,angle) : 0, flat=liesFlat(p,sand-foot);
  if(!flat) {paint();return;}
  ctx.save();
  ctx.translate(0,foot);ctx.scale(1,1-flat);ctx.translate(0,-foot);
  paint();
  ctx.restore();
}

const trails=new WeakMap(), changingHands=.3;
// Short scenes place the flying gull by its middle and everything else by where it stands.
const feetOf=(sprite,trail)=>trail && sprite.p==='bird' && sprite.k ? {...trail,y:trail.y+creatureStandard.bird.drop*Math.abs(trail.scale),flew:true} : trail;
function handedOver(scene,sprite,sprites,active,[x,y,scale,angle]) {
  if(scene.elapsed===undefined || scene.leftover) return [x,y,scale,angle,false];
  const now=scene.elapsed, mine=trails.get(sprite);
  if(sprite.lead) {trails.set(sprite,{x,y,scale,angle,seen:now,from:null});return [x,y,scale,angle,false];}
  let landing=false;
  let from=mine?.from;
  if(!mine || now<mine.seen || now-mine.seen>.12 || mine.staged) {
    from=null;
    const was=mine?.staged && now-mine.seen<.12 ? mine : sprites.filter(other=>other!==sprite && sameThing(other,sprite) && !(other.k && sprite.k)).map(other=>[feetOf(other,trails.get(other)),other])
      .filter(([trail,other])=>trail && now>trail.seen && now-trail.seen<.12 && !active(other)).map(([trail])=>trail)
      .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
    if(was && Math.hypot(was.x-x,was.y-y)<100) {
      const turn=was.angle-angle;
      from={at:now,flew:was.flew,dx:was.x-x,dy:was.y-y,size:Math.abs(was.scale/scale),mirrored:Boolean(sprite.k) && !creatureStandard[sprite.p] && was.scale*scale<0,turn:turn-Math.round(turn/(2*Math.PI))*2*Math.PI};
    }
  }
  if(from) {
    const left=1-ease((now-from.at)/changingHands);
    x+=from.dx*left;y+=from.dy*left;scale*=mix(1,from.size,left)*(from.mirrored ? -1 : 1);angle+=from.turn*left;
    landing=Boolean(from.flew) && Math.hypot(from.dx,from.dy)*left>1.5;
  }
  trails.set(sprite,{x,y,scale,angle,seen:now,from});
  return [x,y,scale,angle,landing];
}

// The size a thing was last seen at, so that it stays that size when he walks off with it.
function lastSize(kind,p,now) {
  const trail=(keyframedBeats.get(kind) ?? []).filter(sprite=>sprite.p===p).map(sprite=>trails.get(sprite))
    .filter(trail=>trail && Math.abs(now-trail.seen)<.2).sort((a,b)=>b.seen-a.seen)[0];
  return trail && Math.abs(trail.scale);
}

// He still has it when he walks off.
const takenHome=({p},end)=>typeof carryRoute!=='undefined' && [carryRoute?.prop,carryRoute?.returnProp].includes(p) && end>=carryRoute.packAt-.1;
// What is down on his head by now in a short scene, and not still on its way there.
function wornInBeat(scene) {
  const {time:t}=scene;
  if(scene.kind==='hat_break') return t<4.15 ? 'straw-hat' : null;
  const sprites=keyframedBeats.get(scene.kind) ?? [], keeps=sprite=>scene.catalog?.keeps.includes(sprite);
  const down=sprites.filter(sprite=>sprite.wear && hatFits[sprite.as ?? sprite.p] && t>=sprite.wear[0] &&
    (t<sprite.wear[1] || keeps(sprite)) && !(sprite.lead && ageOf(scene,sprite.wear[0])<handOverTime*(sprite.lead.toHead ? .75 : .9)) &&
    // One that appears out of nowhere only presses his hair down once it can be seen, and no longer when it goes up in smoke.
    !(!sprite.lead && !broughtAlong(sprite) && sinceStart(scene,sprite.wear[0])<softly*.6) &&
    !(sprite.wear[1]-t<softly*.6 && !keeps(sprite) && !takenHome(sprite,sprite.wear[1]) && !(entrances.get(sprite) ?? arrivalOf(sprite,sprites,0)).followed));
  const sprite=down.find(sprite=>hatFits[sprite.as ?? sprite.p].hair!==undefined) ?? down[0];
  return sprite ? sprite.as ?? sprite.p : null;
}

// How long ago something started, by the scene's own clock, which goes on while the story waits.
function sinceStart(scene,start) {
  if(scene.elapsed===undefined) return Infinity;
  const spans=catalogPolish.get(scene.kind)?.spans ?? [];
  return scene.elapsed-spans.reduce((sum,span)=>sum+(span.at<start ? span.duration : 0),start);
}

// What stands farther up the beach than he does (back:true, or back:[from,to]) is painted before him, the rest after him.
let storyBack=false;
// A line from his hand that would run over his face goes up behind him.
function overHisFace({headAt},a,b) {
  if(!headAt) return false;
  const px=headAt.x, py=headAt.y+11, dx=b.x-a.x, dy=b.y-a.y;
  const along=Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy || 1)));
  return Math.hypot(a.x+dx*along-px,a.y+dy*along-py)<17;
}
function storyBehind(ctx,scene,...rest) {
  if(scene.pastime) {if(scene.lineBehind) scene.pastime.drawLine(scene.rodTip);return;}
  if(!scene.lineBehind && !keyframedBeats.get(scene.kind)?.some(({back,line})=>back || line?.includes('hand'))) return;
  storyBack=true;
  storyEvent(ctx,scene,...rest,false);
  storyBack=false;
}

function playKeyframedBeat(kind,{ctx,t,x,y,hand,opacity,glowing,water,scene}) {
  const sprites=settledSprites(kind);
  // The first time it plays, when every painting is there to be measured.
  if(sprites.poses) {pickUps(sprites,sprites.poses);putDowns(sprites,sprites.poses);sprites.poses=null;}
  const face=scene.flip ?? scene.face;
  const active=sprite=>{
    const at=placed(sprite), lead=sprite.lead;
    if(!at || !lead || scene.leftover || !sprite.k && (lead.toHand || lead.pickUps?.some(({last})=>last))) return at;
    const since=(sprite.hold ?? sprite.wear ?? sprite.k[0])[0], part=ease(ageOf(scene,since)/handOverTime);
    if(part>=1 || t<since || t<0) return at;
    let from;
    if(lead.k) {
      const [px,py,size,angle]=sampleBeatKeys(lead.k,since,lead.flow);
      from=[x+px,y+py,lead.flip ? -size : size,angle];
    } else {
      // Where it would be now if he still had it.
      const [,,size,angle]=lead.hold ?? lead.wear, still=[-1,Infinity,size,angle], ended=since;
      from=placed(lead.hold ? {...lead,hold:still,ended} : {...lead,wear:still,ended});
    }
    // The painting may be mirrored on one side of the hand-over. It never turns inside out on the way.
    const size=Math.sign(at[2])*mix(Math.abs(from[2]),Math.abs(at[2]),part);
    const turn=Math.atan2(Math.sin(at[3]-from[3]),Math.cos(at[3]-from[3]));
    const moved=[...at];
    moved[0]=mix(from[0],at[0],part);moved[1]=mix(from[1],at[1],part);moved[2]=size;
    // From his head to his hand it goes round in front of his face, not across it.
    if(lead.wear && sprite.hold) {const round=Math.sin(Math.PI*part**.6);moved[0]+=20*round*face;moved[1]-=16*round;}
    moved[3]=at[3]-turn*(1-part);
    if(lead.k && part<.5) moved[7]=undefined;
    moved.travels=part<.8;
    // Already over his head, it only sinks into place, and he sees no more of the inside of it.
    moved.landed=Math.hypot(at[0]-from[0],at[1]-from[1])<14;
    return moved;
  };
  const placed=sprite=>{
    const sampleTime=scene.catalog ? catalogEffectTime(sprite,scene) : t;
    const exit=scene.catalog && exitMode(sprite,scene.catalog.end,kind);
    const exitAt=exit==='passenger' ? scene.catalog.end :
      exit ? Math.min(sprite.fade?.[0] ?? Infinity,sprite.until ?? scene.catalog.end) : Infinity;
    const exitAge=t-exitAt;
    if((!exit && sampleTime>=(sprite.until ?? Infinity)) || exit!=='stay' && exitAge>=catalogExitTime) return null;
    const held=sprite.hold ?? sprite.wear;
    if(held) {
      const [start,,size,rotation=0]=held;
      const end=scene.catalog?.keeps.includes(sprite) ? Infinity : held[1];
      if(scene.leftover || t<start || t>=end) return null;
      const [offsetX,offsetY]=sprite.o ?? [0,0];
      if(!sprite.hold) {
        const worn=sprite.as ?? sprite.p, [hatX,hatY,lean]=seatHat(worn,scene,{s:size,a:rotation});
        return handleCatalogPropIfNeeded(sprite,
          [scene.headAt.x+hatX*face,scene.headAt.y+hatY,(hatFits[worn]?.size ?? size)*face,(rotation+lean)*face]);
      }
      // Something carried in or on another object rides along with it.
      const then=sprite.ended===undefined ? t : sprite.ended-.01;
      const carrier=sprite.o && sprites.find(other=>other!==sprite && other.p!==sprite.p && other.hold && !other.o &&
        then>=other.hold[0] && (then<other.hold[1] || scene.catalog?.keeps.includes(other)));
      if(carrier) {
        const [cx,cy,,tilt]=sprite.ended===undefined ? active(carrier) : placed({...carrier,hold:[-1,Infinity,...carrier.hold.slice(2)]});
        const turn=tilt*face-(carrier.hold[3] ?? 0), c=Math.cos(turn), s=Math.sin(turn);
        return [cx+(offsetX*c-offsetY*s)*face,cy+offsetX*s+offsetY*c,size*face,(rotation+turn)*face];
      }
      const [,lift,,turn]=handleCatalogPropIfNeeded(sprite,[0,0,size*face,rotation*face]);
      const grip=scene.holdAt(sprite.p,size,turn*face);
      return [grip.x+offsetX*face,grip.y+offsetY+Math.min(0,lift),size*face,grip.angle*face,undefined,undefined,undefined,grip.cover];
    }
    if(!sprite.k) return null;
    if(sprite.over) {
      // A mark over his own head goes where his head goes.
      const mark=scene.leftover || t>=(sprite.until ?? Infinity) ? null : sampleBeatKeys(sprite.k,t);
      const hat=mark && sprites.find(({wear})=>wear && t>=wear[0] && t<wear[1]), tall=hat ? Math.max(0,-(footprintOf(hat.p,hat.wear[2])?.top ?? 0)-8) : 0;
      return mark && [scene.headAt.x+mark[1]*face,scene.headAt.y+mark[2]-tall,mark[3],mark[4],mark[2]];
    }
    const {flight}=arrivalOf(sprite,sprites,x), keys=sprite.k, shownAt=Math.min(sampleTime,exitAt);
    const sample=flight && shownAt<keys[1][0] && scene.elapsed!==undefined && !scene.leftover ? flyIn(scene,flight,shownAt) : sampleBeatKeys(keys,shownAt,sprite.flow);
    if(!sample || scene.leftover && sprite===scene.catalog?.pickup) return null;
    const [driftX,driftY,tilt]=hoverers.has(sprite.p) || sprite.drifts || sprite.p==='cloth' && kind==='bookmark_trade' ?
      catalogHover(scene,y+sample[1],y) : [0,0,0];
    const leaving=exitAge>=0 && exit!=='stay' && exit!=='passenger', {looks}=creatureStandard[sprite.p] ?? {};
    const looking=leaving && looks ? looks*(sample[0]>=0 ? 1 : -1) : travelFace(sprite.p,keys,shownAt);
    // What he brought along is still in his hand as the story opens. A linked pair (handOver) sees to that itself.
    if(!sprite.pre && !sprite.lead && broughtAlong(sprite) && !scene.leftover) {
      const away=ease(sinceStart(scene,0)/.45);
      const grip=scene.holdAt(sprite.p,sample[2],sample[3]);
      sample[0]=mix(grip.x-x,sample[0],away);sample[1]=mix(grip.y-y,sample[1],away);
    }
    // When he has only a step or two to go, the surf is still bringing it in as he starts.
    const surf=sprite.pre && scene.startedAt!==undefined && washesIn(sprite,sprite.k[0][2]) ? 1-ashoreAt(scene.startedAt+scene.elapsed) : 0;
    const at=[x+sample[0]+driftX+surf*44,y+sample[1]+driftY+surf*66,looking ? looking*Math.abs(sample[2]) : sprite.flip?-sample[2]:sample[2],sample[3]+tilt,sample[1]];
    if(sprite===scene.catalog?.pickup && t>=scene.catalog.end) {
      // Into his fingers and not only near them: he walks off with it from there.
      const {turn=0}=scene.catalog, grip=scene.holdAt?.(sprite.p,at[2],turn) ?? {...hand,angle:turn};
      const lift=graspOf({at:scene.catalog.end,since:scene.catalog.end,up:scene.catalog.end+.65,by:graspTime},t,grip.y>at[1]-24);
      return [mix(at[0],grip.x,lift),mix(at[1],grip.y,lift),at[2],at[3]+Math.atan2(Math.sin(grip.angle*face-at[3]),Math.cos(grip.angle*face-at[3]))*lift,at[4],undefined,undefined,lift>.9 ? grip.cover : undefined];
    }
    if(exitAge>=0 && exit!=='stay') {
      const carrier=exit==='passenger' && sprites.findLast(candidate=>candidate.k &&
        candidate.p===exitingPassengers.get(kind)[0]);
      const base=carrier && sampleBeatKeys(carrier.k,exitAt,carrier.flow);
      if(base) {
        const [cx,cy]=base;
        const path=catalogPropExit(carrier,[x+cx,y+cy,1,at[3]],exitAge,'under',x,y);
        return [path.x+at[0]-x-cx,path.y+at[1]-y-cy,at[2],path.angle,path.y-y,path.waterline];
      }
      const path=catalogPropExit(sprite,at,exitAge,exit,x,y);
      return [path.x,path.y,path.scale,path.angle,path.y-y,path.waterline,path.foam];
    }
    if(sprite.inside) {
      // A light in a thing goes where that thing goes, also when he takes it in his hands.
      const around=sprites.find(other=>other.p===sprite.inside && other.k && other.k[0][0]<=t), shell=around && active(around), was=shell && sampleBeatKeys(around.k,t,around.flow);
      if(was) {at[0]+=shell[0]-x-was[0];at[1]+=shell[1]-y-was[1];}
    }
    const put=!scene.leftover && scene.holdAt && sprite.putDowns?.find(({from,end,left})=>t>=from && t<Math.max(end,left?.end ?? 0)) || null;
    if(put) {
      // Where it will lie, and not where a straight line from his hand to there has it now.
      if(t<put.to[0]) at.splice(0,4,x+put.to[1],y+put.to[2],Math.sign(at[2])*Math.abs(put.to[3]),put.to[4] ?? 0);
      if(!(put.left?.t<=t)) put.left=null;
      if(!put.left) {
        const grip=placed(put.hold), high=at[1]-grip[1];
        // Farther off than his hand comes, he lets it swing out of that hand as he bends, or it would slide there by itself.
        const swings=!scene.walking && scene.pose?.[0]==='moveDown' && high>6 && Math.abs(at[0]-grip[0])>8;
        if(t>=put.at || swings) {
          const falls=high>6, lasts=falls ? fallTime(high) : setTime;
          put.left={t,grip,falls,lasts,end:t+lasts};
        } else put.left=null;
        put.now=grip;
      }
      const {grip,falls,lasts,t:since}=put.left ?? {grip:put.now,t,lasts:1}, part=Math.min(1,(t-since)/lasts), along=falls ? part : ease(part);
      const py=mix(grip[1],at[1],falls ? part*part : along), turn=Math.atan2(Math.sin(at[3]-grip[3]),Math.cos(at[3]-grip[3]));
      at.splice(0,5,mix(grip[0],at[0],along),py,Math.sign(grip[2])*mix(Math.abs(grip[2]),Math.abs(at[2]),along),grip[3]+turn*along,py-y);
      if(!part) at[7]=grip[7];
    }
    // Already on its way down again, it is not pulled back up to that hand.
    const pick=!scene.leftover && scene.holdAt && sprite.pickUps?.find(({at:start,end,from})=>t>=Math.min(start,from[0]) && t<end+graspTime && !(put?.from>=end));
    if(pick) {
      const grip=placed(pick.taker), lies=y+pick.from[2];
      // On its way to where the script wants it next, starting from his hand.
      const part=t<pick.end ? graspOf(pick,t,grip[1]>lies-24) : 1-ease((t-pick.end)/graspTime);
      // What is still being blown or rolled to him is taken from where it is by then.
      const start=t>=pick.from[0] && t<pick.end ? [x+pick.from[1],lies,pick.from[3],pick.from[4] ?? 0] : at;
      const turn=Math.atan2(Math.sin(grip[3]-start[3]),Math.cos(grip[3]-start[3]));
      const py=mix(start[1],grip[1],part);
      // Facing the other way he holds it the other way round. It turns as he straightens up, and never in his still hand.
      const size=Math.sign((t<pick.end ? t<pick.up : part<.5) ? start[2] : grip[2])*mix(Math.abs(start[2]),Math.abs(grip[2]),part);
      at.splice(0,5,mix(start[0],grip[0],part),py,size,start[3]+turn*part,py-y);
      if(part>.9) at[7]=grip[7];
    }
    return handleCatalogPropIfNeeded(sprite,at);
  };
  const handleCatalogPropIfNeeded=(sprite,at)=>scene.extra?.pose ? handleCatalogProp(scene,sprite,at) : at;
  const locate=name=>{
    if(name==='hand') return hand;
    if(name==='tip' && scene.rodTip) return scene.rodTip;
    if(typeof name!=='string') return {x:x+name[0],y:y+name[1]};
    const [id,spot]=name.split(':');
    for(const sprite of sprites) {
      const found=sprite.id===id && active(sprite);
      if(!found) continue;
      if(spot && sprite.p==='rod' && scene.rodTip) return scene.rodTip;
      const [tx,ty]=spot && tiePoints[sprite.p] || [0,0], [px,py,scale,angle]=found, dx=tx*scale, dy=ty*Math.abs(scale);
      return {x:px+dx*Math.cos(angle)-dy*Math.sin(angle),y:py+dx*Math.sin(angle)+dy*Math.cos(angle)};
    }
    return null;
  };
  const isBack=sprite=>{
    const {back,line}=sprite;
    if(scene.lineBehind && line && ['tip','rod:top'].includes(line[0])) return true;
    if(line?.includes('hand') && !back && !scene.leftover) {
      const from=locate(line[0]), to=from && locate(line[1]);
      if(to && overHisFace(scene,from,to)) return true;
    }
    if(!Array.isArray(back)) return Boolean(back);
    const when=scene.catalog ? catalogEffectTime(sprite,scene) : t;
    return when>=back[0] && when<back[1];
  };
  for(const sprite of sprites) {
    if(Boolean(sprite.lum)!==glowing || !glowing && isBack(sprite)!==storyBack) continue;
    if(sprite.line) {
      const [from,to,start,end,sag=0,color='#e3e8c7']=sprite.line;
      const a=t>=start && t<end && !scene.leftover && locate(from), b=a && locate(to);
      if(!b) continue;
      ctx.save(); ctx.globalAlpha*=opacity;
      ctx.beginPath(); ctx.moveTo(a.x,a.y);
      ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+sag+Math.sin(t*5)*Math.min(3,sag/4),b.x,b.y);
      ctx.strokeStyle=color; ctx.lineWidth=.95; ctx.stroke();
      ctx.restore();
      continue;
    }
    const at=active(sprite);
    if(!at) continue;
    if(sprite.p==='rod' && sprite.hold && scene.rodFrame!==undefined) continue;
    let [px,py,scale,angle,dy,waterline,foam,cover,lifted]=at, landing=false;
    if(!sceneEffects.has(sprite.p)) [px,py,scale,angle,landing]=handedOver(scene,sprite,sprites,active,at);
    if(sprite.k && sprite.g!=='ground' && !sprite.lum && !creatureStandard[sprite.p] && !scene.leftover) py=overHisHead(scene,sprite.p,px,py,scale,angle,trails.get(sprite)?.from?.dx*scene.face<-10);
    const catalogExit=scene.catalog && exitMode(sprite,scene.catalog.end,kind);
    const sampleTime=scene.catalog ? catalogEffectTime(sprite,scene) : t;
    let alpha=sprite.fade && !catalogExit ? 1-ease((sampleTime-sprite.fade[0])/(sprite.fade[1]-sprite.fade[0])) : 1;
    let line=null, sunk=0, showing=1;
    if(sprite.k && !scene.leftover && (!sceneEffects.has(sprite.p) || sprite.p==='fire')) {
      const {rises,follows,followed,flight}=arrivalOf(sprite,sprites,x), age=sinceStart(scene,sprite.k[0][0]);
      if(rises && age<surfacing) {
        const art=paintedObjects.get(rises.of), tall=(art?.displayHeight ?? 24)*rises.size, foot=tall*(1-(art?.anchorY ?? .5));
        line=py-rises.offset+foot;
        showing=ease(age/surfacing);
        sunk=(1-showing)*(tall+4+Math.max(0,-rises.offset));
        py+=sunk;
      } else if(!rises && !follows && !sprite.pre && !sprite.grow && !flight && !broughtAlong(sprite)) alpha*=ease(age/(sprite.p==='ship' ? overTheHorizon : softly));
      if(!followed && !catalogExit && !sprite.fade && sprite.until<(scene.catalog?.end ?? Infinity)-.3) alpha*=ease((sprite.until-sampleTime)/softly);
    }
    const span=sprite.hold ?? sprite.wear;
    if(span && !scene.leftover && !sceneEffects.has(sprite.p)) {
      const {follows,followed}=arrivalOf(sprite,sprites,x), brought=broughtAlong(sprite);
      if(!follows && !brought) alpha*=ease(sinceStart(scene,span[0])/softly);
      if(!followed && !takenHome(sprite,span[1]) && !scene.catalog?.keeps.includes(sprite)) alpha*=ease((span[1]-t)/softly);
    }
    if(sprite.grow) alpha*=ease((t-sprite.k[0][0])/sprite.grow);
    let show=(scene.catalog && !sceneEffects.has(sprite.p) ? 1 : opacity)*alpha;
    let level=null;
    const grounded=sprite.g==='ground' && sprite.k && !waterline;
    if(sprite.g==='ground' && dy>=-14) {
      if(opacity<1 && !scene.catalog) {
        // Leftovers go out with the tide instead of dissolving on the sand.
        const out=1-opacity;
        px+=out*out*46; py+=out*66; angle+=Math.sin(t*5)*out*.3;
        show=Math.min(1,opacity*5)*alpha;
        if(out>.3) water(px,py+6);
      } else if(dy<12 && !waterline) level=y-1;
    // Anything falling onto the beach is seen coming.
    } else if(sprite.g==='ground' && sprite.k) level=y-1;
    // Whatever has come down on the sea floats there, whether or not its script says so.
    const afloat=dy>=12 && sprite.k && !scene.leftover && !sceneEffects.has(sprite.p) && !swimmers.has(sprite.p) && !flyers.has(sprite.p) && offSand(px,py)>8;
    if(afloat && !waterline) {const swell=Math.sin(t*2.1)*(1-Math.min(1,Math.abs(sampleBeatKeys(sprite.k,sampleTime+.1,sprite.flow)?.[1]-sampleBeatKeys(sprite.k,sampleTime,sprite.flow)?.[1] || 0)));py+=swell*1.2;angle+=swell*.03;}
    if((sprite.g==='water' || afloat) && dy>=12) water(px,py+Math.min(6,propFoot(sprite.p,scale,0)-2));
    // A gull that is coming down onto him is on its wings until its feet touch.
    let figure=landing && sprite.p==='gull-rest' ? 'bird' : sprite.wear && (!at.travels || at.landed && !sprite.as) ? wornArt(sprite.as ?? sprite.p,scene) : sprite.p;
    const eaten=sprite.eaten?.findLast(([at])=>at<=sampleTime)?.[1];
    const flownAt=py;
    if(figure==='bird' && sprite.k) py+=creatureStandard.bird.drop*Math.abs(scale);
    if(figure==='bird' && dy>-112 && sprite.k) {
      // Up there it stands once he is under it, and it leaves on its wings.
      if(settledAt(sprite.k,sampleTime) && !(sprite.rests && dy<-60 && scene.headAt?.y-flownAt>10) && !(catalogExit==='away' && t>=scene.catalog.end)) {
        figure='gull-rest';
        scale=Math.abs(scale)*(px>scene.anchorX+2 ? -1 : 1);
      }
    }
    // Whatever is down on the sand darkens it, whether or not its script says so. Only what flies, floats or glows does not.
    // On its way back into the sea it keeps its shadow until it gets there.
    const leaves=waterline && catalogExit ? 1-Math.max(0,dy)/12 : 1;
    if(level===null && sprite.k && (sprite.g!=='water' || dy<0 && !swimmers.has(figure)) && !sprite.lum && !scene.leftover && !sceneEffects.has(figure) &&
      dy>=-14 && dy<12 && (!waterline || catalogExit)) level=y-1;
    // What hangs, falls or blows over the beach has its shadow too, on the sand under it and away from the light.
    const overSand=level===null && sprite.k && sprite.g!=='water' && !sprite.lum && !scene.leftover && !sceneEffects.has(figure) && !farOff.has(figure) && !swimmers.has(figure) && dy<-14;
    if(overSand) level=y-1;
    // Held, worn, or between his hand and the sand and still in his fingers: part of him, with no shadow of its own.
    const sand=grounded ? sandUnder(sprite,sampleTime,y) : y;
    const key=sprite.his ? sprite.k.findLastIndex(([at])=>at<=sampleTime) : -1;
    const travels=at.travels && sprite.lead.k;
    if(travels) level=y-1;
    const his=Boolean(sprite.hold ?? sprite.wear) && !(travels && py+propFoot(sprite.p,scale,angle)>y-22) || !scene.leftover && (
      sprite.his?.has(key) && !sprite.k[key+1] && !sprite.taken ||
      // Balanced on his head, wherever the story put it.
      (grounded || overSand) && Math.hypot(scene.headAt?.x-px,scene.headAt?.y-py)<24 && sprite.k[key+1] &&
        Math.hypot(sprite.k[key+1][1]-sprite.k[key][1],sprite.k[key+1][2]-sprite.k[key][2])<8 ||
      (sprite.his?.has(key) || sprite.his?.has(key+1) || lifted || sprite===scene.catalog?.pickup && t>=scene.catalog.end) &&
        (inHisHand(scene,sprite.p,px,py,scale,angle,sand) || Math.hypot(scene.headAt?.x-px,scene.headAt?.y-py)<14));
    if(his) joinHim(ctx,figure,px,py,pen=>drawProp(pen,figure,px,py,scale,angle,show,0));
    // While it is still coming up, its shadow comes with what shows of it, and where it will stand.
    else if(level!==null) castProp(ctx,figure,px,py-sunk,scale,angle,{level:grounded ? sand : level,lifted:Boolean(grounded || travels || overSand),opacity:show*showing*leaves,...sprite.hangs && {flat:false},...overSand && {contact:false}});
    if(line!==null && dy>=8) water(px,line+2);
    const clipAt=line ?? waterline ?? (sprite.submerge===undefined ? undefined : y+sprite.submerge);
    if(clipAt!==undefined) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,0,width,clipAt);
      ctx.clip();
    }
    if(sprite.rests && t<(scene.catalog?.end ?? Infinity) && (sprite.wear || settledAt(sprite.k,sampleTime))) perchShadow(ctx,px,py+.6,Math.abs(scale)*sprite.rests,show);
    const paintIt=()=>drawProp(ctx,figure,px,py,scale,angle,show,sprite.still ? 0 : sampleTime*11,eaten,sprite.right);
    if(sprite.k && !waterline && !sprite.hangs) layFlat(ctx,figure,px,py,scale,angle,sand,paintIt);else paintIt();
    if(sprite.inside) {
      // It shines out of that thing and round it. Painted over it, it would look as if one could see through it.
      const around=sprites.find(other=>other.p===sprite.inside && other.k && other.k[0][0]<=t), shell=around && active(around);
      if(shell) {drawProp(ctx,sprite.inside,shell[0],shell[1],shell[2],shell[3],show,0);if(shell[7]) scene.drawFingers?.(ctx,shell[7]);}
    }
    if(cover) scene.drawFingers?.(ctx,cover);
    if(sprite.wear && !at.travels) scene.drawHandsOverHat?.(ctx);
    if(scene.extra?.pose) drawCatalogContact(ctx,scene,sprite,px,py,scale);
    if(kind==='antenna' && figure==='radio-body') {
      const extend=ease((t-12.4)/1.35)*(1-.52*ease((t-19.5)/1.5));
      const tune=ease((t-36.2)/1.4)*(1-ease((t-49.5)/.75));
      const fold=ease((t-55.9)/1.35);
      const tilt=.91-.62*extend-.55*tune+fold*.54;
      const bounce=t>=49.5 ? Math.sin((t-49.5)*19)*.19*Math.max(0,1-(t-49.5)/1.1) : 0;
      const aerial=['radio-aerial',px+7*scale,py-10.5*Math.abs(scale),scale*(.57+.22*extend+.22*tune),angle+tilt+bounce];
      // It is a part of the radio, so its shadow goes where that of the radio goes.
      if(his) joinHim(ctx,...aerial.slice(0,3),pen=>drawProp(pen,...aerial,show,0));
      else if(level!==null) castProp(ctx,...aerial,{level:grounded ? sand : level,lifted:true,contact:false,opacity:show});
      drawProp(ctx,...aerial,show);
    }
    if(clipAt!==undefined) ctx.restore();
    if(foam!==undefined && py>foam-19 && py<foam+45) water(px,foam+2);
  }
}

beat('Tide takes the shell','tide',
 [[0,'scan'],[.65,'crouch'],[1.45,'offer'],[2.85,'windup'],[3.4,'release'],
  [3.7,'scan'],[5.7,'wave'],[7.1,'ready']],
 [[1.06,'shell'],[4.12,'skip'],[4.65,'skip']],
 [{p:'shell',k:[[0,20,-8,.82,0]],until:1.06,g:'ground'},
  {p:'shell',hold:[1.06,3.4,.82]},
  {p:'shell',k:[[3.4,42,-56,.82,0],[4.12,85,21,.82,.9,23],[4.65,119,27,.72,1.6,11],
    [5.35,149,33,.62,2.2,5],[6.15,171,37,.52,2.6]],g:'water',until:6.25,fade:[5.38,6.25]}]);

beat('Gull on the bucket','gullbucket',
 [[0,'crouch'],[.6,'sit'],[2.4,'scan'],[3.6,'point'],[5,'reach'],[5.9,'wave'],[7.3,'ready']],
 [[.8,'bucket'],[2.4,'bird'],[5.2,'bird']],
 [{p:'bucket',k:[[0,46,-6,1,0]],g:'ground'},
  {p:'bird',k:[[1,240,-170,.65,0],[2.6,46,-20,.65,0,24],[5,46,-20,.65,0],[7.2,260,-150,.55,0]]}]);


beat('Chapter nine','nodoff',
 [[0,'crouch'],[.5,'sit'],[2.4,'sleep'],[3.5,'high'],[4.3,'scan'],[5.2,'point'],[6,'reach'],[7.2,'sit'],[8,'ready']],
 [[3.9,'paper']],
 [{p:'book',hold:[0,3.3,.82]},
  {p:'book',k:[[3.3,12,-19,.82,0],[3.9,16,-6,.82,.5,12]],until:6},
  {p:'book',k:[[6,16,-6,.82,.5],[6.8,36,-45,.82,0,14]],until:6.9},
  {p:'book',hold:[6.9,99,.82]}]);

beat('Coconut alarm clock','coconutnap',
 [[0,'crouch'],[.45,'sit'],[1.1,'sleep'],[2.7,'high'],[3.4,'scan'],[4.3,'reach'],[5.4,'listen'],[7,'wave'],[7.9,'ready']],
 [[2.6,'coconut'],[6,'coconut']],
 [{p:'coconut',k:[[2,36,-150,.9,0],[2.6,36,-9,.9,3.2],[3.1,54,-6,.9,3.8,14],[4.3,54,-6,.9,3.8],[5.2,41,-51,.9,0,12]],until:5.2,g:'ground'},
  {p:'coconut',hold:[5.2,99,.9]}]);

beat('Static between songs','radio_interlude',
 [[0,'reach'],[.8,'crouch'],[1.6,'listen'],[3,'scan'],[3.8,'point'],[4.2,'strike'],[4.5,'point'],[5,'listen'],[7,'wave'],[8,'ready']],
 [[1.7,'radio-static'],[4.2,'boot'],[4.6,'notes']],
 [{p:'radio',k:[[0,30,0,.85,0],[4.1,30,0,.85,0],[4.2,31,0,.85,.05],[4.35,29,0,.85,-.05],[4.5,30,0,.85,0]],g:'ground'},
  {p:'notes',lum:1,k:[[1.7,36,-24,.78,0],[4.1,48,-42,.78,0]],until:4.1},
  {p:'notes',lum:1,k:[[4.5,36,-24,.78,0],[7.4,70,-70,.78,0]],fade:[6.6,7.4],until:7.4}]);

beat('Nothing on the horizon','horizon',
 [[0,'ready'],[.4,'scan'],[1.2,'listen'],[3.6,'scan'],[4.6,'wave'],[5.6,'ready'],[7,'ready']],
 [[2.3,'bird']],
 [{p:'scope',hold:[0,5,.75]},
  {p:'scope',k:[[5,22,-79,.75,0],[5.7,22,-6,.75,.3,10]]},
  {p:'bird',flip:1,k:[[2.3,380,-215,.5,0],[5.4,-300,-170,.5,0]],until:5.4}]);

beat('Stranded jelly','jellyrescue',
 [[0,'crouch'],[1,'point'],[2,'reach'],[3,'crouch'],[3.9,'wide'],[5,'wave'],[6.8,'ready']],
 [[2.7,'bucket'],[4.6,'jelly']],
 [{p:'bucket',k:[[0,34,-5,.95,0],[1.9,34,-5,.95,0],[2.7,66,8,.95,.4,10]],until:2.8,g:'ground'},
  {p:'bucket',hold:[2.8,5,.95]},
  {p:'bucket',k:[[5,30,-5,.95,0]]},
  {p:'jelly',lum:1,k:[[0,70,14,.68,0]],until:2.7},
  {p:'jelly',lum:1,hold:[2.7,4.2,.68],o:[0,-8]},
  {p:'jelly',lum:1,k:[[4.2,41,-59,.68,0],[5,105,28,.68,0,30],[8.2,150,-10,.68,0]],fade:[7,8.2],until:8.2}]);
