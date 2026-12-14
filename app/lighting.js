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

function drawPalmShadow(ctx, clock, weather) {
  const {strength,reach:slant}=lightOnSand(clock,weather);
  if(strength<.005) return;
  const baseX=191, baseY=345;
  const distance=(baseX-clock.lightX)/480;
  const reach=Math.max(-145,Math.min(145,distance*111*slant));
  const endX=baseX+reach, endY=baseY+14+Math.abs(reach)*.12;
  ctx.save();
  ctx.beginPath(); polygon(ctx,sand); ctx.clip();
  ctx.fillStyle='rgba(49,46,75,'+strength+')';
  ctx.beginPath();
  polygon(ctx,[[baseX-11,baseY-3],[baseX+11,baseY-4],[endX+6,endY+4],[endX-4,endY+3]]);
  ctx.fill();
  ctx.translate(endX,endY);
  ctx.scale(1.3,1.3);
  ctx.rotate(reach*.002+Math.sin(weather.leg*1.9)*weather.gust*.035);
  for(const [angle,length,thickness] of [[-.8,35,6],[-.3,38,6],[.24,36,7],[.75,31,6],[1.2,23,5],[2.2,23,5],[2.8,28,5]]) {
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.quadraticCurveTo(length*.54,-thickness*1.4,length,-thickness*.15);
    ctx.quadraticCurveTo(length*.54,thickness,0,0);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawSkyLights(ctx, clock, time, weather={passing:0,rain:0}, hide) {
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
  ctx.globalCompositeOperation='multiply';
  const blue=ctx.createLinearGradient(0,0,0,540);
  blue.addColorStop(0,'rgba(16,24,57,'+(.96*darkness)+')');
  blue.addColorStop(.52,'rgba(33,58,99,'+(.82*darkness)+')');
  blue.addColorStop(1,'rgba(36,76,111,'+(.75*darkness)+')');
  ctx.fillStyle=blue;
  ctx.fillRect(0,0,960,540);
  ctx.globalCompositeOperation='source-over';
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
