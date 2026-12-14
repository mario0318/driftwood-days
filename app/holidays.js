'use strict';

// How the island dresses up. Everything hangs on the palm or sits at its foot,
// so it stays clear of the beach where the scenes play.
const trunkRings = [[193,322,15],[199,300,13],[207,278,12],[220,256,11],[243,236,10]];
const holidayTrim = {
  '12-25': {lights:['#ff5b4d','#ffd45c','#5fd07a','#58b6ff'],foot:[['gift',228,352,.85,0],['gift',246,356,.62,.05]]},
  '01-01': {flags:['#f2c94f','#58b6ff','#e5564f']},
  '02-14': {flags:['#e5564f','#ffc2c9'],carving:true},
  '03-17': {flags:['#4fa04d','#f4f0d8'],foot:[['shamrock',226,344,1.1,-.2],['shamrock',240,347,.9,.2],['shamrock',160,350,1,.1]]},
  easter: {foot:[['egg-red',226,351,.85,.2],['egg-blue',243,354,.8,-.3],['egg-gold',166,355,.85,.1]]},
  '07-04': {flags:['#d8433f','#f7f3e6','#3d6fb5']},
  '10-31': {flags:['#ee9349','#4b3a5c'],foot:[['pumpkin',236,350,1.15,0],['pumpkin',256,354,.75,0]],candle:[236,349]},
  thanksgiving: {flags:['#d98a3f','#a8552f','#e3b94f'],foot:[['pie',232,352,1,0],['coconut',252,354,.8,0]]},
};

function ringPoint([x,y,half],along) {
  // A cord wound around the leaning trunk: up from left to right, sagging in front.
  const side=along*2-1;
  return palmPoint(x+side*half,y-side*half*.42+(1-side*side)*3.4);
}

function drawHolidayTrim(ctx,tag) {
  const trim=holidayTrim[tag];
  if(!trim) return;
  ctx.save();
  if(trim.lights || trim.flags) for(const [row,ring] of trunkRings.entries()) {
    ctx.beginPath();
    for(let i=0;i<=8;i++) ctx.lineTo(...ringPoint(ring,i/8));
    ctx.strokeStyle=trim.lights ? '#2f4a35' : '#f0e2bd';ctx.lineWidth=1.1;ctx.stroke();
    for(let i=0;i<4;i++) {
      const [x,y]=ringPoint(ring,(i+.5)/4);
      ctx.fillStyle=(trim.lights ?? trim.flags)[(i+row)%(trim.lights ?? trim.flags).length];
      ctx.beginPath();
      if(trim.lights) ctx.ellipse(x,y+1.6,2,2.5,0,0,Math.PI*2);
      else {ctx.moveTo(x-2.8,y);ctx.lineTo(x+2.8,y);ctx.lineTo(x,y+6);}
      ctx.fill();
    }
  }
  ctx.restore();
  if(trim.carving) drawProp(ctx,'heart',...palmPoint(194,308),.9,-.06);
  for(const [kind,x,y,scale,angle] of trim.foot ?? []) drawProp(ctx,kind,x,y,scale,angle);
}

// Bulbs and candles are drawn over the night so they actually shine.
function drawHolidayGlow(ctx,tag,darkness,time) {
  const trim=holidayTrim[tag], night=ease((darkness-.25)/.4);
  if(!trim || night<.02) return;
  const shine=(x,y,radius,color,strength)=>{
    const halo=ctx.createRadialGradient(x,y,0,x,y,radius);
    halo.addColorStop(0,color);halo.addColorStop(1,color.slice(0,7)+'00');
    ctx.globalAlpha=strength;
    ctx.fillStyle=halo;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  };
  ctx.save();
  if(trim.lights) for(const [row,ring] of trunkRings.entries()) for(let i=0;i<4;i++) {
    const [x,y]=ringPoint(ring,(i+.5)/4);
    const twinkle=.72+.28*Math.sin(time*1.7+i*2.1+row*1.3);
    const color=trim.lights[(i+row)%trim.lights.length];
    shine(x,y+1.6,10,color,night*twinkle*.75);
    shine(x,y+1.6,2.6,'#ffffff',night*twinkle*.8);
  }
  if(trim.candle) {
    const flicker=.8+.2*Math.sin(time*7)*Math.sin(time*2.3);
    shine(...trim.candle,40,'#ffb45c',night*flicker*.7);
  }
  ctx.restore();
}
