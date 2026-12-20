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
  const sunX=900-Math.max(0,Math.min(1,(hour-6)/12))*840;
  const lightX=(sunX*sunlight+moonX*moonlight)/(sunlight+moonlight || 1);
  return { hour, darkness, dusk, lunarAngle, moonX, moonY, moonHeight, sunlight, moonlight, lightX };
}

// The trunk leans, so the leaves are well to the right of its foot and high above the sand. Their shadow
// lands where the light carries them, by the same rule as every other shadow (shadows.js): under the
// crown at noon, far along the sand late in the day, and away from the flame at night.
const palmCrown={x:293,up:214};
function drawPalmShadow(ctx, clock, weather) {
  const {strength,reach,point}=lightOnSand(clock,weather);
  if(strength<.005) return;
  const baseX=191, baseY=345;
  const {across,along,fade}=shadowSlant({x:clock.lightX,reach,point},palmCrown.x,baseY);
  if(strength*fade<.005) return;
  const endX=palmCrown.x+across*palmCrown.up, endY=baseY+along*palmCrown.up;
  // Painted once, blurred, and copied until the light or the wind moves it enough to see.
  const turn=Math.round((across*.12+Math.sin(weather.leg*1.9)*weather.gust*.035)*250)/250;
  // How dark it is changes with every flicker of a fire, so that is left to the copy.
  const key=[Math.round(endX*2),Math.round(endY*2),turn,Math.abs(ctx.getTransform().a).toFixed(2)].join('|');
  if(typeof document==='undefined' || !document.createElement) {paintPalmShadow(ctx,baseX,baseY,endX,endY,turn,strength*fade,0);return;}
  if(key!==palmShade.key) {
    const scale=Math.abs(ctx.getTransform().a);
    palmShade.sheet??=document.createElement('canvas');
    const sheet=palmShade.sheet, w=Math.ceil(960*scale/2), h=Math.ceil(120*scale/2);
    if(sheet.width!==w || sheet.height!==h) {sheet.width=w;sheet.height=h;}
    const pen=sheet.getContext('2d');
    pen.setTransform(1,0,0,1,0,0);
    pen.clearRect(0,0,w,h);
    pen.save();
    pen.setTransform(scale/2,0,0,scale/2,0,-300*scale/2);
    pen.beginPath(); polygon(pen,sand); pen.clip();
    paintPalmShadow(pen,baseX,baseY,endX,endY,turn,1,1.2*scale);
    pen.restore();
    palmShade.key=key;
  }
  ctx.save();
  ctx.globalAlpha*=strength*fade;
  ctx.drawImage(palmShade.sheet,0,300,960,120);
  ctx.restore();
}
const palmShade={key:'',sheet:null};

function paintPalmShadow(ctx,baseX,baseY,endX,endY,turn,depth,blur) {
  ctx.save();
  // Leaves let light through between them, so their shade is soft and a little lighter than a solid thing's.
  ctx.fillStyle='rgba(49,46,75,'+depth*.85+')';
  if(blur) ctx.filter='blur('+blur.toFixed(2)+'px)';
  ctx.beginPath();
  polygon(ctx,[[baseX-10,baseY-2],[baseX+10,baseY-3],[endX+4,endY+2],[endX-3,endY+3]]);
  ctx.fill();
  ctx.translate(endX,endY);
  // Seen across the sand, the crown of leaves, about 250 wide, throws a wide and shallow shadow. The leaves
  // are one shape, so where they cross the shadow is no darker.
  ctx.scale(2.3,.95);
  ctx.rotate(turn);
  ctx.beginPath();
  for(const [angle,length,thickness] of [[-.8,48,7],[-.3,54,7],[.24,52,8],[.75,44,7],[1.25,30,6],[2.2,34,6],[2.8,48,7],[3.35,52,7],[3.9,40,6],[4.6,26,5]]) {
    ctx.save();
    ctx.rotate(angle);
    ctx.moveTo(0,0);
    ctx.quadraticCurveTo(length*.54,-thickness*1.4,length,-thickness*.15);
    ctx.quadraticCurveTo(length*.54,thickness,0,0);
    ctx.restore();
  }
  ctx.fill('nonzero');
  ctx.restore();
}

