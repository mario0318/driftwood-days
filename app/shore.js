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
let holiday, drawSea;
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
const stashPause=.65;
const palmRoutes = new Map([
  ['Crab gambit',{prop:'chess',packAt:11.55,scale:.88,angle:-.18}],
  ['Something on the line',{prop:'rod',packAt:11.4,scale:1.06,angle:.48}],
  ['The boot of the sea',{prop:'rod',packAt:11.4,scale:1.06,angle:.48}],
  ['Crab on the line',{prop:'rod',packAt:11.4,scale:1.06,angle:.48}],
  ['Shade break',{prop:'straw-hat',packAt:10.7,scale:1.02,angle:.08,wear:true}],
  ['Bucket spill',{prop:'bucket',packAt:9.1,scale:.95,angle:0}],
  ['Beach library',{prop:'book',packAt:10.0,scale:.90,angle:0}],
  ['Supper for one',{prop:'pan',packAt:10.2,scale:.89,angle:.14}],
  ['Antenna adjustment',{prop:'radio',packAt:10.35,scale:.92,angle:0}],
  ['Flag wrap',{prop:'flag',packAt:10.6,scale:.86,angle:.18}],
  ['Driftwood prize',{prop:'plank',packAt:9.2,scale:.94,angle:-.30,gather:true}],
  ['Tangled line',{prop:'rod',packAt:11,scale:1.06,angle:.48}],
  ['The crooked mast',{prop:'plank',packAt:10.1,scale:.92,angle:-.22}],
  ['One more coconut',{prop:'coconut',packAt:9.7,scale:.87,angle:0}],
  ['Sandcastle inspector',{prop:'bucket',packAt:10.1,scale:.92,angle:0}],
  ['A brief reign',{prop:'flag',packAt:9.7,scale:.86,angle:.18}],
  ['The evening broadcast',{prop:'radio',packAt:10.1,scale:.87,angle:0}],
  ['Crab marching band',{prop:'baton',packAt:9.4,scale:.94,angle:.30}],
  ['Lost kite',{prop:'spool',packAt:10.1,scale:.83,angle:0}],
]);
let pastime=null, saveWorld, keptWorld, keptAt=0;
// What is still lying on the beach, the scene to pick up again, and whether he has had his rest.
let leftovers=[], resuming=null, rested=true, sceneSeed=0, sceneFrom=null, sceneBefore=null, sceneStart=null;
const eventNamed=title=>episodes.find(event=>event[0]===title);

