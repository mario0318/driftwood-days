'use strict';

// Forty minutes from one midnight to the next, so an afternoon lasts about as long as it should.
const islandDaySeconds=2400;
const lunarCycleDays=29.53;

function skyStartAt(timestamp) {
  const days=timestamp/1000/islandDaySeconds;
  const day=Math.floor(days);
  return { hour:(days-day)*24, lunarDay:day%lunarCycleDays };
}

function islandClock(seconds, startHour, lunarStart=0) {
  const hours=startHour+seconds*24/islandDaySeconds;
  const hour=hours%24;
  const sun=Math.sin((hour-6)*Math.PI/12);
  const darkness=1-ease((sun+.24)/.73);
  const dusk=Math.max(0,1-Math.abs(sun-.13)*3)*.83;
  const lunarDay=((lunarStart+hours/24)%lunarCycleDays+lunarCycleDays)%lunarCycleDays;
  const lunarAngle=2*Math.PI*lunarDay/lunarCycleDays;
  const moonrise=6+lunarDay*24/lunarCycleDays;
  const across=(hour-moonrise+48)%24;
  const moonRoute=Math.min(1,across/12);
  const moonHeight=Math.max(0,Math.sin(Math.PI*moonRoute));
  const moonX=880-moonRoute*800;
  const moonY=233-moonHeight*180;
  const illumination=(1-Math.cos(lunarAngle))/2;
  const sunlight=Math.max(0,sun);
  const moonlight=(1-sunlight)*darkness*moonHeight*illumination;
  const sunRoute=Math.max(0,Math.min(1,(hour-6)/12));
  const sunX=900-sunRoute*840, sunY=261-sun*430;
  return { hour, darkness, dusk, lunarAngle, moonX, moonY, moonHeight, moonRoute, sunlight, moonlight,
    sunUp:sun, sunRoute, sunX, sunY };
}

// ---------------------------------------------------------------------------------------------------
// The light model. Everything that has to do with light asks here: shadows, lit edges, the grade laid
// over the picture, the color of the sky and the sea, and the glitter on the water. Nothing else works
// out a direction or a strength of its own.
//
// The sun and the moon are far away. At any moment there is one of them, or neither, and it gives the
// whole island one direction: a shadow leans "across" and "along" the sand by so much for every unit of
// height, wherever its owner stands. The two are never mixed. The sun's shadows are gone when it touches
// the sea and the moon's only begin once the afterglow has faded.
//
// They cross the sky behind the island on a circle tipped 22 degrees, so a shadow always comes a little
// toward the viewer, by the same amount all day, and swings from the left in the morning to the right in
// the evening. That is what a real sun does on a day as long as its night.
const lightRules={
  tilt:Math.cos(22*Math.PI/180), along:.155, longest:2.3, lampLongest:1.8, // slant of a shadow for each unit of height
  sunFull:.16, sunDepth:.31, sunHigh:.12, moonDepth:.37,   // how dark, by how high the sun stands
  moonAfter:-.05, moonSpan:.2,                             // the moon waits for the afterglow
  lampAfter:-.02, lampSpan:.22, moonHides:[.04,.15],       // a flame decides only without sun or moon
  lampDepth:.84, nightFills:.13, moonFills:.16, ground:2.6,                // "ground" is how much the view flattens the sand
};

// A length that grows like the real thing but never runs off to infinity at the horizon.
const longShadow=(value,most)=>value/Math.sqrt(1+(value/most)**2);

// The direction of a far light, from how far along its path it is (0 rising on the right, 1 setting on the left).
function farLight(route) {
  const turn=Math.PI*route, up=Math.max(1e-4,Math.sin(turn)), side=Math.cos(turn);
  const long=Math.hypot(side,.3+up);
  return {across:-longShadow(side/(up*lightRules.tilt),lightRules.longest),along:lightRules.along,
    toward:[side/long,-(.3+up)/long]};
}

// How much of a near light is left at a distance: close to an inverse square, brought smoothly to nothing
// at its reach so that no edge can be seen.
function lampFalloff(distance,reach) {
  const inside=Math.max(0,1-(distance/reach)**2);
  return inside*inside/(1+(distance/(reach*.46))**2);
}

// The slant of the shadow of a thing standing at x on sand at "level". For the sun and the moon it is the same
// everywhere. A flame sits among the things, so there each shadow runs straight away from it. A thing further
// away is lit from lower down, so its shadow is longer, fainter and softer.
function shadowSlant(light,x,level) {
  if(light.far) return {across:light.across,along:light.along,fade:1};
  const dx=x-light.x, dy=(level-light.y)*lightRules.ground, away=Math.hypot(dx,dy) || 1;
  const lean=lightRules.lampLongest*(1-Math.exp(-away/(lightRules.lampLongest*light.height)));
  const lit=light.power*lampFalloff(away,light.reach);
  let fade=lit/(lit+lightRules.nightFills)*ease((away-8)/16);
  if(light.beam) {
    // A flashlight lights nothing outside its beam.
    const ahead=dx*light.beam.way, side=Math.abs(level-light.y-ahead*light.beam.slope);
    fade*=ease((ahead-6)/24)*(1-ease((side-8-ahead*.13)/(6+ahead*.05)));
  }
  return {across:dx/away*lean,along:dy/away*lean/lightRules.ground,fade};
}

