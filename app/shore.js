'use strict';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const caption = document.querySelector('output');
const background = new Image();
background.src = 'assets/island-no-palm.png';
const lowRocks = new Image();
lowRocks.src = 'assets/island-low-rocks.png';
const raftArt = new Image();
raftArt.src = 'assets/raft.png';
const cleanSand = new Image();
cleanSand.src = 'assets/island-clean-sand.png';
const cleanSky = new Image();
cleanSky.src = 'assets/sky-no-palm.png';
const palmArt = new Image();
palmArt.src = 'assets/palm.png';
const driftingClouds = new Image();
driftingClouds.src = 'assets/drifting-clouds.png';
let holiday, drawSea, livePalm;
// Set in the settings, for a slow computer: the palm stands still, the night keeps its colors and only its brighter stars, and
// the picture is painted at 1440 across at most. The browser enlarges it.
let reducedGraphics=false, shadowsShown=true;
const params = new URLSearchParams(location.search);
const inspect = params.has('inspect') ? Number(params.get('inspect')) : null;
const sceneAudit = inspect!==null && params.has('audit');
const soakTrace = params.has('soak') ? {
  frames:0, previous:null, over50ms:0, maxFrameMs:0, events:[], states:{calm:0,cloudy:0,rain:0},
} : null;
if(soakTrace) window.driftwoodSoak=soakTrace;
let auditEpisode;
const width = 960;
const height = 540;
const ground = 390;
const releaseTime = 2.25;
let origin, pick, current, elapsed, x, direction = 1;
let stageScale, offsetX, offsetY, physicalWidth, physicalHeight;
let duration = 22;
let paceDuration = 19.8;
let sceneGap = 4;
let nextStart = 0;
let pickupLeg = false;
let returnLeg = false;
let legStartedAt = 0;
let carryRoute;
let carryingProp = false;
let actStartedAt = null;
let stageMove = null;
let turnFront;
const palmStash={x:196,y:333};
// The scenes since 0.9.20 tip long things as they go in, a little lower down. Still behind the bush: from any lower
// he would cut across in front of it (locomotion.js, bushEdge).
const lowerStash={x:195,y:339,route:2};
const stashPause=.65;
const palmRoutes = new Map([
  ['Something on the line',{prop:'rod',packAt:11.4,scale:1.06,angle:.48}],
  ['The boot of the sea',{prop:'rod',packAt:11.4,scale:1.06,angle:.48}],
  ['Crab on the line',{prop:'rod',packAt:11.4,scale:1.06,angle:.48}],
  ['Shade break',{prop:'straw-hat',packAt:10.7,scale:1.02,angle:.08,wear:true}],
  ['Beach library',{prop:'book',packAt:10.0,scale:.90,angle:0}],
  ['Supper for one',{prop:'pan',packAt:10.2,scale:.89,angle:.14}],
  ['Antenna adjustment',{prop:'radio',packAt:10.35,scale:.92,angle:0}],
  ['Driftwood prize',{prop:'plank',packAt:9.2,scale:.94,angle:-.30,gather:true}],
  ['The crooked mast',{prop:'plank',packAt:34,scale:.92,angle:-.22}],
  ['Sandcastle inspector',{prop:'bucket',packAt:17.2,scale:.92,angle:0}],
  ['The evening broadcast',{prop:'radio',packAt:10.1,scale:.87,angle:0}],
  ['Crab marching band',{prop:'baton',packAt:9.4,scale:.94,angle:.30}],
  ['Lost kite',{prop:'spool',packAt:17.2,scale:.83,angle:0}],
]);
let pastime=null, saveWorld, keptWorld, keptAt=0;
// What is still lying on the beach, the scene to pick up again, and whether he has had his rest.
let leftovers=[], resuming=null, rested=true, sceneSeed=0, sceneFrom=null, sceneBefore=null, sceneStart=null;
const eventNamed=title=>episodes.find(event=>event[0]===title);

// Scripts get their own dice, so a scene can be played again exactly up to where it stopped.
function diceFrom(seed) {
  return sceneCheckpoint.sceneRandom(seed).random;
}

// What the director asks before it chooses a scene.
let choosingAt=0;
function mayPlay(title,darkness) {
  // The short scenes in which he sleeps on the open sand wait for dry weather.
  if(!pastimes.has(title) && eventNamed(title)?.[2]==='nap' && [0,15,30].some(ahead=>weatherAt(choosingAt+weatherStart+ahead).rain>wet)) return false;
  if(rainsOnTheFire(title,choosingAt+weatherStart)) return false;
  return !lightInTheWay(islandWorld,title) && (pastimes.get(title)?.when?.(islandWorld,darkness) ?? true);
}

// After every story he has some time to himself. The director knows how long ago everything was.
function nextScene(darkness) {
  if(!rested) {rested=true;return eventNamed('A quiet while');}
  const next=pick(darkness);
  // Often enough nothing happens at all, and he finds something else to do.
  rested=next[0]==='A quiet while';
  return next;
}
let locomotion, makeLocomotion, fishingPose, actingBooks, soundscape;
let lastStep=-1, lastStrike=-1, playedEffect=false, lastFlock;
let lastStorySound=-1, preparedFor;
// The sounds that the scene now on will ask for, as far as they can be read from it. The soundscape knows which are cues.
function sceneCues() {
  const long=pastimes.get(current[0]), kind=stories.get(current[0])?.[0];
  if(long) return [...String(long.play).matchAll(/'([a-z-]+)'/g)].map(match=>match[1]);
  return [...kind ? catalogCueTrack(kind).map(([,cue])=>cue) : [],...current.filter(part=>typeof part==='string').map(part=>payoffSounds[part] ?? part)];
}
let lastBreaker=-1;
let previousWeatherTime;
let weatherPhases;
let catalogStaging;
const payoffSounds = {castle:'boot', plank:'hammer', sail:'cloth', pumpkin:'coconut', turtle:'bottle', radio:'notes'};
const local=new Date();
const skyStart=skyStartAt(local.getTime());
const startHour=Number(params.get('hour') ?? skyStart.hour);
const weatherStart=Number(params.get('weather') ?? local.getTime()/1000);
const lunarStart=Number(params.get('lunar') ?? skyStart.lunarDay);
// Thirty pictures a second. Everything on the island moves slowly and by the clock, so it looks the same as
// at sixty, and a laptop does half the work. ?fps=60 draws every refresh as before.
const pictureGap=1000/Math.max(1,Math.min(240,Number(params.get('fps') ?? 30)));
let lastPicture=-Infinity;

function resize() {
  const pixelRatio = Math.min(devicePixelRatio, 2, reducedGraphics ? 1440/innerWidth : 2);
  physicalWidth = canvas.width = Math.round(innerWidth * pixelRatio);
  physicalHeight = canvas.height = Math.round(innerHeight * pixelRatio);
  stageScale = Math.min(physicalWidth / width, physicalHeight / height);
  offsetX = (physicalWidth - width * stageScale) / 2;
  offsetY = (physicalHeight - height * stageScale) / 2;
}
resize();
addEventListener('resize', resize);

// ?date=2026-12-25 previews a holiday.
const today=()=>params.has('date') ? new Date(params.get('date')+'T12:00') : new Date();

// The far storm that is on or still to come tonight (far-storm.js). It goes by the real clock, so a preview with an hour, a moon
// or a weather of its own has none. ?storm=200 shows one that began 200 seconds ago.
const stormPreview=params.has('storm') ? weatherStart-Number(params.get('storm')) : null;
const plainClock=!['hour','lunar','weather'].some(name=>params.has(name));
function stormTonight(skyTime) {return stormPreview ?? (plainClock ? farStormFor(skyTime,islandWorld.storm) : null);}
let thunderHeard=null;

function begin(time) {
  dozing=null;
  choosingAt=time;
  holiday=holidayAt(today());
  if(current && !pastime && catalogStaging) leftovers=catalogLeftovers(stories.get(current[0])[0],catalogStaging,current[1],ground);
  const again=resuming, him=locomotion.controller;
  resuming=null;
  current = again ? eventNamed(again.title) : inspect === null ? nextScene(islandClock(time,startHour,lunarStart).darkness) :
    episodes[auditEpisode ?? inspect] ?? episodes[0];
  // The short scenes in which something happens while he sleeps are beside his light after dark.
  if(current[2]==='nap' && !pastimes.has(current[0])) {
    const {darkness}=islandClock(time,startHour,lunarStart);
    current=[current[0],bedside({world:islandWorld,darkness},current[1]),...current.slice(2)];
  }
  sceneSeed=again?.seed ?? Math.floor(Math.random()*2**32);
  if(again) {
    [him.x,him.y,him.facing]=again.from;
    rested=again.title==='A quiet while';
  }
  sceneFrom=[him.x,him.y,him.facing || 1];
  const {scene:_,left:__,...plain}=islandWorld;
  sceneBefore=JSON.parse(JSON.stringify(plain));
  sceneStart=null;
  const staging = beatOptions.get(stories.get(current[0])?.[0]);
  islandWorld.round=(islandWorld.round ?? 0)+1;
  if(pastimes.has(current[0])) {
    const rig=locomotion=makeLocomotion();
    [rig.controller.x,rig.controller.y,rig.controller.facing]=sceneFrom;
    sceneStart=again?.start ?? sceneCheckpoint.captureStart({
      title:current[0],seed:sceneSeed,pace:{24:1,19.8:.765,20:.6}[paceDuration] ?? .35,
      darkness:islandClock(time,startHour,lunarStart).darkness,skyHour:islandClock(time,startHour,lunarStart).hour,
      // The rain and the moon at the start decide what he lights tonight, the same way when picked up again.
      rain:weatherAt(time+weatherStart).rain,skyTime:time+weatherStart,storm:stormTonight(time+weatherStart) ?? undefined,moon:(1-Math.cos(islandClock(time,startHour,lunarStart).lunarAngle))/2,
      palmRoute:2,
      startedAt:Date.now(),
      from:sceneFrom,before:sceneBefore,startingLeftovers:leftovers,
    });
    rig.controller.facing=rig.controller.facing || 1;
    const {pace,darkness,startedAt,startingLeftovers}=sceneStart;
    const scenePalm=sceneStart.palmRoute===2 ? lowerStash : palmStash;
    pastime=createPastime(current[0],{rig,world:islandWorld,pace,mark:current[1],palm:scenePalm,
      darkness,skyHour:sceneStart.skyHour,evenings:Number.isFinite(sceneStart.skyHour),rain:sceneStart.rain,skyTime:sceneStart.skyTime,storm:sceneStart.storm,moon:sceneStart.moon,
      startedAt,wear:wearOutfit,random:diceFrom(sceneStart.seed),leftovers:startingLeftovers.slice()});
    leftovers=[];
    pastime.face=rig.controller.facing;
    rig.controller.facing=1;
    pastime.advance(again?.elapsed ?? 0);
    if(again) pastime.cues.length=0;
    carryRoute=undefined;
    pickupLeg=returnLeg=carryingProp=false;
    catalogStaging=stageMove=null;
    legStartedAt=0;
    duration=Infinity;
    actStartedAt=0;
    nextStart=time-(again?.elapsed ?? 0);
    lastStep=-1;
    caption.textContent=current[0];
    if(soakTrace) soakTrace.events.push({title:current[0],time});
    return;
  }
  pastime=null;
  carryRoute = staging?.palm ? {packAt:staging.pack ?? Infinity,...staging.palm} : palmRoutes.get(current[0]);
  const expansion = catalogPolish.get(stories.get(current[0])?.[0]);
  pickupLeg = Boolean(carryRoute && !carryRoute.gather);
  catalogStaging=null;
  if(expansion) {
    const kind=stories.get(current[0])[0], end=beatEnd(current[0]);
    const oldPack=carryRoute && Number.isFinite(carryRoute.packAt) ? carryRoute.packAt : end;
    const prop=catalogEndCarry(kind,Math.min(oldPack,end),carryRoute);
    const groundProps=(keyframedBeats.get(kind) ?? []).filter(sprite=>sprite.p===prop &&
      sprite.k && (sprite.until ?? Infinity)>end && sprite.k.at(-1)[2]>=-26);
    const held=(keyframedBeats.get(kind) ?? []).some(sprite=>sprite.p===prop &&
      (sprite.hold ?? sprite.wear)?.[0]<=end && (sprite.hold ?? sprite.wear)?.[1]>end);
    // Anything still in hand or on his head as the story closes stays there until he packs up, and the hat goes home with him.
    const closing=Math.min(end-1.2,staging?.pack ?? end);
    const worn=(keyframedBeats.get(kind) ?? []).find(sprite=>sprite.p!==prop &&
      sprite.wear?.[0]<=end && sprite.wear?.[1]>=closing);
    const keeps=(keyframedBeats.get(kind) ?? []).filter((sprite,index,all)=>{
      const span=sprite.hold ?? sprite.wear;
      return span && !sceneEffects.has(sprite.p) && span[0]<=end && span[1]>=closing &&
        !all.some(other=>other!==sprite && other.p===sprite.p && (other.hold ?? other.wear ?? other.k?.[0])?.[0]>=span[1]-.01);
    });
    const returnWear=keeps.find(sprite=>sprite.p===prop && sprite.wear);
    const alongside=keeps.filter(sprite=>sprite.hold && sprite.p!==prop);
    const pickup=held ? null : groundProps.findLast(sprite=>Math.abs(sprite.k.at(-1)[1])<=55);
    const collect=prop && (pickup || held || Number.isFinite(carryRoute?.packAt) && !groundProps.length);
    catalogStaging={end,keeps,added:expansion.added,pickup:collect ? pickup : null,turn:carryRoute?.angle ?? 0,returnProp:collect ? prop : null};
    if(collect || carryRoute) carryRoute={...carryRoute,basePackAt:end,worn,returnWear,alongside,
      returnProp:collect ? prop : null,packAt:collect ? Math.max(end,oldPack)+expansion.added+1.3 : Infinity};
  } else if(staging?.takes) {
    // What the story gave him goes home with him: takes:{prop,scale,angle} with pack:t.
    carryRoute={...carryRoute,...(carryRoute ? {} : staging.takes),angle:staging.takes.angle ?? 0,returnProp:staging.takes.prop,basePackAt:staging.pack,packAt:staging.pack};
  }
  returnLeg = false;
  carryingProp = false;
  legStartedAt = 0;
  // Scenes end when their own action does. This only caps one that never arrives.
  duration = stories.has(current[0]) ? (staging?.safetyLimit ?? 90)+(expansion?.added ?? 0) : paceDuration;
  actStartedAt = null;
  stageMove = null;
  if(pickupLeg) locomotion.begin(palmStash.x,palmStash.y,1,1,standingOn(islandWorld));
  else locomotion.begin(current[1],ground,1,1,standingOn(islandWorld));
  nextStart = time-(again?.elapsed ?? 0);
  lastStep=-1;
  lastStrike=-1;
  playedEffect=false;
  lastStorySound=-1;
  caption.textContent = current[0];
  if(soakTrace) soakTrace.events.push({title:current[0],time});
}

