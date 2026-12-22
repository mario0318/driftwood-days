'use strict';

// Every shadow on the sand is cut from the thing that casts it. Four posts throw four thin
// lines and a crate throws a block. The light is the same one that moves the palm's shadow.
//
// Each piece is asked for while its owner is being drawn and laid down at the start of the next
// picture, so a shadow never falls across something that was drawn before it.

const shadowTop=300, shadowScale=1.5;
// These lie on the sand already. They only shade a thin rim beside them.
const flatThings=new Set(['paper','cloth','palm-mat','card-heart','tablet','tablet-on','tablet-nosim','coin','chess','sand-art']);
// Light does not cast a shadow.
const unshaded=new Set(['beam','burst','bang','dust','drop','flame','heart','notes','puff','shine','spark','splash','spray','glow','zzz','raincloud']);
const shadowLight={target:null,x:480,reach:.8,strength:.25,point:null};
const outlines=new Map();
let shadowsNow=[], shadowsNext=[], shadowSheet=null, himSheet=null, cutSheet=null, hereSheet=null, stillShadows=null, stillShadowsOf='', outlineCount=0;

// Things that hold still are painted once, at the size they have on the screen, and copied after that.
// The copy lands on exactly the pixels the painting would have covered, so nothing looks different, and
// the graphics card is spared hundreds of small pictures in every frame. "box" must hold all of it.
const stills=new Map();
function drawStill(ctx,key,paint,[left,top,w,h]) {
  const m=ctx.getTransform?.();
  if(!m || typeof document==='undefined' || !document.createElement || m.b || m.c || m.a<=0 || m.d<=0 ||
    ctx.globalAlpha!==1 || ctx.filter && ctx.filter!=='none') {paint(ctx);return;}
  const x0=m.a*left+m.e, y0=m.d*top+m.f, px=Math.floor(x0), py=Math.floor(y0);
  const id=[key,m.a,m.d,x0-px,y0-py].map(v=>typeof v==='number' ? v.toFixed(4) : v).join('|');
  let still=stills.get(id);
  if(still) stills.delete(id);
  else {
    still=document.createElement('canvas');
    still.width=Math.ceil(x0-px+m.a*w)+1;
    still.height=Math.ceil(y0-py+m.d*h)+1;
    const pen=still.getContext('2d');
    pen.setTransform(m.a,0,0,m.d,m.e-px,m.f-py);
    paint(pen);
    if(stills.size>=60) stills.delete(stills.keys().next().value);
  }
  stills.set(id,still);
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(still,px,py);
  ctx.restore();
}

// How strongly the sun or the moon is shining, and from where. Shared with the palm. A fire or a lamp
// on the sand (clock.point, from nightShade) is close and low, so it outshines the moon near it.
function lightOnSand(clock,weather) {
  const sky=(Math.min(1,clock.sunlight*5)*(.2+clock.sunlight*.13)+clock.moonlight*.24)*(1-weather.rain*.85-weather.passing*.38);
  const point=clock.point;
  return {strength:point ? mix(sky,point.strength,point.weight) : sky,
    reach:1/(.42+clock.sunlight*.8+clock.moonHeight*.1),point};
}

// Which way, and how far, the shadow of a point "up" above the sand at x leans. The sun and the moon
// are far off, so every shadow leans the same way. A flame sits on the sand among things, so a shadow
// runs straight away from it, back over the sand for things behind it and forward for things in front,
// longer the closer they stand, and fainter the further they are from it.
function shadowSlant(light,x,level) {
  const across=Math.max(-1.3,Math.min(1.3,(x-light.x)/480*light.reach));
  let slant={across,along:.126+Math.abs(across)*.12,fade:1};
  const point=light.point;
  if(point?.weight>.01) {
    const dx=x-point.x, dy=(level-point.y)*2.6, far=Math.hypot(dx,dy)||1;
    // The flame is about this high, so things right beside it throw the longest shadows.
    const lean=Math.min(1.5,Math.max(.25,46/far)), ux=dx/far, uy=dy/far;
    const near={across:ux*lean,along:uy*lean/2.6,fade:Math.max(0,1-far/point.reach)**1.4};
    slant={across:mix(slant.across,near.across,point.weight),along:mix(slant.along,near.along,point.weight),
      fade:mix(1,near.fade,point.weight)};
  }
  return slant;
}

