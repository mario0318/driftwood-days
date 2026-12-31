'use strict';

// Every shadow on the sand is cut from the thing that casts it. Four posts throw four thin
// lines and a crate throws a block. Where the light is, and how strong, comes from lighting.js alone.
//
// Each piece is asked for while its owner is being drawn and laid down at the start of the next
// picture, so a shadow never falls across something that was drawn before it.

// The sheets of shadows cover the strip from shadowTop down, with the sand (y 324 to 408) and room for softness.
const shadowTop=300, shadowDeep=120, shadowScale=1.5;
// The shadows on the sand are softened, so they need no more than this. His upper half is softer still.
const sandScale=1, softScale=.5;
// These lie on the sand already. They only shade a thin rim beside them.
const flatThings=new Set(['paper','cloth','palm-mat','card-heart','tablet','tablet-on','tablet-nosim','coin','chess','sand-art']);
// Light does not cast a shadow.
const unshaded=new Set(['beam','burst','bang','dust','drop','flame','flames','heart','notes','puff','shine','spark','splash','spray','glow','zzz','raincloud','ghost-pirate']);
// A cloth is painted as it hangs. On the sand it lies down flat, and it gets there and up again as it falls and is lifted.
const liesFlat=(p,air)=>p==='cloth' ? .62*(1-ease(air/20)) : 0;
const shadowLight={target:null};
const outlines=new Map();
let shadowsNow=[], shadowsNext=[], himSheet=null, cutSheet=null, hereSheet=null, liveSheet=null, outlineCount=0;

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

function newSheet(w,h,shadowScale=1.5) {
  const sheet=document.createElement('canvas');
  sheet.width=Math.ceil(w*shadowScale);
  sheet.height=Math.ceil(h*shadowScale);
  return sheet;
}

// Where a thing touches the sand, strip by strip, from how high its underside is there. The legs of a gull touch, and the
// belly and tail above them do not: a strip counts by its height over the foot it slopes down to. "deep" is how far the dark
// comes forward, less under a narrow foot and at the ends of a wide one, or a leg stands on a square block.
function touchOf(lifts,scale) {
  const foot=lifts.slice();
  // Down the slope from both sides. A rise of a pixel and a half parts one foot from the next.
  for(const [from,step] of [[0,1],[lifts.length-1,-1]]) {
    let low=99, high=0;
    for(let i=from;i>=0 && i<lifts.length;i+=step) {
      const lift=lifts[i];
      high=Math.max(high,lift);
      if(lift<low || lift<high-1.5 && lift>low) {low=lift;high=lift;}
      if(low<foot[i] && lift<=8.2) foot[i]=low;
    }
  }
  const strong=lifts.map((lift,i)=>lift>8.2 ? 0 : Math.max(0,Math.min(1,(3.5-lift+foot[i])/2)));
  const strips=strong.map(value=>({strong:value,deep:0}));
  for(let from=0;from<strips.length;from++) if(strong[from]) {
    let to=from;
    while(strong[to+1]) to++;
    const wide=(to-from+1)/scale;
    for(let i=from;i<=to;i++) strips[i].deep=Math.min(1,.3+wide/14)*Math.min(1,.45+Math.min(i-from+.5,to-i+.5)/scale/4);
    from=to;
  }
  return strips;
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
  // Most of the sheet is empty, and four numbers read as one say so at once.
  const whole4=new Uint32Array(data.buffer,data.byteOffset,data.length>>2), across=sheet.width, down=sheet.height;
  for(let y=0,n=0;y<down;y++) for(let x=0;x<across;x++,n++) {
    if(whole4[n]===0) continue;
    const i=n*4;
    if(data[i+3]<24) {data[i+3]=0;continue;}
    data[i]=49;data[i+1]=46;data[i+2]=75;
    if(data[i+3]<112) continue;
    if(x<left) left=x;
    if(x>right) right=x;
    if(y<top) top=y;
    bottom=y;
  }
  if(right<0) found={empty:true,id:++outlineCount};
  else {
    // A stool stands on three feet and a row of bottles on three more, and not all of them are the same
    // distance away. Every upright strip gets the ground under its own foot.
    const pad=3, w2=right-left+1+pad*2, h2=bottom-top+1+pad*2, steps=[0,2.2,4.6,7], cuts=steps.map(()=>null);
    const part=()=>{const c=document.createElement('canvas');c.width=w2;c.height=h2;return c;};
    const touch=part(), touching=touch.getContext('2d');
    pen.putImageData(picture,0,0);
    const lows=[];
    for(let x=left;x<=right;x++) {
      let low=bottom;
      while(low>top && data[(low*sheet.width+x)*4+3]<112) low--;
      lows.push(low>top ? (bottom-low)/shadowScale : 99);
    }
    const feet=touchOf(lows,shadowScale);
    for(let x=left-pad;x<=right+pad;x++) {
      if(x<0 || x>=sheet.width) continue;
      const lift=lows[x-left] ?? 99, low=bottom-Math.round(lift*shadowScale), stands=lift<=8.2;
      const which=stands ? steps.findLastIndex(step=>lift>=step-1.1) : 0;
      cuts[which]??=part();
      cuts[which].getContext('2d').drawImage(sheet,x-1,top-pad,3,h2,x-left+pad-1,0,3,h2);
      const {strong,deep:reach}=feet[x-left] ?? {strong:0};
      if(!stands || !strong) continue;
      for(const [deep,from,to] of [[.2,-2,2.6],[.2,-2,1.6],[.16,-2,.7]]) {
        touching.fillStyle='rgba(60,40,52,'+deep*(1-lift/13)*strong+')';
        touching.fillRect(x-left+pad-1,low-top+pad+1+from*shadowScale,1.6,(to*reach-from)*shadowScale);
      }
    }
    // What lies flat only shades a rim, and for that it is needed in one piece.
    const whole=flatThings.has(key.split('|')[0]) ? part() : null;
    whole?.getContext('2d').drawImage(sheet,pad-left,pad-top);
    found={id:++outlineCount,touch,whole,cuts:cuts.map((cut,i)=>cut && {sheet:cut,lift:steps[i]}).filter(Boolean),
      left:(left-pad)/shadowScale-ox,top:(top-pad)/shadowScale-oy,
      wide:w2/shadowScale,high:h2/shadowScale,foot:(bottom+1)/shadowScale-oy};
  }
  outlines.set(key,found);
  if(outlines.size>220) outlines.delete(outlines.keys().next().value);
  return found;
}