// Scripts get their own dice, so a scene can be played again exactly up to where it stopped.
function diceFrom(seed) {
  return sceneCheckpoint.sceneRandom(seed).random;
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
let lastStorySound=-1;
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
  const pixelRatio = Math.min(devicePixelRatio, 2);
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

function begin(time) {
  dozing=null;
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
      rain:weatherAt(time+weatherStart).rain,moon:(1-Math.cos(islandClock(time,startHour,lunarStart).lunarAngle))/2,
      palmRoute:2,
      startedAt:Date.now(),
      from:sceneFrom,before:sceneBefore,startingLeftovers:leftovers,
    });
    rig.controller.facing=rig.controller.facing || 1;
    const {pace,darkness,startedAt,startingLeftovers}=sceneStart;
    const scenePalm=sceneStart.palmRoute===2 ? {x:195,y:350,route:2} : palmStash;
    pastime=createPastime(current[0],{rig,world:islandWorld,pace,mark:current[1],palm:scenePalm,
      darkness,skyHour:sceneStart.skyHour,evenings:Number.isFinite(sceneStart.skyHour),rain:sceneStart.rain,moon:sceneStart.moon,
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
    const worn=(keyframedBeats.get(kind) ?? []).find(sprite=>sprite.p!==prop &&
      sprite.wear?.[0]<=end && sprite.wear?.[1]>=end-1.2);
    // Anything still in hand or on his head as the story closes stays there until he packs up.
    const closing=Math.min(end-1.2,staging?.pack ?? end);
    const keeps=(keyframedBeats.get(kind) ?? []).filter((sprite,index,all)=>{
      const span=sprite.hold ?? sprite.wear;
      return span && !sceneEffects.has(sprite.p) && span[0]<=end && span[1]>=closing &&
        !all.some(other=>other!==sprite && other.p===sprite.p && (other.hold ?? other.wear ?? other.k?.[0])?.[0]>=span[1]-.01);
    });
    const returnWear=keeps.find(sprite=>sprite.p===prop && sprite.wear);
    const alongside=keeps.filter(sprite=>sprite.hold && sprite.p!==prop);
    const pickup=held ? null : groundProps.findLast(sprite=>Math.abs(sprite.k.at(-1)[1])<=55);
    const collect=prop && (pickup || held || Number.isFinite(carryRoute?.packAt) && !groundProps.length);
    catalogStaging={end,keeps,added:expansion.added,pickup:collect ? pickup : null,returnProp:collect ? prop : null};
    if(collect || carryRoute) carryRoute={...carryRoute,basePackAt:end,worn,returnWear,alongside,
      returnProp:collect ? prop : null,packAt:collect ? Math.max(end,oldPack)+expansion.added+1.3 : Infinity};
  }
  returnLeg = false;
  carryingProp = false;
  legStartedAt = 0;
  // Scenes end when their own action does. This only caps one that never arrives.
  duration = stories.has(current[0]) ? (staging?.safetyLimit ?? 90)+(expansion?.added ?? 0) : paceDuration;
  actStartedAt = null;
  stageMove = null;
  if(pickupLeg) locomotion.begin(palmStash.x,palmStash.y);
  else locomotion.begin(current[1]);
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
// its foot, and anything that hangs on it has to be placed with palmPoint.
const palmBox=[96,108,280,256], palmFoot=[196,342], palmGrowth=1.32;
const palmPoint=(px,py)=>[palmFoot[0]+(px-palmFoot[0])*palmGrowth,palmFoot[1]+(py-palmFoot[1])*palmGrowth];

function drawPalm(ctx) {
  const [left,top]=palmPoint(palmBox[0],palmBox[1]);
  ctx.drawImage(palmArt,left,top,palmBox[2]*palmGrowth,palmBox[3]*palmGrowth);
}

// Everything that stands between the viewer and the stash.
function drawPalmInFront() {
  drawStill(ctx,'palm '+holiday?.tag,pen=>{
    drawPalm(pen);
    drawHolidayTrim(pen,holiday?.tag);
  },[30,10,450,400]);
}

function coast(time,weatherTime,weather,phases,clock) {
  // The painting, its clean sky and the patch of sand under the old palm never change. The clouds and the
  // overcast stay above the horizon, so the sand can go down before them.
  drawStill(ctx,'painting',pen=>{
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
  },[0,0,width,height]);
  drawClouds(ctx,driftingClouds,weather,phases,clock);
  drawOvercast(ctx,weather);
  const liveSea=Boolean(drawSea?.(ctx,weather,phases));
  if(!liveSea) drawOcean(ctx,background,weatherTime,weather,phases);
  poseRaft(phases,weather,pastime?.raft);
  drawRaftReflection(ctx);
  // At night his fire or lantern decides which way shadows fall (nightfall.js).
  const shade=nightShade(islandWorld,clock,time,weather);
  drawPalmShadow(ctx,shade,weather);
  drawShadows(ctx,shade,weather);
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
  if (kind==='fin' || kind==='whale' || kind==='ship' || waterMotions.has(motion) && y>ground+12) {
    waterfallRipples(px+dx,y+7,t);
  }
  if (['crab','castle','fire','pumpkin','plank'].includes(kind) && y>ground-16) {
    castProp(ctx,kind,px+dx,y,s,a,{opacity:envelope});
  }
  const depth = kind==='ship' || kind==='whale' || kind==='fin' ? stageSize(y) : 1;
  drawProp(ctx,kind,px+dx,y,s*depth,a,envelope,t*13);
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
  if(dozing.woke!==null) return;
  const started=story.pastime ? story.pastime.breathAt : dozing.since+Math.floor((now-dozing.since)/breathLength)*breathLength;
  const age=(story.pastime ? story.time : now)-started;
  story.lungs=lungs(age);
  if(age>1.9 && dozing.out!==started) {
    dozing.out=started;
    const [px,py]=story.lying ? [x-40*story.face,locomotion.controller.y-28] : [story.headAt.x+15*story.face,story.headAt.y-8];
    dozing.puffs.push({x:px,y:py,face:story.face,born:now});
  }
}

function drawSleep(ctx,now,darkness) {
  if(!dozing) return;
  const waking=dozing.woke===null ? 1 : 1-ease((now-dozing.woke)/.5);
  for(const {x:px,y:py,face,born} of dozing.puffs) {
    const age=(now-born)/5;
    if(age<0 || age>=1) continue;
    drawProp(ctx,'zzz',px+face*(13*age+2.5*Math.sin(age*6)),py-30*age,.72+.5*age,face*.12*Math.sin(age*5),
      mix(.95,.38,darkness)*ease(age/.18)*(1-ease((age-.55)/.45))*waking);
  }
}

// Settle into each new pose, then breathe, rather than snapping to a still.
// His sleeping body, awake. The head is cut from his sitting picture along the beard and hair, and
// tips about the neck, so he can look up at the sky or down at the sand without changing his seat.
const restingBodyCut=[[-40,6],[-40,-47],[-11.5,-48.4],[-9.4,-46.9],[-6.2,-45.6],[-4.6,-44.2],[-4.6,-38],[-1,-33.6],[3.4,-33.6],
  [5.6,-36.4],[6.2,-38.8],[7.4,-40.6],[9.6,-39.4],[40,-39.4],[40,6]];
const restingHeadCut=[[-22,-66],[-22,-42.4],[-11.6,-41.9],[-9.4,-42.6],[-8.2,-44.2],[-6.7,-43.7],[-6.5,-41.6],[-5.6,-40.1],[-3.4,-38.3],
  [-1.6,-37.4],[1,-36.6],[4.4,-35.8],[7.6,-38],[16,-42],[16,-66]];
let headTilt=0, tiltedAt=0;
function drawResting(target,frame,groundBook) {
  const [lean,shut]=restingLooks[frame], now=elapsed ?? 0, gap=now-tiltedAt;
  const aim=lean+.025*Math.sin(now*.53)+.018*Math.sin(now*.31+2)+(story=>story ? story.nod ?? 0 : 0)(pastime);
  headTilt=gap<0 || gap>.6 ? aim : headTilt+(aim-headTilt)*Math.min(1,gap*4.5);
  tiltedAt=now;
  // His throat, in the shade of the beard. In the sleeping picture his chin covers it.
  const throat=target.createLinearGradient(0,-41,0,-33);
  const stone=outfits[wearing]?.stone;
  throat.addColorStop(0,stone ? '#4c4c4a' : '#7d3420');throat.addColorStop(1,stone ? '#858581' : '#c96339');
  target.fillStyle=throat;
  target.beginPath();polygon(target,[[-5,-45],[-5,-37.4],[-1.2,-33.2],[3.8,-33.2],[6,-35.8],[6.8,-39.4],[4,-45]]);target.fill();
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
    target.fillStyle=stone ? '#93938f' : '#df7743';
    target.beginPath();target.ellipse(1.2,-48.3,2,2.1,.1,0,7);target.ellipse(4.25,-48,.7,1.15,.1,0,7);target.fill();
    target.strokeStyle=stone ? '#2c2c2b' : '#33140f';target.lineWidth=.55;target.lineCap='round';
    target.beginPath();target.moveTo(-.5,-47.9);target.quadraticCurveTo(1.1,-46.2,2.8,-47.5);target.stroke();
    target.beginPath();target.moveTo(3.9,-47.5);target.lineTo(4.7,-47.3);target.stroke();
  }
  target.restore();
}

