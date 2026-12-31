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
    else if(sprite.g==='ground' && (dy>=-14 || dy+propFoot(sprite.p,scale,angle)>=-10 || sprite.k[0].raised)) castProp(ctx,sprite.p,px,py,sprite.flip?-scale:scale,angle,{level:y-1});
    // The surf may still be bringing it in when he gets there.
    trails.set(sprite,{x:px,y:py,scale:sprite.flip?-scale:scale,angle,seen:elapsed,staged:true});
    const lean=angle+(beached?(1-ashore)*Math.sin(elapsed*5)*.4:0);
    const paint=()=>drawProp(ctx,sprite.p,px,py,sprite.flip?-scale:scale,lean,
      beached?Math.min(1,elapsed*2):planted.has(sprite.p)?ease(elapsed/.9):1,elapsed*11,sprite.eaten?.findLast(([at])=>at<=0)?.[1]);
    // A cloth lies as flat before he comes as it does afterwards.
    if(sprite.g==='ground' && !sprite.hangs) layFlat(ctx,sprite.p,px,py,scale,lean,beached ? py+propFoot(sprite.p,scale,lean) : y-1,paint);
    else paint();
  }
}

// ---- Everything has its own piece of sand ----
// How far his feet and seat reach behind and in front of his mark on the lowest rows of each painting.
// Nothing on the sand may stand in between.
const footSpans={ready:[-19,20],bend:[-20,20],'bend-deep':[-20,24],'half-reach':[-20,20],'brow-rise':[-20,21],'grip-close':[-29,24],rising:[-20,17],
  'lower-seat':[-30,32],'hand-to-sand':[-34,33],'throw-pull':[-31,31],'throw-through':[-29,32],'hammer-down':[-27,31],'hammer-rebound':[-30,31],
  'push-brace':[-29,30],'push-lean':[-34,32],'pull-reach':[-27,31],'pull-heave':[-27,31],'nod-off':[-26,31],'head-down':[-24,31],'wake-seat':[-23,32],'stretch-seat':[-24,32],'yawn-seat':[-25,32],
  'scratch-head':[-22,23],'wave-out':[-21,23],'wave-in':[-20,20],'arms-rise':[-20,21],'shrug-rise':[-20,21],reach:[-30,27],wave:[-22,21],windup:[-33,32],
  release:[-30,28],scan:[-23,25],crouch:[-24,24],sit:[-24,33],point:[-21,33],raise:[-29,29],strike:[-31,21],sleep:[-29,33],offer:[-20,20],listen:[-19,21],
  wide:[-20,20],high:[-19,21],rest:[-29,33],gaze:[-29,33],ponder:[-29,33],meditate:[-29,33],cupped:[-24,33]};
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
const tiePoints={flagpole:[0,-38.5],rod:[36.2,-34.6],plank:[15.5,-11],sail:[17.5,12],peg:[0,-6]};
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
    // Shaken or turned over in his hand it was his all along, and has no way to go when he moves on.
    const stays=[1,2].every(back=>hands.has(keys.length-back));
    return {...sprite,k:keys,his,hands,stays,toHand:sprite.k.at(-1)[1]==='hand' && keys.at(-1)[2]>-26,toHead:sprite.k.at(-1)[1]==='head'};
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