// Whatever he holds or wears is part of him: it is cut into his own outline and never gets a shadow of
// its own. joinHim takes the place of castShadow for those things, and castShadow turns away anything
// that has joined him in this picture, whichever of the two is asked first.
let joined=[], joining=[], joinedIn=null;
function withHim() {
  // drawShadows starts a new list for every picture.
  if(joinedIn!==shadowsNow) {joinedIn=shadowsNow;joined=[];joining=[];}
  return joined;
}
const isHis=(p,x,y)=>withHim().some(thing=>thing.p===p && Math.abs(thing.x-x)<6 && Math.abs(thing.y-y)<6);
// "draw" paints the thing on any canvas, exactly where it is on the stage.
function joinHim(target,p,x,y,draw) {
  if(target!==shadowLight.target || !document.createElement) return;
  withHim().push({p,x,y});
  for(let i=shadowsNext.length-1;i>=0;i--) {
    const own=shadowsNext[i];
    if(own.p===p && Math.abs(own.x-x)<6 && Math.abs(own.y-y)<6) shadowsNext.splice(i,1);
  }
  const him=shadowsNext.find(shadow=>shadow.him);
  if(!him) {joining.push(draw);return;}
  const pen=himSheet.getContext('2d');
  hisOwnPlace(pen,him.x,him.y);
  pen.globalCompositeOperation='source-over';
  draw(pen);
  darkenHim(pen);
}

// "level" is the sand below it. Left out, or close to its foot, the thing is standing there. With "lifted"
// the level is exact, so a thing on its way up or down leaves its shadow on the sand from the first inch.
function castShadow(target,key,draw,x,y,{level,opacity=1,flat=false,contact=true,cast=true,edges=true,box,lifted=false,live=null}={}) {
  if(target!==shadowLight.target || opacity<=.02 || !document.createElement) return;
  const p=key.split('|')[0];
  if(isHis(p,x,y)) return;
  const shape=outlineOf(key,draw,box);
  if(shape.empty) return;
  const foot=y+shape.foot;
  const standing=level===undefined || !lifted && Math.abs(foot-level)<14 || foot>level;
  shadowsNext.push({p,shape,x,y,level:standing ? foot : level,opacity,flat,contact,cast,edges,live});
}

const near=(value,step)=>Math.round(value/step)*step;
function castProp(target,p,x,y,scale=1,angle=0,options={}) {
  if(!p || unshaded.has(p)) return;
  castShadow(target,...propOutline(p,scale,angle),x,y,{flat:flatThings.has(p),cast:p!=='fire',...options});
}
function propOutline(p,scale,angle) {
  const s=near(scale,.04), a=near(angle,.04);
  return [p+'|'+s.toFixed(2)+'|'+a.toFixed(2),pen=>drawProp(pen,p,0,0,s,a,1,0)];
}
// How far below its anchor a painted thing reaches at this size and angle.
function propFoot(p,scale=1,angle=0) {
  return document.createElement ? outlineOf(...propOutline(p,scale,angle)).foot ?? 0 : 0;
}

