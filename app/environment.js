'use strict';

const beachOutline = [[0,253],[960,253],[960,540],[0,540]];
const sand = [[45,366],[81,353],[118,342],[177,326],[231,331],[287,324],
  [421,326],[501,325],[624,325],[684,330],[747,339],[788,349],[878,360],
  [888,376],[785,382],[736,386],[660,394],[601,398],[542,399],[488,404],
  [425,404],[362,405],[301,408],[225,403],[169,396],[108,393],[53,383]];
const tideline = [[67,383],[104,393],[156,395],[218,403],[275,409],[338,406],
  [406,406],[469,407],[533,402],[595,402],[650,396],[704,392],[755,385],[810,380]];
// These foreground silhouettes cross the horizon above the sand mask.
const palmTrunk = [[195,253],[259,253],[238,279],[210,310],[199,336],
  [144,336],[159,303],[174,274]];
// The big rock rises past the sand; the margin keeps shifted water from copying its edge.
const shoreRock = [[686,338],[692,328],[704,321],[720,320],[733,324],
  [743,333],[762,348],[686,348]];

function polygon(ctx, points) {
  ctx.moveTo(points[0][0],points[0][1]);
  for(const [x,y] of points.slice(1)) ctx.lineTo(x,y);
  ctx.closePath();
}

// How far a point is from the beach, and 0 on it. Beyond a few pixels a thing is in the water, and floats or stands in it.
function offSand(x,y) {
  let within=false, far=Infinity;
  sand.forEach(([ax,ay],i)=>{
    const [bx,by]=sand[(i+1)%sand.length], dx=bx-ax, dy=by-ay;
    if(ay>y!==by>y && x<ax+dx*(y-ay)/dy) within=!within;
    const along=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    far=Math.min(far,Math.hypot(ax+dx*along-x,ay+dy*along-y));
  });
  return within ? 0 : far;
}

// A front takes its time. The envelope below is written for one of 158 seconds.
const frontStretch = 2.5;
const weatherPeriod = 158*frontStretch;
const weatherSampleStep = .25;
const weatherFrontCount = 127;
function frontEnvelope(seconds) {
  const leg=seconds/frontStretch;
  const gust=ease((leg-12)/14)*(1-ease((leg-94)/25));
  const rain=ease((leg-38)/11)*(1-ease((leg-73)/12));
  const passing=ease((leg-23)/17)*(1-ease((leg-83)/30));
  return {gust,rain,passing};
}

function frontProfile(index) {
  if(index===0) return {gust:1,rain:1,passing:1};
  // Fixed sequence so a fresh process lands in the same weather as a running one.
  const kind=((Math.imul(index+4,0x45d9f3b)>>>8)%13);
  if(kind<3) return {gust:.11,rain:0,passing:.18};
  if(kind<7) return {gust:.40,rain:0,passing:.53};
  if(kind<10) return {gust:.66,rain:.42,passing:.76};
  return {gust:.92,rain:.84,passing:.96};
}
const frontProfiles=Array.from({length:weatherFrontCount},(_,index)=>frontProfile(index));

function weatherAt(seconds) {
  const front=Math.floor(seconds/weatherPeriod);
  const leg=seconds-front*weatherPeriod;
  const profile=frontProfiles[((front%weatherFrontCount)+weatherFrontCount)%weatherFrontCount];
  const base=frontEnvelope(leg);
  const gust=base.gust*profile.gust, rain=base.rain*profile.rain;
  const passing=base.passing*profile.passing;
  return {gust,rain,passing,wind:.16+.57*gust+.21*rain,leg:leg/frontStretch,front:profile.passing,pass:front};
}

function loopPhase(value,period) {
  return ((value%period)+period)%period/period;
}

function birdFlockAt(time) {
  const period=86;
  const periodIndex=Math.floor(time/period);
  const variation=(periodIndex*47)%101/101;
  const afterSpawn=time-periodIndex*period-variation*24;
  const bearing=periodIndex%3===0?-1:1;
  const speed=19+variation*12;
  const count=1+periodIndex%4;
  return {periodIndex,afterSpawn,bearing,speed,count,altitude:52+variation*76};
}

const weatherIntegral = [[0,0]];
for(let sample=1;sample<=weatherPeriod/weatherSampleStep;sample++) {
  const previous=weatherIntegral[sample-1];
  const {gust,rain}=frontEnvelope((sample-.5)*weatherSampleStep);
  weatherIntegral.push([previous[0]+gust*weatherSampleStep,previous[1]+rain*weatherSampleStep]);
}
const frontTotals=[[0,0]];
const integralEnd=weatherIntegral.at(-1);
for(const profile of frontProfiles) {
  const [gust,rain]=frontTotals.at(-1);
  frontTotals.push([gust+profile.gust*integralEnd[0],rain+profile.rain*integralEnd[1]]);
}