// What the light does to the picture at each height of the sun (its sine: 1 at noon, 0 on the horizon).
// "top", "low" and "ground" multiply the sky overhead, the sky at the horizon and the island and sea.
// The "sky" rows give the painted sky a hue, with a strength, and leave its clouds and brush strokes alone.
const lightTable=[
  // height, top,         low,          ground,       sky top,           sky middle,        sky horizon,       sea hue,        sea
  [-.42,[ 54, 68,118],[ 86,104,150],[114,130,170],[ 22, 36, 86,.62],[ 40, 58,106,.66],[ 62, 86,130,.66],[ .50, .78,1.16],.74],
  [-.28,[ 58, 70,124],[104,116,162],[124,134,174],[ 28, 42,100,.55],[ 66, 76,136,.72],[128,112,146,.82],[ .60, .80,1.16],.66],
  [-.16,[ 92,100,156],[166,154,180],[142,136,170],[ 38, 54,124,.50],[122, 96,150,.80],[214,124,104,.90],[ .82, .80,1.02],.55],
  [-.04,[142,138,184],[236,196,178],[206,164,156],[ 62, 74,156,.42],[190,112,136,.82],[250,132, 74,.94],[1.02, .84,1.12],.56],
  [ .08,[196,190,214],[255,232,206],[250,206,164],[ 84,104,190,.28],[226,152,130,.66],[255,166, 88,.90],[ .94, .88,1.18],.50],
  [ .25,[236,234,244],[255,250,238],[255,238,212],[ 90,130,210,.08],[214,190,170,.22],[255,214,150,.52],[ .90, .96,1.12],.24],
  [ .52,[255,255,255],[255,255,255],[255,255,255],[ 90,130,210,  0],[214,200,190,  0],[255,226,180,  0],[1.00,1.00,1.00],  0],
];
const mixAll=(a,b,k)=>Array.isArray(a) ? a.map((value,i)=>mixAll(value,b[i],k)) : mix(a,b,k);
function lightRow(up) {
  let i=1;
  while(i<lightTable.length-1 && lightTable[i][0]<up) i++;
  const from=lightTable[i-1], to=lightTable[i];
  return mixAll(from,to,Math.max(0,Math.min(1,(up-from[0])/(to[0]-from[0]))));
}
// A full moon lifts the night by this much, and a cover of cloud by a little and with less blue.
const moonLift=[[16,20,26],[28,32,34],[56,58,50]], cloudLift=[[20,18,2],[8,6,-12],[4,2,-14]];
// Rain hangs a gray wash in front of everything (drawWeather), so it needs more light behind it to stay readable.
const rainLift=[[26,26,22],[38,40,34],[62,64,52]];