// Where a thing meets the water, from the left to the right of it. "line" is measured from its anchor.
function widthAt(p,scale,angle,line) {
  if(!document.createElement) return [];
  const shape=outlineOf(...propOutline(p,scale,angle));
  if(shape.empty || !shape.cuts.length) return [];
  if(!shape.rows) {
    const w=shape.cuts[0].sheet.width, h=shape.cuts[0].sheet.height, pictures=shape.cuts.map(({sheet})=>sheet.getContext('2d').getImageData(0,0,w,h).data);
    shape.rows=Array.from({length:h},(_,y)=>{
      const spans=[];
      for(let x=0,from=-1;x<=w;x++) {
        const solid=x<w && pictures.some(data=>data[(y*w+x)*4+3]>112);
        if(solid && from<0) from=x;
        if(!solid && from>=0) {if(x-from>3) spans.push([shape.left+from/shadowScale,shape.left+x/shadowScale]);from=-1;}
      }
      return spans;
    });
  }
  return shape.rows[Math.round((line-shape.top)*shadowScale)-1] ?? [];
}

function hisOwnPlace(pen,x,y) {
  pen.setTransform(shadowScale,0,0,shadowScale,(120-x)*shadowScale,(150-y)*shadowScale);
}
function darkenHim(pen) {
  pen.setTransform(1,0,0,1,0,0);
  pen.globalAlpha=1;
  pen.globalCompositeOperation='source-in';
  pen.fillStyle='rgb(49,46,75)';
  pen.fillRect(0,0,himSheet.width,himSheet.height);
}

// He moves with every picture, so his outline is cut fresh each time. "draw" paints him where he stands.
function castHim(target,x,y,draw,onSand=true) {
  if(target!==shadowLight.target || !document.createElement) return;
  himSheet??=newSheet(240,180);
  const pen=himSheet.getContext('2d');
  pen.setTransform(1,0,0,1,0,0);
  pen.globalCompositeOperation='source-over';
  pen.globalAlpha=1;
  pen.clearRect(0,0,himSheet.width,himSheet.height);
  withHim();
  // A tail or a cape is painted before he is.
  for(const paint of [...joining,draw]) {hisOwnPlace(pen,x,y);paint(pen);}
  joining=[];
  darkenHim(pen);
  shadowsNext.push({shape:{cuts:[{sheet:himSheet,lift:0}],left:-120,top:-150,wide:240,high:180,foot:1.5,him:true},
    x,y,level:y+1,opacity:1,flat:false,contact:onSand,cast:onSand,him:true});
}

// The higher a point is above the sand, the softer its shadow. So each outline is split by height into a part
// near the ground, which stays crisp, and a part further up, which is blurred more, with a slow change between.
function splitByHeight(sheet,shape,low,high,color=[49,46,75]) {
  const scale=low.width/shape.wide, from=(shape.foot-shape.top)*scale, span=72*scale;
  for(const [part,near] of [[low,1],[high,0]]) {
    const pen=part.getContext('2d');
    pen.globalCompositeOperation='copy';
    pen.drawImage(sheet,0,0,part.width,part.height);
    // The fade is in the color of the shadow, so that one pass does both.
    pen.globalCompositeOperation='source-in';
    const fade=pen.createLinearGradient(0,from,0,from-span);
    fade.addColorStop(0,rgb(color,near));fade.addColorStop(.25,rgb(color,mix(1-near,near,.86)));
    fade.addColorStop(1,rgb(color,1-near));
    pen.fillStyle=fade;
    pen.fillRect(0,0,part.width,part.height);
  }
}
const sheetLike=({width,height})=>Object.assign(document.createElement('canvas'),{width,height});
function partsOf(shape) {
  if(shape.high<20) return shape.cuts;
  return shape.parts??=shape.cuts.map(({sheet,lift})=>{
    const low=sheetLike(sheet), high=sheetLike(sheet);
    splitByHeight(sheet,shape,low,high);
    return {sheet:low,high,lift};
  });
}