// The foot of the mast stays where he planted it, however far over it leans.
const mastFoot=[52,3];
const mast=(time,angle)=>{
  const s=.92, c=Math.cos(angle), n=Math.sin(angle);
  return [time,mastFoot[0]-(-15*c-7*n)*s,mastFoot[1]-(-15*n+7*c)*s,s,angle];
};
// He wants to go to sea, plants a mast, and it leans. So he ties a rope to its top, hauls it upright, a little further with
// every pull, and stakes the rope down.
beat('The crooked mast','crooked_mast',
 [[0,'ready'],[1.2,'offer'],[3.9,'crouch'],[5.3,'ready'],[6.7,'scratch-head'],[8.4,'ready'],[9.2,'bend'],[10.7,'ready'],
  [12.3,'pull-reach'],[13,'pull-heave'],[13.9,'pull-reach'],[14.6,'pull-heave'],[15.5,'pull-reach'],[16.2,'pull-heave'],
  [17.5,'bend-deep'],[18.1,'crouch'],[19.3,'ready',-1],[19.7,'crouch',-1],[20.3,'ready',-1],[21,'raise'],[21.6,'strike'],[22.1,'raise'],[22.7,'strike'],
  [23.2,'raise'],[23.8,'strike'],[24.3,'crouch'],[24.7,'crouch',-1],[25.6,'ready'],[26.2,'high'],[27.4,'scan'],[28.9,'bend-deep'],[29.9,'ready'],[31.4,'bend-deep'],[32.4,'offer'],[33.2,'ready']],
 [[1.2,'hum'],[4.6,'pole-plant'],[5.9,'wood-drag'],[6.7,'huh'],[9.5,'rope-creak'],[13,'strain'],[13.1,'rope-creak'],[14.6,'strain'],[14.7,'rope-creak'],
  [16.2,'strain'],[16.3,'wood-drag'],[18.3,'rope-creak'],[20.2,'wood-thump'],[21.65,'hammer'],[22.75,'hammer'],[23.85,'hammer'],[25.3,'wood-thump'],
  [26.2,'hey'],[28,'sigh'],[29.5,'rope-creak'],[31.9,'wood-drag']],
 [{p:'plank',hold:[0,4.4,.92,-.22]},
  {p:'plank',id:'mast',close:true,g:'ground',k:[[4.4,'hand',0,.92,-.22],mast(4.9,-1.12),mast(5.7,-1.12),mast(6.3,-.5),mast(6.5,-.58),mast(6.7,-.52),mast(13,-.54),
   mast(13.6,-.8),mast(13.9,-.8),mast(14.3,-.7),mast(14.6,-.7),mast(15.2,-.98),mast(15.5,-.98),mast(15.9,-.9),mast(16.2,-.9),mast(16.9,-1.2),mast(17.5,-1.2),
   mast(18.1,-1.12),mast(23.8,-1.12),mast(24,-1.2),mast(31.8,-1.2),[32.4,'hand',0,.92,-.22]],until:32.4},
  {p:'plank',hold:[32.4,99,.92,-.22]},
  {line:['mast:top','hand',9.5,10.7,3],rope:1},{line:['mast:top','hand',10.7,12.5,9],rope:1},{line:['mast:top','hand',12.5,17.9,1],rope:1},
  {p:'peg',id:'peg',close:true,g:'ground',grow:.2,k:[[17.9,-14,-5,1,.25],[21.6,-14,-5,1,.25],[21.7,-14,-3.5,1,.25],[22.7,-14,-3.5,1,.25],[22.8,-14,-2,1,.25],
   [23.8,-14,-2,1,.25],[23.9,-14,-.5,1,.25]],until:29.8},
  {line:['mast:top','peg:top',17.9,29.4,2],rope:1},{line:['mast:top','hand',29.4,31.6,8],rope:1},
  {p:'hammer',pre:true,g:'ground',k:[[0,-88,-3,-1,.2],[19.8,-88,-3,-1,.2],[20.1,'hand',0,-1,0]],until:20.1},
  {p:'hammer',hold:[20.1,25.1,1,0]},
  {p:'hammer',g:'ground',k:[[25.1,'hand',0,-1,0],[25.4,-88,-3,-1,.2]]}],
 {moves:[[8.4,26,.9],[10.8,-44,.8],[29.9,18,1]],body:[[0,0,0],[13,0,0],[13.4,-4,0],[14.3,0,0],[14.6,0,0],[15,-4,0],[15.9,-1,0],[16.2,-1,0],[16.7,-7,0],[17.5,0,0]],
  thoughts:[[.9,3.9,{y:-7,draw:ctx=>drawProp(ctx,thoughtRaft(),0,0)}]],
  palm:{prop:'plank',scale:.92,angle:-.22},pack:34});