function newSheet(w,h) {
  const sheet=document.createElement('canvas');
  sheet.width=Math.ceil(w*shadowScale);
  sheet.height=Math.ceil(h*shadowScale);
  return sheet;
}

// The shape of a thing as one flat dark patch, with its foot measured.
function outlineOf(key,draw,[w,h,ox,oy]=[300,260,150,190]) {
  let found=outlines.get(key);
  if(found) {outlines.delete(key);outlines.set(key,found);return found;}
  const sheet=newSheet(w,h), pen=sheet.getContext('2d',{willReadFrequently:true});
  pen.setTransform(shadowScale,0,0,shadowScale,ox*shadowScale,oy*shadowScale);
  draw(pen);
  const picture=pen.getImageData(0,0,sheet.width,sheet.height), {data}=picture;
  let left=sheet.width,right=-1,top=sheet.height,bottom=-1;
  for(let y=0;y<sheet.height;y++) for(let x=0;x<sheet.width;x++) {
    const i=(y*sheet.width+x)*4;
    if(data[i+3]<24) {data[i+3]=0;continue;}
    data[i]=49;data[i+1]=46;data[i+2]=75;
    if(data[i+3]<112) continue;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right<0) found={empty:true,id:++outlineCount};
  else {
    // A stool stands on three feet and a row of bottles on three more, and not all of them are the same
    // distance away. Every upright strip gets the ground under its own foot.
    const pad=3, w2=right-left+1+pad*2, h2=bottom-top+1+pad*2, steps=[0,2.2,4.6,7], cuts=steps.map(()=>null);
    const part=()=>{const c=document.createElement('canvas');c.width=w2;c.height=h2;return c;};
    const touch=part(), touching=touch.getContext('2d');
    pen.putImageData(picture,0,0);
    for(let x=left-pad;x<=right+pad;x++) {
      if(x<0 || x>=sheet.width) continue;
      let low=bottom;
      while(low>top && data[(low*sheet.width+x)*4+3]<112) low--;
      const lift=(bottom-low)/shadowScale, stands=low>top && lift<=8.2;
      const which=stands ? steps.findLastIndex(step=>lift>=step-1.1) : 0;
      cuts[which]??=part();
      cuts[which].getContext('2d').drawImage(sheet,x-1,top-pad,3,h2,x-left+pad-1,0,3,h2);
      if(!stands) continue;
      for(const [deep,from,to] of [[.2,-2,2.6],[.2,-2,1.6],[.16,-2,.7]]) {
        touching.fillStyle='rgba(60,40,52,'+deep*(1-lift/13)+')';
        touching.fillRect(x-left+pad-1,low-top+pad+1+from*shadowScale,1.6,(to-from)*shadowScale);
      }
    }
    found={id:++outlineCount,touch,cuts:cuts.map((cut,i)=>cut && {sheet:cut,lift:steps[i]}).filter(Boolean),
      left:(left-pad)/shadowScale-ox,top:(top-pad)/shadowScale-oy,
      wide:w2/shadowScale,high:h2/shadowScale,foot:(bottom+1)/shadowScale-oy};
  }
  outlines.set(key,found);
  if(outlines.size>220) outlines.delete(outlines.keys().next().value);
  return found;
}

// "level" is the sand below it. Left out, or close to its foot, the thing is standing there.
function castShadow(target,key,draw,x,y,{level,opacity=1,flat=false,contact=true,cast=true,box}={}) {
  if(target!==shadowLight.target || opacity<=.02 || !document.createElement) return;
  const shape=outlineOf(key,draw,box);
  if(shape.empty) return;
  const foot=y+shape.foot;
  const standing=level===undefined || Math.abs(foot-level)<14 || foot>level;
  shadowsNext.push({shape,x,y,level:standing ? foot : level,opacity,flat,contact,cast});
}