function drawSkyLights(ctx, clock, time, weather={passing:0,rain:0}, hide, lights=[]) {
  const {darkness,dusk}=clock;
  if(dusk>.01) {
    const sunset=ctx.createLinearGradient(0,105,0,330);
    sunset.addColorStop(0,'transparent');
    sunset.addColorStop(.65,'rgba(246,119,72,'+(.38*dusk)+')');
    sunset.addColorStop(1,'transparent');
    ctx.fillStyle=sunset;
    ctx.fillRect(0,98,960,235);
  }
  if(darkness<.02) return;
  drawNightVeil(ctx,darkness,clock.moonlight*(1-.5*weather.passing)*(1-.7*weather.rain),lights);
  const clear=(1-.45*weather.passing)*(1-.95*weather.rain);
  const {moonX,moonHeight}=clock;
  const illumination=(1-Math.cos(clock.lunarAngle))/2;
  const moonAlpha=ease((darkness-.28)/.63)*clear;
  // The sky goes on its own layer so that whatever stands in front of it can be cut away.
  const layer=heavensLayer(ctx);
  const sky=layer ? layer.getContext('2d') : ctx;
  if(layer) {
    sky.setTransform(1,0,0,1,0,0);
    sky.clearRect(0,0,layer.width,layer.height);
    sky.setTransform(layer.width/960,0,0,layer.height/heavensHeight,0,0);
  }
  drawStars(sky,clock,time,clear*(1-.35*illumination*moonHeight));
  drawMoon(sky,clock,moonAlpha,illumination,Boolean(layer));
  drawMoonPath(sky,moonX,time,moonAlpha*illumination*moonHeight,257,328);
  if(layer) {
    sky.globalAlpha=1;
    sky.globalCompositeOperation='destination-out';
    hide?.(sky);
    sky.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
    ctx.drawImage(layer,0,0,960,heavensHeight);
  }
  drawMoonPath(ctx,moonX,time,moonAlpha*illumination*moonHeight,426,527);
  ctx.globalAlpha=1;
}

// The dark of night, laid over everything with a hole where each light reaches: a wide, shallow pool on
// the sand, the way the ground is seen, and a rounder one in the air around the flame. Inside the pool
// a thing shows in the light's own color, and the glow is added after (nightfall.js).
let veil;
// Starlight alone is enough to see every object by. A full moon lights the island well.
function drawNightVeil(ctx,depth,moonlight,lights) {
  const paint=pen=>{
    const blue=pen.createLinearGradient(0,0,0,540);
    blue.addColorStop(0,'rgba(22,32,74,'+(.93-.1*moonlight)*depth+')');
    blue.addColorStop(.52,'rgba(44,74,124,'+(.7-.24*moonlight)*depth+')');
    blue.addColorStop(1,'rgba(44,86,128,'+(.66-.22*moonlight)*depth+')');
    pen.fillStyle=blue;
    pen.fillRect(0,0,960,540);
  };
  const lit=lights.filter(light=>light.strength>.01);
  ctx.globalCompositeOperation='multiply';
  if(!lit.length || typeof document==='undefined' || !document.createElement) {
    paint(ctx);
    ctx.globalCompositeOperation='source-over';
    return;
  }
  // Half size is plenty for something this soft.
  veil??=Object.assign(document.createElement('canvas'),{width:480,height:270});
  const pen=veil.getContext('2d');
  pen.setTransform(.5,0,0,.5,0,0);
  pen.globalCompositeOperation='source-over';
  pen.clearRect(0,0,960,540);
  paint(pen);
  pen.globalCompositeOperation='destination-out';
  const hole=(x,y,rx,ry,strength,color='0,0,0')=>{
    pen.save();
    pen.translate(x,y);
    pen.scale(1,ry/rx);
    const fall=pen.createRadialGradient(0,0,0,0,0,rx);
    fall.addColorStop(0,'rgba('+color+','+strength+')');
    fall.addColorStop(.35,'rgba('+color+','+strength*.62+')');
    fall.addColorStop(.7,'rgba('+color+','+strength*.2+')');
    fall.addColorStop(1,'rgba('+color+',0)');
    pen.fillStyle=fall;
    pen.fillRect(-rx,-rx,rx*2,rx*2);
    pen.restore();
  };
  for(const {x,y,ground,reach,strength} of lit) {
    hole(x,ground,reach,reach*.4,strength);
    hole(x,y,reach*.55,reach*.55,strength*.75);
  }
  // Then each light shows things in its own color, so yellow sand turns pale under a flashlight and
  // pink under a pink beam.
  pen.globalCompositeOperation='destination-over';
  for(const {x,y,ground,reach,strength,tint} of lit) if(tint) {
    hole(x,ground,reach,reach*.4,strength,tint);
    hole(x,y,reach*.5,reach*.5,strength*.6,tint);
  }
  ctx.drawImage(veil,0,0,960,540);
  ctx.globalCompositeOperation='source-over';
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
    color:['214,228,255','236,242,255','255,247,232','255,226,196'][Math.floor(chance(6)**1.4*4)]};
});