function breathe(ctx,story,acting) {
  const land=Math.max(0,1-story.sincePose/.2);
  const tall=1-.045*Math.sin(Math.PI*land)*land+(story.lungs===undefined ? .006*Math.sin(acting*2.5) : .022*story.lungs);
  ctx.translate(0,story.dy);
  ctx.scale(direction*story.face*(2-tall),tall);
}

function drawRodPose(ctx,story) {
  if(story.lineOut && story.rodFrame<2) {
    // The painted float stays off the rod while the real one is in the water.
    ctx.beginPath();ctx.rect(-29.5,-140,140,160);ctx.clip();
  }
  fishingPose(ctx,story.rodFrame);
}

// Paints his fingers again on top of whatever they are closed around.
function drawFingers(ctx,story,acting,outline) {
  const rig=locomotion.controller;
  ctx.save();
  if(story.walking) {
    ctx.translate(story.hand.x,story.hand.y);ctx.scale(direction,1);
    ctx.beginPath();polygon(ctx,outline);ctx.clip();
    ctx.scale(direction,1);ctx.translate(-story.hand.x,-story.hand.y);
    rig.render(ctx);
  } else if(!story.turning) {
    ctx.translate(x+story.lean+story.dx,rig.y);
    breathe(ctx,story,acting);
    ctx.beginPath();polygon(ctx,outline);ctx.clip();
    actingBooks[story.pose[0]](ctx,story.pose[1]);
  }
  ctx.restore();
}