// Shadows fall on the sand and nowhere else. They are cut to it on their own sheet, because cutting them on the
// screen, a whole width of it in every picture, cost more than everything else about them.
const sandBox=[44,322,848,88];
let sandMask=null;
function keepOnSand(pen,[left,top,w,h]=[0,0,960*sandScale,shadowDeep*sandScale]) {
  if(!sandMask) {
    sandMask=newSheet(960,shadowDeep,sandScale);
    const mask=sandMask.getContext('2d');
    mask.setTransform(sandScale,0,0,sandScale,0,-shadowTop*sandScale);
    mask.beginPath();polygon(mask,sand);mask.fill();
  }
  pen.save();
  pen.setTransform(1,0,0,1,0,0);pen.filter='none';pen.globalAlpha=1;
  pen.beginPath();pen.rect(left,top,w,h);pen.clip();
  pen.globalCompositeOperation='destination-in';
  pen.drawImage(sandMask,0,0);
  pen.restore();
}
// A painting is flat, and a flat thing lit from the side throws a shadow as thin as a line. What it shows has a depth as
// well, about two thirds of its width and never more than its height, so its outline is laid down slightly turned. The
// answer is how far its shadow comes toward the viewer for each unit to the right, and by how much all of it moves up,
// so that it starts under the thing and not in front of it.
function shadowTurn(shape,across,along) {
  const wide=shape.him ? 34 : shape.wide, deep=Math.min(wide*.7,shape.him ? wide : shape.high);
  const most=Math.min(deep/wide/lightRules.ground,10/wide), limit=v=>Math.max(-1,Math.min(1,v));
  // Something behind a lamp is turned the other way, or the turn would take away what thickness there is.
  const turn=-most*limit(across/.3)*limit((along+.05)/.02);
  // His outline ends at the front edge of his toes, and he stands on the middle of his feet. Measured from the edge, a
  // high sun leaves a strip of lit sand between him and his shadow, and he hangs in the air.
  const stance=shape.him ? 3.6 : 0;
  return {turn,middle:shape.him ? 0 : shape.left+shape.wide/2,rise:Math.abs(turn)*wide*.25+stance};
}
const shadowLayers={sky:{},lamp:{}};
let rawLow=null, rawHigh=null, himParts=null, himSoft=null;
// The shadows of one light, as one picture with its softness already in it. Where two of them cross, the sand
// is no darker: it can only lose that light once. Everything but him usually holds still and the sun creeps, so theirs
// are laid down again only when one of them moves or the light has moved a shadow by a fifth of a pixel.
// How thick a thing in the air is on the sand, as a part of its size: its own depth, seen as flat as the sand is seen.
const airDepth=.32;
function layShadows(light,shade,lamps=[]) {
  const layer=shadowLayers[light.far ? 'sky' : 'lamp'];
  layer.things??=newSheet(960,shadowDeep,sandScale);layer.still??=newSheet(960,shadowDeep,sandScale);layer.all??=newSheet(960,shadowDeep,sandScale);
  const blur=[.75+.9*light.soft,1.7+3.6*light.soft], soften=(n,scale=sandScale)=>'blur('+(blur[n]*scale).toFixed(2)+'px)';
  // A flame sways a little, and his shadow with it. Laying down and softening all the others again for every sway would
  // cost more than the rest of the picture, so theirs only grow stronger and weaker with the flame.
  const steady=light.far ? light : {...light,x:light.home};
  const lay=(from,shadow,parts,low,high,scale=sandScale)=>{
    const {shape,x,y,level,opacity,flat}=shadow, {across,along,fade}=shadowSlant(from,x,level);
    // A flat thing throws a shadow as soon as it is off the sand.
    const air=Math.max(0,level-y-shape.foot), depth=opacity*fade*Math.max(0,1-air/230)*(flat ? ease((air-2)/10) : 1);
    if(depth<.01) return;
    const {turn,middle,rise}=shadowTurn(shape,across,along), stands=1-Math.min(1,air/8);
    // Up in the air there is nothing to hide that a painting has no thickness. A coconut under a high sun would leave a stripe.
    const thick=shadow.him ? along : Math.max(along,airDepth*Math.min(shape.wide,shape.high)/shape.high);
    const deep=along+(thick-along)*(1-stands), centre=shape.top+shape.high/2;
    for(const {sheet,high:upper,lift} of parts) {
      // Off the sand it has no feet to stand on, and its shadow is all of one piece.
      const ground=level-lift*stands, up=ground-y;
      for(const [pen,part,strength] of [[low,sheet,1],[high,upper,light.far ? 1 : .6]]) if(part) {
        pen.setTransform(scale,turn*scale,-across*scale,-deep*scale,(x+across*up)*scale,(ground+along*(up-centre)+deep*centre-shadowTop-turn*middle-rise)*scale);
        pen.globalAlpha=depth*strength;
        pen.drawImage(part,shape.left,shape.top,shape.wide,shape.high);
      }
    }
  };
  const still=shadowsNow.filter(shadow=>!shadow.him && shadow.cast && !(shadow.flat && shadow.level-shadow.y-shadow.shape.foot<=2));
  const palm=palmShadowSheet(steady,shadowScale/2);
  const at=light.far ? [Math.round(light.across*450)] : [steady.x,light.y,light.reach,light.power,light.height];
  // A shadow keeps the light of the sky, so it is blue and never gray.
  const tone=shade.map(value=>near(value,2)), color=rgb(tone);
  const dye=pen=>{
    pen.setTransform(1,0,0,1,0,0);pen.filter='none';pen.globalAlpha=1;
    pen.globalCompositeOperation='source-in';pen.fillStyle=color;
    pen.fillRect(0,0,pen.canvas.width,pen.canvas.height);
  };
  const key=[...at,color,light.kind,Math.round(light.soft*20),
    ...still.map(({shape,x,y,level,opacity,flat})=>[shape.id,x,y,level,opacity,flat].join(','))].join(';');
  const clean=sheet=>{
    const pen=sheet.getContext('2d');
    pen.setTransform(1,0,0,1,0,0);
    pen.globalCompositeOperation='source-over';pen.globalAlpha=1;pen.filter='none';
    pen.clearRect(0,0,sheet.width,sheet.height);
    return pen;
  };
  const fresh=key!==layer.key;
  if(fresh) {
    const pen=clean(layer.things);
    if(still.length) {
      const low=clean(rawLow??=newSheet(960,shadowDeep,sandScale)), high=clean(rawHigh??=newSheet(960,shadowDeep,sandScale));
      for(const shadow of still) lay(steady,shadow,partsOf(shadow.shape),low,high);
      pen.filter=soften(0);
      pen.drawImage(rawLow,0,0);
      pen.globalCompositeOperation='lighter';
      pen.filter=soften(1);
      pen.drawImage(rawHigh,0,0);
    }
    dye(pen);
    layer.key=key;
  }
  // The palm moves with the wind in nearly every picture. Its shadow is soft already and is only pushed along the sand, so
  // nothing has to be softened again for it.
  const fills=light.far && palm ? lamps.filter(lamp=>lamp.strength>.02 && !lamp.spot) : [];
  const palmKey=[palm?.key,palm?.fade.toFixed(3),palm?.shear,...fills.map(({x,ground,reach,strength})=>[x.toFixed(),ground,Math.round(reach/12),Math.round(strength*20)].join())].join('|');
  if(fresh || palmKey!==layer.palm || layer.loose) {
    // While it moves the shadows are laid straight into the last sheet, and kept apart for him only once they rest.
    const moving=!fresh && palmKey!==layer.palm, pen=clean(moving ? layer.all : layer.still);
    if(palm) {
      pen.setTransform(sandScale,0,palm.shear*sandScale,sandScale,-palm.shear*(palmFootAt[1]-shadowTop)*sandScale,0);
      pen.globalAlpha=palm.fade;pen.drawImage(palm.sheet,0,0,960,shadowDeep);
      dye(pen);
      // What the moon does not reach a fire lights all the same, so near one the tree leaves hardly any shadow.
      pen.globalCompositeOperation='destination-out';
      for(const {x,ground:foot,reach,strength} of fills) {
        const far=Math.round(reach/12)*12, bright=Math.round(strength*20)/20;
        pen.setTransform(sandScale,0,0,sandScale/lightRules.ground,x*sandScale,(foot-shadowTop)*sandScale);
        const round=pen.createRadialGradient(0,0,0,0,0,far);
        for(let i=0;i<=12;i++) {const lit=bright*lampFalloff(far*i/12,far);round.addColorStop(i/12,'rgba(0,0,0,'+(lit/(lit+lightRules.moonFills)).toFixed(3)+')');}
        pen.fillStyle=round;pen.fillRect(-far,-far,far*2,far*2);
      }
      pen.setTransform(1,0,0,1,0,0);pen.globalAlpha=1;pen.globalCompositeOperation='source-over';
    }
    pen.drawImage(layer.things,0,0);
    keepOnSand(pen);
    layer.palm=palmKey;layer.box=null;
    layer.loose=moving;
    if(!moving) clean(layer.all).drawImage(layer.still,0,0);
  }
  // Only the patch that his shadow was on in the last picture is put back.
  const pen=layer.all.getContext('2d');
  pen.setTransform(1,0,0,1,0,0);pen.filter='none';pen.globalAlpha=1;pen.globalCompositeOperation='source-over';
  if(layer.box) {pen.clearRect(...layer.box);pen.drawImage(layer.still,...layer.box,...layer.box);layer.box=null;}
  for(const him of shadowsNow) if(him.him && him.cast) {
    layer.box=shadowBox(light,him,blur[1]*3+2);
    if(!layer.box) continue;
    const {wide,high}=him.shape;
    himParts??={low:newSheet(wide,high,sandScale),high:newSheet(wide,high,sandScale)};
    splitByHeight(him.shape.cuts[0].sheet,him.shape,himParts.low,himParts.high,tone);
    pen.save();
    pen.beginPath();pen.rect(...layer.box);pen.clip();
    pen.filter=soften(0);
    lay(light,him,[{sheet:himParts.low,lift:0}],pen,pen);
    pen.restore();
    const soft=clean(himSoft??=newSheet(960,shadowDeep,softScale)), k=softScale/sandScale, [left,top,w,h]=layer.box;
    soft.filter=soften(1,softScale);
    lay(light,him,[{high:himParts.high,lift:0}],soft,soft,softScale);
    pen.setTransform(1,0,0,1,0,0);
    pen.filter='none';pen.globalAlpha=1;
    pen.globalCompositeOperation='lighter';
    pen.drawImage(himSoft,left*k,top*k,w*k,h*k,left,top,w,h);
    keepOnSand(pen,layer.box);
  }
  return layer.all;
}
// The part of the sheet that a shadow can reach, in its pixels, on even ones so that the half size sheet lines up.
function shadowBox(light,{shape,x,y,level},spare) {
  const {across,along}=shadowSlant(light,x,level), up=level-y, {turn,middle,rise}=shadowTurn(shape,across,along);
  const xs=[],ys=[];
  for(const px of [shape.left,shape.left+shape.wide]) for(const py of [shape.top,shape.top+shape.high]) {
    xs.push(x+across*(up-py)+px);ys.push(level+along*(up-py)-shadowTop+turn*(px-middle)-rise);
  }
  const even=(n,most,round)=>Math.max(0,Math.min(most,round(n*sandScale/2)*2));
  const left=even(Math.min(...xs)-spare,960*sandScale,Math.floor), top=even(Math.min(...ys)-spare,shadowDeep*sandScale,Math.floor);
  const w=even(Math.max(...xs)+spare,960*sandScale,Math.ceil)-left, h=even(Math.max(...ys)+spare,shadowDeep*sandScale,Math.ceil)-top;
  return w>0 && h>0 ? [left,top,w,h] : null;
}