// Everything about the light at this moment. "clock" is islandClock, "world" the island with its night light.
let lightMemo={};
function lightNow(clock,weather,world,time=0) {
  if(lightMemo.clock===clock && lightMemo.weather===weather && lightMemo.world===world && lightMemo.time===time) return lightMemo.light;
  const up=clock.sunUp, R=lightRules;
  // Cloud takes the edge off a shadow long before the rain takes all of it.
  const cover=ease((weather.passing-.15)/.65), clear=(1-.97*cover)*(1-.92*weather.rain);
  const phase=(1-Math.cos(clock.lunarAngle))/2;
  const night=1-ease((up+.4)/.44);
  // A half moon gives far less than half the light, but the eye makes up for much of that.
  const moon=phase**.75*ease(clock.moonHeight/.4)*ease((R.moonAfter-up)/R.moonSpan)*clear;
  const sun=ease(up/R.sunFull)*clear;
  const soft=.2+cover*.8;
  let key=null;
  if(up>0) key={kind:'sun',far:true,x:clock.sunX,y:clock.sunY,...farLight(clock.sunRoute),soft,
    strength:sun*(R.sunDepth+R.sunHigh*up),rim:sun*(1-ease((up-.2)/.5))*.5,
    color:[255,mix(168,236,ease(up/.5)),mix(96,196,ease(up/.5))]};
  else if(clock.moonHeight>0) key={kind:'moon',far:true,x:clock.moonX,y:clock.moonY,...farLight(clock.moonRoute),soft,
    strength:moon*R.moonDepth,rim:moon*.42,color:[186,208,250]};
  // With the sun gone and next to no moonlight, whatever he has lit decides the shadows.
  const alone=ease((R.lampAfter-up)/R.lampSpan)*(1-ease((moon-R.moonHides[0])/R.moonHides[1]));
  const lamp=alone>.005 && typeof lampShade==='function' ? lampShade(world,night,time,weather) : null;
  if(lamp) lamp.strength*=alone;
  const [,top,low,ground,skyTop,skyMiddle,skyLow,seaHue,seaMix]=lightRow(up);
  const lift=[top,low,ground].map((color,i)=>{
    // Under cloud there is no red or gold in a low sun's light.
    const gray=(color[0]+color[1]+color[2])/3, dull=.75*cover*(1-night);
    return color.map((value,j)=>Math.max(0,Math.min(255,mix(value,gray,dull)+
      night*(moonLift[i][j]*moon+cloudLift[i][j]*cover+rainLift[i][j]*weather.rain))));
  });
  const hues=[skyTop,skyMiddle,skyLow].map(color=>[...color.slice(0,3),color[3]*(1-.8*cover*(1-night))]);
  // What a shadow leaves: the light of the blue sky by day, much less of it by night.
  const shade=mixAll([66,72,112],[26,36,82],night);
  const glow=ease((up+.2)/.2)*(1-ease((up-.12)/.42))*clear;
  lightMemo={clock,weather,world,time,light:{up,night,cover,clear,moon,sun,phase,key,lamp,shade,glow,
    top:lift[0],low:lift[1],ground:lift[2],sky:hues,seaHue,seaMix,
    // By weak light the eye sees little color, and what it sees is blue. Moonlight gives some of it back.
    fade:night*(.66-.08*moon),
    // Light on the water, toward the viewer from the sun or the moon.
    glitter:key ? {x:key.x,strength:key.kind==='sun' ? clear*ease(up/.13)*(1-ease((up-.18)/.4)) : moon,
      color:key.kind==='sun' ? [1,.80,.50] : [.86,.94,1]} : null}};
  return lightMemo.light;
}

const rgb=(color,alpha=1)=>'rgba('+color.slice(0,3).map(Math.round).join()+','+alpha.toFixed(4)+')';

// The palm leans and swings with the wind. "lean" is how far its crown is to the right of where it is painted, "flutter"
// how far the tips of its leaves go up and down, "beat" the clock of the leaves. It is one pose for the tree (palm.js), for
// what hangs on it and for its shadow, so they always move together. Still, it is exactly the painting.
const palmCrown={x:307,y:128,reach:125,up:217}, palmFootAt=[191,345];
let palmPose={lean:0,flutter:0,beat:0};
function posePalm(phases,weather,moving=true) {
  if(!moving || !phases) {palmPose={lean:0,flutter:0,beat:0};return;}
  const {wind}=weather, beat=phases.leaf;
  palmPose={lean:13*wind**1.5+(1+5.2*wind)*(.65*Math.sin(beat*1.9)+.35*Math.sin(beat*3.07+1)),flutter:1.6+3.8*wind,beat:beat*2.7};
}
// How far a spot of the painted palm is from its place now. The same sum is done for every pixel in palm.js.
function palmSway(x,y) {
  const {lean,flutter,beat}=palmPose, up=Math.max(0,342-y)/214, bow=lean*up**1.7;
  const rx=x-palmCrown.x, ry=y-palmCrown.y, far=Math.hypot(rx,ry) || 1, ux=rx/far, uy=ry/far, out=Math.min(1.3,far/palmCrown.reach);
  // The leaves flutter and the trunk between them does not.
  const beside=Math.abs(x-293+1.05*(y-162))*.69, trunk=ease((y-140)/25);
  const free=ease((far-18)/52)*(1-trunk+trunk*ease((beside-12)/20))*ease((285-y)/45)*out**1.4;
  const wave=flutter*free*(.7*Math.sin(beat+2.7*ux+3.8*ux*uy)+.3*Math.sin(beat*2.3-out*3+4*uy));
  return [bow+.3*lean*free-uy*wave,.22*bow+ux*wave];
}
// A spot of the painted palm (palmPoint in shore.js), as the wind has it now.
function palmNow(px,py) {
  const [x,y]=palmPoint(px,py), [dx,dy]=palmSway(x,y);
  return [x+dx,y+dy];
}

// Its trunk as it is painted: [across, up, thick]. And its leaves, each from the crown to its tip, as [across, up, toward the
// viewer]. The painting shows how far across and up they go, and a crown is round, so some of them come forward and some go back.
const palmTrunkLine=[[191,0,40],[195,50,38],[203.5,81,35],[215.5,107,32],[234.5,130,29],[261,149,25],[282,166,19],[291.5,183,14],[307,212,9]];
const palmLeaves=[[159,190,-18],[206,262,-62],[190,142,48],[243,158,88],[292,276,-92],[415,207,-26],[389,131,46],[324,125,72],
  [236,206,-88],[368,214,-84]];