// Lying back is put together from pictures he already has: the bent legs he sits with, so they
// stay where they are as he leans back, and his upper body from a standing pose, laid down.
// Each outline is cut close to the paint, in the picture's own units.
const restingLegs=[[-17,3],[-17,-12],[-14,-16],[-9.8,-20.6],[-5.6,-23.5],[-1.5,-24.4],[2,-23.4],[4.8,-21],[5.8,-20],
  [8.6,-21.7],[13,-25.6],[17,-27.5],[25,-24],[36,-6],[36,3]];
const restingBody={
  // Hands on his belly.
  belly:{frame:['hands',0],cut:[[-30,-95],[30,-95],[30,-37],[4,-37],[3,-40.4],[-3,-40.4],[-2.4,-30],[-5,-26],[-7.5,-21.3],
    [-9.5,-25.6],[-11.5,-25.6],[-14.2,-28],[-13.2,-31],[-10,-38],[-12,-36],[-30,-36]]},
  // One hand behind his head, the other on his knee.
  pillow:{frame:['play',5],cut:[[-30,-95],[30,-95],[24,-26],[12.5,-26],[13.2,-35],[11.3,-39.5],[9.5,-42],[-1.5,-41.6],[-1.5,-32],
    [-4,-28],[-5.5,-23.3],[-8,-27.6],[-10,-27.6],[-13,-30],[-12,-33],[-8.8,-41],[-30,-42]]},
};
let lyingFlat, lyingFull;

function cutOut(ctx,outline,[book,frame]) {
  ctx.save();
  ctx.beginPath();
  polygon(ctx,outline);
  ctx.clip();
  actingBooks[book](ctx,frame);
  ctx.restore();
}

// On his back with something over his eyes. He is painted once, then copied in thin slices that
// stand taller over his ribs, so his chest rises and the rest of him stays put.
function drawLying(ctx,{lying,face,lungs=0,riders=[]}) {
  const {frame,cut}=restingBody[lying.pose], left=-62, top=-44, wide=106, high=58;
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
  cutOut(flat,restingLegs,['ground',1]);
  flat.translate(-12,-9);
  flat.rotate(-1.5);
  flat.scale(.84,.95);
  flat.translate(0,42);
  cutOut(flat,cut,frame);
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
  const cover=lying.cover ?? (lying.hat ? 'straw-hat' : null);
  if(cover==='straw-hat') drawProp(ctx,'straw-hat',-42,-11-.8*lungs,.98,-1.42+.05*lungs);
  else if(cover==='book') drawProp(ctx,'book',-41,-14-.8*lungs,.8,-.08+.04*lungs);
  else if(cover==='cloth') drawProp(ctx,'cloth',-40,-12-.6*lungs,.85,-.25+.04*lungs);
  ctx.restore();
}

function actor(...how) {
  const hidden=how.at(-1), story=how.at(-2);
  if(!hidden) castHim(ctx,x+(story && !story.walking ? story.dx : 0),locomotion.controller.y,pen=>paintHim(pen,...how));
  paintHim(ctx,...how);
}