// Normally the stage. The night sky borrows it to find out what stands in front of the stars.
let brush = ctx;

function stroke(points, color, weight = 1) {
  brush.beginPath();
  points.forEach(([x,y], i) => i ? brush.lineTo(x,y) : brush.moveTo(x,y));
  brush.strokeStyle = color;
  brush.lineWidth = weight;
  brush.stroke();
}

function glow(x, y, radius, color) {
  const gradient = brush.createRadialGradient(x,y,0,x,y,radius);
  gradient.addColorStop(0,color);
  gradient.addColorStop(1,'transparent');
  brush.fillStyle = gradient;
  brush.fillRect(x-radius,y-radius,radius*2,radius*2);
}

function drawBackdropRegion(context, image, x, y, w, h, outputX=x, outputY=y) {
  const sx=image.naturalWidth/width, sy=image.naturalHeight/height;
  context.drawImage(image,x*sx,y*sy,w*sx,h*sy,outputX,outputY,w,h);
}

// The palm is its own layer, so it can be larger than the one in the painting. It grows from
// its foot, and anything that hangs on it has to be placed with palmPoint, or with palmNow (lighting.js) if it goes with the wind.
const palmBox=[96,108,280,256], palmFoot=[196,342], palmGrowth=1.32;
const palmPoint=(px,py)=>[palmFoot[0]+(px-palmFoot[0])*palmGrowth,palmFoot[1]+(py-palmFoot[1])*palmGrowth];

// The top of his hair while he walks. The walk has measured heads; the picture from the front, in which he turns round,
// has none, and a guess from his hips would let a hat float above it.
function walkingHead(rig) {
  const frame=rig.getCurrentFrame();
  if(frame.sheetId==='front' || !frame.anchors.head) return {x:rig.x+storyHeads.ready[0]*rig.facing,y:rig.y+storyHeads.ready[1]};
  const {x,y}=rig.getSocketWorldPosition('head');
  return {x,y:y-10};
}

// What he holds on his way. The walk has a measured hand in every picture. Before the first step, after the last one and
// while he turns he is another painting, and that has his hand somewhere else.
function handOnTheWay(rig) {
  const {sheetId}=rig.getCurrentFrame(), at=sheetId==='walk' && rig.getSocketWorldPosition('handR');
  return at ? {pose:['walk',''],x:at.x,y:at.y} : {pose:[sheetId==='front' ? 'front' : 'hands',0],x:rig.x,y:rig.y};
}

// The middle of his face in what is drawn of him now, from his feet and facing right: where the painting has it, moved by
// his step, his breath, the way he sinks into a pose and the tilt of his head as he rests.
function faceNow(story,strolling,acting=0) {
  if(strolling) {
    const rig=locomotion.controller, {sheetId}=rig.getCurrentFrame();
    if(sheetId==='front') return faceAt.front0;
    if(sheetId!=='walk') return faceAt.hands0;
    const {x:px,y:py}=rig.getSocketWorldPosition('head');
    return [(px-rig.x)*rig.facing+walkingFace[0],py-rig.y+walkingFace[1],0];
  }
  const [book,frame]=story.pose, resting=!story.turning && story.rodFrame===undefined && book==='ground' && restingLooks[frame];
  const [px,py,turn,back]=resting ? restingFace(frame) : faceAt[story.turning ? 'front0' : story.rodFrame!==undefined ? 'fishing'+story.rodFrame : book+frame] ?? faceAt.hands0;
  const [wide,tall]=stature(story,acting);
  return [px*wide+story.lean*story.face,py*tall,turn,back];
}
// From the spot on his head that the walk brings with it to the middle of his face.
const walkingFace=[.85,3.9];

function paintPalm(ctx) {
  const [left,top]=palmPoint(palmBox[0],palmBox[1]);
  ctx.drawImage(palmArt,left,top,palmBox[2]*palmGrowth,palmBox[3]*palmGrowth);
}
// As the wind has it now. Without a card that can bend it, it stands still and is the painting.
const palmMoves=()=>Boolean(livePalm?.works) && !reducedGraphics;
function drawPalm(ctx) {
  if(palmMoves()) livePalm.draw(ctx,stageScale);
  else paintPalm(ctx);
}

// Everything that stands between the viewer and the stash.
function drawPalmInFront() {
  if(palmMoves()) {drawPalm(ctx);drawHolidayTrim(ctx,holiday?.tag);return;}
  drawStill(ctx,'palm '+holiday?.tag,pen=>{
    paintPalm(pen);
    drawHolidayTrim(pen,holiday?.tag);
  },[30,10,450,400]);
}

// What belongs to the island itself and not to a scene. The rocks and bushes are part of the painting, so only their
// outlines are used. All of it takes light and throws shadows like anything else.
function castScenery(ctx) {
  const painted={contact:false};
  castShadow(ctx,'palm',pen=>{pen.translate(-palmFoot[0],-palmFoot[1]);paintPalm(pen);},...palmFoot,{...painted,cast:false,live:palmMoves() ? livePalm : null,box:[400,370,140,340]});
  // The painting is one picture, so what stands there is cut out of it by its colors. An outline drawn round it by hand
  // would light the water and the sky between the leaves as well.
  const cutOut=(from=0,to=960,low=540)=>pen=>{
    pen.beginPath();pen.rect(from,0,to-from,low);pen.clip();
    pen.drawImage(standingInPainting(),0,0,960,540);
  };
  const put=(key,x,y,draw,more)=>castShadow(ctx,key,pen=>{pen.translate(-x,-y);draw(pen);},x,y,{...painted,level:y,...more});
  put('bushes',180,358,cutOut(80,280),{cast:false});
  // The bushes on the right stand 14 px farther up the beach than those on the left, so each part has its own ground.
  // With one ground for all, their shadows fall on the sand in front of them and touch nothing.
  for(const [key,from,to,y] of [['bushes left',80,175,356],['bushes middle',175,235,350],['bushes right',235,280,344]])
    put(key,(from+to)/2,y,cutOut(from,to,y),{edges:false});
  // The rocks come 13 px down the beach from their left end to their right one.
  put('shore rocks',712,358,cutOut(660,760),{cast:false});
  for(const [key,from,to,y] of [['rocks left',665,690,350],['rocks middle',690,715,354],['rocks right',715,760,358]])
    put(key,(from+to)/2,y,cutOut(from,to,y),{edges:false});
  castShadow(ctx,'raft',pen=>{pen.translate(-822,-360);drawRaft(pen,'still');},822+raftPose.x,360,{...painted,level:366});
}

// The painting, its clean sky and the patch of sand under the old palm never change.
function drawPainting(ctx) {
  drawStill(ctx,'painting',paintPainting,[0,0,width,height]);
}
function paintPainting(pen) {
  pen.drawImage(background,0,0,width,height);
  drawBackdropRegion(pen,cleanSky,0,0,width,253);
  drawBackdropRegion(pen,cleanSand,211,330,195,39);
  // Only the outcrop is borrowed from the revised painting. Feather its sandy edges.
  pen.save();
  for(let i=0;i<6;i++) {
    pen.globalAlpha=(i+1)/6;
    drawBackdropRegion(pen,lowRocks,645+i,322+i,125-i*2,1);
    drawBackdropRegion(pen,lowRocks,645+i,364-i,125-i*2,1);
    drawBackdropRegion(pen,lowRocks,645+i,323+i,1,41-i*2);
    drawBackdropRegion(pen,lowRocks,769-i,323+i,1,41-i*2);
  }
  pen.globalAlpha=1;
  drawBackdropRegion(pen,lowRocks,651,328,113,31);
  pen.restore();
}

