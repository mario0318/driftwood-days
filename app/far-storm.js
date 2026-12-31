'use strict';

// A storm many miles off, on a clear night. It comes up over the horizon, stands there lit from inside, and passes on. No rain,
// no wind and no light from it reaches the island, only now and then a low rumble, long after the flash.
//
// When it comes is worked out from the clock, so every screen shows the same one and a restart lands in the middle of it. One
// day in "oneIn" is a day for it. The nights of the island are short, and on that day it comes in the first one that is clear
// from beginning to end. It has the sky to itself: no front of its own weather, and never the moon behind it.
const farStorm={horizon:254,lasts:420,fine:2,oneIn:14};
const stormDayOf=seconds=>{const noon=new Date(seconds*1000-432e5);return Math.round(Date.UTC(noon.getFullYear(),noon.getMonth(),noon.getDate())/864e5);};
const stormMix=n=>{const mixed=Math.imul(n^n>>>7,0x9E3779B1);return (mixed^mixed>>>15)>>>0;};
const isStormDay=day=>stormMix(day+811)%farStorm.oneIn===0;
// When it begins in the island's night nearest to this moment, in seconds of the clock, or null.
let stormMemo={};
function farStormStart(seconds) {
  const night=Math.round(seconds/islandDaySeconds);
  if(stormMemo.night===night) return stormMemo.start;
  const midnight=night*islandDaySeconds, half=440, fits=[];
  if(isStormDay(stormDayOf(midnight))) for(let from=midnight-half;from+farStorm.lasts<=midnight+half;from+=10) {
    let clear=true;
    for(let t=0;t<=farStorm.lasts && clear;t+=10) {
      const {rain,passing}=weatherAt(from+t), {hour,lunarDay}=skyStartAt((from+t)*1000), {x,size}=stormStands(t);
      clear=rain<.01 && passing<.2 && !moonBetween(islandClock(0,hour,lunarDay),x-250*size-30,x+250*size+30);
    }
    if(clear) fits.push(from);
  }
  stormMemo={night,start:fits.length ? fits[stormMix(night)%fits.length] : null};
  return stormMemo.start;
}
// The one that is on or still to come tonight, unless that day has had its storm. "seen" is when the last one began.
function farStormFor(seconds,seen=0) {
  const start=farStormStart(seconds);
  return start===null || seconds>start+farStorm.lasts || seen && seen!==start && stormDayOf(seen)===stormDayOf(start) ? null : start;
}
let stormPlans={};
function farStormPlan(start) {return stormPlans.start===start ? stormPlans.plan : (stormPlans={start,plan:stormPlan(stormMix(Math.round(start)))}).plan;}

const stormDice=seed=>{let n=Math.max(1,Math.floor(seed)%2147483647);return ()=>{n=n*48271%2147483647;return n/2147483647;};};
// Painted as fine as the screen shows it, "farStorm.fine" at most, and with reduced graphics at half of that.
let stormFineness=farStorm.fine;
const stormFine=()=>stormFineness;
const stormSheet=(wide,high,readBack=false)=>{const sheet=document.createElement('canvas'), fine=stormFine();sheet.width=wide*fine;sheet.height=high*fine;
  const pen=sheet.getContext('2d',{willReadFrequently:readBack});pen.scale(fine,fine);return [sheet,pen];};