const near=(value,step)=>Math.round(value/step)*step;
function castProp(target,p,x,y,scale=1,angle=0,options={}) {
  if(!p || unshaded.has(p)) return;
  const s=near(scale,.04), a=near(angle,.04);
  castShadow(target,p+'|'+s.toFixed(2)+'|'+a.toFixed(2),pen=>drawProp(pen,p,0,0,s,a,1,0),x,y,
    {flat:flatThings.has(p),cast:p!=='fire',...options});
}

// He moves with every picture, so his outline is cut fresh each time. "draw" paints him where he stands.
function castHim(target,x,y,draw) {
  if(target!==shadowLight.target || !document.createElement) return;
  himSheet??=newSheet(240,180);
  const pen=himSheet.getContext('2d');
  pen.setTransform(1,0,0,1,0,0);
  pen.globalCompositeOperation='source-over';
  pen.globalAlpha=1;
  pen.clearRect(0,0,himSheet.width,himSheet.height);
  pen.setTransform(shadowScale,0,0,shadowScale,(120-x)*shadowScale,(150-y)*shadowScale);
  draw(pen);
  pen.setTransform(1,0,0,1,0,0);
  pen.globalAlpha=1;
  pen.globalCompositeOperation='source-in';
  pen.fillStyle='rgb(49,46,75)';
  pen.fillRect(0,0,himSheet.width,himSheet.height);
  shadowsNext.push({shape:{cuts:[{sheet:himSheet,lift:0}],left:-120,top:-150,wide:240,high:180,foot:1.5},
    x,y,level:y+1,opacity:1,flat:false,contact:true,cast:true,him:true});
}

function drawShadows(ctx,clock,weather) {
  const {strength,reach,point}=lightOnSand(clock,weather);
  Object.assign(shadowLight,{target:ctx,x:clock.lightX,reach,strength,point});
  shadowsNow=shadowsNext;
  shadowsNext=[];
  if(!shadowsNow.length) return;
  if(strength>.005) {
    shadowSheet??=newSheet(960,540-shadowTop);
    const pen=shadowSheet.getContext('2d');
    pen.setTransform(1,0,0,1,0,0);
    pen.clearRect(0,0,shadowSheet.width,shadowSheet.height);
    // Everything but him usually stands still, and the light creeps. Their shadows are laid down again
    // only when one of them moves or the light has shifted enough to move a shadow by a tenth of a pixel.
    const still=shadowsNow.filter(shadow=>!shadow.him && !shadow.flat && shadow.cast);
    const lay=(shadows,pen)=>{
      for(const {shape,x,y,level,opacity} of shadows) {
        // The same slant as the palm's, for the height of every point above the sand.
        const {across,along,fade}=shadowSlant(shadowLight,x,level);
        const air=Math.max(0,level-y-shape.foot);
        pen.globalAlpha=opacity*fade*Math.max(0,1-air/230);
        if(pen.globalAlpha<.01) continue;
        for(const {sheet,lift} of shape.cuts) {
          const ground=level-lift, up=ground-y;
          pen.setTransform(shadowScale,0,-across*shadowScale,-along*shadowScale,
            (x+across*up)*shadowScale,(ground+along*up-shadowTop)*shadowScale);
          pen.drawImage(sheet,shape.left,shape.top,shape.wide,shape.high);
        }
      }
    };
    const standing=[Math.round(clock.lightX*5),Math.round(reach*2000),
      point ? [point.x,point.y,Math.round(point.weight*50)].join(',') : '',
      ...still.map(({shape,x,y,level,opacity})=>[shape.id,x,y,level,opacity].join(','))].join(';');
    if(standing!==stillShadowsOf) {
      stillShadows??=newSheet(960,540-shadowTop);
      const back=stillShadows.getContext('2d');
      back.setTransform(1,0,0,1,0,0);
      back.globalAlpha=1;
      back.clearRect(0,0,stillShadows.width,stillShadows.height);
      lay(still,back);
      stillShadowsOf=standing;
    }
    pen.globalAlpha=1;
    if(still.length) pen.drawImage(stillShadows,0,0);
    lay(shadowsNow.filter(shadow=>shadow.him && !shadow.flat && shadow.cast),pen);
    ctx.save();
    ctx.beginPath();polygon(ctx,sand);ctx.clip();
    ctx.globalAlpha=strength;
    // Sand never takes a hard edge.
    ctx.filter=`blur(${(1.05*Math.abs(ctx.getTransform().a)).toFixed(2)}px)`;
    ctx.drawImage(shadowSheet,0,shadowTop,960,540-shadowTop);
    ctx.restore();
  }
  // Where it really touches the sand there is always a little dark, even without any sun.
  for(const {shape,x,y,level,opacity,flat,contact} of shadowsNow) {
    if(!contact) continue;
    const air=level-y-shape.foot;
    if(air>9) continue;
    ctx.save();
    if(flat) {
      ctx.globalAlpha*=.3*opacity;
      for(const {sheet} of shape.cuts) ctx.drawImage(sheet,x+shape.left+(x>clock.lightX ? 1 : -1),y+shape.top+1.5,shape.wide,shape.high);
    } else if(shape.touch) {
      ctx.globalAlpha*=opacity*(1-Math.max(0,air)/9);
      ctx.drawImage(shape.touch,x+shape.left,level-shape.foot+shape.top,shape.wide,shape.high);
    } else {
      // His own feet, wherever they are in this picture.
      ctx.globalAlpha=.42;
      ctx.drawImage(shape.cuts[0].sheet,0,146*shadowScale,240*shadowScale,5.5*shadowScale,x-120,level-2.6,240,4.2);
    }
    ctx.restore();
  }
}