function weatherPhasesAt(time) {
  const front=Math.floor(time/weatherPeriod);
  const cycles=Math.floor(front/weatherFrontCount);
  const profileIndex=front-cycles*weatherFrontCount;
  const profile=frontProfiles[profileIndex];
  const sample=(time-front*weatherPeriod)/weatherSampleStep;
  const index=Math.min(weatherIntegral.length-2,Math.floor(sample));
  const total=frontTotals.at(-1);
  const previous=frontTotals[profileIndex];
  const gust=cycles*total[0]+previous[0]+profile.gust*mix(weatherIntegral[index][0],weatherIntegral[index+1][0],sample-index);
  const rain=cycles*total[1]+previous[1]+profile.rain*mix(weatherIntegral[index][1],weatherIntegral[index+1][1],sample-index);
  const wind=time*.16+.57*gust+.21*rain;
  return {
    breaker:time+gust*.27, spray:time+gust*.15, cloud:time*.6+wind,
    leaf:time*.54+wind*.8, oceanWave:time*1.3+wind*.7, oceanGlint:time*5+wind*12,
  };
}

function advanceWeatherPhases(previous, previousTime, time, {gust,wind}) {
  if(!previous) return weatherPhasesAt(time);
  const rates = {breaker:1+gust*.27, spray:1+gust*.15, cloud:.6+wind, leaf:.54+wind*.8,
    oceanWave:1.3+wind*.7, oceanGlint:5+wind*12};
  const delta = Math.max(0, Math.min(.25, time-previousTime));
  return Object.fromEntries(Object.entries(rates).map(([name,rate]) => [
    name, previous[name]+delta*rate,
  ]));
}

function drawOcean(ctx, texture, time, weather, phases, light) {
  ctx.save();
  ctx.beginPath();
  polygon(ctx,beachOutline);
  polygon(ctx,sand);
  ctx.clip('evenodd');
  ctx.beginPath();
  polygon(ctx,beachOutline);
  polygon(ctx,palmTrunk);
  ctx.clip('evenodd');
  // Its own clip, because overlapping outlines would cancel out under evenodd.
  ctx.beginPath();
  polygon(ctx,beachOutline);
  polygon(ctx,shoreRock);
  ctx.clip('evenodd');
  const tx=texture.naturalWidth/960, ty=texture.naturalHeight/540;
  for(let y=253;y<540;y+=7) {
    const depth=(y-253)/287;
    const wave=Math.sin(phases.oceanWave-y*.095);
    const shift=wave*depth*(3.6+weather.wind*5);
    const lift=depth*Math.sin(time*1.38+y*.065)*(3+weather.wind*3);
    const sourceY=Math.max(252,Math.min(532,y+lift));
    ctx.drawImage(texture,0,sourceY*ty,960*tx,7*ty,shift,y,960,7.2);
  }
  for(let i=0;i<34;i++) {
    const p=loopPhase(time+i*.81,5+i%4);
    const start=261+(i*19.07)%247;
    const y=start+p*(4+start*.027);
    const depth=Math.max(.07,(y-253)/287);
    const x=((i*161.8+phases.oceanGlint)%1050)-45;
    const w=(11+25*depth)*(1+Math.sin(i*2.3)*.51);
    ctx.strokeStyle='rgba(208,249,232,'+(Math.sin(p*Math.PI)*(.18+.19*depth))+')';
    ctx.lineWidth=.5+depth*1.25;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.bezierCurveTo(x+w*.35,y-2.2*depth,x+w*.8,y-1.7*depth,x+w,y+.2);
    ctx.stroke();
  }
  if(light?.seaMix>.01) {
    // The sea takes the hue of the sky over it. The waves above keep well clear of the palm and the rocks, but the
    // hue goes right up to them, or a bright rim of day would be left there.
    ctx.restore();
    ctx.save();
    for(const shape of [sand,...(typeof seaSolids==='undefined' ? [] : seaSolids)]) {
      ctx.beginPath();polygon(ctx,beachOutline);polygon(ctx,shape);ctx.clip('evenodd');
    }
    const hue=light.seaHue.map(value=>value*170);
    ctx.globalCompositeOperation='color';
    ctx.fillStyle=rgb(hue,light.seaMix);
    ctx.fillRect(0,253,960,287);
    ctx.globalCompositeOperation='multiply';
    ctx.fillStyle=rgb([1,1,1].map(()=>255*(1-.3*light.night)));
    ctx.fillRect(0,253,960,287);
  }
  ctx.restore();
}