// Every leaf is a rib that rises and droops, with narrow leaflets down both sides, as triangles in the air.
const palmLeaflets=palmLeaves.flatMap(([tipX,tipUp,tipOut],leaf)=>{
  const from=[palmCrown.x,palmCrown.up,0], tip=[tipX,tipUp,tipOut], over=[mix(from[0],tipX,.55),Math.max(from[1],tipUp)+30,tipOut*.55];
  const rib=t=>from.map((value,i)=>(1-t)**2*value+2*t*(1-t)*over[i]+t*t*tip[i]);
  const long=Math.hypot(tipX-from[0],tipOut) || 1, sideX=-tipOut/long, sideOut=(tipX-from[0])/long, found=[], count=15;
  for(let i=0;i<count;i++) for(const side of [-1,1]) {
    const t=.1+.86*i/(count-1), [ax,ah,az]=rib(t), [bx,bh,bz]=rib(Math.min(1,t+.075)), [cx,,cz]=rib(Math.min(1,t+.2));
    const wide=(8+21*Math.sin(Math.PI*Math.min(1,t*.8+.16)))*(1+.16*Math.sin(i*2.7+leaf*1.9+side));
    found.push([[ax,ah,az],[bx,bh,bz],[cx+sideX*side*wide,ah-wide*.55,cz+sideOut*side*wide]]);
  }
  // The rib itself.
  for(let i=0;i<8;i++) {
    const [ax,ah,az]=rib(i/8), [bx,bh,bz]=rib((i+1)/8), thick=2.4-i*.22;
    found.push([[ax-sideX*thick,ah,az-sideOut*thick],[ax+sideX*thick,ah,az+sideOut*thick],[bx,bh,bz]]);
  }
  return found;
});
const palmShades={};
// Returns a picture of its shadow, 960 by 120 with its top at y 300, painted again only when the light has moved it enough to
// see. It lands where the light carries it, by the same rule as every other shadow. "shear" is what the wind adds: how far to
// the right each row goes for every unit it is below the foot, which moves the shadow of the crown as far as the crown itself.
// A flame is lower than the crown, so there only the trunk has a shadow on the sand.
function palmShadowSheet(light,scale) {
  const [baseX,baseY]=palmFootAt;
  const {across,along,fade}=shadowSlant(light,light.far ? palmCrown.x : baseX,baseY);
  if(fade<.01) return null;
  const blur=1.1+2.6*light.soft;
  const key=[light.kind,Math.round(across*palmCrown.up*2),Math.round(along*palmCrown.up*2),blur.toFixed(1),scale.toFixed(2)].join('|');
  const shade=palmShades[light.far ? 'sky' : 'lamp']??={key:'',sheet:document.createElement('canvas')};
  shade.fade=fade;
  shade.shear=light.far ? Math.round(palmPose.lean/(along*palmCrown.up)*100)/100 : 0;
  if(key===shade.key) return shade;
  const {sheet}=shade, w=Math.ceil(960*scale), h=Math.ceil(120*scale);
  if(sheet.width!==w || sheet.height!==h) {sheet.width=w;sheet.height=h;}
  const pen=sheet.getContext('2d');
  pen.setTransform(1,0,0,1,0,0);
  pen.clearRect(0,0,w,h);
  pen.setTransform(scale,0,0,scale,0,-300*scale);
  if(light.far) {
    // The trunk is close to the ground at its foot and high at its crown, so the edge softens on the way.
    pen.fillStyle='rgba(0,0,0,.92)';
    pen.filter='blur('+(.9*scale).toFixed(2)+'px)';
    paintTrunkShadow(pen,across,along);
    pen.fillStyle='rgba(0,0,0,.88)';
    pen.filter='blur('+(blur*scale).toFixed(2)+'px)';
    paintCrownShadow(pen,across,along);
  } else {
    const out=pen.createLinearGradient(baseX,baseY,baseX+across*190,baseY+along*190);
    out.addColorStop(0,'rgba(0,0,0,.9)');out.addColorStop(.35,'rgba(0,0,0,.5)');out.addColorStop(1,'rgba(0,0,0,0)');
    pen.fillStyle=out;
    pen.filter='blur('+(1.8*scale).toFixed(2)+'px)';
    paintTrunkShadow(pen,across,along);
  }
  pen.filter='none';
  shade.key=key;
  return shade;
}
const palmOnSand=([x,up,out],across,along)=>[x+across*up,palmFootAt[1]+along*up+out/lightRules.ground];
// The trunk is round, so from every side its shadow is as wide as it is thick, measured on the flat sand.
function paintTrunkShadow(pen,across,along) {
  const line=palmTrunkLine.map(([x,up])=>palmOnSand([x,up,0],across,along)), left=[], right=[], flat=lightRules.ground;
  line.forEach(([x,y],i)=>{
    const [ax,ay]=line[Math.max(0,i-1)], [bx,by]=line[Math.min(line.length-1,i+1)];
    const dx=bx-ax, dy=(by-ay)*flat, long=Math.hypot(dx,dy) || 1, half=palmTrunkLine[i][2]/2, nx=-dy/long*half, ny=dx/long*half/flat;
    left.push([x+nx,y+ny]);right.unshift([x-nx,y-ny]);
  });
  pen.beginPath();
  polygon(pen,[...left,...right]);
  pen.fill();
}
function paintCrownShadow(pen,across,along) {
  pen.beginPath();
  for(const corners of palmLeaflets) {
    const [a,b,c]=corners.map(corner=>palmOnSand(corner,across,along));
    // All the same way round, so that where they cross the shadow is whole.
    polygon(pen,(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0 ? [a,c,b] : [a,b,c]);
  }
  // Where the leaves and the nuts are close together no light comes through.
  const [x,y]=palmOnSand([palmCrown.x,palmCrown.up-8,0],across,along);
  pen.moveTo(x+19,y);
  pen.ellipse(x,y,19,8,0,0,Math.PI*2);
  pen.fill('nonzero');
}

// The sky behind the island: the sun while it is low enough to be in the picture, and the hue of the hour.
// Laid over the painted sky before anything stands in front of it.
function drawSun(ctx,light,clock) {
  if(clock.sunY<-60 || clock.sunY>300) return;
  const {up}=light, x=clock.sunX, y=clock.sunY, seen=light.clear;
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,960,253);ctx.clip();
  const low=1-ease(up/.4), warm=[255,mix(246,176,low),mix(220,92,low)];
  const halo=ctx.createRadialGradient(x,y,8,x,y,80);
  halo.addColorStop(0,rgb(warm,.75*seen));halo.addColorStop(.3,rgb(warm,.26*seen));halo.addColorStop(1,rgb(warm,0));
  ctx.fillStyle=halo;
  ctx.fillRect(x-80,y-80,160,160);
  ctx.globalAlpha=seen;
  ctx.filter='none';
  const disc=ctx.createRadialGradient(x,y,0,x,y,16.5);
  disc.addColorStop(0,rgb([255,mix(253,232,low),mix(240,170,low)]));disc.addColorStop(.86,rgb([255,mix(250,214,low),mix(226,136,low)]));
  disc.addColorStop(1,rgb([255,mix(250,214,low),mix(226,136,low)],0));
  ctx.fillStyle=disc;
  ctx.fillRect(x-17,y-17,34,34);
  ctx.restore();
}
function drawSkyHue(ctx,light,clock) {
  const {sky,night,glow,key}=light;
  if(light.up>=.52) return;
  ctx.save();
  // Only the hue changes, so the painted clouds and strokes keep their light and dark.
  const hue=ctx.createLinearGradient(0,0,0,253);
  sky.forEach((color,i)=>hue.addColorStop([0,.55,1][i],rgb(color,color[3])));
  ctx.globalCompositeOperation='color';
  ctx.fillStyle=hue;
  ctx.fillRect(0,0,960,253);
  if(night>.01) {
    // At night a cloud is a dark shape, lighter only where the moon is behind or beside it.
    ctx.globalCompositeOperation='multiply';
    ctx.globalAlpha=night;
    if(key?.kind==='moon' && light.moon>.01) {
      const round=ctx.createRadialGradient(key.x,key.y,14,key.x,key.y,430);
      const near=light.moon, at=(value,k)=>value+(255-value)*near*k;
      [[0,1],[.16,.82],[.42,.42],[1,.1]].forEach(([stop,k])=>round.addColorStop(stop,rgb([at(118,k),at(128,k),at(156,k)])));
      ctx.fillStyle=round;
    } else ctx.fillStyle='rgb(118,128,156)';
    ctx.fillRect(0,0,960,253);
    ctx.globalAlpha=1;
  }
  if(glow>.01) {
    // The sky is brightest around the sun, and along the horizon under it.
    ctx.globalCompositeOperation='screen';
    ctx.beginPath();ctx.rect(0,0,960,253);ctx.clip();
    ctx.translate(clock.sunX,Math.min(246,clock.sunY));
    ctx.scale(1,.46);
    const round=ctx.createRadialGradient(0,0,0,0,0,460);
    round.addColorStop(0,rgb([255,176,92],.85*glow));round.addColorStop(.09,rgb([255,164,86],.52*glow));round.addColorStop(.22,rgb([255,150,82],.36*glow));
    round.addColorStop(.55,rgb([240,120,90],.13*glow));round.addColorStop(1,rgb([230,110,100],0));
    ctx.fillStyle=round;
    ctx.fillRect(-460,-560,920,1120);
  }
  ctx.restore();
}