// Light on the things themselves. A flame or a lamp lights the side of everything near it that faces it,
// a low sun or the moon the side that faces the sky, and the far side stays dark. Each thing's outline is
// the one its shadow was cut from, filled with a fade from its lit side to its dark side and laid over it.
const litEdges=new Map();
let litSheet=null;
// Still things keep their lit side once it is made, by shape, side and color; his changes every picture.
function litEdgeOf(shape,angle,[r,g,b],keep) {
  const key=shape.id+'|'+angle+'|'+r+','+g+','+b;
  let found=keep && litEdges.get(key);
  if(found) return found;
  found=keep ? document.createElement('canvas') : (litSheet??=document.createElement('canvas'));
  const w=Math.ceil(shape.wide*shadowScale), h=Math.ceil(shape.high*shadowScale);
  if(found.width!==w || found.height!==h) {found.width=w;found.height=h;}
  const pen=found.getContext('2d');
  pen.globalCompositeOperation='source-over';
  pen.clearRect(0,0,w,h);
  for(const {sheet} of shape.cuts) pen.drawImage(sheet,0,0,w,h);
  const cx=w/2, cy=h/2, ux=Math.cos(angle*Math.PI/8), uy=Math.sin(angle*Math.PI/8);
  const half=Math.max(8,Math.abs(ux)*w/2+Math.abs(uy)*h/2);
  const side=pen.createLinearGradient(cx+ux*half,cy+uy*half,cx-ux*half*.2,cy-uy*half*.2);
  side.addColorStop(0,`rgba(${r},${g},${b},1)`);side.addColorStop(.45,`rgba(${r},${g},${b},.42)`);side.addColorStop(1,`rgba(${r},${g},${b},0)`);
  // The outline only says where the thing is; the fade in the light's own color takes its place.
  pen.globalCompositeOperation='source-in';
  pen.fillStyle=side;
  pen.fillRect(0,0,w,h);
  pen.globalCompositeOperation='source-over';
  if(keep) {
    litEdges.set(key,found);
    if(litEdges.size>160) litEdges.delete(litEdges.keys().next().value);
  }
  return found;
}