function drawBreakers(ctx,time,weather,phases,liveSea) {
  const breakerTime=phases ? phases.breaker : time*(1+weather.gust*.27);
  const sprayTime=phases ? phases.spray : time*(1+weather.gust*.15);
  if(!liveSea) for(let k=0;k<3;k++) {
    const p=loopPhase(breakerTime+k*2.2,6.6);
    const approach=1-ease(p/.72);
    const wash=ease((p-.57)/.23)*(1-ease((p-.8)/.2));
    const alpha=Math.sin(Math.PI*p)*(.31+weather.wind*.32);
    const points=tideline.map(([x,y],i)=>[
      x+Math.sin(time*1.6+i*.8)*1.5,
      y+approach*(13+weather.wind*8)-wash*(4+weather.gust*5)+Math.sin(i*.84+time*1.9)*2.65,
    ]);
    // It runs out toward both ends of the beach, where the painted sea goes on, and never stops at a line.
    const runningOut=(rgb,strength)=>{
      const from=tideline[0][0], to=tideline.at(-1)[0], along=ctx.createLinearGradient(from,0,to,0);
      for(const [at,share] of [[0,0],[.07,1],[.86,1],[1,0]]) along.addColorStop(at,`rgba(${rgb},${strength*share})`);
      return along;
    };
    ctx.strokeStyle=runningOut('165,225,197',Math.max(0,alpha*.45));
    ctx.lineWidth=3+wash*7;
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.stroke();
    ctx.lineWidth=1+wash*2.25;
    ctx.strokeStyle=runningOut('242,255,231',Math.max(0,alpha));
    ctx.stroke();
    if(wash>.04) for(let i=1;i<points.length-1;i++) {
      const [x,y]=points[i];
      const spread=3+14*wash;
      for(let n=0;n<5;n++) {
        const wave=Math.sin(n*8.27+i*2.1+time*2);
        ctx.fillStyle='rgba(246,255,239,'+(wash*(.13+n*.065))+')';
        ctx.beginPath();ctx.ellipse(x+wave*spread,y+Math.sin(n*3+time*3)*wash*5,(1+n*.41)*.6,(1+wash*.6)*.55,0,0,7);ctx.fill();
      }
    }
  }
  for(const [x,y,offset] of [[124,379,0],[893,369,2.2]]) {
    const p=loopPhase(sprayTime+offset,3.9);
    const energy=Math.sin(Math.PI*ease(p/.48))*(.55+weather.wind*.58);
    if(energy<.02) continue;
    for(let i=0;i<12;i++) {
      const fan=(i-5.5)*2.8;
      const dy=Math.sin(Math.PI*Math.min(1,p/.49))*(4+i%4*3)*energy;
      ctx.fillStyle='rgba(235,255,244,'+(energy*(.36+i%3*.14))+')';
      ctx.beginPath();
      ctx.ellipse(x+fan*(.35+p),y-dy,1.25+i%3*.42,1.0,0,0,Math.PI*2);
      ctx.fill();
    }
  }
}

const cloudBanks = [
  {tile:0,width:315,y:39,speed:.84,offset:104,opacity:.46},
  {tile:1,width:365,y:90,speed:.59,offset:474,opacity:.76},
  {tile:2,width:442,y:126,speed:.49,offset:815,opacity:.68},
  {tile:0,width:275,y:23,speed:.93,offset:716,opacity:.38},
];
// The dark bank only comes with the heaviest rain. It blows in from the left edge and leaves
// on the right, both off screen, so it never has to appear or vanish in view.
const frontBank={tile:3,width:590,y:44,opacity:.95,enters:4,leaves:150,pace:11.4};
const fastestCloud=Math.max(...cloudBanks.map(({speed})=>speed));
// The same number always gives the same answer, so a cloud keeps its shape while it crosses.
const cloudChance=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};