function paintHim(ctx, walking, acting, cue, prop, settle, guest, motion, effect, story, hidingAtPalm) {
  const [book, frame] = story?.pose || settle>.5 && acting>0 && reactingPose(guest,motion,effect)
    || actingPose(cue, acting, duration-elapsed);
  const [handX, handY] = grips[book][frame];
  ctx.save();
  ctx.translate(x+(story?.lean ?? 0)+(story && !story.walking ? story.dx : 0),locomotion.controller.y);
  if(story?.lying) {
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
    ctx.restore();
    locomotion.controller.render(ctx);
    return;
  }
  if(story) breathe(ctx,story,acting);
  else ctx.scale(direction,1);
  if(story?.turning) {
    turnFront(ctx,0);
  } else if(story?.rodFrame!==undefined && !fishing) {
    drawRodPose(ctx,story);
  } else if (fishing) {
    const pose = story ? fishingFrame(story.time) : acting < .28 ? 0 : acting < .6 ? 1 : acting < .83 ? 2
      : acting > 2.4 && acting < 2.72 ? 0 : acting > 2.72 && acting < 3.1 ? 1 : 3;
    fishingPose(ctx,pose);
  } else {
    actingBooks[book](ctx,frame);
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
      locomotion.begin(destination);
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
      locomotion.begin(destination+move[1],ground,move[2],move[3]);
      travel=locomotion.advance(elapsed-legStartedAt);
    }
  }
  const strolling=pastime ? pastime.walking : stageMove!==null && !returnLeg && travel.arrivedAt===null;
  if(carryRoute && !returnLeg && acting>=carryRoute.packAt) {
    legStartedAt=elapsed-(acting-carryRoute.packAt);
    returnLeg=true;
    carryingProp=true;
    locomotion.begin(palmStash.x,palmStash.y);
    travel=locomotion.advance(elapsed-legStartedAt);
    acting=0;
  }
  if(returnLeg && travel.arrivedAt!==null && elapsed-legStartedAt>=travel.arrivedAt+stashPause) {
    carryingProp=false;
    const walkEnd=legStartedAt+travel.arrivedAt+stashPause+sceneGap*.3;
    const clearEnd=catalogStaging ? actStartedAt+catalogStaging.end+catalogStaging.added+catalogExitTime : 0;
    duration=Math.min(duration,Math.max(walkEnd,clearEnd));
  }
  x=locomotion.controller.x;
  direction=locomotion.controller.facing;
  const story=pastime ? pastime.story() : acting>0?storyState(current[0],acting):null;
  if(story) {
    const rig=locomotion.controller;
    story.anchorX=destination;
    story.catalog=catalogStaging;
    if(catalogStaging?.pickup && story.time>=catalogStaging.end) {
      const pose=storyPoses[story.time<catalogStaging.end+.65?'crouch':'offer'];
      const [book,frame]=pose;
      const [hx,hy]=grips[book][frame];
      story.pose=pose;
      story.grip=[hx*story.face,hy];
    }
    story.walking=strolling;
    story.flip=strolling ? direction : story.face;
    if(!strolling && story.pose[0]==='ground' && restingLooks[story.pose[1]]) {
      const dx=story.head[0]-restingNeck[0], dy=story.head[1]-restingNeck[1], c=Math.cos(headTilt), s=Math.sin(headTilt);
      story.head=[restingNeck[0]+dx*c-dy*s,restingNeck[1]+dx*s+dy*c];
    }
    const socket=(name,[offsetX,offsetY])=>strolling && rig.getCurrentFrame().anchors[name] ?
      rig.getSocketWorldPosition(name) : {x:x+story.dx+offsetX,y:rig.y+story.dy+offsetY};
    story.hand=socket('handR',story.grip);
    story.headAt=socket('head',[story.head[0]*story.face,story.head[1]]);
    if(strolling && rig.getCurrentFrame().anchors.head) story.headAt.y-=10;
    story.holdAt=(p,size,angle=0)=>{
      const [book,frame]=strolling ? ['walk',''] : story.pose;
      const held=placeHeld(p,book,frame,size,angle);
      return strolling ? {...held,x:story.hand.x+held.x*direction,y:story.hand.y+held.y} :
        {...held,x:x+story.dx+(held.x+story.lean)*story.face,y:rig.y+story.dy+held.y};
    };
    const armed=story.hasRod || keyframedBeats.get(story.kind)?.some(({p,hold})=>p==='rod' && hold && story.time>=hold[0] && story.time<hold[1]);
    const fishingPause=isFishingStory(story.kind) && story.extra?.pose;
    const tangled=story.kind==='tangled_line';
    const atStash=pastime?.palmPassing && x<245 && rig.y<370;
    if(!strolling && !story.turning && !atStash && (armed || fishingPause || tangled)) {
      story.rodFrame=tangled && story.time>2.5 && story.time<4.5 ? 1 : rodFrames[story.pose.join('')];
      if(story.rodFrame!==undefined) {
        const [tipX,tipY]=rodTips[story.rodFrame];
        story.rodTip={x:x+story.dx+tipX*story.face,y:rig.y+story.dy+tipY};
        story.lineOut=pastime ? pastime.lineOut : keyframedBeats.get(story.kind)?.some(({line})=>line && story.time>=line[2] && story.time<line[3]) ||
          tangled && story.time>.95 && story.time<8.65;
      }
    }
    watchSleep(story,elapsed);
    story.drawFingers=(target,outline)=>drawFingers(target,story,acting,outline);
  }
  if(!story) dozing=null;
  const holding=pastime ? pastime.held.length>0 : story ? keyframedBeats.get(story.kind)?.some(({hold})=>hold && story.time>=hold[0] && story.time<hold[1]) :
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
  weatherPhases = advanceWeatherPhases(weatherPhases, previousWeatherTime, weatherTime, weather);
  previousWeatherTime = weatherTime;
  if (soundscape) {
    soundscape.weather({...weather,darkness:clock.darkness});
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
  coast(time,weatherTime,weather,weatherPhases,clock);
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
      ctx.fillStyle=i%2?'#4c3a35':'#f6dfad';
      const move=i===0?ease((effect-2.3)/.8):0;
      ctx.fillRect(destination+20+i*6+move*5,ground-12-i%2*3-move*3,2.7,5);
    }
  }
  const luminous = ['ufo','jelly','star','notes'].includes(guest);
  const releasedFromHand = Boolean(prop) && (cue==='throw' || (prop===guest && handMotions.has(motion)));
  const payoffOpacity = (releasedFromHand ? 1 : ease(effect*2))*settle;
  if(!story && !returnLeg) stagePropsBeforeArrival(ctx,current[0],destination,ground,elapsed);
  if(returnLeg) {
    const kind=stories.get(current[0])?.[0], since=elapsed-legStartedAt;
    if(kind==='gambit' && since<catalogExitTime) {
      // The crab makes off with the stolen piece.
      const thief=catalogPropExit({p:'crab'},[destination+172,ground-1,.92,0],since,'under',destination,ground);
      ctx.save();
      if(thief.waterline) {ctx.beginPath();ctx.rect(0,0,width,thief.waterline);ctx.clip();}
      drawProp(ctx,'crab',thief.x,thief.y,.92,0,1,elapsed*11);
      ctx.restore();
    }
    if(catalogStaging && keyframedBeats.has(kind)) {
      const leftovers={kind,time:elapsed-actStartedAt-catalogStaging.added,
        grip:[0,0],face:1,anchorX:destination,leftover:true,catalog:catalogStaging};
      storyEvent(ctx,leftovers,destination,ground,1,false);
      storyEvent(ctx,leftovers,destination,ground,1,true);
    } else if(since<2.4 && keyframedBeats.has(kind)) {
      storyEvent(ctx,{kind,time:(carryRoute.basePackAt ?? carryRoute.packAt)+since,grip:[0,0],face:1,anchorX:destination,leftover:true},
        destination,ground,1-ease(since/2.4),false);
    }
  }
  if(!story && effect>0 && !luminous) payoff(guest,motion,destination,effect,payoffOpacity,
    release);
  const hidingAtPalm=pastime ? pastime.hidden : Boolean(carryRoute && locomotion.controller.y<350 && x<=palmStash.x+13 &&
    ((pickupLeg || returnLeg) && travel.arrivedAt!==null || carryingProp && !returnLeg && elapsed-legStartedAt<.27));
  actor(travel.moving || strolling,acting,cue,prop,settle,guest,motion,effect,story,hidingAtPalm);
  if(carryingProp && !story && !hidingAtPalm) {
    const rig=locomotion.controller;
    const hand=rig.getCurrentFrame().anchors.handR ? rig.getSocketWorldPosition('handR') :
      {x:x+direction*11,y:rig.y-42};
    const head=rig.getCurrentFrame().anchors.head ? rig.getSocketWorldPosition('head') :
      {x,y:rig.y-72};
    const take=returnLeg ? carryRoute.returnWear : null;
    const headOffset=seatHat(take?.p ?? carryRoute.prop,{walking:true},take?.o);
    const point=take || carryRoute.wear && !returnLeg ?
      {x:head.x+headOffset[0]*direction,y:head.y-10+headOffset[1]} : hand;
    const burden=returnLeg ? carryRoute.returnProp ?? carryRoute.prop : carryRoute.prop;
    const burdenSize=take?.wear[2] ?? carryRoute.scale ?? .9, burdenAngle=take?.wear[3] ?? carryRoute.angle ?? 0;
    let grip;
    if(point===hand) {
      grip=placeHeld(burden,'walk','',burdenSize,burdenAngle);
      point.x+=grip.x*direction;point.y+=grip.y;
    }
    drawProp(ctx,burden,point.x,point.y,direction*burdenSize,direction*burdenAngle);
    if(returnLeg) for(const {p,hold:[,,size,angle=0],o:[dx,dy]=[0,0]} of carryRoute.alongside ?? []) {
      drawProp(ctx,p,point.x+dx*direction,point.y+dy,size*direction,angle*direction);
    }
    if(grip) {
      const at=rig.getSocketWorldPosition('handR') ?? hand;
      drawFingers(ctx,{walking:true,hand:{x:at.x,y:at.y}},0,grip.cover);
    }
    if(returnLeg && carryRoute.worn) {
      const {p,wear:[,,size,angle=0],o}=carryRoute.worn, [dx,dy]=seatHat(p,{walking:true},o);
      drawProp(ctx,p,head.x+dx*direction,head.y-10+dy,size*direction,angle*direction);
    }
  }
  const behindPalm=x<320 && (locomotion.controller.y<=350 || pastime?.palmPassing && locomotion.controller.y<370);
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
  const lights=nightLights(islandWorld,clock.darkness,time,weather);
  drawSkyLights(ctx,clock,time,weather,sky=>{
    drawClouds(sky,driftingClouds,weather,weatherPhases,clock);
    drawClouds(sky,driftingClouds,weather,weatherPhases,clock);
    sky.globalAlpha=1;
    drawPalm(sky);
    drawCamp(sky,islandWorld,y=>y===0);
    drawHut(sky,islandWorld,'rear',pastime?.hut);
    drawHut(sky,islandWorld,'front',pastime?.hut);
    if(story) {
      pastime?.drawBirdsBehindPalm(sky);
      pastime?.drawBack(sky);
      brush=sky;
      storyEvent(sky,story,x,ground,settle,false);
      brush=ctx;
    }
  },lights);
  // After the dark is laid over everything, or it would be lost at night.
  drawSleep(ctx,elapsed,clock.darkness);
  // A lamp or fire farther back than he is stays behind him, flames and glow alike.
  const lamp=islandWorld.nightLight, lampFoot=lamp?.lit && !lamp.held && nightFoot(lamp);
  if(lampFoot && !behindPalm && lampFoot.y<locomotion.controller.y-4 && Math.abs(nightPosition(lamp).x-x)<70) {
    const glowWith=part=>pen=>{brush=pen;drawNightGlow(pen,islandWorld,clock.darkness,time,weather,part);brush=ctx;};
    behindHim(ctx,glowWith('light'),'screen');
    behindHim(ctx,glowWith('flames'));
  } else drawNightGlow(ctx,islandWorld,clock.darkness,time,weather);
  drawLitEdges(ctx,lights,skyEdgeLight(clock,weather),behindPalm);
  drawHolidayGlow(ctx,holiday?.tag,clock.darkness,time);
  if(story) storyEvent(ctx,story,x,ground,settle,true);
  if (!story && effect>0 && luminous) payoff(guest,motion,destination,effect,payoffOpacity,
    release);
  if(prop==='lamp' && acting>0 && !story) {
    const grip=handFor(cue,acting,duration-elapsed);
    glow(x+grip.offsetX*direction,ground+grip.offsetY,33,'rgba(255,201,121,'+(.52*settle)+')');
  }
  if(story && typeof drawThoughtBubble==='function') drawThoughtBubble(ctx,pastime,story);
  drawWeather(ctx,weatherTime,weather,'foreground',weatherPhases);
  ctx.restore();
  if(inspect!==null) {
    document.documentElement.dataset.rendered = tag || 'daily';
    window.driftwoodInspection={...locomotion.controller.getTelemetry(), acting:acting>0,
      actionTime:acting, carryingProp, pickupLeg, returnLeg};
  }
  if(!sceneAudit) requestAnimationFrame(draw);
}