beat('Sandcastle inspector','sand_castle_work',
 [[0,'ready'],[.7,'crouch'],[2.7,'ready'],[3.4,'bend-deep'],[4.5,'crouch'],[4.9,'lower-seat'],[5.3,'crouch'],[5.7,'lower-seat'],[6.1,'crouch'],
  [6.5,'lower-seat'],[7.2,'ready'],[7.9,'wide'],[9.4,'ready'],[11.1,'wide'],[12.3,'reach'],[13.3,'ready'],[14.3,'crouch'],[16.4,'ready']],
 [[1.35,'sand-scratch'],[2.05,'sand-scratch'],[3.8,'bucket-tip'],[4.95,'bucket-sand'],[5.75,'bucket-sand'],[6.7,'bucket-tip'],[8.2,'laugh'],[10.2,'gull-land'],[10.9,'sand-crumble'],[11.1,'gasp'],
  [12.4,'gull-alarm'],[13.6,'grumble'],[15.2,'sand-scratch'],[16.4,'sigh']],
 [
  // It is under the bucket until he lifts that.
  {p:'castle',close:true,grow:.3,k:[[5.9,34,-1,.52,0],[10.7,34,-1,.52,0],[10.95,34,-1,.38,.12],[12.1,34,-1,.3,.1]],g:'ground',until:15.25},
  {p:'bucket',hold:[0,1.1,.92]},
  // Twice through the sand, and it is full.
  {p:'bucket',k:[[1.1,'hand',0,.92,0],[1.4,'hand',0,.92,.9],[1.75,'hand',0,.92,0],[2.1,'hand',0,.92,.9],[2.45,'hand',0,.92,0],[2.6,'hand',0,.92,0]],until:2.6,close:true},
  {p:'bucket',hold:[2.6,3.7,.92]},
  {p:'bucket',k:[[3.7,'hand',0,.92,0],[4.05,'hand',0,.92,2.4],[4.3,34,-11,.92,Math.PI],[6.6,34,-11,.92,Math.PI],[6.95,'hand',0,.92,Math.PI]],until:6.95,g:'ground',close:true},
  // He carries it as he lifted it, bottom up, until he needs it again.
  {p:'bucket',hold:[6.95,13.6,.92,Math.PI]},
  {p:'bucket',k:[[13.6,'hand',0,.92,Math.PI],[13.7,'hand',0,.92,3.93],[13.8,'hand',0,.92,4.71],[13.9,'hand',0,.92,5.5],[14,'hand',0,.92,6.283]],until:14,close:true},
  {p:'bucket',hold:[14,14.9,.92]},
  {p:'bucket',k:[[14.9,'hand',0,.92,0],[15.25,'hand',0,.92,.9],[15.7,'hand',0,.92,0],[15.9,'hand',0,.92,0]],until:15.9,close:true},
  {p:'bucket',hold:[15.9,99,.92]},
  {p:'dust',k:[[1.35,34,-2,.3,0],[1.55,36,-6,.8,0],[1.8,38,-4,.9,0]],fade:[1.55,1.8],until:1.8},
  {p:'dust',k:[[2.05,34,-2,.3,0],[2.25,36,-6,.8,0],[2.5,38,-4,.9,0]],fade:[2.25,2.5],until:2.5},
  {p:'dust',k:[[10.8,34,-4,.4,0],[11,34,-6,1,0],[11.3,34,-5,1.1,0]],fade:[11,11.3],until:11.3},
  {p:'dust',k:[[15.2,34,-2,.4,0],[15.4,36,-6,1,0],[15.7,38,-4,1.1,0]],fade:[15.4,15.7],until:15.7},
  {p:'bird',k:[[8.4,196,-143,.68,0],[10.2,34,-14,.69,0,9],[10.7,34,-14,.69,0],[10.95,34,-12,.73,-.2],[12.4,34,-11,.73,0],[13,72,-50,.75,.1],[14.4,185,-154,.65,-.14,16]],until:14.4}],
 {palm:{prop:'bucket',scale:.92,angle:0},pack:17.2});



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
 [[0,'ready'],[.8,'pull-reach'],[1.4,'pull-heave'],[2.7,'high'],[4.2,'pull-reach'],[5.2,'pull-heave'],[6.1,'pull-reach'],[6.8,'pull-heave'],[7.45,'lower-seat'],[7.7,'sit'],
  [9,'ready'],[9.5,'wave'],[11.4,'ready'],[12,'pull-reach'],[12.5,'pull-heave'],[13.1,'pull-reach'],[13.6,'pull-heave'],[14.5,'offer'],[16.2,'ready']],
 [[1.4,'cloth-snap'],[1.9,'kite'],[2.8,'laugh'],[4.1,'wind-gust'],[4.4,'rope-creak'],[5.2,'strain'],[6.1,'rope-creak'],[6.8,'strain'],[7.4,'line-twang'],[7.7,'bonk'],[8.2,'kite'],
  [9.6,'hey'],[12.5,'reel-line'],[13.6,'reel-line'],[14.7,'huh'],[16.2,'sigh']],
 [{p:'spool',hold:[0,99,.83]},
  {p:'kite',id:'kite',k:[[0,60,-5,.95,-.6],[1.4,60,-5,.95,-.6],[1.9,76,-60,.95,.1],[3,120,-140,.95,-.2,12],[4,126,-146,.95,.05],[4.6,160,-160,.95,.5],[5.2,164,-160,.95,.5],[5.8,136,-142,.95,.1],
   [6.1,136,-142,.95,.1],[6.6,170,-164,.95,.5],[6.8,170,-164,.95,.5],[7.4,152,-152,.95,.2],[8.1,214,-196,.95,1.6,10],[9,280,-180,.95,2.6],[12.6,560,-265,.62,5.2]],until:12.6},
  {line:['hand','kite',0,1.4,4,'#7a684c']},{line:['hand','kite',1.4,4.2,10,'#7a684c']},{line:['hand','kite',4.2,7.4,1,'#7a684c']},
  // It breaks. One end falls on the sand, and the other goes off with the kite.
  {line:['hand',[[7.4,84,-104],[7.9,74,-34],[8.2,78,-1],[12.5,78,-1],[13,50,-1],[13.6,50,-1],[14.1,20,-2],[14.5,20,-8],[14.9,15,-32],[16.2,15,-32],[16.5,1,-20]],7.4,17.1,7,'#7a684c']},
  {line:['kite',[[7.4,84,-104],[8.1,166,-150],[9,232,-132],[12.6,524,-226]],7.4,12.6,8,'#7a684c']},
  {p:'dust',k:[[7.7,-12,-3,.45,0],[7.9,-12,-6,1.2,0],[8.2,-12,-4,1.3,0]],fade:[7.9,8.2],until:8.2},
  {p:'bang',over:true,k:[[7.42,0,-11,.5,0],[7.57,0,-17,1.15,0],[8.3,0,-17,1.05,0]],until:8.3}],
 {body:[[0,0,0],[4.2,0,0],[4.8,12,0],[5.2,12,0],[5.7,3,0],[6.1,3,0],[6.6,16,0],[6.8,16,0],[7.35,6,0],[7.7,-12,0],[9,-12,0],[12.5,-12,0]],palm:{prop:'spool',scale:.83,angle:0},pack:17.2});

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
    landing=Boolean(from.flew) && Math.hypot(from.dx,from.dy)*left>1.2;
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
let storyBack=false, storyFar=false;
// A ship is always out there, beyond the raft, the palm and the hut.
const outThere=new Set(['ship']);
// A line from his hand that would run over his face goes up behind him.
function overHisFace({headAt},a,b) {
  if(!headAt) return false;
  const px=headAt.x, py=headAt.y+11, dx=b.x-a.x, dy=b.y-a.y;
  const along=Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy || 1)));
  return Math.hypot(a.x+dx*along-px,a.y+dy*along-py)<17;
}
// What is far out at sea is painted with the sea, before anything that belongs to the island.
function storyFarAway(ctx,scene,x,y) {
  if(scene.pastime || !scene.catalog && scene.leftover || !keyframedBeats.get(scene.kind)?.some(({p})=>outThere.has(p))) return;
  storyFar=true;
  storyEvent(ctx,scene,x,y,1,false);
  storyFar=false;
}
function storyBehind(ctx,scene,...rest) {
  if(scene.pastime) {if(scene.lineBehind) scene.pastime.drawLine(scene.rodTip);return;}
  if(!scene.lineBehind && !keyframedBeats.get(scene.kind)?.some(({back,line})=>back || line?.includes('hand'))) return;
  storyBack=true;
  storyEvent(ctx,scene,...rest,false);
  storyBack=false;
}