function drawClouds(ctx,sheet,weather,phases,clock) {
  const tileWidth=sheet.naturalWidth/2,tileHeight=sheet.naturalHeight/2;
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,960,253);ctx.clip();
  const dim=1-clock.darkness*.27;
  const place=(bank,x,strength)=>{
    ctx.globalAlpha=bank.opacity*strength*dim;
    ctx.drawImage(sheet,bank.tile%2*tileWidth,Math.floor(bank.tile/2)*tileHeight,tileWidth,tileHeight,
      x,bank.y+Math.sin(phases.cloud*.006+(bank.offset??945))*6,bank.width,bank.width*.59);
  };
  for(const bank of cloudBanks) {
    const spread=960+bank.width*2;
    const along=phases.cloud*bank.speed+bank.offset, trip=Math.floor(along/spread)*7+bank.offset;
    const width=bank.width*mix(.62,1,cloudChance(trip));
    const tile=bank.tile && 1+Math.floor(cloudChance(trip+1)*2);
    place({...bank,tile,width,y:bank.y+mix(-24,26,cloudChance(trip+2))},loopPhase(along,spread)*spread-bank.width,1-weather.rain*.29);
  }
  const crossing=(weather.leg-frontBank.enters)/(frontBank.leaves-frontBank.enters);
  const strength=ease((weather.front-.8)/.1);
  if(crossing>0 && crossing<1 && strength>.01) {
    const width=mix(430,700,cloudChance(weather.pass));
    place({...frontBank,width,y:mix(-12,70,cloudChance(weather.pass+.5))},mix(-width,960,crossing),strength);
  }
  ctx.restore();
}

// Rain closes the blue in before it falls.
function drawOvercast(ctx,weather) {
  const cover=Math.min(.82,weather.rain*.74+weather.passing*.16);
  if(cover<.01) return;
  const grey=ctx.createLinearGradient(0,0,0,253);
  grey.addColorStop(0,'rgba(88,103,120,'+cover+')');
  grey.addColorStop(1,'rgba(156,170,178,'+cover*.86+')');
  ctx.fillStyle=grey;
  ctx.fillRect(0,0,960,253);
}

// "light" is lightNow's answer. What blows past in front is painted after the night is laid over the picture,
// so it has to bring the dark with it, or the leaves glow. Rain still catches a little of the sky.
function drawWeather(ctx,time,weather,layer,phases,light) {
  const {wind,rain,passing,gust}=weather;
  const leafTime=phases ? phases.leaf : time*(.54+wind*.8);
  if(layer==='sky') {
    if(passing>.01) {
      ctx.fillStyle='rgba(45,67,91,'+(.32*rain+.08*passing)+')';
      ctx.fillRect(0,0,960,540);
    }
    return;
  }
  const seen=(color,by,least=0)=>{
    const gray=(color[0]+color[1]+color[2])/3, fade=light?.fade ?? 0;
    return color.map((value,i)=>Math.round((value+(gray-value)*fade)*Math.min(1,least+(1-least)*(by ? by[i] : 255)/255))).join();
  };
  // The leaves are seen against the sky.
  const leaf=seen([132,148,58],light?.low), drop=seen([218,235,244],light?.ground,.3), ring=seen([205,235,238],light?.ground,.3);
  // Leaves and salt spray travel through the same wind field as the slanted rain.
  for(let i=0;i<12;i++) {
    const p=loopPhase(leafTime+i*.59,7+i%3);
    const a=Math.sin(p*Math.PI)*(.14+gust*.74);
    const x=221+p*(130+i%4*50)+Math.sin(i+time*2.3)*3;
    const y=155+i%5*13+p*(71+i*3)+Math.sin(time*2+i)*7;
    ctx.fillStyle='rgba('+leaf+','+a+')';
    ctx.beginPath();
    ctx.ellipse(x,y,2.25,1.15,time*4+i,0,Math.PI*2);
    ctx.fill();
  }
  if(rain<.02) return;
  ctx.fillStyle='rgba('+drop+','+(.34*rain)+')';
  const lean=4+wind*13;
  for(let kind=0;kind<5;kind++) {
    const down=9+kind*2, long=Math.hypot(lean,down);
    ctx.save();
    // Along the drop is y, so every drop of this kind is an upright box.
    ctx.transform(down/long,-lean/long,lean/long,down/long,0,0);
    for(let i=kind;i<128;i+=5) {
      const p=loopPhase(time*(1.66+i%4*.16)+i*.731,2.1+i%3*.13);
      const x=((i*176.51+p*220)%1009)-28, y=p*575-34;
      ctx.fillRect((x*down-y*lean)/long-.5,(x*lean+y*down)/long,1,long);
    }
    ctx.restore();
  }
  ctx.lineWidth=1.0;
  for(let i=0;i<22;i++) {
    const p=loopPhase(time+i*.271,.84);
    const x=52+(i*137.1)%857;
    const y=416+(i*23.13)%109;
    ctx.strokeStyle='rgba('+ring+','+(.41*rain*(1-p))+')';
    ctx.beginPath();
    ctx.ellipse(x,y,1+p*4,.4+p*1.25,0,0,Math.PI*2);
    ctx.stroke();
  }
}