// The part of each painted cloud in its quarter of the picture: left, top, width, height.
const stormPaint={0:[.09,.34,.83,.35],1:[.14,.19,.75,.61],2:[.04,.24,.93,.55],3:[.04,.14,.93,.67]};
function stampCloud(pen,tile,x,foot,wide,high,{mirror=false,turn=0,alpha=1}={}) {
  const image=driftingClouds,w=image.naturalWidth/2,h=image.naturalHeight/2,[l,t,bw,bh]=stormPaint[tile];
  pen.save();pen.globalAlpha=alpha;pen.translate(x,foot-high/2);pen.rotate(turn);pen.scale(mirror?-1:1,1);
  pen.drawImage(image,(tile%2+l)*w,(Math.floor(tile/2)+t)*h,bw*w,bh*h,-wide/2,-high/2,wide,high);pen.restore();
}
// One painting twice: as it stands in the night, and as it looks with light inside it.
function nightAndLit(sheet) {
  const {width,height}=sheet, wide=width/stormFine(), high=height/stormFine(), [dark]=stormSheet(wide,high),[lit]=stormSheet(wide,high);
  const from=sheet.getContext('2d').getImageData(0,0,width,height), night=new ImageData(width,height), glow=new ImageData(width,height);
  for(let i=0;i<from.data.length;i+=4) {
    const a=from.data[i+3]; if(a<6) continue;
    const l=(from.data[i]*.4+from.data[i+1]*.4+from.data[i+2]*.2)/255, k=Math.max(0,Math.min(1,(l-.38)/.56)), up=k*k*(3-2*k);
    night.data[i]=17+34*up;night.data[i+1]=22+42*up;night.data[i+2]=54+62*up;night.data[i+3]=a;
    const g=.1+.78*Math.pow(k,1.25);
    glow.data[i]=255*Math.min(1,.66+.34*k);glow.data[i+1]=255*Math.min(1,.64+.34*k);glow.data[i+2]=255;glow.data[i+3]=a*g;
  }
  dark.getContext('2d').putImageData(night,0,0);lit.getContext('2d').putImageData(glow,0,0);
  return {dark,lit,wide,high};
}
// Three paintings, made one at a time while it is still under the horizon, so that no picture has to wait for all of them.
const stormArt={};
const stormPaintings={tower() {
  const r=stormDice(5519), between=(a,b)=>a+(b-a)*r();
  // The tower, 470 by 200, standing on its lower edge.
  const [tower,t]=stormSheet(470,200,true);
  // Its flat top is ice, combed out by the wind: streaks laid level, thick in the middle and thin at the ends.
  const ice=t.createRadialGradient(0,0,0,0,0,1);for(const [s,a] of [[0,.95],[.55,.8],[.85,.3],[1,0]]) ice.addColorStop(s,`rgba(168,190,232,${a})`);
  t.save();t.translate(246,38);t.scale(190,17);t.fillStyle=ice;t.beginPath();t.arc(0,0,1,0,Math.PI*2);t.fill();t.restore();
  for(let i=0;i<46;i++) {
    const u=between(-1,1), thick=1-Math.abs(u)**1.6;
    stampCloud(t,0,246+u*165,40+between(-9,20)*thick+between(0,6),between(90,170)*(.6+.4*thick),between(14,26),{turn:.2+between(-.05,.05),alpha:between(.3,.6)});
  }
  for(const [tile,x,foot,w,h,mirror] of [[1,240,104,190,84],[1,214,118,150,84,true],[1,196,142,190,98,true],[1,288,146,196,100],[2,244,168,268,92],[1,166,186,190,92],[1,322,186,200,94,true],[2,238,200,330,88,true]]) stampCloud(t,tile,x,foot,w,h,{mirror});
  return tower;
},front() {
  // The billows in front of the lightning.
  const [front,f]=stormSheet(470,200,true);
  for(const [tile,x,foot,w,h,mirror] of [[1,146,200,150,66],[1,348,200,160,60,true],[2,250,200,230,52]]) stampCloud(f,tile,x,foot,w,h,{mirror});
  return front;
},line() {
  // The long low line it grows out of.
  const [line,p]=stormSheet(760,64,true);
  for(const [tile,x,foot,w,h,mirror] of [[2,120,64,230,34],[1,250,64,170,42,true],[2,390,64,260,50],[1,500,64,170,46],[2,620,64,240,36,true],[1,700,64,110,24]]) stampCloud(p,tile,x,foot,w,h,{mirror});
  return line;
}};
const paintStorm=()=>{const next=Object.keys(stormPaintings).find(name=>!stormArt[name]);if(next) stormArt[next]=nightAndLit(stormPaintings[next]());return Object.keys(stormArt).length===3;};
const stormEase=(a,b,t)=>{const p=Math.max(0,Math.min(1,(t-a)/(b-a)));return p*p*(3-2*p);};
// Where it is at "t" seconds of its life. It grows as it comes closer and shrinks as it goes, always standing on the horizon.
function stormStands(t) {
  const line=stormEase(0,55,t)*(1-stormEase(372,418,t)), near=stormEase(35,195,t)*(1-stormEase(300,405,t));
  return {line,near,x:590+.36*t,size:.18+.82*near,below:44*(1-stormEase(30,100,t)+stormEase(368,417,t))};
}
// How far its corners are apart in two such places.
const stormMoved=(a,b)=>Math.max(Math.abs(a.x-b.x)+235*Math.abs(a.size-b.size),Math.abs(200*(a.size-b.size)-a.below+b.below),40*Math.abs(a.line-b.line));
function stormPath(r,a,b,rough) {
  let way=[a,b];const g=()=>(r()+r()+r()-1.5)*1.15;
  for(let k=0;k<6;k++) {const next=[way[0]];for(let i=1;i<way.length;i++) {const s=way[i-1],e=way[i],l=Math.hypot(e[0]-s[0],e[1]-s[1]);
    next.push([(s[0]+e[0])/2+g()*l*.09,(s[1]+e[1])/2+g()*l*rough],e);}way=next;}
  return way;
}
// Everything it will do, worked out from one number. Places are in the painting of the tower, or along the line.
function stormPlan(seed) {
  const r=stormDice(seed), between=(a,b)=>a+(b-a)*r(), flashes=[];
  const branch=(way,wide,deep,from=0)=>{
    const all=[{way,wide,from}];
    if(deep) for(let k=0;k<(deep>1 ? 7 : 3);k++) {
      const i=8+Math.floor(r()*(way.length-18)), a=way[0], b=way.at(-1), long=Math.hypot(b[0]-a[0],b[1]-a[1])*between(.12,.3), turn=between(-.75,.75), side=Math.sign(b[0]-a[0]) || 1;
      all.push(...branch(stormPath(r,way[i],[way[i][0]+side*long*Math.cos(turn),way[i][1]+long*Math.sin(turn)],.22),wide*.52,deep-1,from+i/way.length*.8));
    }
    return all;
  };
  const beats=strong=>{const list=[[0,between(.55,.85)]];let at=0;for(let i=0;i<(strong || r()<.4 ? 2 : 1);i++) {at+=between(.2,.42);list.push([at,between(.45,1)*(1-i*.18)]);}return list;};
  let t=14, crawls=[222,274].map(at=>at+between(-9,9));
  while(t<398) {
    const {near}=stormStands(t), crawl=crawls.length && t>crawls[0];
    if(crawl) {
      crawls.shift();const left=r()<.5, a=[left ? 142 : 350,between(92,112)], b=[left ? 348 : 146,between(84,108)];
      flashes.push({t,on:'tower',crawl:true,beats:[[.42,1],[.62,.7],[.85,.85]],spots:[[244,92,130,52,.85],[left ? 320 : 170,60,90,34,.5]],bolt:branch(stormPath(r,a,b,.17),1.05,2)});
      t+=between(6,9);continue;
    }
    const low=near<.22 || r()<.2;
    if(low) {const x=between(90,680);flashes.push({t,on:'line',beats:beats(),spots:[[x,44,between(50,95),between(20,30),between(.55,.95)]]});}
    else {
      const x=between(150,330), y=between(46,150), spots=[[x,y,between(56,120),between(34,62),between(.6,1)]];
      if(r()<.4) spots.push([x+between(-90,90),y+between(-30,30),between(36,66),between(24,40),between(.3,.6)]);
      const hop=near>.55 && r()<.32, side=r()<.5 ? -1 : 1, reach=between(40,62), inside=v=>Math.max(150,Math.min(340,v)), low=v=>Math.max(80,v);
      flashes.push({t,on:'tower',beats:beats(hop),spots,...hop && {bolt:branch(stormPath(r,[inside(x-side*reach),low(y+between(-14,20))],[inside(x+side*reach),low(y+between(-22,16))],.24),.8,1)}});
    }
    t+=near>.75 ? between(1.5,4.6) : near>.3 ? between(2.4,6.5) : between(4,10);
  }
  // It is about four miles off at its nearest, so the thunder is twenty seconds late, and most of it never arrives.
  const ear=stormDice(seed*3+7);let last=-99;
  for(const flash of flashes) if(flash.bolt && stormStands(flash.t).near>.6 && flash.t-last>30 && (flash.crawl || ear()<.45)) {
    flash.heard={at:flash.t+18+5*ear(),strong:flash.crawl ? 1 : .55+.25*ear()};last=flash.t;
  }
  return flashes;
}
const beatNow=(beats,t)=>beats.reduce((most,[at,k])=>t<at ? most : Math.max(most,k*Math.min(1,(t-at)/.035)*Math.exp(-Math.max(0,t-at-.035)/.15)),0);
const flashesNow=(plan,t)=>plan.map(f=>({f,age:t-f.t,k:beatNow(f.beats,t-f.t)})).filter(({f,age,k})=>age>=0 && age<2.4 && (k>.012 || f.crawl && age<.5));
let stormLayer=null, stormGlow=null, stormSoft=null, stormShown=null;
// "age" is how many seconds ago it began. It goes on the layer of the stars, over them, before what stands in front is cut out.
function drawFarStorm(sky,age,plan) {
  if(age<=0 || age>=farStorm.lasts) return;
  if(!stormArt.tower) stormFineness=typeof reducedGraphics!=='undefined' && reducedGraphics ? farStorm.fine/2 : Math.max(1,Math.min(farStorm.fine,sky.canvas.width/960));
  if(!paintStorm()) return;
  // Painted again for a flash, or when some part of it has moved by a fifth of a pixel. Until then the same picture will do.
  const now=flashesNow(plan,age);
  if(!stormShown || stormMoved(stormShown.stands,stormStands(age))>.2) stormShown={stands:stormStands(age),dark:false};
  const {stands}=stormShown;
  if(now.length || !stormShown.dark) paintFarStorm(stands,now,age);
  stormShown.dark=!now.length;
  sky.save();sky.globalAlpha=1;sky.globalCompositeOperation='source-over';sky.drawImage(stormLayer[0],0,0,960,260);
  // A little of it on the water, far out.
  sky.fillStyle='#aaa6ff';
  const {line,x,size}=stands;
  for(const {f,k} of now) for(const [sx,,rx,,much] of f.spots) {
    const cx=f.on==='tower' ? x+(sx-235)*size : x-400+sx, reach=rx*(f.on==='tower' ? size : line);
    for(let i=0;i<9;i++) {const w=reach*(.3+.6*Math.abs(Math.sin(i*5.3+f.t)))*(1-i/14);sky.globalAlpha=.12*k*much*(1-i/9);sky.fillRect(cx-w+Math.sin(i*4.1+f.t)*8,farStorm.horizon+1.5+i*1.5,w*2,.7);}
  }
  sky.restore();
}
function paintFarStorm({line,x,size,below},now,flashT) {
  const art=stormArt, H=farStorm.horizon;
  stormLayer??=stormSheet(960,260);stormGlow??=stormSheet(470,200);
  if(!stormSoft) {const [sheet,pen]=stormSheet(64,64);const g=pen.createRadialGradient(32,32,0,32,32,32);
    for(let i=0;i<=10;i++) g.addColorStop(i/10,`rgba(255,255,255,${(Math.pow(1-i/10,1.7)).toFixed(3)})`);pen.fillStyle=g;pen.fillRect(0,0,64,64);stormSoft=sheet;}
  const [,pen]=stormLayer;
  pen.globalCompositeOperation='source-over';pen.globalAlpha=1;pen.clearRect(0,0,960,260);
  const towerAt=[x-235*size,H-200*size+below], lineAt=[x-400,H-64*(.45+.55*line)+(1-line)*34];
  // What is lit in one painting, cut to its billows.
  const shine=(part,on,strength)=>{
    const mine=now.filter(({f,k})=>f.on===on && k>.012);if(!mine.length) return;
    const wide=part.wide, high=part.high, [sheet,glow]=wide>470 ? stormWide() : stormGlow;
    glow.globalCompositeOperation='source-over';glow.globalAlpha=1;glow.clearRect(0,0,wide,high);
    glow.globalCompositeOperation='lighter';
    for(const {f,k} of mine) for(const [sx,sy,rx,ry,much] of f.spots) {glow.globalAlpha=Math.min(1,much*k*strength);glow.drawImage(stormSoft,sx-rx*1.5,sy-ry*1.5,rx*3,ry*3);}
    glow.globalAlpha=1;glow.globalCompositeOperation='source-in';glow.drawImage(part.lit,0,0,wide,high);
    pen.globalCompositeOperation='lighter';pen.globalAlpha=.95;pen.drawImage(sheet,0,0,wide,high);pen.globalAlpha=1;pen.globalCompositeOperation='source-over';
  };
  if(below<43.9) {
    pen.save();pen.translate(...towerAt);pen.scale(size,size);
    pen.drawImage(art.tower.dark,0,0,470,200);shine(art.tower,'tower',1);
    // The thin air round it takes a little of the light.
    pen.globalCompositeOperation='lighter';
    for(const {f,k} of now) {
      if(f.on!=='tower') continue;
      for(const [sx,sy,rx,ry,much] of f.spots) {pen.globalAlpha=.1*much*k;pen.drawImage(stormTint(),sx-rx*2.1,sy-ry*2.1,rx*4.2,ry*4.2);}
      if(!f.bolt) continue;
      const age=flashT-f.t, grown=f.crawl ? Math.min(1,age/.42) : 1, bright=f.crawl ? Math.max(age<.42 ? .5 : 0,k) : k;
      pen.lineJoin=pen.lineCap='round';
      for(const {way,wide,from} of f.bolt) {
        const upTo=Math.floor(way.length*Math.max(0,Math.min(1,(grown-from)/Math.max(.05,1-from))));if(upTo<2) continue;
        pen.beginPath();way.slice(0,upTo).forEach(([px,py],i)=>i ? pen.lineTo(px,py) : pen.moveTo(px,py));
        for(const [w,a,color] of [[8,.055,'#8a80ff'],[3.4,.15,'#aea8ff'],[1,.92,'#fbf9ff']]) {pen.lineWidth=wide*w;pen.globalAlpha=a*bright*Math.min(1,.5+wide*.5);pen.strokeStyle=color;pen.stroke();}
      }
    }
    pen.globalAlpha=1;pen.globalCompositeOperation='source-over';
    pen.drawImage(art.front.dark,0,0,470,200);shine(art.front,'tower',.5);
    pen.restore();
  }
  if(line>.005) {
    pen.save();pen.translate(...lineAt);pen.scale(1,.45+.55*line);pen.drawImage(art.line.dark,0,0,760,64);shine(art.line,'line',1);pen.restore();
  }
  // The farther down, the more air there is in front of it.
  pen.globalCompositeOperation='source-atop';
  const air=pen.createLinearGradient(0,150,0,H);air.addColorStop(0,'rgba(27,38,98,0)');air.addColorStop(1,'rgba(27,40,100,.62)');pen.fillStyle=air;pen.fillRect(0,0,960,260);
  // Nothing below the horizon.
  pen.globalCompositeOperation='destination-out';pen.fillStyle='#000';pen.fillRect(0,H-1,960,10);
  pen.globalCompositeOperation='source-over';pen.globalAlpha=1;
}
let stormWideSheet=null, stormTintSheet=null;
const stormWide=()=>stormWideSheet??=stormSheet(760,64);
const stormTint=()=>{if(!stormTintSheet) {const [sheet,pen]=stormSheet(64,64);pen.drawImage(stormSoft,0,0,64,64);pen.globalCompositeOperation='source-in';pen.fillStyle='#8f8cff';pen.fillRect(0,0,64,64);stormTintSheet=sheet;}return stormTintSheet;};

if(typeof module!=='undefined') module.exports={farStorm,stormStands,stormMoved,stormPlan,beatNow};