// Whether the moon is up between these two places on the screen.
const moonBetween=({moonHeight,moonX},left,right)=>moonHeight>0 && moonX>left && moonX<right;

// "far" paints what is in the sky behind everything else but in front of the stars (far-storm.js).
function drawSkyLights(ctx, clock, time, weather={passing:0,rain:0}, hide, lights=[], far) {
  const light=lightNow(clock,weather,typeof islandWorld==='undefined' ? undefined : islandWorld,time);
  drawGrade(ctx,light,lights);
  if(light.night<.02 && !(light.glitter?.strength>.01)) return;
  const {moonX,moonHeight}=clock, {night,phase,clear}=light;
  const moonAlpha=ease((night-.04)/.36)*clear, path=light.glitter ?? {strength:0};
  // The sky goes on its own layer so that whatever stands in front of it can be cut away.
  const layer=heavensLayer(ctx);
  const sky=layer ? layer.getContext('2d') : ctx;
  if(layer) {
    sky.setTransform(1,0,0,1,0,0);
    sky.clearRect(0,0,layer.width,layer.height);
    sky.setTransform(layer.width/960,0,0,layer.height/heavensHeight,0,0);
  }
  // A full moon washes out all but the brighter stars.
  if(night>.02) {
    drawStars(sky,night,clock,time,clear*(1-.55*light.moon),light.moon);
    drawMoon(sky,clock,moonAlpha,phase,Boolean(layer));
  }
  drawGlitter(sky,path,time,257,328);
  if(layer) {
    far?.(sky);
    sky.globalAlpha=1;
    sky.globalCompositeOperation='destination-out';
    hide?.(sky);
    sky.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
    ctx.drawImage(layer,0,0,960,heavensHeight);
  }
  drawGlitter(ctx,path,time,426,527);
  ctx.globalAlpha=1;
}