const grid = [0,1/3,2/3,1];
const rows = [0,.5,1];
const walkBook = loadFlipbook('assets/walk-cycle.png',Array.from({length:13},(_,i)=>i/12),null,null,[0,.25,.5,.75,1],{
  landmarks:castawayLandmarks.walk,referenceBodyHeight:castawayLandmarks.standingHeight,
});
const frontBook = loadFlipbook('assets/turn-front.png',[0,1],null);
const fishBook = loadFlipbook('assets/fishing.png',[0,455/2160,980/2160,1665/2160,1],
  [262,740,1230,1800].map(x=>x/2160), .85, [0,1], {
    // The cast tip extends over the next cell. Keep it with the casting pose,
    // then omit the painted dangling bobber where the live line takes over.
    fragments:{2:[[980,0,717,72],[980,72,685,640]],3:[[1665,77,495,351],[1665,428,458,284]]},
  });
const pivots = {
  hands: [263,725,1263,275,728,1267],
  play: [263,770,1279,225,767,1279],
  ground: [234,731,1202,235,744,1269],
};
const actionSheets = Object.fromEntries(['hands','ground','play'].map(name =>
  [name,loadFlipbook('assets/'+name+'.png',grid,pivots[name].map(x=>x/1536),
    name==='ground'?.60:.45,rows,name==='hands'?{
      landmarks:castawayLandmarks.idle,referenceBodyHeight:castawayLandmarks.standingHeight,
    }:{})]));