// "lights" are {x,y,reach,color:[r,g,b],strength}; "sky" is the far light, with x, color and strength.
// Lays "draw" down as though he stood in front of it: wherever he is, none of it shows.
function behindHim(ctx,draw,mode='source-over') {
  const him=shadowsNext.find(thing=>thing.him);
  if(!him || !document.createElement) {draw(ctx);return;}
  const {width:w,height:h}=ctx.canvas;
  hereSheet??=document.createElement('canvas');
  if(hereSheet.width!==w || hereSheet.height!==h) {hereSheet.width=w;hereSheet.height=h;}
  const pen=hereSheet.getContext('2d');
  pen.setTransform(1,0,0,1,0,0);
  pen.globalCompositeOperation='source-over';
  pen.globalAlpha=1;
  pen.clearRect(0,0,w,h);
  pen.setTransform(ctx.getTransform());
  draw(pen);
  pen.globalCompositeOperation='destination-out';
  pen.globalAlpha=1;
  const {shape}=him;
  pen.drawImage(shape.cuts[0].sheet,him.x+shape.left,him.y+shape.top,shape.wide,shape.high);
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.globalCompositeOperation=mode;
  ctx.globalAlpha=1;
  ctx.drawImage(hereSheet,0,0);
  ctx.restore();
}

function drawLitEdges(ctx,lights,sky,hideHim=false) {
  if(typeof document==='undefined' || !document.createElement) return;
  const things=shadowsNext.filter(thing=>!thing.flat && thing.shape.cuts?.length && !(hideHim && thing.him));
  if(!things.length) return;
  // The rims go on last, over everything. Where he stands in front of a thing, its rim is hidden by him.
  const him=hideHim ? null : things.find(thing=>thing.him);
  const box=({shape,x,y})=>[x+shape.left,y+shape.top,x+shape.left+shape.wide,y+shape.top+shape.high];
  const hisBox=him && box(him);
  const behindHim=thing=>{
    if(!him || thing.him || thing.level>=him.level-4) return false;
    const [left,top,right,bottom]=box(thing);
    return left<hisBox[2] && right>hisBox[0] && top<hisBox[3] && bottom>hisBox[1];
  };
  ctx.save();
  ctx.globalCompositeOperation='screen';
  for(const thing of things) {
    const {shape,x,y,opacity}=thing, midX=x+shape.left+shape.wide/2, midY=y+shape.top+shape.high/2;
    const hidden=behindHim(thing);
    const lay=(angle,color,strength)=>{
      if(strength*opacity<.03) return;
      let edge=litEdgeOf(shape,(Math.round(angle/(Math.PI/8))+16)%16,color,!thing.him);
      if(hidden) {
        cutSheet??=document.createElement('canvas');
        if(cutSheet.width!==edge.width || cutSheet.height!==edge.height) {cutSheet.width=edge.width;cutSheet.height=edge.height;}
        const pen=cutSheet.getContext('2d');
        pen.globalCompositeOperation='copy';
        pen.drawImage(edge,0,0);
        pen.globalCompositeOperation='destination-out';
        pen.drawImage(him.shape.cuts[0].sheet,(him.x+him.shape.left-x-shape.left)*shadowScale,(him.y+him.shape.top-y-shape.top)*shadowScale);
        edge=cutSheet;
      }
      ctx.globalAlpha=Math.min(1,strength*opacity);
      ctx.drawImage(edge,x+shape.left,y+shape.top,shape.wide,shape.high);
    };
    if(sky?.strength>.03) lay(Math.atan2(-.55,sky.x>midX ? 1 : -1),sky.color,sky.strength);
    for(const light of lights) {
      const dx=light.x-midX, dy=(light.y-midY)*1.4, far=Math.hypot(dx,dy);
      if(far<6 || far>light.reach) continue;
      lay(Math.atan2(dy,dx),light.color,light.strength*(1-far/light.reach)**1.2);
    }
  }
  ctx.restore();
}