// The last thing that happens in a beat, apart from what is only taken away.
const beatClock=kind=>keyframedBeats.get(kind).reduce((last,{k})=>Math.max(last,k?.at(-1)[0] ?? 0),0);

// A rope he can haul on, the same one as in the long scenes. In a pulling picture it goes through both fists.
function haulingRope(ctx,scene,from,to,sag,inHand) {
  const lines=[], short=(a,b,by)=>{const long=Math.hypot(b.x-a.x,b.y-a.y) || 1;return [a.x+(b.x-a.x)*by/long,a.y+(b.y-a.y)*by/long];};
  const end=inHand ? short(to,from,4) : [to.x,to.y];
  lines.push([[from.x,from.y],[(from.x+end[0])/2,(from.y+end[1])/2+sag],end]);
  const other=inHand && !scene.walking && scene.pose && pullRope.other[Object.keys(pullRope.other).find(name=>storyPoses[name]===scene.pose)];
  if(other) {
    const face=scene.flip ?? scene.face, back={x:to.x+(other[0]-scene.grip[0]*scene.face)*face,y:to.y+other[1]-scene.grip[1]};
    const tail={x:back.x-3*face,y:back.y+17};
    lines.push([short(to,back,4.4),short(back,to,4.6)],[short(back,tail,4.6),[back.x-6*face,back.y+10],[tail.x,tail.y]]);
  } else if(inHand && !scene.walking) lines.push([[to.x,to.y+2],[to.x-1.5,to.y+4],[to.x-1,to.y+7]]);
  drawRope(ctx,lines);
}