// The bushes and rocks of the painting without the sea, the sand and the foam around them.
let standing=null;
function standingInPainting() {
  if(standing) return standing;
  standing=document.createElement('canvas');
  standing.width=1920;standing.height=1080;
  const pen=standing.getContext('2d');
  pen.setTransform(2,0,0,2,0,0);
  pen.beginPath();for(const shape of seaSolids) polygon(pen,shape);pen.clip();
  paintPainting(pen);
  const left=160, top=580, w=1400, h=160, picture=pen.getImageData(left,top,w,h), {data}=picture;
  // Water is much more blue than red, foam is light in every color and sand is light and yellow. Leaves are green and rock is
  // gray. The light side of a rock looks like foam, so all but plain water has to reach the edge of the cut.
  // The shore rocks on the right are pale up to their edge and their outline is a close one, so there only water goes.
  const clear=new Float32Array(w*h), open=[], seen=new Uint8Array(w*h);
  for(let n=0,i=0;n<clear.length;n++,i+=4) {
    const r=data[i], g=data[i+1], b=data[i+2];
    clear[n]=Math.max(0,Math.min(1,data[i+3]<128 ? 1 :
      Math.max((b-r-(g>b ? 34 : 52))/34,(Math.min(r,g,b)-196)/22,Math.min((r-206)/20,(r-b-52)/20,(r-g*.98)/8))));
    if(data[i+3]<128 || clear[n]>.6 && b-r>90) {seen[n]=1;open.push(n);}
  }
  while(open.length) {
    const n=open.pop(), x=n%w;
    if(x>800) continue;
    for(const next of [x && n-1,x<w-1 && n+1,n-w,n+w]) if(next>0 && next<seen.length && !seen[next] && clear[next]>.6) {seen[next]=1;open.push(next);}
  }
  for(let n=0;n<seen.length;n++) if(seen[n]) data[n*4+3]*=1-clear[n];
  pen.putImageData(picture,left,top);
  return standing;
}

// The sun, the clouds and the hue of the hour are several passes over the whole sky, and all of it moves slowly.
// So the sky is kept, and painted again only when a cloud, the sun or the moon has moved by a third of a pixel
// of the screen or the light has changed by too little to see.
let skySheet=null, skyKey='';
function drawSky(ctx,light,weather,phases,clock) {
  const paint=pen=>{
    drawSun(pen,light,clock);
    drawClouds(pen,driftingClouds,weather,phases,clock);
    drawSkyHue(pen,light,clock);
    drawOvercast(pen,weather);
  };
  const m=ctx.getTransform?.();
  if(!m || m.b || m.c || typeof document==='undefined' || !document.createElement) {paint(ctx);return;}
  const w=ctx.canvas.width, h=Math.max(1,Math.min(ctx.canvas.height,Math.ceil(m.f+m.d*256))), step=n=>Math.round(n*3*m.a);
  const key=[w,h,m.a,m.d,m.e,m.f,step(phases.cloud*fastestCloud),step(weather.leg*frontBank.pace)*(weather.front>.8),
    Math.round(clock.hour*3600*m.a/40),Math.round(clock.lunarAngle*200),Math.round(weather.rain*250),Math.round(weather.passing*250),
    Math.round(weather.front*250)].join('|');
  skySheet??=document.createElement('canvas');
  if(key!==skyKey) {
    if(skySheet.width!==w || skySheet.height!==h) {skySheet.width=w;skySheet.height=h;}
    const pen=skySheet.getContext('2d');
    pen.setTransform(m);
    drawPainting(pen);
    paint(pen);
    skyKey=key;
  }
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(skySheet,0,0);
  ctx.restore();
}

// "far" paints what is out at sea: ships and whales. The raft, the palm and all that stands on the island come after it.
function coast(time,weatherTime,weather,phases,clock,far) {
  const light=lightNow(clock,weather,islandWorld,time);
  livePalm?.shine(light.key);
  drawPainting(ctx);
  drawSky(ctx,light,weather,phases,clock);
  const liveSea=Boolean(drawSea?.(ctx,weather,phases,light));
  if(!liveSea) drawOcean(ctx,background,weatherTime,weather,phases,light);
  far?.(ctx);
  poseRaft(phases,weather,pastime?.raft);
  drawRaftReflection(ctx);
  drawShadows(ctx,light,weather,nightLights(islandWorld,light.night,time,weather));
  castScenery(ctx);
  drawBreakers(ctx,weatherTime,weather,phases,liveSea);
  drawRaft(ctx);
  drawPalmInFront();
  if(clock.darkness<.5 && weather.rain<.08) {
    const {afterSpawn,bearing,speed,count,altitude}=birdFlockAt(weatherTime);
    for(let i=0;i<count;i++) {
      const progress=afterSpawn*speed-i*23;
      if(progress<0 || progress>1000) continue;
      const birdX=bearing===1 ? progress-20 : 980-progress;
      const birdY=altitude+i*7+Math.sin(weatherTime*.85+i)*4;
      const flap=Math.sin(weatherTime*8+i*1.47)*3;
      stroke([[birdX-6,birdY+flap],[birdX,birdY],[birdX+6,birdY+flap]],'#30455caa',1.3);
    }
  }
}