// The hour laid over everything. First the eye's loss of color in the dark, then the light there is,
// multiplied in, so nothing is ever washed over with gray. A lamp is painted into the same two layers: where
// its light falls a thing gets its own color back, in the light's color. The sky and the open sea behind a
// flame are too far away to be lit by it, so the light goes on the sand, on what stands near and on the
// shallows in front, and nowhere else.
let grade, coldness, lampSheet, poolSheet, plainGrade;
const lightLayer=()=>Object.assign(document.createElement('canvas'),{width:960,height:540});
function drawGrade(ctx,{up,top,low,ground,fade,night},lamps) {
  if(up>=.52) return;
  // Taking the color out of the dark is the dearest layer of the night.
  if(typeof reducedGraphics!=='undefined' && reducedGraphics) fade=0;
  const cold=(pen,alpha)=>{
    const color=pen.createLinearGradient(0,0,0,540);
    color.addColorStop(0,rgb([44,62,112],alpha*.55));color.addColorStop(.5,rgb([74,96,142],alpha*.94));color.addColorStop(1,rgb([58,94,146],alpha));
    pen.fillStyle=color;
    pen.fillRect(0,0,960,540);
  };
  const dim=pen=>{
    const color=pen.createLinearGradient(0,0,0,540);
    color.addColorStop(0,rgb(top));color.addColorStop(.44,rgb(low));color.addColorStop(.6,rgb(ground));color.addColorStop(1,rgb(ground.map(value=>value*.9)));
    pen.fillStyle=color;
    pen.fillRect(0,0,960,540);
  };
  const lit=lamps.filter(lamp=>lamp.strength>.01);
  ctx.save();
  if(!lit.length || typeof document==='undefined' || !document.createElement) {
    if(fade>.01) {ctx.globalCompositeOperation='color';cold(ctx,fade);}
    ctx.globalCompositeOperation='multiply';
    dim(ctx);
  } else {
    lampSheet??=lightLayer(); coldness??=lightLayer(); grade??=lightLayer();
    const map=lampSheet.getContext('2d');
    map.globalCompositeOperation='source-over';
    map.globalAlpha=1;
    map.clearRect(0,0,960,540);
    paintLamps(map,lit);
    // Both layers without the lamps, kept for as long as the hour has not changed them.
    const plain=plainGrade??={cold:lightLayer(),dim:lightLayer(),key:''}, key=[top,low,ground].map(c=>rgb(c)).join()+fade.toFixed(3);
    if(plain.key!==key) {
      for(const [name,paint] of [['cold',sheet=>cold(sheet,fade)],['dim',dim]]) {
        const sheet=plain[name].getContext('2d');
        sheet.globalCompositeOperation='copy';
        paint(sheet);
      }
      plain.key=key;
    }
    let pen=coldness.getContext('2d');
    pen.globalCompositeOperation='copy';
    pen.drawImage(plain.cold,0,0);
    pen.globalCompositeOperation='destination-out';
    pen.drawImage(lampSheet,0,0);
    if(fade>.01) {ctx.globalCompositeOperation='color';ctx.drawImage(coldness,0,0,960,540);}
    pen=grade.getContext('2d');
    pen.globalCompositeOperation='copy';
    pen.drawImage(plain.dim,0,0);
    pen.globalCompositeOperation='source-over';
    pen.drawImage(lampSheet,0,0);
    ctx.globalCompositeOperation='multiply';
    ctx.drawImage(grade,0,0,960,540);
  }
  ctx.restore();
}