const moveDownBook=loadFlipbook('assets/move-down-v2.png',grid,[260,735,1284,260,772,1284].map(x=>x/1536),.45,rows)
  .then(book=>{for(const [frame,factor] of [[3,.94],[4,.9],[5,.86]]) book.frames[frame].drawScale*=factor; return book;});
const moveArmsBook=loadFlipbook('assets/move-arms.png',grid,[256,741,1233,257,738,1249].map(x=>x/1536),.45,rows);
const moveWorkBook=loadFlipbook('assets/move-work.png',grid,[250,717,1245,240,712,1219].map(x=>x/1536),.45,rows);
const moveRestBook=loadFlipbook('assets/move-rest.png',grid,[230,740,1254,275,742,1260].map(x=>x/1536),.52,rows)
  // The stretch was painted smaller than the pictures either side of it.
  .then(book=>{book.frames[3].drawScale*=1.15; return book;});
// Where his open collar cannot be seen, so a bib never lands on the hole in his shoulder or on his elbow.
for(const [book,hidden] of [[moveDownBook,[1]],[moveWorkBook,[1,4,5]],[moveRestBook,[4]]])
  book.then(({frames})=>{for(const frame of hidden) frames[frame].chestHidden=true;});
const preferences = Promise.resolve().then(() => window.dd?.get())
  .then(raw => islandRecord.settings(raw)).catch(() => islandRecord.settings());