function playKeyframedBeat(kind,{ctx,t,x,y,hand,opacity,glowing,water,scene}) {
  const sprites=settledSprites(kind);
  // The first time it plays, when every painting is there to be measured.
  if(sprites.poses) {pickUps(sprites,sprites.poses);putDowns(sprites,sprites.poses);sprites.poses=null;}
  const face=scene.flip ?? scene.face;
  const active=sprite=>{
    const at=placed(sprite), lead=sprite.lead;
    if(!at || !lead || scene.leftover || !sprite.k && (lead.toHand || lead.stays || lead.pickUps?.some(({last})=>last))) return at;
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
      if(!mark) return null;
      const [offX,offY,size,turn]=mark, top=scene.lying ? {x:scene.headAt.x-(scene.head[0]+42)*face,y:y+scene.dy-24} : scene.headAt, high=top.y+offY-tall;
      return [top.x+offX*face,high,size,turn,high-y];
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
      if(was && sprite.within) {at[0]=shell[0]+sprite.within[0];at[1]=shell[1]+sprite.within[1];at[4]=at[1]-y;}
      else if(was) {at[0]+=shell[0]-x-was[0];at[1]+=shell[1]-y-was[1];}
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
    // What is up in the leaves goes with them.
    if(kind==='holiday_lantern' && at[4]<-90 && typeof palmSway==='function') {
      const [dx,dy]=palmSway(at[0],at[1]), high=ease((-90-at[4])/60);
      at[0]+=dx*high;at[1]+=dy*high;
    }
    return handleCatalogPropIfNeeded(sprite,at);
  };
  const handleCatalogPropIfNeeded=(sprite,at)=>scene.extra?.pose ? handleCatalogProp(scene,sprite,at) : at;
  const locate=name=>{
    if(name==='hand') return hand;
    if(name==='tip' && scene.rodTip) return scene.rodTip;
    // The loose end of a line goes its own way: [[time,x,y],...].
    if(Array.isArray(name[0])) {
      const at=name.findLastIndex(([since])=>since<=t), [since,fromX,fromY]=name[Math.max(0,at)], next=name[at+1], part=at>=0 && next ? (t-since)/(next[0]-since) : 0;
      return {x:x+fromX+(next && at>=0 ? (next[1]-fromX)*part : 0),y:y+fromY+(next && at>=0 ? (next[2]-fromY)*part : 0)};
    }
    if(typeof name!=='string') return {x:x+name[0],y:y+name[1]};
    const [id,spot]=name.split(':');
    for(const sprite of sprites) {
      const found=sprite.id===id && active(sprite);
      if(!found) continue;
      if(spot && sprite.p==='rod' && scene.rodTip) return scene.rodTip;
      const [tx,ty]=spot && tiePoints[sprite.p] || [0,0], [atX,atY,scale,lean,high]=found, dx=tx*scale, dy=ty*Math.abs(scale);
      // What the tide takes with it when the scene is over has its line with it.
      const out=sprite.g==='ground' && high>=-14 && opacity<1 && !scene.catalog ? 1-opacity : 0;
      const px=atX+out*out*46, py=atY+out*66, angle=lean+Math.sin(t*5)*out*.3;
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
    // From when to when, or several such spans for what goes round him.
    return (Array.isArray(back[0]) ? back : [back]).some(([from,to])=>when>=from && when<to);
  };
  for(const sprite of sprites) {
    if((outThere.has(sprite.p) && !sprite.lum)!==storyFar) continue;
    if(Boolean(sprite.lum)!==glowing || !glowing && isBack(sprite)!==storyBack) continue;
    // The tide that takes a thing away puts out the light in it.
    if(sprite.within && opacity<1 && (scene.catalog || t>=beatClock(scene.kind))) continue;
    if(sprite.line) {
      const [from,to,start,end,sag=0,color='#e3e8c7']=sprite.line;
      const tiedUp=[from,to].every(at=>typeof at==='string' && !/^(hand|head)/.test(at));
      const a=t>=start && t<end && (!scene.leftover || tiedUp) && locate(from), b=a && locate(to);
      if(!b) continue;
      ctx.save(); ctx.globalAlpha*=opacity;
      if(sprite.rope) {
        haulingRope(ctx,scene,a,b,sag,to==='hand');
        ctx.restore();
        continue;
      }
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
    const eaten=sprite.carved ? pumpkinFace.length-sprite.carved.findLast(([at])=>at<=sampleTime)[1] : sprite.eaten?.findLast(([at])=>at<=sampleTime)?.[1];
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
    if(overSand) {
      level=y-1;
      // What stands on something farther up the beach has its shadow there, and not in front of it.
      const under=sprite.on && keyframedBeats.get(kind).find(({p,k,g})=>k && g==='ground' && p===sprite.on);
      if(under) {const [ux,uy,size,turn]=sampleBeatKeys(under.k,t,under.flow);if(uy>-20 && Math.abs(x+ux-px)<40) level=Math.min(level,y+uy+propFoot(under.p,size,turn)-1);}
    }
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
    const paintIt=()=>figure==='ship' ? drawShip(ctx,px,py,scale,angle,show,sampleTime,.5) : drawProp(ctx,figure,px,py,scale,angle,show,sprite.still ? 0 : sampleTime*11,eaten,sprite.right);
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