// Where the light of every lamp falls, in the color it shows things in, and how much of it there is.
function lampPool(pen,x,y,reach,tint,strength,flat=lightRules.ground) {
  pen.save();
  pen.translate(x,y);
  pen.scale(1,1/flat);
  const round=pen.createRadialGradient(0,0,0,0,0,reach);
  for(let i=0;i<=12;i++) round.addColorStop(i/12,'rgba('+tint+','+(strength*lampFalloff(reach*i/12,reach)).toFixed(4)+')');
  pen.fillStyle=round;
  pen.fillRect(-reach,-reach,reach*2,reach*2);
  pen.restore();
}
// The pools of light on the ground. While the lamps stand where they are only their strength changes, all together, so
// the pools are painted once at full strength. The spots of the mirror ball move with every picture.
function paintLamps(pen,lamps) {
  const strength=lamps[0].strength;
  if(lamps.some(lamp=>lamp.spot)) paintPools(pen,lamps);
  else {
    const key=lamps.map(lamp=>[lamp.x.toFixed(1),lamp.ground.toFixed(1),Math.round(lamp.reach/3),lamp.tint,(lamp.strength/strength).toFixed(2)].join()).join(';');
    poolSheet??=Object.assign(lightLayer(),{key:''});
    if(key!==poolSheet.key) {
      const sheet=poolSheet.getContext('2d');
      sheet.clearRect(0,0,960,540);
      paintPools(sheet,lamps.map(lamp=>({...lamp,reach:Math.round(lamp.reach/3)*3,strength:Math.min(1,lamp.strength/strength)})));
      poolSheet.key=key;
    }
    pen.globalAlpha=strength;
    pen.drawImage(poolSheet,0,0);
    pen.globalAlpha=1;
  }
  if(typeof litShapes==='function') litShapes(pen,lamps);
  // The lamp itself is as bright as it is by day.
  for(const {x,y,strength,main} of lamps) if(main) lampPool(pen,x,y+3,26,'255,250,240',Math.min(1,strength*1.1),1);
}
function paintPools(pen,lamps) {
  pen.save();
  pen.beginPath();polygon(pen,sand);pen.clip();
  for(const {x,ground,reach,strength,tint} of lamps) lampPool(pen,x,ground,reach,tint,strength);
  pen.restore();
  // The shallows in front of the beach catch some of it.
  pen.save();
  pen.beginPath();polygon(pen,[[0,383],...sand.slice(13).reverse(),[960,376],[960,540],[0,540]]);pen.clip();
  for(const {x,ground,reach,strength,tint} of lamps) lampPool(pen,x,ground,reach*.9,tint,strength*.42);
  pen.restore();
}

const heavensHeight=330;
let heavens;
function heavensLayer(ctx) {
  if(typeof document==='undefined' || !document.createElement) return null;
  heavens??=document.createElement('canvas');
  const scale=Math.max(1,Math.min(2.5,ctx.getTransform().a));
  const w=Math.round(960*scale), h=Math.round(heavensHeight*scale);
  if(heavens.width!==w || heavens.height!==h) {heavens.width=w;heavens.height=h;}
  return heavens;
}

// A whole turn of the sky is 1600 units wide and passes once a night and day, the same way
// as the moon. Most stars are faint, a few are bright, and no two twinkle together.
const skyTurn=1600;
const starField=Array.from({length:330},(_,i)=>{
  const chance=n=>{const v=Math.sin((i+1)*12.9898+n*78.233)*43758.5453;return v-Math.floor(v);};
  return {x:chance(1)*skyTurn, y:3+chance(2)**1.25*232, bright:chance(3)**6,
    pace:.7+chance(4)*1.9, phase:chance(5)*Math.PI*2,
    color:Math.floor(chance(6)**1.4*4)};
});
// Hundreds of small round shapes are slow to draw one by one and quick to copy from one little sheet. It holds a
// disc and a halo for each of the four colors of star, and a white glint for the water.
const starColors=['214,228,255','236,242,255','255,247,232','255,226,196'];
let sparkles;
function sparkleSheet(glintColor) {
  if(sparkles?.glint===glintColor) return sparkles;
  // Kept as a bitmap: a canvas is looked at again by the browser for each of the hundreds of copies.
  const sheet=new OffscreenCanvas(160,56), pen=sheet.getContext('2d');
  starColors.forEach((color,i)=>{
    pen.fillStyle='rgb('+color+')';
    pen.beginPath();pen.ellipse(i*40+34,6,4,4,0,0,Math.PI*2);pen.fill();
    const halo=pen.createRadialGradient(i*40+15,15,0,i*40+15,15,14);
    halo.addColorStop(0,'rgba('+color+',1)');halo.addColorStop(.35,'rgba('+color+',.3)');halo.addColorStop(1,'rgba('+color+',0)');
    pen.fillStyle=halo;
    pen.fillRect(i*40+1,1,28,28);
  });
  pen.fillStyle=glintColor;
  pen.beginPath();pen.ellipse(24,44,20,4,0,0,Math.PI*2);pen.fill();
  sparkles?.close();
  sparkles=sheet.transferToImageBitmap();
  sparkles.glint=glintColor;
  return sparkles;
}