// Every screen shows the same island. Only the main one keeps the record.
const continueHistory=params.get('continue')==='1' && Boolean(window.dd?.history);
const sameIsland=params.has('continue') && Boolean(window.dd?.history);
const episodeHistory=sameIsland ? window.dd.history().then(raw => islandRecord.history(raw)).catch(() => ({})) : Promise.resolve({});
const seaReady = background.decode().then(()=>loadSea(background));
Promise.all([background.decode(), preferences, episodeHistory, walkBook, fishBook,
  ...Object.values(actionSheets),moveDownBook,moveArmsBook,moveWorkBook,moveRestBook,frontBook,worldArtwork(),cleanSand.decode(),cleanSky.decode(),palmArt.decode(),raftArt.decode(),lowRocks.decode(),
  driftingClouds.decode(),loadAddedPoses(),seaReady]).then(([, settings, history, walk, fish, hands, groundBook, play, moveDown, moveArms, moveWork, moveRest, front, ...rest]) => {
  drawSea=rest.at(-1);
  const addedBooks=rest.at(-2);
  rigRaft(raftArt);
  cutFronds(palmArt);
  turnFront=front;
  measureForClothes(...[walk,hands,front,groundBook,play,fish,moveDown,moveArms,moveWork,moveRest,...addedBooks.map(([,book])=>book)].map(({sheet,frames})=>({sheet,frames})));
  makeLocomotion=()=>createLocomotion(walk,hands,front,ground);
  locomotion=makeLocomotion();
  fishingPose = fish;
  actingBooks = {...Object.fromEntries(addedBooks),hands,play,moveDown,moveArms,moveWork,moveRest,ground(target,frame) {
    if(restingLooks[frame]) return drawResting(target,frame,groundBook);
    if(frame!==0) return groundBook(target,frame);
    target.save();
    target.translate(0,5.5);
    groundBook(target,frame);
    target.restore();
  }};
  // Easy is the default, a little quicker than relaxed, which is there for anyone who wants it slower.
  const frequency = settings?.frequency ?? 'easy';
  paceDuration = {relaxed: 24, easy: 19.8, lively: 20, wild: 17}[frequency] ?? 19.8;
  sceneGap = {relaxed: 4, easy: 3.15, lively: 2.8, wild: 2}[frequency] ?? 3.15;
  caption.hidden = !settings?.showHud;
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
      islandWorld=restored.world;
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
  const possible=(title,darkness)=>pastimes.get(title).when?.(islandWorld,darkness) ?? true;
  pick = makeDirector(Math.random, today, frequency, episodes, history, saveHistory, possible);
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