// "light" is lightNow's answer: one far light, the sun or the moon, and at most one lamp that decides instead. "lamps" are all
// the lights on the island (nightLights in nightfall.js).
function drawShadows(ctx,light,weather,lamps) {
  shadowLight.target=ctx;
  shadowsNow=shadowsNext;
  shadowsNext=[];
  // Without shadows (in the settings) only the little dark under each thing is left, or everything would seem to float.
  const shown=typeof shadowsShown==='undefined' || shadowsShown;
  if(shown && typeof document!=='undefined' && document.createElement) for(const source of [light.key,light.lamp]) if(source?.strength>.004) {
    const sheet=layShadows(source,light.shade,lamps), [left,top,w,h]=sandBox;
    ctx.save();
    ctx.globalAlpha=source.strength;
    ctx.globalCompositeOperation='multiply';
    ctx.drawImage(sheet,left*sandScale,(top-shadowTop)*sandScale,w*sandScale,h*sandScale,left,top,w,h);
    ctx.restore();
  }
  // Where it really touches the sand there is always a little dark, even without any sun.
  for(const {p,shape,x,y,level,opacity,flat,contact} of shadowsNow) {
    if(!contact) continue;
    const air=level-y-shape.foot;
    if(air>9) continue;
    ctx.save();
    if(flat) {
      ctx.globalAlpha*=.3*opacity*(1-Math.max(0,air)/9);
      // As flat as the thing itself lies there.
      const low=1-liesFlat(p,air);
      ctx.drawImage(shape.whole ?? shape.cuts[0].sheet,x+shape.left+Math.max(-1,Math.min(1,light.key?.across ?? 0)),y+shape.foot+(shape.top-shape.foot)*low+1.5,shape.wide,shape.high*low);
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
// "kind" is 'side' for a flame nearby, which lights the whole side that faces it; 'rim' for the sun or the moon,
// which stand behind the island and only catch the edges that face them; and {x,y,reach,deep} for something so
// large that the light fades along it.
const litTurn=Math.PI/8;
function litEdgeOf(shape,kind,angle,color,keep) {
  const near=typeof kind==='object';
  const key=[shape.id,near ? [Math.round(kind.x),Math.round(kind.y),Math.round(kind.reach/4),Math.round(kind.deep)] : kind,angle,color].join('|');
  let found=keep && litEdges.get(key);
  if(found) return found;
  found=keep ? document.createElement('canvas') : (litSheet??=document.createElement('canvas'));
  const w=Math.ceil(shape.wide*shadowScale), h=Math.ceil(shape.high*shadowScale);
  if(found.width!==w || found.height!==h) {found.width=w;found.height=h;}
  const pen=found.getContext('2d');
  pen.globalCompositeOperation='source-over';
  pen.globalAlpha=1;
  pen.clearRect(0,0,w,h);
  for(const {sheet} of shape.cuts) pen.drawImage(sheet,0,0,w,h);
  const cx=w/2, cy=h/2, ux=Math.cos(angle*litTurn), uy=Math.sin(angle*litTurn);
  let side=rgb(color);
  if(near) {
    const x=(kind.x-shape.left)*shadowScale, y=(kind.y-shape.top)*shadowScale, far=kind.reach*shadowScale;
    side=pen.createRadialGradient(x,y,0,x,y,far);
    for(let i=0;i<=12;i++) side.addColorStop(i/12,rgb(color,lampFalloff(Math.hypot(kind.reach*i/12,kind.deep),kind.reach)));
  } else if(kind==='rim') {
    // What is left of the shape once it has been moved away from the light is the edge that faces it.
    let whole=shape.cuts[0].sheet;
    if(shape.cuts.length>1) {
      whole=sheetLike(found);
      whole.getContext('2d').drawImage(found,0,0);
    }
    pen.globalCompositeOperation='destination-out';
    for(const [away,cut] of [[.9,.45],[1.9,.6],[3.4,1]]) {
      pen.globalAlpha=cut;
      pen.drawImage(whole,-ux*away*shadowScale,-uy*away*shadowScale,w,h);
    }
    pen.globalAlpha=1;
  } else {
    const half=Math.max(8,Math.abs(ux)*w/2+Math.abs(uy)*h/2);
    side=pen.createLinearGradient(cx+ux*half,cy+uy*half,cx-ux*half*.6,cy-uy*half*.6);
    side.addColorStop(0,rgb(color));side.addColorStop(.45,rgb(color,.46));side.addColorStop(1,rgb(color,0));
  }
  // The outline only says where the thing is; the fade in the light's own color takes its place.
  pen.globalCompositeOperation='source-in';
  pen.fillStyle=side;
  pen.fillRect(0,0,w,h);
  pen.globalCompositeOperation='source-over';
  if(keep) {
    litEdges.set(key,found);
    if(litEdges.size>260) litEdges.delete(litEdges.keys().next().value);
  }
  return found;
}
// The sheets are made for sixteen directions. Two neighbors share the light by how close each is, so an edge
// turns smoothly as the light or its owner moves. His is made for every picture, so it is made for the very angle.
function eachEdge(angle,fresh,use) {
  if(fresh) {use(angle/litTurn,1);return;}
  const turn=((angle/litTurn)%16+16)%16, first=Math.floor(turn), share=turn-first;
  use(first,1-share);use((first+1)%16,share);
}

// Paints everything that stands near a lamp into the picture of its light (paintLamps in lighting.js).
// What is behind the lamp turns its lit side to the viewer; what is in front of it is seen from its dark side.
function litShapes(pen,lamps) {
  if(typeof document==='undefined' || !document.createElement) return;
  for(const thing of shadowsNext) {
    const {shape,x,y,level,opacity}=thing;
    if(thing.flat || thing.edges===false || !shape.cuts?.length) continue;
    const midX=x+shape.left+shape.wide/2, midY=y+shape.top+shape.high/2, large=shape.wide>115 && !thing.him;
    for(const lamp of lamps) {
      if(lamp.spot) continue;
      const deep=(lamp.ground-level)*lightRules.ground, away=Math.hypot(lamp.x-midX,deep);
      if(away>lamp.reach+(large ? shape.wide/2 : 0)) continue;
      const tint=lamp.tint.split(',').map(Number), front=.42+.58*ease((deep+30)/90);
      const put=(edge,strength)=>{
        if(strength<.006) return;
        pen.globalAlpha=Math.min(1,strength);
        pen.drawImage(edge,x+shape.left,y+shape.top,shape.wide,shape.high);
      };
      if(thing.live) {
        // Its leaves are far from any fire and hardly lit, so there it is enough to lean the light over with the tree.
        const lean=palmPose.lean/palmCrown.up;
        pen.save();
        pen.transform(1,0,-lean,1,lean*y,0);
        put(litEdgeOf(shape,{x:lamp.x-x,y:lamp.y-y,reach:lamp.reach,deep:Math.abs(deep)},0,tint,true),lamp.strength*opacity*front);
        pen.restore();
        continue;
      }
      if(large) {put(litEdgeOf(shape,{x:lamp.x-x,y:lamp.y-y,reach:lamp.reach,deep:Math.abs(deep)},0,tint,true),lamp.strength*opacity*front);continue;}
      const strength=lamp.strength*opacity*lampFalloff(away,lamp.reach);
      if(strength<.01) continue;
      put(litEdgeOf(shape,'whole',0,tint,!thing.him),strength*front*.8);
      eachEdge(Math.atan2((lamp.y-midY)*1.2,lamp.x-midX),thing.him,(angle,share)=>put(litEdgeOf(shape,'side',angle,tint,!thing.him),strength*share));
    }
  }
  pen.globalAlpha=1;
}

// He and all he has on and in his hands, as one shape, for what cuts him out of something behind him.
function paintOutline(pen) {
  const him=shadowsNext.find(thing=>thing.him);
  if(!him) return;
  const {shape}=him;
  pen.drawImage(shape.cuts[0].sheet,him.x+shape.left,him.y+shape.top,shape.wide,shape.high);
}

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
  paintOutline(pen);
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.globalCompositeOperation=mode;
  ctx.globalAlpha=1;
  ctx.drawImage(hereSheet,0,0);
  ctx.restore();
}

// The rims of everything that holds still are one picture for as long as nothing moves and the light has not turned by
// two degrees. "back" has what he can stand in front of, "cut" is the same with his outline taken out.
const rimLayers={key:'',back:null,front:null,cut:null,box:null};
function drawRims(ctx,things,light,him) {
  const step=Math.PI/90, turn=Math.round(Math.atan2(light.toward[1],light.toward[0])/step)*step;
  const color=light.color.map(value=>Math.min(255,near(value,4))), all=rimLayers;
  const still=things.filter(thing=>!thing.him), behind=still.map(thing=>Boolean(him) && thing.level<him.level-4);
  const key=[turn.toFixed(3),color,...still.map(({shape,x,y,opacity},i)=>[shape.id,x,y,opacity,behind[i]].join(','))].join(';');
  if(key!==all.key) {
    for(const name of ['back','front','cut']) all[name]??=newSheet(960,540);
    for(const [name,wanted] of [['back',true],['front',false]]) {
      const pen=all[name].getContext('2d');
      pen.setTransform(1,0,0,1,0,0);pen.globalAlpha=1;pen.clearRect(0,0,all[name].width,all[name].height);
      pen.setTransform(shadowScale,0,0,shadowScale,0,0);
      all[name].used=false;
      still.forEach(({shape,x,y,opacity},i)=>{
        if(behind[i]!==wanted) return;
        pen.globalAlpha=Math.min(1,opacity);
        pen.drawImage(litEdgeOf(shape,'rim',turn/litTurn,color,true),x+shape.left,y+shape.top,shape.wide,shape.high);
        all[name].used=true;
      });
    }
    const pen=all.cut.getContext('2d');
    pen.globalCompositeOperation='copy';pen.drawImage(all.back,0,0);
    all.key=key;all.box=null;
  }
  ctx.globalAlpha=Math.min(1,light.rim);
  if(all.front.used) ctx.drawImage(all.front,0,0,960,540);
  if(all.back.used) {
    const pen=all.cut.getContext('2d');
    if(all.box) {
      pen.globalCompositeOperation='source-over';
      pen.clearRect(...all.box);pen.drawImage(all.back,...all.box,...all.box);
    }
    const {shape}=him, left=(him.x+shape.left)*shadowScale, top=(him.y+shape.top)*shadowScale;
    all.box=[Math.max(0,Math.floor(left)-1),Math.max(0,Math.floor(top)-1)];
    all.box.push(Math.min(all.cut.width,Math.ceil(left+shape.wide*shadowScale)+1)-all.box[0],Math.min(all.cut.height,Math.ceil(top+shape.high*shadowScale)+1)-all.box[1]);
    if(all.box[2]<1 || all.box[3]<1) all.box=null;
    pen.globalCompositeOperation='destination-out';
    pen.drawImage(shape.cuts[0].sheet,left,top);
    ctx.drawImage(all.cut,0,0,960,540);
  }
  if(him) ctx.drawImage(litEdgeOf(him.shape,'rim',turn/litTurn,color,false),him.x+him.shape.left,him.y+him.shape.top,him.shape.wide,him.shape.high);
}

// The palm moves in the wind, so its rim is worked out where it is drawn (palm.js). He stands in front of it.
function drawLiveRim(ctx,{live,opacity},light,him) {
  ctx.globalAlpha=Math.min(1,light.rim*opacity);
  const [left,top,wide,high]=palmFrame;
  if(!him || him.x+him.shape.left>left+wide || him.y+him.shape.top>top+high) {live.rim(ctx);return;}
  liveSheet??=newSheet(wide,high);
  const pen=liveSheet.getContext('2d');
  pen.setTransform(1,0,0,1,0,0);pen.globalCompositeOperation='source-over';
  pen.clearRect(0,0,liveSheet.width,liveSheet.height);
  pen.setTransform(shadowScale,0,0,shadowScale,-left*shadowScale,-top*shadowScale);
  live.rim(pen);
  pen.globalCompositeOperation='destination-out';
  pen.drawImage(him.shape.cuts[0].sheet,him.x+him.shape.left,him.y+him.shape.top,him.shape.wide,him.shape.high);
  ctx.drawImage(liveSheet,left,top,wide,high);
}

// "lights" are {x,y,reach,color:[r,g,b],strength}; "key" is the sun or the moon as lightNow gives it.
function drawLitEdges(ctx,lights,key,hideHim=false) {
  if(typeof document==='undefined' || !document.createElement) return;
  const things=shadowsNext.filter(thing=>!thing.flat && thing.edges!==false && thing.shape.cuts?.length && !(hideHim && thing.him));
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
  if(key?.rim>.01) {
    drawRims(ctx,things.filter(thing=>!thing.live),key,him);
    for(const thing of things) if(thing.live) drawLiveRim(ctx,thing,key,him);
  }
  if(lights.length) for(const thing of things) {
    const {shape,x,y,opacity}=thing, midX=x+shape.left+shape.wide/2, midY=y+shape.top+shape.high/2;
    const hidden=behindHim(thing);
    const lay=(kind,turn,color,strength)=>eachEdge(turn,thing.him,(angle,share)=>{
      if(strength*opacity*share<.008) return;
      let edge=litEdgeOf(shape,kind,angle,color,!thing.him);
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
      ctx.globalAlpha=Math.min(1,strength*opacity*share);
      ctx.drawImage(edge,x+shape.left,y+shape.top,shape.wide,shape.high);
    });
    for(const light of lights) {
      const deep=(light.ground-thing.level)*lightRules.ground, away=Math.hypot(light.x-midX,deep);
      if(away<6 || shape.wide>115) continue;
      lay('side',Math.atan2((light.y-midY)*1.2,light.x-midX),light.color,.34*light.strength*lampFalloff(away,light.reach));
    }
  }
  ctx.restore();
}