function drawStars(ctx,night,clock,time,clear,moon=0) {
  if(typeof document==='undefined' || !document.createElement) return;
  const sheet=sparkleSheet(sparkles?.glint ?? '#fff');
  for(const {x:home,y:height,bright,pace,phase,color} of starField) {
    // The bright ones come out first, and haze swallows the low ones.
    const out=ease((night-.62+bright*.3)/.36)*ease((244-height)/70)*clear*(1-moon*.45*(1-bright));
    if(out<.01 || bright<.3 && typeof reducedGraphics!=='undefined' && reducedGraphics) continue;
    const x=(home-clock.hour*skyTurn/24+skyTurn)%skyTurn-20;
    if(x>970) continue;
    const y=height+((x-480)/480)**2*9;
    const unrest=.1+.22*height/235;
    const twinkle=1-unrest*(.5+.5*Math.sin(time*pace+phase)*Math.sin(time*pace*.37+phase*3));
    const alpha=out*twinkle*(.3+.7*bright**.5);
    const radius=.45+bright*.65;
    if(bright>.3) {
      ctx.globalAlpha=alpha*.3*bright;
      ctx.drawImage(sheet,color*40+1,1,28,28,x-radius*6,y-radius*6,radius*12,radius*12);
    }
    ctx.globalAlpha=Math.min(1,alpha);
    ctx.drawImage(sheet,color*40+29,1,10,10,x-radius*1.25,y-radius*1.25,radius*2.5,radius*2.5);
  }
  ctx.globalAlpha=1;
}

function drawMoon(ctx,clock,alpha,illumination,layered) {
  const {moonX,moonY,moonHeight}=clock;
  if(moonHeight<=0) return;
  const disc=()=>{ctx.beginPath();ctx.ellipse(moonX,moonY,18,18,0,0,Math.PI*2);ctx.fill();};
  // No star shines through the unlit side.
  if(layered) {
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='destination-out';
    ctx.fillStyle='#000';
    disc();
    ctx.globalCompositeOperation='source-over';
  }
  ctx.globalAlpha=alpha*illumination*moonHeight;
  const halo=ctx.createRadialGradient(moonX,moonY,14,moonX,moonY,130);
  halo.addColorStop(0,'rgba(178,206,255,.42)');halo.addColorStop(.12,'rgba(168,198,250,.2)');
  halo.addColorStop(.4,'rgba(150,184,240,.07)');halo.addColorStop(1,'rgba(150,184,240,0)');
  ctx.fillStyle=halo;
  ctx.fillRect(moonX-130,moonY-130,260,260);
  ctx.globalAlpha=alpha*ease(moonHeight*3);
  ctx.fillStyle='#e1eddf';
  const terminator=Math.cos(clock.lunarAngle);
  const lit=Math.sin(clock.lunarAngle)>=0 ? 1 : -1;
  ctx.beginPath();
  ctx.ellipse(moonX,moonY,18,18,0,-Math.PI/2,Math.PI/2,lit<0);
  ctx.ellipse(moonX,moonY,18*Math.abs(terminator),18,0,Math.PI/2,-Math.PI/2,terminator*lit>0);
  ctx.fill();
  ctx.globalAlpha=1;
}

// The moon and the low sun break up on the waves: tight and fine far out, wide and loose close in.
const glints=Array.from({length:170},(_,i)=>{
  const chance=n=>{const v=Math.sin((i+1)*91.7+n*47.3)*24634.6345;return v-Math.floor(v);};
  return {y:255+chance(1)**1.5*274,side:chance(2)+chance(3)-1,size:.45+chance(4),pace:.8+chance(5)*1.7,phase:chance(6)*Math.PI*2};
});

function drawGlitter(ctx,{x:center,strength,color},time,from,to) {
  if(!(strength>.01) || typeof document==='undefined' || !document.createElement) return;
  const sheet=sparkleSheet(rgb(color.map(value=>value*255)));
  for(const {y,side,size,pace,phase} of glints) {
    if(y<from || y>to) continue;
    const near=(y-250)/280, flash=Math.max(0,Math.sin(time*pace+phase));
    const x=center+side*(5+near*42)+Math.sin(time*.8+phase)*near*5;
    const length=(2+near*15)*size;
    const alpha=strength*flash*flash*.55*(1-Math.abs(side)*.55), high=.35+near*.75;
    if(alpha<.004) continue;
    ctx.globalAlpha=alpha;
    ctx.drawImage(sheet,2,39,44,10,x-length*1.1,y-high*1.25,length*2.2,high*2.5);
  }
  ctx.globalAlpha=1;
}