function drawStars(ctx,clock,time,clear) {
  for(const {x:home,y:height,bright,pace,phase,color} of starField) {
    // The bright ones come out first, and haze swallows the low ones.
    const out=ease((clock.darkness-.74+bright*.22)/.24)*ease((244-height)/70)*clear;
    if(out<.01) continue;
    const x=(home-clock.hour*skyTurn/24+skyTurn)%skyTurn-20;
    if(x>970) continue;
    const y=height+((x-480)/480)**2*9;
    const unrest=.1+.22*height/235;
    const twinkle=1-unrest*(.5+.5*Math.sin(time*pace+phase)*Math.sin(time*pace*.37+phase*3));
    const alpha=out*twinkle*(.3+.7*bright**.5);
    const radius=.45+bright*.65;
    if(bright>.3) {
      const halo=ctx.createRadialGradient(x,y,0,x,y,radius*6);
      halo.addColorStop(0,'rgba('+color+','+alpha*.3*bright+')');
      halo.addColorStop(.35,'rgba('+color+','+alpha*.09*bright+')');
      halo.addColorStop(1,'rgba('+color+',0)');
      ctx.fillStyle=halo;
      ctx.fillRect(x-radius*6,y-radius*6,radius*12,radius*12);
    }
    ctx.fillStyle='rgba('+color+','+alpha+')';
    ctx.beginPath();
    ctx.ellipse(x,y,radius,radius,0,0,Math.PI*2);
    ctx.fill();
  }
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
  const halo=ctx.createRadialGradient(moonX,moonY,0,moonX,moonY,46);
  halo.addColorStop(0,'#a9caff73');halo.addColorStop(1,'#a9caff00');
  ctx.fillStyle=halo;
  ctx.fillRect(moonX-46,moonY-46,92,92);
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

// Moonlight breaks up on the waves: tight and fine far out, wide and loose close in.
const moonGlints=Array.from({length:170},(_,i)=>{
  const chance=n=>{const v=Math.sin((i+1)*91.7+n*47.3)*24634.6345;return v-Math.floor(v);};
  return {y:255+chance(1)**1.5*274,side:chance(2)+chance(3)-1,size:.45+chance(4),pace:.8+chance(5)*1.7,phase:chance(6)*Math.PI*2};
});

function drawMoonPath(ctx,moonX,time,alpha,from,to) {
  if(alpha<.01) return;
  for(const {y,side,size,pace,phase} of moonGlints) {
    if(y<from || y>to) continue;
    const near=(y-250)/280, flash=Math.max(0,Math.sin(time*pace+phase));
    const x=moonX+side*(5+near*42)+Math.sin(time*.8+phase)*near*5;
    const length=(2+near*15)*size;
    ctx.globalAlpha=alpha*flash*flash*.55*(1-Math.abs(side)*.55);
    ctx.fillStyle='rgb(205,232,240)';
    ctx.beginPath();
    ctx.ellipse(x,y,length,.35+near*.75,0,0,Math.PI*2);
    ctx.fill();
  }
  ctx.globalAlpha=1;
}