function foamAlong(ctx,left,right,y,t,opacity=1) {
  const count=Math.max(3,Math.round((right-left+5)/3));
  ctx.save();
  for(const [color,lower,size] of [['rgba(150,214,214,.55)',1.5,1.2],['rgba(243,250,244,.9)',0,1]]) {
    ctx.fillStyle=color;
    for(let i=0;i<=count;i++) {
      // Each piece bobs in its own time. Those at the ends are smaller.
      const own=(Math.sin(i*12.9898)*43758.5453%1+1)%1, edge=Math.min(1,.55+Math.min(i,count-i)*.25), swell=.8+.2*Math.sin(t*2.6+own*6.3);
      ctx.globalAlpha=opacity;
      ctx.beginPath();
      ctx.ellipse(left-2.5+(right-left+5)*i/count+(own-.5)*2,y+lower+(own-.6)*2.2,(2+1.6*own)*edge*size*swell,(1.2+1.1*own)*edge*size*swell,0,0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.restore();
}
function waterfallRipples(x,y,t) {
  for (let i=0; i<3; i++) {
    const p = (t*1.3 + i/3)%1;
    brush.beginPath();
    brush.ellipse(x,y,4+p*16,1+p*4,0,0,Math.PI*2);
    brush.strokeStyle = 'rgba(240,255,214,'+(.68*(1-p))+')';
    brush.stroke();
  }
}

function payoff(kind, motion, px, t, envelope, release) {
  const p = ease((t-.2)/4);
  const q = (t + 20) % 4;
  const wave = Math.sin(t*3);
  let y = ground-10, a = 0, s = 1, dx = 39;
  switch (motion) {
    case 'leap': {
      const strike=arcPoint({x:px+98,y:ground+23},{x:px+45,y:ground+21},t/2.15,52);
      dx=strike.x-px; y=strike.y; a=Math.sin(t*6)*.34;
      if(t<2.2) stroke([[px+42,ground-40],[strike.x,strike.y]],'#e0e3c6b0',.7);
      else {dx+=ease((t-2.2)/1.8)*80;y+=6;envelope*=1-ease((t-2.2)/3.8);}
      break;
    }
    case 'land': {
      const strike=arcPoint({x:px+93,y:ground+21},{x:px+31,y:ground-3},t/1.4,63);
      dx=strike.x-px; y=strike.y; a=Math.min(t/1.4,1)*Math.PI*2+.42;
      if(t<1.4) stroke([[px+42,ground-40],[strike.x,strike.y]],'#e0e3c6b0',.7);
      else castProp(ctx,kind,px+dx,y,s,a,{opacity:envelope});
      break;
    }
    case 'perch': dx = 225*(1-p)+28; y -= 12+143*(1-p); s=.65; break;
    case 'fly': case 'loose-kite':
      dx=release.x-px+110*p+wave*10*p; y=release.y-(65+wave*10)*p; a = wave*.27*p;
      if(kind==='kite' && motion==='fly') stroke([[release.x,release.y],[px+dx,y]],'#eee4c2aa',.85);
      break;
    case 'flip': {
      const result=arcPoint(release,{x:px+49,y:ground-4},t/1.15,36);
      dx=result.x-px; y=result.y; a=Math.min(1,t/1.15)*Math.PI;
      break;
    }
    case 'roll': {
      const landed = arcPoint(release,{x:px+28,y:ground-4},t/.45,8);
      const distance = 70*ease((t-.45)/2.6);
      dx=landed.x-px+distance; y=landed.y; a=distance/8; s=.55;
      if(t>.45) castProp(ctx,kind,px+dx,y,s,a,{opacity:envelope});
      break;
    }
    case 'trace': {
      const marks = [[20,4],[31,0],[44,6],[56,1],[64,5]];
      const count = Math.min(marks.length,1+Math.floor(t*4));
      ctx.save();
      ctx.globalAlpha *= envelope;
      stroke(marks.slice(0,count).map(([dx,dy])=>[px+dx,ground+dy]),'#795747',1.5);
      ctx.restore();
      return;
    }
    case 'fall': dx = 7; y -= 130*(1-p)*(1-p); a = p*4; break;
    case 'drop': dx = 43; y -= Math.abs(Math.sin(q*2.5))*42*(1-q/4); break;
    case 'drift': {
      const result=arcPoint(release,{x:px+64,y:ground+23},t/.85,26);
      dx=result.x-px+ease((t-.85)/6)*102; y=result.y+(t>.85?wave*2:0); a=wave*.24;
      break;
    }
    case 'wash': dx += 95*(1-p); y += 34*(1-p); a = wave*.17; break;
    case 'rise': dx += wave*10; y -= 65+q*20; s=.8; envelope *= 1-q/4; break;
    case 'spark':
      for(let i=0;i<7;i++) {
        const age = (t*.7+i*.29)%1;
        glow(px+41+Math.sin(i*15)*18*age, y-9-age*34, 2+age*2,'#ffd87d');
      }
      s = 1+wave*.09;
      break;
    case 'approach':
      dx += 105*(1-p) + 105*ease((t-6)/4);
      y = kind==='fin' ? ground+24+9*(1-p) : ground-5;
      break;
    case 'retreat': dx += 105*ease((t-1)/4); y=ground-4; break;
    case 'build': y += 20*(1-p); s=.45+p*.55; break;
    case 'collapse': y += 12*p; s=1-.7*p; a = .8*p; break;
    case 'parade':
      for(let i=0;i<5;i++) {
        const crabX=px+dx+i*27+60*ease(t/7);
        const crabY=ground-4+i%2*9;
        castProp(ctx,kind,crabX,crabY,.67,0,{opacity:envelope});
        drawProp(ctx,kind,crabX,crabY,.67,0,envelope,t*13+i*.9);
      }
      return;
    case 'pass': case 'reverse':
      dx = (motion==='pass' ? -60+ease(t/9)*1080 : 1020-ease(t/9)*1080)-px;
      y=249; s=motion==='pass'?1:-1; break;
    case 'hover':
      dx=64+210*(1-ease(t/2.8))+270*ease((t-6)/3.3);
      y=239-58*(1-ease(t/2.8))-107*ease((t-6)/3.3)+wave*1.7;
      break;
    case 'beam': dx=release.x-px+40*p; y=release.y-135*p; a=p*5; envelope*=1-ease((t-4)/1); break;
    case 'breach': dx+=110*p; y=324-58*Math.sin(p*Math.PI); a=.44*Math.cos(Math.PI*p); s=1.25; break;
    case 'shoot': dx=-110+270*p; y=77+52*p; s=.64; break;
    case 'ornament': dx=-139; y=236; glow(px+dx,y,27,'#ffd783cc'); break;
    case 'fireworks':
      for(let i=0;i<14;i++) {
        const phase = (t*.35)%1;
        drawProp(ctx,kind,px+100+phase*85*Math.cos(i*.45),135+phase*85*Math.sin(i*.45),.45,0,(1-phase)*envelope);
      }
      return;
  }
  if (kind === 'ufo') {
    const contact=ease((t-1.45)/1.4)*ease((6-t)/1);
    ctx.fillStyle = 'rgba(173,255,181,'+(.22*envelope*contact)+')';
    ctx.beginPath(); ctx.moveTo(px+dx,y); ctx.lineTo(px+23,ground+5);
    ctx.lineTo(px+99,ground+5); ctx.fill();
    glow(px+58,ground+2,31,'rgba(163,255,173,'+(.33*contact)+')');
  }
  if (kind==='fin' || kind==='whale' || waterMotions.has(motion) && y>ground+12) {
    waterfallRipples(px+dx,y+7,t);
  }
  if (['crab','castle','fire','pumpkin','plank'].includes(kind) && y>ground-16) {
    castProp(ctx,kind,px+dx,y,s,a,{opacity:envelope});
  }
  const depth = kind==='ship' || kind==='whale' || kind==='fin' ? stageSize(y) : 1;
  if(kind==='ship') drawShip(ctx,px+dx,y,s*depth,a,envelope,t);
  else drawProp(ctx,kind,px+dx,y,s*depth,a,envelope,t*13);
}

// Asleep he has to look asleep and not washed up. He breathes slowly enough to see across
// a room, and a small z leaves him with each breath out.
const breathLength=4.6;
let dozing=null;

// Long scenes say when he is asleep and when each breath starts. In the short ones he is
// asleep whenever he sits with his head down, apart from the time a coconut knocks him out.
function watchSleep(story,now) {
  if(!story || story.kind!==dozing?.kind) dozing=null;
  if(!story) return;
  const asleep=story.pastime ? story.pastime.breathAt!==null :
    story.pose===storyPoses.sleep && !story.turning && story.kind!=='coconut_post';
  if(asleep && (!dozing || dozing.woke!==null)) dozing={kind:story.kind,since:now,woke:null,out:null,puffs:dozing?.puffs ?? []};
  if(!dozing) return;
  if(!asleep) dozing.woke??=now;
  dozing.puffs=dozing.puffs.filter(({born})=>now-born<5);
  // Crabs or a beam may carry him off in his sleep, and his breath goes along.
  const [dx,dy]=dozing.at=[story.dx ?? 0,story.dy ?? 0];
  if(dozing.woke!==null) return;
  const started=story.pastime ? story.pastime.breathAt : dozing.since+Math.floor((now-dozing.since)/breathLength)*breathLength;
  const age=(story.pastime ? story.time : now)-started;
  story.lungs=lungs(age);
  if(age>1.9 && dozing.out!==started) {
    dozing.out=started;
    const [px,py]=story.lying ? [x-40*story.face,locomotion.controller.y-28] : [story.headAt.x+15*story.face,story.headAt.y-8];
    dozing.puffs.push({x:px-dx,y:py-dy,face:story.face,born:now});
  }
}

function drawSleep(ctx,now,darkness) {
  if(!dozing) return;
  const waking=dozing.woke===null ? 1 : 1-ease((now-dozing.woke)/.5);
  for(const {x:px,y:py,face,born} of dozing.puffs) {
    const age=(now-born)/5;
    if(age<0 || age>=1) continue;
    drawProp(ctx,'zzz',px+dozing.at[0]+face*(13*age+2.5*Math.sin(age*6)),py+dozing.at[1]-30*age,.72+.5*age,face*.12*Math.sin(age*5),
      mix(.95,.38,darkness)*ease(age/.18)*(1-ease((age-.55)/.45))*waking);
  }
}

// Settle into each new pose, then breathe, rather than snapping to a still.
// His sleeping body, awake. The head is cut from his sitting picture along the beard and hair, and
// tips about the neck, so he can look up at the sky or down at the sand without changing his seat.
const restingBodyCut=[[-40,6],[-40,-47],[-11.5,-48.4],[-9.4,-46.9],[-6.4,-45.6],[-5.2,-44.2],[-5.1,-38.4],[-1.4,-33.6],[3.4,-33.6],
  [5.6,-36.4],[6.2,-38.8],[7.4,-40.6],[9.6,-39.4],[40,-39.4],[40,6]];
const restingHeadCut=[[-22,-66],[-22,-42.4],[-11.6,-41.9],[-9.4,-42.6],[-8.2,-44.2],[-6.7,-43.7],[-6.5,-41.6],[-5.6,-40.1],[-3.4,-38.3],
  [-1.6,-37.4],[1,-36.6],[4.4,-35.8],[7.6,-38],[16,-42],[16,-66]];
let headTilt=0, tiltedAt=0;
function tiltHead(frame) {
  const [lean]=restingLooks[frame], now=elapsed ?? 0, gap=now-tiltedAt;
  const aim=lean+.025*Math.sin(now*.53)+.018*Math.sin(now*.31+2)+(story=>story ? story.nod ?? 0 : 0)(pastime);
  headTilt=gap<0 || gap>.6 ? aim : headTilt+(aim-headTilt)*Math.min(1,gap*4.5);
  tiltedAt=now;
}
// His face there, which is the one from his sitting picture, moved and tipped as drawResting does it.
function restingFace(frame) {
  tiltHead(frame);
  const [wide,tall]=frameFit('ground',1), [px,py,turn]=faceAt.ground1, [nx,ny]=restingNeck;
  const [x,y]=onHead([nx,ny,headTilt],[px/wide+2-nx,py/tall+1-ny]);
  return [...fitPoint('ground',5,[x,y]),turn+headTilt];
}
function drawResting(target,frame,groundBook) {
  const [,shut]=restingLooks[frame], now=elapsed ?? 0;
  tiltHead(frame);
  // All of this is measured on the paintings themselves.
  target.save();
  fitCanvas(target,'ground',5);
  // His throat and chest, from the picture the head comes from. In the sleeping picture his chin covers them.
  target.save();
  target.beginPath();polygon(target,[[-9,-45],[-7,-39],[-5,-36],[-1.5,-32.6],[3.9,-32.6],[6,-35.8],[6.8,-39.4],[4,-45]]);target.clip();
  target.translate(3,1);
  groundBook(target,1);
  target.restore();
  target.save();
  target.beginPath();polygon(target,restingBodyCut);target.clip();
  groundBook(target,5);
  target.restore();
  target.save();
  target.translate(...restingNeck);
  target.rotate(headTilt);
  target.translate(2-restingNeck[0],1-restingNeck[1]);
  target.beginPath();polygon(target,restingHeadCut);target.clip();
  groundBook(target,1);
  // He blinks every few seconds.
  const blink=(now*.23+Math.sin(now*.11))%1;
  if(shut || blink>0 && blink<.035) {
    const {a:along,b:across}=target.getTransform(), fine=Math.hypot(along,across);
    shutEye(target,fine,[4.2,-47.9],.24,sleepingFarEye);
    shutEye(target,fine,[1,-48.2],.24);
  }
  target.restore();
  target.restore();
}

// Falling asleep and waking change how deep he breathes, not where in the breath he is.
let breath=0, breathedAt=-9;
function stature(story,acting) {
  const now=elapsed ?? 0, gap=now-breathedAt, aim=story.lungs===undefined ? .006*Math.sin(acting*2.5) : .01*story.lungs;
  breath=gap<0 || gap>.6 ? aim : breath+(aim-breath)*Math.min(1,gap*9);
  breathedAt=now;
  const tall=1+breath;
  return [2-tall,tall];
}
function breathe(ctx,story,acting) {
  const [wide,tall]=stature(story,acting);
  ctx.translate(0,story.dy);
  ctx.scale(direction*story.face*wide,tall);
}

// Under a hat there is no hair standing up: whatever he has above the edge of it is left out, apart from his hands. "ctx" is
// at his feet and faces right, as "paint" expects it.
let hatNow=null;
function underHat(ctx,face,hands,paint) {
  const fit=hatNow && hatFits[hatNow.p];
  // From the front a hood goes round all of his hair.
  if(!fit || fit.hair===undefined || fit===hatFits.hood && (hatNow.front || face===faceAt.front0)) {paint(ctx);return;}
  ctx.save();
  ctx.beginPath();ctx.rect(-200,-200,400,400);
  polygon(ctx,hairUnder(fit,face,hatNow.front || face===faceAt.front0));
  ctx.clip('evenodd');
  paint(ctx);
  ctx.restore();
  for(const outline of hands) {
    ctx.save();ctx.beginPath();polygon(ctx,outline);ctx.clip();
    paint(ctx);
    ctx.restore();
  }
}
// His hands as they are painted, where they are in front of his head.
const raisedHands=story=>story?.walking || story?.turning || story?.rodFrame!==undefined || !story ? [] : handsOverHat[story.pose.join('')] ?? [];

function drawRodPose(ctx,story) {
  if(story.lineOut && story.rodFrame<2) {
    // The painted float stays off the rod while the real one is in the water.
    ctx.beginPath();ctx.rect(-29.5,-140,140,160);ctx.clip();
  }
  fishingPose(ctx,story.rodFrame);
}

// Paints his fingers again on top of whatever they are closed around.
function drawFingers(ctx,story,acting,outline) {
  // Lying down he has his hands somewhere else (drawLying).
  if(story.lying) return;
  const rig=locomotion.controller;
  ctx.save();
  if(story.walking) {
    const from=handOnTheWay(rig);
    ctx.translate(from.x,from.y);ctx.scale(direction,1);
    ctx.beginPath();polygon(ctx,outline);ctx.clip();
    ctx.scale(direction,1);ctx.translate(-from.x,-from.y);
    walkOn(ctx);
  } else if(!story.turning) {
    ctx.translate(x+story.lean+story.dx,rig.y);
    breathe(ctx,story,acting);
    ctx.beginPath();polygon(ctx,outline);ctx.clip();
    underHat(ctx,paintedFace(story),raisedHands(story),pen=>actingBooks[story.pose[0]](pen,story.pose[1]));
  }
  ctx.restore();
}
// The painting's own place for his face, before he breathes.
function paintedFace(story) {
  const [book,frame]=story.pose;
  return story.turning ? faceAt.front0 : story.rodFrame!==undefined ? faceAt['fishing'+story.rodFrame] :
    book==='ground' && restingLooks[frame] ? restingFace(frame) : faceAt[book+frame] ?? faceAt.hands0;
}
function walkOn(ctx) {
  const rig=locomotion.controller;
  if(!hatNow) {rig.render(ctx);return;}
  ctx.save();
  ctx.translate(rig.x,rig.y);ctx.scale(rig.facing,1);
  underHat(ctx,faceNow(null,true),[],pen=>{pen.save();pen.scale(rig.facing,1);pen.translate(-rig.x,-rig.y);rig.render(pen);pen.restore();});
  ctx.restore();
}


// Lying back is put together from pictures he already has: the bent legs he sits with, so they
// stay where they are as he leans back, and his upper body from a standing pose, laid down.
// Each outline is cut close to the paint, in the picture's own units.
// The legs are the ones he stretches with, because nothing lies in front of them there.
const restingLegs=[[-15.5,-14],[-14.6,-19],[-12.5,-22.4],[-9.8,-25.1],[-7,-27.1],[-4.4,-27.2],[-1.9,-25.9],[-.2,-23.8],[.9,-21.4],[1.8,-19],[3.4,-17.6],[5.1,-18.9],
  [6.2,-21],[8.6,-24.4],[11.4,-27.3],[14.5,-28.6],[25,-28],[36,-18],[36,3],[-5.2,3],[-5.6,-2.6],[-12.6,-2.9],[-14.4,-5.3],[-15.3,-9]];
// Between his knees the painting has his shirt, so the edge of the cloth there gets its line. His near foot is in front of the sash.
const kneeFold=[[1.1,-20.6],[1.9,-18.9],[3.4,-17.6],[5.1,-18.8],[6,-20.4]];
const nearFoot=[[-5.1,-2.6],[-4.9,-5],[-4.5,-8],[-3.5,-12],[1,-12],[3,-8.3],[6.5,-5.9],[10,-4.7],[10.8,-3],[10.4,-1.4],[7,-.4],[1,-.2],[-3.4,-1]];
const restingBody={
  // Hands on his belly.
  belly:{frame:['hands',0],cut:[[-30,-95],[30,-95],[30,-40],[14,-39.6],[11.3,-37.3],[9,-37.6],[7,-39.4],[6.3,-40.7],[1.3,-40.6],[0,-39.3],[-2,-37.9],[-3.9,-37.5],
    [-2.9,-34],[-2.4,-27.4],[-4.9,-29.6],[-5.2,-27],[-6,-21],[-8,-24.9],[-10.2,-22.2],[-10.3,-28],[-11,-30.4],[-14.1,-28],[-12.3,-34.1],[-13.6,-36.2],[-10.4,-40.4],[-30,-41]]},
  // One hand on his chest, the other on his knee. No arm goes up to his head: under it, a hand still looked like listening.
  chest:{frame:['play',5],cut:[[2,-63],[30,-66.5],[24,-26],[12.5,-26],[13.2,-35],[11.3,-39.5],[9.5,-42],[2,-41.8]],
    over:{frame:['play',0],by:[1.6,.7],cut:[[-30,-95],[30,-95],[30,-71],[10.4,-68],[9.4,-63.4],[3,-63.2],[6.2,-60],[7.4,-55.5],[7,-50],[7,-41.8],[-2.9,-41.5],[-2.1,-36.5],[-1.8,-32],
      [-4,-33.9],[-3.4,-27.9],[-5.2,-29.7],[-5.2,-25.7],[-6.8,-24.3],[-7.4,-22.9],[-8.1,-24.4],[-9.6,-25.6],[-9.2,-29],[-10.4,-32.7],[-12,-32],[-14.4,-30.3],[-12.9,-35.3],[-14.1,-37.1],[-10.6,-41.2],[-30,-41.5]]}},
};
let lyingFlat, lyingFull;

function cutOut(ctx,outline,[book,frame]) {
  ctx.save();
  fitCanvas(ctx,book,frame);
  ctx.beginPath();
  polygon(ctx,outline);
  ctx.clip();
  (actingBooks[book].painted ?? actingBooks[book])(ctx,frame);
  ctx.restore();
}

// On his back, with his eyes shut as soon as he sleeps. He is painted once, then copied in thin slices that
// stand taller over his ribs, so his chest rises and the rest of him stays put.
const lyingEyes={belly:[3.9,-73.8],chest:[2.1,-74.6]};
// The closed eye from the painting in which he sleeps sitting up, over the open eye of another one and no larger. Never a drawn line.
const sleepingEye={at:[4.45,-44.3],turn:.89,size:.8,wide:1.75,high:1.75}, sleepingFarEye={at:[7.3,-42.1],turn:.89,size:.8,wide:.85,high:1.5};
let eyePatch;
function shutEye(ctx,fine,[px,py],tip=0,eye=sleepingEye) {
  const {at,turn,size:grown,wide,high}=eye, size=Math.ceil(9*fine);
  eyePatch??=document.createElement('canvas');
  if(eyePatch.width!==size) eyePatch.width=eyePatch.height=size;
  const pen=eyePatch.getContext('2d');
  pen.setTransform(1,0,0,1,0,0);pen.globalCompositeOperation='source-over';pen.clearRect(0,0,size,size);
  pen.setTransform(fine,0,0,fine,size/2,size/2);
  pen.save();pen.scale(grown,grown);pen.rotate(tip-turn);pen.translate(-at[0],-at[1]);actingBooks.ground(pen,5);pen.restore();
  // It runs out into the skin around it.
  const edge=pen.createRadialGradient(0,0,0,0,0,1);
  edge.addColorStop(.72,'#000');edge.addColorStop(1,'#0000');
  pen.globalCompositeOperation='destination-in';pen.scale(wide,high);pen.fillStyle=edge;pen.fillRect(-9,-9,18,18);
  ctx.drawImage(eyePatch,px-size/fine/2,py-size/fine/2,size/fine,size/fine);
}
function drawLying(ctx,{lying,face,lungs:breathing,riders=[]}) {
  const lungs=breathing ?? 0;
  const {frame,cut,over}=restingBody[lying.pose], left=-62, top=-44, wide=106, high=58;
  const fine=Math.abs(ctx.getTransform().a), w=Math.ceil(wide*fine), h=Math.ceil(high*fine);
  lyingFlat??=document.createElement('canvas');
  lyingFull??=document.createElement('canvas');
  for(const sheet of [lyingFlat,lyingFull]) {
    if(sheet.width!==w || sheet.height!==h) {sheet.width=w;sheet.height=h;}
  }
  const flat=lyingFlat.getContext('2d'), full=lyingFull.getContext('2d');
  flat.setTransform(1,0,0,1,0,0);
  flat.clearRect(0,0,w,h);
  flat.setTransform(fine,0,0,fine,-left*fine,-top*fine);
  cutOut(flat,restingLegs,['moveRest',3]);
  flat.save();
  fitCanvas(flat,'moveRest',3);
  flat.strokeStyle='#2a1a1c';flat.lineWidth=.9;flat.lineCap=flat.lineJoin='round';
  flat.beginPath();flat.moveTo(...kneeFold[0]);
  for(let i=1;i<kneeFold.length-1;i++) {const [ax,ay]=kneeFold[i], [bx,by]=i<kneeFold.length-2 ? kneeFold[i+1].map((v,j)=>(v+kneeFold[i][j])/2) : kneeFold[i+1];flat.quadraticCurveTo(ax,ay,bx,by);}
  flat.stroke();
  flat.restore();
  flat.translate(-12,-9);
  flat.rotate(-1.5);
  flat.scale(.84,.95);
  flat.translate(0,42);
  cutOut(flat,cut,frame);
  if(over) {
    // The two pictures of his shirt run into each other, so there is no seam along it.
    flat.translate(...over.by);
    full.setTransform(1,0,0,1,0,0);full.clearRect(0,0,w,h);
    full.save();
    full.setTransform(flat.getTransform());
    cutOut(full,over.cut,over.frame);
    const fade=full.createLinearGradient(4.6,0,7.2,0);
    fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
    full.globalCompositeOperation='destination-out';full.fillStyle=fade;full.fillRect(4.6,-59.5,3.4,18);
    full.restore();
    flat.save();flat.setTransform(1,0,0,1,0,0);flat.drawImage(lyingFull,0,0);flat.restore();
  }
  // Still on the picture his head comes from, so the eye goes where the open one is.
  if(breathing!==undefined) shutEye(flat,fine,lyingEyes[lying.pose]);
  flat.setTransform(fine,0,0,fine,-left*fine,-top*fine);
  cutOut(flat,nearFoot,['moveRest',3]);
  full.setTransform(1,0,0,1,0,0);
  full.clearRect(0,0,w,h);
  const floor=(7-top)*fine, slice=2;
  for(let at=0;at<w;at+=slice) {
    const off=(at/fine+left+23)/18, rise=1+(Math.abs(off)<1 ? .12*lungs*Math.cos(off*Math.PI/2)**2 : 0);
    full.drawImage(lyingFlat,at,0,slice,h,at,floor-floor*rise,slice,h*rise);
  }
  // What is standing on him shades him, and only him.
  full.save();
  full.globalCompositeOperation='source-atop';
  full.setTransform(fine,0,0,fine,-left*fine,-top*fine);
  for(const {x:px,y:py,s} of riders) {
    perchShadow(full,(px-locomotion.controller.x)*face,py-locomotion.controller.y+1.2,s*1.15);
  }
  full.restore();
  ctx.save();
  ctx.scale(face,1);
  ctx.drawImage(lyingFull,left,top,w/fine,h/fine);
  ctx.restore();
}

function actor(...how) {
  const hidden=how.at(-1), story=how.at(-2);
  // Out in the water there is no sand for a shadow to lie on.
  if(!hidden) castHim(ctx,x+(story && !story.walking ? story.dx : 0),locomotion.controller.y,pen=>paintHim(pen,...how),!story?.pastime?.swim);
  paintHim(ctx,...how);
}
// In the sea: "deep" is how far his feet are under the surface and "turn" how far he leans forward to swim. What is under
// water is not painted, and where he comes out of it there is foam (pastimes.js).
const swimmersMiddle=44;
function intoTheSea(ctx,{deep,turn},px,py,face) {
  ctx.beginPath();ctx.rect(px-150,py-200,300,200);ctx.clip();
  const lift=deep>4 ? Math.sin((elapsed ?? 0)*2.1)*1.1 : 0;
  ctx.translate(px-swimmersMiddle*Math.sin(turn)*face,py+deep+lift);
  ctx.rotate(turn*face);
  ctx.translate(-px,-py);
}

function paintHim(ctx, walking, acting, cue, prop, settle, guest, motion, effect, story, hidingAtPalm) {
  const [book, frame] = story?.pose || settle>.5 && acting>0 && reactingPose(guest,motion,effect)
    || actingPose(cue, acting, duration-elapsed);
  const [handX, handY] = grips[book][frame];
  ctx.save();
  if(story?.pastime?.swim) intoTheSea(ctx,story.pastime.swim,x,locomotion.controller.y,story.walking ? locomotion.controller.facing : story.face);
  ctx.translate(x+(story?.lean ?? 0)+(story && !story.walking ? story.dx : 0),locomotion.controller.y);
  if(story?.lying) {
    // Now and then he is lifted off the sand in his sleep.
    if(story.pastime) ctx.translate(0,story.dy);
    drawLying(ctx,story);
    ctx.restore();
    return;
  }
  // The trunk is not quite as wide as he is, so once he is behind it he is not drawn at all.
  if(hidingAtPalm) {
    ctx.restore();
    return;
  }
  const fishing = cue==='cast' && acting>0 && settle>.3 &&
    (!story || isFishingStory(story.kind) && !story.extra?.pose && story.time<5.7);
  if (walking || acting<=0 || (!story && cue==='cast' && !fishing)) {
    if(!story?.pastime?.swim) {ctx.restore();walkOn(ctx);return;}
    // He wades.
    ctx.translate(-x,-locomotion.controller.y);
    walkOn(ctx);
    ctx.restore();
    return;
  }
  if(story) breathe(ctx,story,acting);
  else ctx.scale(direction,1);
  if(story?.turning) {
    underHat(ctx,faceAt.front0,[],pen=>turnFront(pen,0));
  } else if(story?.rodFrame!==undefined && !fishing) {
    underHat(ctx,paintedFace(story),[],pen=>drawRodPose(pen,story));
  } else if (fishing) {
    const pose = story ? fishingFrame(story.time) : acting < .28 ? 0 : acting < .6 ? 1 : acting < .83 ? 2
      : acting > 2.4 && acting < 2.72 ? 0 : acting > 2.72 && acting < 3.1 ? 1 : 3;
    fishingPose(ctx,pose);
  } else {
    if(story) underHat(ctx,paintedFace(story),raisedHands(story),pen=>actingBooks[book](pen,frame));
    else actingBooks[book](ctx,frame);
  }
  if (acting > 0 && settle > .01 && !story) {
    ctx.globalAlpha *= settle;
    const released = (cue==='throw' || (handMotions.has(motion) && prop===guest)) && effect>0;
    if (cue!=='cast' && prop!=='chess' && !released) {
      const angle=prop==='hammer' && frame===4 ? 1.06 : prop==='hammer' ? -.42 : 0;
      const [propX,propY]=prop==='book' && book==='ground' && frame===2
        ? grips.ground[1] : [handX,handY];
      drawProp(ctx,prop,propX,propY,.75,angle,ease(acting*2));
    }
    if (cue==='juggle') {
      for(let i=0;i<3;i++) {
        const p=(acting*1.1+i/3)%1;
        drawProp(ctx,'coconut',handX-14+p*35,handY-48*Math.sin(Math.PI*p),.56,p*5);
      }
    }
  }
  ctx.restore();
}

// Which way a short scene last showed him and how far its script had moved him, so that he turns round through the
// front view and walks off from the spot he is seen on, whatever the script does.
let stood=null;
function setOff() {
  if(!stood || stood.scene!==current || stood.walking) return;
  locomotion.controller.x+=stood.dx;
  locomotion.controller.facing=stood.face;
  stood=null;
}
function standingTurn(story,walking) {
  const turnTime=standardMoves.turn.frames[0][1];
  if(!stood || stood.scene!==current || elapsed<stood.seenAt) stood={scene:current,face:story.flip,turnedAt:-9};
  if(stood.face!==story.flip) Object.assign(stood,{face:story.flip,turnedAt:walking ? -9 : elapsed});
  Object.assign(stood,{walking,dx:walking ? 0 : story.dx,seenAt:elapsed});
  if(walking || story.turning || elapsed-stood.turnedAt>=turnTime || !['hands','play','moveArms'].includes(story.pose[0]) ||
    handsFull(story.kind,story.time,story.extra)) return;
  story.turning=true;
  story.head=storyHeads.ready;
}

// A walk can end after the pose that waits for him has begun. Then he goes down when he gets there.
let strolled=null;
function afterWalk(story) {
  if(story.walking) {strolled={scene:current,at:story.elapsed};return;}
  if(!strolled || strolled.scene!==current || story.elapsed<strolled.at) return;
  if(heightOf(story.wanted)==='stand' || story.turning || strolled.at<=story.poseBegan) return;
  // For less than a moment it is not worth going down.
  const shown=story.poseEnds-strolled.at<.2 ? 'ready' : movePicture(standardMove('ready',story.wanted,story.holding,story.poseEnds-strolled.at),story.elapsed-strolled.at,null);
  if(!shown) return;
  const pose=story.pose=storyPoses[shown], [handX,handY]=grips[pose[0]][pose[1]];
  story.grip=[handX*story.face,handY];
  story.head=storyHeads[shown];
}

function draw(now) {
  // A few milliseconds of slack, so a refresh that comes a little early is not skipped.
  if(!sceneAudit && now-lastPicture<pictureGap-6) {
    requestAnimationFrame(draw);
    return;
  }
  lastPicture=now;
  origin ??= now;
  const time = (now-origin)/1000;
  if (!current || ((inspect === null || params.has('live')) && time-nextStart > duration)) begin(time);
  elapsed = inspect === null || params.has('live') ? time-nextStart : Number(params.get('phase') ?? 10);
  const [,destination,cue,prop,guest,motion,tag] = current;
  let travel=pastime ? pastime.advance(elapsed) : locomotion.advance(elapsed-legStartedAt);
  if(pastime?.done && duration===Infinity) {
    duration=elapsed+sceneGap;
  }
  // Someone can reach for the mouse at any moment, so nothing waits for the end.
  if(saveWorld) {
    const {scene:_,left:__,...facts}=islandWorld;
    const remaining=pastime?.leftovers ?? leftovers;
    const signature=JSON.stringify([facts,remaining]);
    if(signature!==keptWorld || time-keptAt>8) {
      keptWorld=signature;
      keptAt=time;
      const {x:px,y:py}=locomotion.controller;
      islandWorld.scene={title:current[0],elapsed,seed:sceneSeed,from:sceneFrom,before:sceneBefore,x:px,y:py,at:Date.now()};
      if(sceneStart && pastime) Object.assign(islandWorld.scene,sceneCheckpoint.captureCheckpoint(sceneStart,{
        tick:pastime.tick,savedAt:islandWorld.scene.at,position:[px,py],currentLeftovers:remaining,
      }));
      islandWorld.left=remaining;
      saveWorld();
    }
  }
  sewAhead();
  if(pickupLeg && travel.arrivedAt!==null) {
    const pickupAt=travel.arrivedAt+stashPause;
    if(elapsed>=pickupAt) {
      legStartedAt=pickupAt;
      pickupLeg=false;
      carryingProp=true;
      locomotion.begin(destination,ground,1,1,standingOn(islandWorld));
      travel=locomotion.advance(elapsed-legStartedAt);
    }
  }
  if(actStartedAt===null && !pickupLeg && travel.arrivedAt!==null) {
    actStartedAt=legStartedAt+travel.arrivedAt+.35;
    const originalEnd=beatEnd(current[0]);
    const end=originalEnd===null ? null : originalEnd+
      (catalogStaging ? catalogStaging.added+catalogExitTime : 0);
    if(end!==null && !Number.isFinite(carryRoute?.packAt)) duration=actStartedAt+end+sceneGap;
  }
  let acting = actStartedAt===null || returnLeg ? 0 : Math.max(0,elapsed-actStartedAt);
  if(acting>0) {
    const move=catalogMoveAt(stories.get(current[0])?.[0],acting);
    if(move && move!==stageMove) {
      stageMove=move;
      legStartedAt=actStartedAt+move[0];
      setOff();
      locomotion.begin(destination+move[1],ground,move[2],move[3],standingOn(islandWorld));
      travel=locomotion.advance(elapsed-legStartedAt);
    }
  }
  const strolling=pastime ? pastime.walking : stageMove!==null && !returnLeg && (travel.arrivedAt===null || travel.moving);
  if(carryRoute && !returnLeg && acting>=carryRoute.packAt) {
    carryRoute.returnSize=lastSize(stories.get(current[0])?.[0],carryRoute.returnProp,acting);
    legStartedAt=elapsed-(acting-carryRoute.packAt);
    returnLeg=true;
    carryingProp=true;
    setOff();
    // Round what he leaves lying there as well.
    const left=catalogStaging ? catalogLeftovers(stories.get(current[0])[0],catalogStaging,destination,ground) : [];
    locomotion.begin(palmStash.x,palmStash.y,1,1,[...standingOn(islandWorld),...lyingThings(left)]);
    travel=locomotion.advance(elapsed-legStartedAt);
    acting=0;
  }
  if(returnLeg && travel.arrivedAt!==null && elapsed-legStartedAt>=travel.arrivedAt+stashPause) {
    carryingProp=false;
    const walkEnd=legStartedAt+travel.arrivedAt+stashPause+sceneGap*.3;
    const clearEnd=catalogStaging ? actStartedAt+catalogStaging.end+catalogStaging.added+catalogExitTime : 0;
    duration=Math.min(duration,Math.max(walkEnd,clearEnd));
  }
  // While he stands the story turns him, and the walk he came with has no say in it any more.
  if(!pastime && !strolling && stageMove && !returnLeg) locomotion.controller.facing=1;
  x=locomotion.controller.x;
  direction=locomotion.controller.facing;
  const story=pastime ? pastime.story() : acting>0?storyState(current[0],acting):null;
  if(story) {
    const rig=locomotion.controller;
    story.anchorX=destination;
    story.startedAt=actStartedAt;
    story.catalog=catalogStaging;
    if(catalogStaging?.pickup && story.time>=catalogStaging.end) {
      const since=story.time-catalogStaging.end, down=since<.65, name=down ? 'crouch' : 'offer';
      const pose=storyPoses[movePicture(standardMove(down ? story.wanted : 'crouch',name,!down,down ? .65 : 1),down ? since : since-.65,name)];
      const [book,frame]=pose;
      const [hx,hy]=grips[book][frame];
      story.pose=pose;
      story.grip=[hx*story.face,hy];
    }
    story.walking=strolling;
    story.flip=strolling ? direction : story.face;
    if(!pastime) {
      afterWalk(story);
      standingTurn(story,strolling);
    }
    if(!strolling && story.pose[0]==='ground' && restingLooks[story.pose[1]]) {
      const neck=fitPoint('ground',5,restingNeck), dx=story.head[0]-neck[0], dy=story.head[1]-neck[1], c=Math.cos(headTilt), s=Math.sin(headTilt);
      story.head=[neck[0]+dx*c-dy*s,neck[1]+dx*s+dy*c];
    }
    const socket=(name,[offsetX,offsetY])=>strolling && rig.getCurrentFrame().anchors[name] ?
      rig.getSocketWorldPosition(name) : {x:x+story.dx+offsetX,y:rig.y+story.dy+offsetY};
    story.hand=socket('handR',story.grip);
    story.headAt=strolling ? walkingHead(rig) : {x:x+story.dx+story.head[0]*story.face,y:rig.y+story.dy+story.head[1]};
    story.holdAt=(p,size,angle=0)=>{
      const from=strolling && handOnTheWay(rig), [book,frame]=from ? from.pose : story.pose;
      const held=placeHeld(p,book,frame,size,angle);
      return from ? {...held,x:from.x+held.x*direction,y:from.y+held.y} :
        {...held,x:x+story.dx+(held.x+story.lean)*story.face,y:rig.y+story.dy+held.y};
    };
    const armed=story.hasRod || keyframedBeats.get(story.kind)?.some(({p,hold})=>p==='rod' && hold && story.time>=hold[0] && story.time<hold[1]);
    const fishingPause=isFishingStory(story.kind) && story.extra?.pose;
    const atStash=pastime?.palmPassing && x<245 && rig.y<370;
    if(!strolling && !story.turning && !atStash && (armed || fishingPause)) {
      story.rodFrame=rodFrames[story.pose.join('')];
      if(story.rodFrame!==undefined) {
        const [tipX,tipY]=rodTips[story.rodFrame];
        // With the rod back over his shoulder the line runs out past the far side of him, never across his face.
        story.lineBehind=story.rodFrame===1;
        story.rodTip={x:x+story.lean+story.dx+tipX*story.face,y:rig.y+story.dy+tipY};
        story.lineOut=pastime ? pastime.lineOut : keyframedBeats.get(story.kind)?.some(({line})=>line && story.time>=line[2] && story.time<line[3]);
      }
    }
    story.faceAt=faceNow(story,strolling,acting);
    story.fromFront=strolling ? rig.getCurrentFrame().sheetId==='front' : story.turning;
    if(strolling) story.head=[(story.headAt.x-rig.x)*direction,story.headAt.y-rig.y];
    watchSleep(story,elapsed);
    story.drawFingers=(target,outline)=>drawFingers(target,story,acting,outline);
    story.drawHandsOverHat=target=>{for(const outline of raisedHands(story)) drawFingers(target,story,acting,outline);};
  }
  if(!story) dozing=null;
  const holding=pastime ? pastime.held.length>0 : story ? keyframedBeats.get(story.kind)?.some(({hold,k,lead})=>hold ? story.time>=hold[0] && story.time<hold[1] :
    // His arm stays up until what he lets go of has left it.
    k && lead?.hold && story.time>=k[0][0] && ageOf(story,k[0][0])<handOverTime) :
    carryingProp && !(carryRoute.wear && !returnLeg);
  if(!pastime) locomotion.carry(Boolean(holding));
  const effect = acting-releaseTime;
  const clock=islandClock(time,startHour,lunarStart);
  const weatherTime=time+weatherStart;
  const weather=weatherAt(weatherTime);
  if(soakTrace) {
    if(soakTrace.previous!==null) {
      const gap=now-soakTrace.previous;
      soakTrace.maxFrameMs=Math.max(soakTrace.maxFrameMs,gap);
      if(gap>50) soakTrace.over50ms++;
    }
    soakTrace.previous=now;
    soakTrace.frames++;
    soakTrace.states[weather.rain>.05?'rain':weather.passing>.15?'cloudy':'calm']++;
  }
  // A short scene knows nothing of his fire, so there the rain gets at it from here. A long one does it by its own clock.
  if(!pastime && rainedOut(islandWorld,weather.rain)) soundscape?.play('fizz');
  weatherPhases = advanceWeatherPhases(weatherPhases, previousWeatherTime, weatherTime, weather);
  previousWeatherTime = weatherTime;
  posePalm(weatherPhases,weather,palmMoves());
  const storm=stormTonight(weatherTime), stormAge=storm===null ? -1 : weatherTime-storm;
  if(stormAge>0 && stormPreview===null) islandWorld.storm=storm;
  if (soundscape) {
    if(stormAge>0) {
      // Made ahead of time, because thunder that is asked for and not ready is left out.
      if(thunderHeard===null) soundscape.expectFarThunder();
      for(const {heard} of farStormPlan(storm)) if(heard?.at>(thunderHeard ?? stormAge) && heard.at<=stormAge) soundscape.farThunder(heard.strong,(stormStands(stormAge).x-480)/480);
      thunderHeard=stormAge;
    } else thunderHeard=null;
    if(preparedFor!==current) {preparedFor=current;soundscape.prepare(sceneCues());}
    // What he does is heard from where he is.
    soundscape.at(locomotion.controller.x);
    soundscape.weather({...weather,darkness:clock.darkness,coqui:clock.darkness>.6 ? coquiAt(today()) : 0});
    const fire=islandWorld.nightLight;
    soundscape.fire(Boolean(fire?.lit && !fire.held && fireKinds.includes(fire.kind)));
    const breaker=Math.floor((weatherPhases.breaker-4.75)/6.6);
    if (breaker>lastBreaker) {
      if(lastBreaker>=0) soundscape.breaker(weather.wind);
      lastBreaker=breaker;
    }
    const rig=locomotion.controller;
    // One heel lands at the start of each half of the cycle, even if frames were skipped.
    const step=travel.moving ? Math.floor(rig.walkCyclePhase*2) : -1;
    if(step!==lastStep) {
      if(step>=0 && lastStep>=0) soundscape.step(rig.y,weather.rain,step===0);
      lastStep=step;
    }
    if(pastime) {
      for(const [at,cue] of pastime.cues) if(pastime.t-at<.4) soundscape.play(cue);
      pastime.cues.length=0;
    } else if (story) {
      const cues=catalogCueTrack(story.kind);
      const event=cues.findLastIndex(([t])=>acting>=t);
      if(event>lastStorySound) {
        lastStorySound=event;
        if(acting-cues[event][0]<.4) soundscape.play(cues[event][1]);
      }
    }
    if (!story && effect>0 && !playedEffect) {
      playedEffect=true;
      if (guest) soundscape.play(payoffSounds[guest] ?? guest);
    }
    if (!story && prop==='hammer') {
      const strike=[.85,1.5,2.23].findLastIndex(at=>acting>=at);
      if(strike!==lastStrike && strike>=0) {
        lastStrike=strike;
        soundscape.play('hammer');
      }
    }
    const flock=birdFlockAt(weatherTime);
    if(flock.periodIndex!==lastFlock && flock.afterSpawn>=9 && flock.afterSpawn<10) {
      lastFlock=flock.periodIndex;
      if(!story && clock.darkness<.5 && weather.rain<.08) soundscape.distantGull();
    }
  }
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle='#123447';
  ctx.fillRect(0,0,physicalWidth,physicalHeight);
  ctx.setTransform(stageScale,0,0,stageScale,offsetX,offsetY);
  ctx.save();
  ctx.beginPath(); ctx.rect(0,0,width,height); ctx.clip();
  const leavingStory=()=>({kind:stories.get(current[0])?.[0],time:elapsed-actStartedAt-(catalogStaging?.added ?? 0),
    grip:[0,0],face:1,anchorX:destination,leftover:true,catalog:catalogStaging});
  const outAtSea=pen=>{
    if(!story && !returnLeg) return;
    pastime?.drawFar(pen);
    storyFarAway(pen,story ?? leavingStory(),story ? x : destination,ground);
  };
  coast(time,weatherTime,weather,weatherPhases,clock,outAtSea);
  // Anything standing nearer than he is gets drawn after him instead.
  const nearer=y=>y>locomotion.controller.y+4;
  const [,hutY]=hutAt, hutNearer=nearer(hutY) && !underHisRoof(x,locomotion.controller.y);
  const atHome=underHisRoof(x,locomotion.controller.y);
  drawDrawing(ctx,islandWorld);
  drawCamp(ctx,islandWorld,y=>!nearer(y) && y<=hutY);
  if(!hutNearer) {
    drawHut(ctx,islandWorld,'rear',pastime?.hut);
    if(!atHome) drawHut(ctx,islandWorld,'front',pastime?.hut);
  }
  drawCamp(ctx,islandWorld,y=>!nearer(y) && y>hutY);
  drawKeepsakes(ctx,islandWorld,pastime?.hiddenKeepsakes,y=>!nearer(y));
  drawNightLight(ctx,islandWorld,time,y=>!nearer(y));
  if(pastime?.drawBirdsBehindPalm(ctx)) drawPalmInFront();
  pastime?.drawBack(ctx);
  const settle = ease((duration-elapsed)/2);
  // Evaluate the grip at the handoff once in scene time, even across a skipped frame.
  const hand=handFor(cue,releaseTime,duration-(elapsed-effect));
  const release={x:destination+hand.offsetX,y:ground+hand.offsetY};
  if (!story && prop==='chess' && acting>0) {
    castProp(ctx,'chess',destination+28,ground-5,.8,0,{opacity:settle});
    drawProp(ctx,'chess',destination+28,ground-5,.8,0,settle);
    for(let i=0;i<3;i++){
      const move=i===0?ease((effect-2.3)/.8):0;
      drawPawn(ctx,destination+21+i*7+move*5,ground-8-i%2*3-move*3,i%2 ? '#4a4256' : '#fff1bd');
    }
  }
  const luminous = ['ufo','jelly','star','notes'].includes(guest);
  const releasedFromHand = Boolean(prop) && (cue==='throw' || (prop===guest && handMotions.has(motion)));
  const payoffOpacity = (releasedFromHand ? 1 : ease(effect*2))*settle;
  if(!story && !returnLeg) stagePropsBeforeArrival(ctx,current[0],destination,ground,elapsed);
  if(returnLeg) {
    const kind=stories.get(current[0])?.[0], since=elapsed-legStartedAt;
    if(catalogStaging && keyframedBeats.has(kind)) {
      const leftovers=leavingStory();
      storyBehind(ctx,leftovers,destination,ground,1);
      storyEvent(ctx,leftovers,destination,ground,1,false);
      storyEvent(ctx,leftovers,destination,ground,1,true);
    } else if(since<2.4 && keyframedBeats.has(kind)) {
      const left={kind,time:(carryRoute.basePackAt ?? carryRoute.packAt)+since,grip:[0,0],face:1,anchorX:destination,leftover:true};
      storyBehind(ctx,left,destination,ground,1-ease(since/2.4));
      storyEvent(ctx,left,destination,ground,1-ease(since/2.4),false);
    }
  }
  if(!story && effect>0 && !luminous) payoff(guest,motion,destination,effect,payoffOpacity,
    release);
  const walkingHat=!story && carryingProp && carryRoute && (returnLeg ? carryRoute.returnWear ? carryRoute.returnWear.as ?? carryRoute.returnWear.p :
    carryRoute.worn && (carryRoute.worn.as ?? carryRoute.worn.p) : carryRoute.wear && carryRoute.prop);
  const wornHat=story ? pastime ? pastime.wornNow() : wornInBeat(story) : walkingHat;
  hatNow=wornHat ? {p:wornHat,front:Boolean(story?.fromFront)} : null;
  const hidingAtPalm=pastime ? pastime.hidden : Boolean(carryRoute && locomotion.controller.y<350 && x<=palmStash.x+13 &&
    ((pickupLeg || returnLeg) && travel.arrivedAt!==null || carryingProp && !returnLeg && elapsed-legStartedAt<.27));
  if(story) storyBehind(ctx,story,x,ground,settle);
  actor(travel.moving || strolling,acting,cue,prop,settle,guest,motion,effect,story,hidingAtPalm);
  if(carryingProp && !story && !hidingAtPalm) {
    const rig=locomotion.controller;
    const {pose:carrying,...hand}=handOnTheWay(rig);
    const head=walkingHead(rig);
    const take=returnLeg ? carryRoute.returnWear : null;
    // The same walk, described as the stories describe theirs.
    const stroll={walking:true,faceAt:faceNow(null,true),fromFront:rig.getCurrentFrame().sheetId==='front',head:[(head.x-rig.x)*direction,head.y-rig.y]};
    const seated=(sprite,s,a)=>{const [dx,dy,lean]=seatHat(sprite,stroll,{s,a});return {x:head.x+dx*direction,y:head.y+dy,lean};};
    const point=take || carryRoute.wear && !returnLeg ?
      seated(take ? take.as ?? take.p : carryRoute.prop,take?.wear[2] ?? sceneSizes.get(stories.get(current[0])?.[0])?.[carryRoute.prop] ?? propSize[carryRoute.prop] ?? carryRoute.scale,
        take?.wear[3] ?? carryRoute.angle ?? 0) : hand;
    const burden=returnLeg ? carryRoute.returnProp ?? carryRoute.prop : carryRoute.prop;
    // The size he was last seen with it comes first, so nothing changes size as he walks off.
    const picked=returnLeg && catalogStaging?.pickup?.p===burden ? catalogStaging.pickup.k.at(-1)[3] : undefined;
    const burdenSize=take?.wear[2] ?? (returnLeg ? carryRoute.returnSize : null) ?? picked ?? sceneSizes.get(stories.get(current[0])?.[0])?.[burden] ??
      propSize[burden] ?? carryRoute.scale ?? .9, burdenAngle=take?.wear[3] ?? carryRoute.angle ?? 0;
    let grip;
    if(point===hand) {
      grip=placeHeld(burden,...carrying,burdenSize,burdenAngle);
      point.x+=grip.x*direction;point.y+=grip.y;
    }
    // What he had on his head comes down into his hand as he sets off.
    const doffed=returnLeg && !take && catalogStaging?.keeps.find(({p,wear})=>p===burden && wear);
    const part=doffed ? 1-ease((elapsed-legStartedAt)/handOverTime) : 0;
    if(part>0) {
      const from=seated(doffed.as ?? burden,doffed.wear[2],doffed.wear[3] ?? 0);
      point.x=mix(point.x,from.x,part);point.y=mix(point.y,from.y,part);
    }
    // A pumpkin he brings has no face yet.
    const uncut=returnLeg ? 0 : carryRoute.uncut;
    const carry=(p,px,py,size,angle)=>{
      drawProp(ctx,p,px,py,size*direction,angle*direction,1,0,uncut);
      joinHim(ctx,p,px,py,pen=>drawProp(pen,p,px,py,size*direction,angle*direction));
    };
    const worn=take?.as ?? burden;
    carry(point.lean===undefined ? worn : wornArt(worn,stroll),point.x,point.y,point.lean===undefined ? burdenSize : hatFits[worn]?.size ?? burdenSize,burdenAngle+(point.lean ?? 0));
    if(returnLeg) for(const {p,hold:[,,size,angle=0],o:[dx,dy]=[0,0]} of carryRoute.alongside ?? []) {
      carry(p,point.x+dx*direction,point.y+dy,size,angle);
    }
    if(grip) {
      if(grip.cover) drawFingers(ctx,{walking:true},0,grip.cover);
    }
    if(returnLeg && carryRoute.worn) {
      const {p,as=p,wear:[,,size,angle=0]}=carryRoute.worn, at=seated(as,size,angle);
      carry(wornArt(as,stroll),at.x,at.y,hatFits[as]?.size ?? size,angle+at.lean);
    }
  }
  const behindPalm=x<320 && locomotion.controller.y<=350;
  if(behindPalm && story?.pastime) pastime.drawHeld(ctx,story);
  if(behindPalm) drawPalmInFront();
  if(hutNearer) drawHut(ctx,islandWorld,'rear',pastime?.hut);
  if(hutNearer || atHome) drawHut(ctx,islandWorld,'front',pastime?.hut);
  drawCamp(ctx,islandWorld,nearer);
  drawKeepsakes(ctx,islandWorld,pastime?.hiddenKeepsakes,nearer);
  drawNightLight(ctx,islandWorld,time,nearer);
  if(behindPalm) pastime?.drawBeforePalm(ctx);
  if(story) storyEvent(ctx,story,x,ground,settle,false,behindPalm && Boolean(story.pastime));
  drawWeather(ctx,weatherTime,weather,'sky',weatherPhases);
  const light=lightNow(clock,weather,islandWorld,time);
  const lights=nightLights(islandWorld,light.night,time,weather);
  drawSkyLights(ctx,clock,time,weather,sky=>{
    drawClouds(sky,driftingClouds,weather,weatherPhases,clock);
    drawClouds(sky,driftingClouds,weather,weatherPhases,clock);
    sky.globalAlpha=1;
    brush=sky;outAtSea(sky);brush=ctx;
    drawPalm(sky);
    drawRaft(sky,'shape');
    drawCamp(sky,islandWorld,y=>y===0);
    drawHut(sky,islandWorld,'rear',pastime?.hut);
    drawHut(sky,islandWorld,'front',pastime?.hut);
    if(story) {
      pastime?.drawBirdsBehindPalm(sky);
      pastime?.drawBack(sky);
      brush=sky;
      storyBehind(sky,story,x,ground,settle);
      storyEvent(sky,story,x,ground,settle,false);
      brush=ctx;
    }
    // Up at the palm his head is in front of the water, and what he owns may be as well.
    drawKeepsakes(sky,islandWorld,pastime?.hiddenKeepsakes);
    paintOutline(sky);
  },lights,stormAge>0 ? sky=>drawFarStorm(sky,stormAge,farStormPlan(storm)) : undefined);
  // After the dark is laid over everything, or it would be lost at night.
  drawSleep(ctx,elapsed,clock.darkness);
  // A lamp or fire farther back than he is stays behind him, flames and glow alike.
  const lamp=lampNow(islandWorld,time)?.lamp, lampFoot=lamp && nightFoot(lamp);
  if(lampFoot && !behindPalm && lampFoot.y<locomotion.controller.y-4 && Math.abs(nightPosition(lamp).x-x)<70) {
    const glowWith=part=>pen=>{brush=pen;drawNightGlow(pen,islandWorld,light.night,time,weather,part);brush=ctx;};
    behindHim(ctx,glowWith('light'),'screen');
    behindHim(ctx,glowWith('flames'));
  } else drawNightGlow(ctx,islandWorld,light.night,time,weather);
  drawLitEdges(ctx,lights,light.key,behindPalm);
  drawHolidayGlow(ctx,holiday?.tag,clock.darkness,time);
  if(story) storyEvent(ctx,story,x,ground,settle,true);
  if (!story && effect>0 && luminous) payoff(guest,motion,destination,effect,payoffOpacity,
    release);
  if(prop==='lamp' && acting>0 && !story) {
    const grip=handFor(cue,acting,duration-elapsed);
    glow(x+grip.offsetX*direction,ground+grip.offsetY,33,'rgba(255,201,121,'+(.52*settle)+')');
  }
  if(pastime) drawDream(ctx,pastime);
  if(story && typeof drawThoughtBubble==='function') drawThoughtBubble(ctx,pastime ?? thoughtOf(story,x),story);
  drawWeather(ctx,weatherTime,weather,'foreground',weatherPhases,light);
  ctx.restore();
  if(inspect!==null) {
    document.documentElement.dataset.rendered = tag || 'daily';
    window.driftwoodInspection={...locomotion.controller.getTelemetry(), acting:acting>0,
      actionTime:acting, carryingProp, pickupLeg, returnLeg};
  }
  if(!sceneAudit) requestAnimationFrame(draw);
}

const walkBook = loadFlipbook(frameStandard.sheets.walk.file,Array.from({length:13},(_,i)=>i/12),null,null,[0,.25,.5,.75,1],{
  landmarks:castawayLandmarks.walk,referenceBodyHeight:castawayLandmarks.standingHeight,palette:frameStandard.palette,
  peel:frameStandard.sheets.walk.peel,outline:frameStandard.outline,
});
// Sizes, feet and colors of all his other pictures are in frame-standard.js.
const [frontBook,fishBook,moveDownBook,moveArmsBook,moveWorkBook,movePullBook,moveRestBook]=
  ['front','fishing','moveDown','moveArms','moveWork','movePull','moveRest'].map(loadStandardBook);
const actionSheets = Object.fromEntries(['hands','ground','play'].map(name=>[name,loadStandardBook(name)]));
fitTails(tailAt);
// Where his open collar cannot be seen, so a bib never lands on the hole in his shoulder or on his elbow.
for(const [book,hidden] of [[moveWorkBook,[1,4,5]]])
  book.then(({frames})=>{for(const frame of hidden) frames[frame].chestHidden=true;});
const preferences = Promise.resolve().then(() => window.dd?.get())
  .then(raw => islandRecord.settings(raw)).catch(() => islandRecord.settings());
// Every screen shows the same island. Only the main one keeps the record.
const continueHistory=params.get('continue')==='1' && Boolean(window.dd?.history);
const sameIsland=params.has('continue') && Boolean(window.dd?.history);
const episodeHistory=sameIsland ? window.dd.history().then(raw => islandRecord.history(raw)).catch(() => ({})) : Promise.resolve({});
const seaReady = background.decode().then(()=>loadSea(background));
const wantsReduced=settings=>params.has('reduced') ? params.get('reduced')!=='0' : settings?.reducedGraphics===true;
// With reduced graphics nothing of the living palm is even loaded.
const palmReady = Promise.all([preferences,palmArt.decode()]).then(([settings])=>wantsReduced(settings) ? null : loadPalm(palmArt,[...palmPoint(palmBox[0],palmBox[1]),palmBox[2]*palmGrowth,palmBox[3]*palmGrowth]));
Promise.all([background.decode(), preferences, episodeHistory, walkBook, fishBook,
  ...Object.values(actionSheets),moveDownBook,moveArmsBook,moveWorkBook,movePullBook,moveRestBook,frontBook,worldArtwork(),cleanSand.decode(),cleanSky.decode(),palmArt.decode(),raftArt.decode(),lowRocks.decode(),
  driftingClouds.decode(),loadAddedPoses(),palmReady,seaReady]).then(([, settings, history, walk, fish, hands, groundBook, play, moveDown, moveArms, moveWork, movePull, moveRest, front, ...rest]) => {
  drawSea=rest.at(-1);
  livePalm=rest.at(-2);
  const addedBooks=rest.at(-3);
  rigRaft(raftArt);
  cutFronds(palmArt);
  turnFront=front;
  // Where he sits or crouches, trunks are round his hips and not across his knees. Kneeling he is upright from the knees.
  const dressed={hands,ground:groundBook,play,moveDown,moveArms,moveWork,movePull,moveRest,...Object.fromEntries(addedBooks)};
  for(const [pose,hips] of Object.entries(tailAt)) {
    const [book,frame]=storyPoses[pose], painted=dressed[book]?.frames[frame];
    if(painted && hips[1]>-27 && !['raise','strike'].includes(pose)) painted.hips={crouch:[-9,-14],'grip-close':[-24,-24]}[pose] ?? hips;
  }
  measureForClothes(...[walk,hands,front,groundBook,play,fish,moveDown,moveArms,moveWork,movePull,moveRest,...addedBooks.map(([,book])=>book)].map(({sheet,frames})=>({sheet,frames})));
  makeLocomotion=()=>createLocomotion(walk,hands,front,ground);
  locomotion=makeLocomotion();
  fishingPose = fish;
  actingBooks = {...Object.fromEntries(addedBooks),hands,play,moveDown,moveArms,moveWork,movePull,moveRest,ground(target,frame) {
    if(restingLooks[frame]) drawResting(target,frame,groundBook.painted ?? groundBook);
    else groundBook(target,frame);
  }};
  actingBooks.ground.painted=groundBook.painted;
  // Easy is the default, a little quicker than relaxed, which is there for anyone who wants it slower.
  const frequency = settings?.frequency ?? 'easy';
  paceDuration = {relaxed: 24, easy: 19.8, lively: 20, wild: 17}[frequency] ?? 19.8;
  sceneGap = {relaxed: 4, easy: 3.15, lively: 2.8, wild: 2}[frequency] ?? 3.15;
  caption.hidden = !settings?.showHud;
  reducedGraphics=wantsReduced(settings);
  shadowsShown=params.has('shadows') ? params.get('shadows')!=='0' : settings?.shadows!==false;
  resize();
  if(history?.world) islandWorld={...emptyWorld(),...history.world};
  const last=islandWorld.scene;
  leftovers=islandWorld.left;
  if(last) {
    const him=locomotion.controller;
    him.x=last.x;
    him.y=last.y;
    // Within a few hours he is still at it. After that he has moved on, though not far.
    if(continueHistory) {
      const restored=sceneCheckpoint.resumeWorld(islandWorld,Date.now(),pastimes.has(last.title));
      resuming=restored.resume;
      // Not taken back with the scene, or that day could have a second one.
      islandWorld={...restored.world,storm:islandWorld.storm};
      leftovers=restored.leftovers;
    }
    if(!resuming) rested=false;
  }
  // Whatever has no date yet gets one, after the scene he was in has been put back. On a new island
  // the first find takes a day or two. A missing date on an old one never means right now.
  const settledIn=islandWorld.hut>0 || islandWorld.finds.length>2 || islandWorld.round>60;
  islandWorld.nextFind ||= settledIn ? Date.now()+campGap(Math.random) : laterBy(24+Math.random()*24);
  islandWorld.nextCostume ||= settledIn ? Date.now()+costumeGap(Math.random) : laterBy(72+Math.random()*48);
  islandWorld.nextHut ||= settledIn ? Date.now()+hutGap(Math.random) : laterBy(5+Math.random()*7);
  let lastHistory=history;
  const saveHistory=continueHistory ? value=>{
    const clean=islandRecord.historyForSave({...value,world:islandWorld});
    if(!clean) return;
    lastHistory=clean;
    window.dd.saveHistory(clean).catch(console.warn);
  } : undefined;
  saveWorld=saveHistory ? ()=>saveHistory(lastHistory) : undefined;
  pick = makeDirector(Math.random, today, frequency, episodes, history, saveHistory, mayPlay);
  if (params.get('sound')==='1' && settings?.sound!==false && (settings?.volume??65)>0) {
    startSoundscape((settings?.volume??65)/100,(settings?.ambience??28)/100)
      .then(result=>{soundscape=result;}).catch(console.error);
  }
  if(sceneAudit) {
    window.driftwoodSceneAudit = {
      count:episodes.length,
      get world() {return islandWorld;},
      set world(value) {islandWorld={...emptyWorld(),...value};},
      get pastime() {return pastime;},
      set leftovers(value) {leftovers=value;},
      start(index,fromRight,pace=17) {
        auditEpisode=index;
        current=null;
        origin=0;
        paceDuration=pace;
        weatherPhases=undefined;
        previousWeatherTime=undefined;
        locomotion=makeLocomotion();
        const mark=episodes[index][1];
        x=locomotion.controller.x=fromRight ? Math.max(769,mark+65) : Math.min(291,mark-65);
        locomotion.controller.y=ground;
        locomotion.controller.facing=fromRight?-1:1;
        draw(0);
      },
      render(seconds) {draw(seconds*1000);},
      title(index) {return episodes[index][0];},
      mark(index) {return episodes[index][1];},
      duration() {return duration;},
      arrival() {
        return actStartedAt===null ? null : actStartedAt-.35;
      },
    };
  } else requestAnimationFrame(draw);
}).catch(console.error);
