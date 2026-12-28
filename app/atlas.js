'use strict';

const paintedObjects = new Map();

async function loadObjectAtlas(source, definitions, columns=3, rows=3) {
  const image=new Image();
  image.src=source;
  await image.decode();
  const sheet=document.createElement('canvas');
  sheet.width=image.width;
  sheet.height=image.height;
  const context=sheet.getContext('2d',{willReadFrequently:true});
  context.drawImage(image,0,0);
  const pixels=context.getImageData(0,0,image.width,image.height).data;
  for(const [index,definition] of definitions.entries()) {
    if(!definition) continue;
    const [name,displayWidth,anchorY,anchorX=.5,mirrored=false]=definition;
    const column=index%columns, row=Math.floor(index/columns);
    const x0=Math.round(column*image.width/columns), x1=Math.round((column+1)*image.width/columns);
    const y0=Math.round(row*image.height/rows), y1=Math.round((row+1)*image.height/rows);
    let left=x1,right=x0,top=y1,bottom=y0;
    for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) {
      if(pixels[(y*image.width+x)*4+3]<112) continue;
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    if(left>=right || top>=bottom) throw Error('Empty painted sprite: '+name);
    const width=right-left+1,height=bottom-top+1;
    const displayHeight=height*displayWidth/width;
    paintedObjects.set(name,{image,left,top,width,height,displayWidth,displayHeight,anchorY,anchorX,mirrored});
  }
}

// Takes away what a neighbor on the sheet has painted into this part, from x to the right and from y down. What is left is as
// wide as it should be by itself.
function clearNeighbor(name, x, y) {
  const art=paintedObjects.get(name), {height}=art, out=document.createElement('canvas');
  out.width=art.width;out.height=height;
  const pen=out.getContext('2d',{willReadFrequently:true});
  pen.beginPath();pen.rect(0,0,x-art.left,y-art.top);pen.clip();
  pen.drawImage(art.image,art.left,art.top,art.width,height,0,0,art.width,height);
  const pixels=pen.getImageData(0,0,art.width,height).data;
  let width=0;
  for(let at=3;at<pixels.length;at+=4) if(pixels[at]>=112) width=Math.max(width,(at>>2)%art.width+1);
  paintedObjects.set(name,{...art,image:out,left:0,top:0,width,displayHeight:height*art.displayWidth/width});
}

// Food keeps its size while it is eaten and loses bites. `share` is how much is gone, from 0 to 1, and `right` eats it from
// the right. The pie leaves its tin and the fish its skewer. In a pastime set held.eaten, in a short scene eaten:[[t,share]].
const foods={
  pie:{inside:'#a5521f',tin:true}, cake:{inside:'#e9bf6a'}, 'grilled-fish':{inside:'#e6c9a0',from:.25,skewer:true},
};
function bitten(name, share=0, right=false) {
  const food=foods[name], step=Math.round(Math.min(1,share)*8);
  if(!step || !food || typeof paintedObjects==='undefined' || !paintedObjects.has(name)) return name;
  const eaten=`${name}-bitten-${step}${right ? 'r' : ''}`;
  if(paintedObjects.has(eaten)) return eaten;
  const art=paintedObjects.get(name), {width:w,height:h}=art, out=document.createElement('canvas');
  out.width=w;out.height=h;
  const pen=out.getContext('2d'), rest=document.createElement('canvas');
  rest.width=w;rest.height=h;
  const cut=rest.getContext('2d'), draw=ctx=>ctx.drawImage(art.image,art.left,art.top,w,h,0,0,w,h);
  draw(cut);
  // The tin is what lies under the edge of the crust.
  const crust=ctx=>{ctx.beginPath();ctx.ellipse(w/2,h*.47,w*.52,h*.29,0,0,Math.PI*2);ctx.rect(0,0,w,h*.47);};
  if(food.tin) {
    pen.beginPath();pen.ellipse(w/2,h*.52,w*.465,h*.2,0,0,Math.PI*2);
    const shade=pen.createLinearGradient(0,h*.32,0,h*.72);shade.addColorStop(0,'#3d3630');shade.addColorStop(1,'#7d746a');
    pen.fillStyle=shade;pen.fill();pen.lineWidth=h*.03;pen.strokeStyle='#9d958a';pen.stroke();
    pen.save();pen.beginPath();pen.rect(0,0,w,h);pen.ellipse(w/2,h*.47,w*.5,h*.27,0,0,Math.PI*2);pen.clip('evenodd');
    pen.beginPath();pen.rect(0,h*.47,w,h);pen.clip();draw(pen);pen.restore();
    cut.globalCompositeOperation='destination-in';crust(cut);cut.fill();
  }
  if(food.skewer) {pen.beginPath();pen.moveTo(w*.25,h*.5);pen.lineTo(w*.985,h*.5);pen.lineWidth=h*.055;pen.lineCap='round';pen.strokeStyle='#8a5a33';pen.stroke();}
  if(step<8) {
    // A row of bites from top to bottom, no two alike, with what is inside showing along them.
    const from=(food.from ?? 0)*w, reach=(w-from)*step*.11, r=h*.2, at=[];
    for(let i=0;i<5;i++) at.push([reach-r*.55+Math.sin(i*2.4+step)*r*.45,h*(i+.35)/4.4,r*(1+.18*Math.sin(i*4.1+step*1.7))]);
    const bites=()=>{cut.beginPath();cut.rect(-1,-1,Math.max(0,reach-r*.6)+1,h+2);for(const [x,y,size] of at) {cut.moveTo(x+size,y);cut.arc(x,y,size,0,Math.PI*2);}};
    cut.save();
    if(right) {cut.translate(w,0);cut.scale(-1,1);}
    cut.globalCompositeOperation='source-atop';bites();cut.lineJoin='round';
    cut.lineWidth=h*.15;cut.strokeStyle='#4a241255';cut.stroke();cut.lineWidth=h*.11;cut.strokeStyle=food.inside;cut.stroke();
    cut.globalCompositeOperation='destination-out';bites();cut.fill();
    cut.restore();
    pen.drawImage(rest,0,0);
  }
  paintedObjects.set(eaten,{...art,image:out,left:0,top:0});
  return eaten;
}

// The pumpkin is painted with its face cut in. Until he has cut a part of it, the skin above and below closes over the place.
// The ribs run from top to bottom, so they go on across it. "step" is how much of the face there is: both eyes, one after the
// other, the nose and the mouth.
const pumpkinFace=[
  [-6.1,-12.3,-8.7,-7.5,-6.5,-6.7,-3.2,-7.1,-3.4,-7.9,-5.5,-11.4],
  [4.9,-12,0,-7.3,.4,-6.6,3.2,-5.9,6.1,-6.5,6.2,-9.5,5.6,-11.5],
  [-1.9,-8.3,-4.1,-5,-3.8,-4.5,-1.3,-4,0,-4.5,-1.2,-7.4],
  [-9.5,-7.4,-9.4,-4.4,-8,-1.6,-6.7,-.6,-5.4,.6,-2.6,1.2,1,1.2,2.6,.7,4.7,-.5,6.7,-3,7.6,-7.2,6.9,-7.1,5.5,-5.2,2,-3.8,0,-3.3,-3.3,-3.3,-5.5,-4.2,-7.5,-5.4],
];
function carvedPumpkin(step) {
  const name='pumpkin-cut-'+step, art=paintedObjects.get('pumpkin');
  if(step>=pumpkinFace.length || !art) return 'pumpkin';
  if(paintedObjects.has(name)) return name;
  const {left,top,width:w,height:h}=art, out=document.createElement('canvas'), holes=document.createElement('canvas');
  out.width=holes.width=w;out.height=holes.height=h;
  const pen=out.getContext('2d'), cut=holes.getContext('2d');
  pen.drawImage(art.image,left,top,w,h,0,0,w,h);
  const by=w/art.displayWidth, x0=w*art.anchorX, y0=h*art.anchorY;
  for(const flat of pumpkinFace.slice(step)) {
    cut.beginPath();
    for(let i=0;i<flat.length;i+=2) cut.lineTo(x0+flat[i]*by,y0+flat[i+1]*by);
    cut.fill();
  }
  const pixels=pen.getImageData(0,0,w,h), {data}=pixels, mask=cut.getImageData(0,0,w,h).data;
  for(let x=0;x<w;x++) for(let y=0;y<h;y++) {
    if(!mask[(y*w+x)*4+3]) continue;
    let to=y;
    while(to<h-1 && mask[(to*w+x)*4+3]) to++;
    for(let at=y;at<to;at++) {
      const part=(at-y+1)/(to-y+1);
      // The brushwork of the skin next to it, so that it does not look like a smooth plaster.
      const up=Math.max(0,y-1-(at-y)%9), down=Math.min(h-1,to+(to-at)%9);
      for(let c=0;c<3;c++) data[(at*w+x)*4+c]=data[(up*w+x)*4+c]*(1-part)+data[(down*w+x)*4+c]*part;
      data[(at*w+x)*4+3]=255;
    }
    y=to;
  }
  pen.putImageData(pixels,0,0);
  paintedObjects.set(name,{...art,image:out,left:0,top:0});
  return name;
}

// The campfire is painted in one piece. Its logs lie still and keep their size, and only the flames on them grow, die down,
// flicker and lean with the wind. 'flames' is the fire without logs, for a ring or a grill that has its own.
let firePieces=null;
function fireParts() {
  if(firePieces) return firePieces;
  const {image,left,top,width:w,height:h}=paintedObjects.get('fire');
  const sheet=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const whole=sheet().getContext('2d',{willReadFrequently:true});
  whole.drawImage(image,left,top,w,h,0,0,w,h);
  const {data}=whole.getImageData(0,0,w,h), parts={logs:sheet(),flames:sheet()}, logs=parts.logs.getContext('2d'), flames=parts.flames.getContext('2d');
  const wood=logs.createImageData(w,h), hot=flames.createImageData(w,h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const i=(y*w+x)*4, u=x/w, v=y/h, [r,g,b]=[data[i],data[i+1],data[i+2]];
    const burns=v<.55 || r>200 && r-b>85 && (u>.22 && u<.76 && v<.65 || u>.43 && u<.58 && v<.71) || r>225 && g>200 && v<.66;
    (burns ? hot : wood).data.set(data.subarray(i,i+4),i);
  }
  flames.putImageData(hot,0,0);
  const cold=sheet();cold.getContext('2d').putImageData(wood,0,0);
  // Where the flames stood in front of them the logs are charred.
  logs.beginPath();
  for(const [u,v] of [[.17,.63],[.3,.585],[.4,.56],[.49,.545],[.6,.565],[.7,.59],[.79,.63],[.62,.72],[.5,.75],[.4,.72]]) logs.lineTo(u*w,v*h);
  logs.closePath();logs.fillStyle='#3b2318';logs.fill();logs.lineWidth=h*.012;logs.lineJoin='round';logs.strokeStyle='#25140e';logs.stroke();
  logs.drawImage(cold,0,0);
  return firePieces=parts;
}
function drawFire(ctx,phase,burn,lean,withLogs) {
  if(typeof paintedObjects==='undefined' || !paintedObjects.has('fire')) return false;
  const {displayWidth:w,displayHeight:h,anchorY}=paintedObjects.get('fire'), {logs,flames}=fireParts(), foot=h*(.64-anchorY);
  if(withLogs) ctx.drawImage(logs,-w/2,-h*anchorY,w,h);
  if(burn<.03) return true;
  // The foot of the flames stays on the wood.
  const tall=burn*(1+.045*Math.sin(phase*.46)+.03*Math.sin(phase*.83)), wide=.45+.55*Math.min(1.15,burn);
  ctx.save();
  ctx.translate(0,foot);
  ctx.transform(wide,0,-Math.tan(lean+.03*Math.sin(phase*.31))*tall,tall,0,0);
  ctx.drawImage(flames,-w/2,-h*.64,w,h);
  ctx.restore();
  return true;
}
function renderPaintedObject(ctx, name, phase) {
  const p=paintedObjects.get(name);
  if(!p) return false;
  const {image,left,top,width,height,displayWidth:w,displayHeight:h,anchorY,anchorX,mirrored}=p;
  const y=-h*anchorY;
  if(name==='raincloud') {
    ctx.save();
    ctx.strokeStyle='#bfe2ec'; ctx.lineWidth=.95;
    const opacity=ctx.globalAlpha;
    for(let i=0;i<9;i++) {
      const fall=(phase*.16+i*.37)%1, x=-19+i*4.7;
      ctx.globalAlpha=opacity*.68*(1-fall*.5);
      ctx.beginPath();ctx.moveTo(x,7+fall*88);ctx.lineTo(x-1.5,14+fall*88);ctx.stroke();
    }
    ctx.restore();
  }
  if(name==='crab' && phase) {
    const fraction=.71;
    ctx.drawImage(image,left,top,width,height*fraction,-w/2,y,w,h*fraction);
    for(let leg=0;leg<6;leg++) {
      const step=Math.sin(phase+leg*2.1);
      const leftEdge=leg*width/6;
      ctx.drawImage(image,left+leftEdge,top+height*fraction,width/6,height*(1-fraction),
        -w/2+leg*w/6+step*.85,y+h*fraction-Math.max(0,step)*1.65,w/6+.2,h*(1-fraction));
    }
  } else {
    if(name==='tentacle') ctx.transform(1,0,Math.sin(phase*.43)*.085,1,0,0);
    if(mirrored) ctx.scale(-1,1);
    // Painted square on. Leaning its far edge away lays it flat on the sand.
    if(name==='palm-mat') ctx.transform(1,0,-.85,1.3,0,0);
    ctx.drawImage(image,left,top,width,height,mirrored ? w*(anchorX-1) : -w*anchorX,y,w,h);
    // Painted without blades, because they have to spin.
    if(name==='plane') propeller(ctx,w*(1-anchorX),0,phase);
  }
  return true;
}

const worldArtwork = () => Promise.all([
  loadObjectAtlas('assets/night-things.png',[
    ['fire-ring',42,1],['fuel-can',16,1],['flashlight',25,1],
    ['batteries',11,1],['disco-ball',25,1],['light-jar',17,1],
    ['fire-drill',24,1],['matchbox',13,1],['kindling',26,1],
  ]),
  loadObjectAtlas('assets/visitors.png',[
    creatureArt('crab'),creatureArt('bird'),['ship',90,.88],
    creatureArt('fin'),creatureArt('whale'),['ufo',49,.62],
    creatureArt('turtle'),creatureArt('jelly'),['fish',31,.55],
  ]).then(()=>{
    // The tip of the gull's wing lies in the crab's part, and the top of the jellyfish in the whale's.
    clearNeighbor('crab',492,1024);
    clearNeighbor('whale',1536,640);
  }),
  loadObjectAtlas('assets/props.png',[
    ['boot',25,.72],['bottle',13,.62],['coconut',15,.53],
    ['book',28,.51],['hammer',25,.85,.20],['lamp',18,.68],
    ['chess',34,.52],['castle',44,.9],['kite',30,.35],
  ]),
  loadObjectAtlas('assets/tools.png',[
    ['paper',20,.53],['cloth',28,.48],['sail',42,.47],['plank',35,.57],
    ['spool',12,.55],['pan',26,.60,1,true],['fire',28,.89],['bucket',20,.47],
    ['flag',25,.77,.22],['radio',25,.62],['scope',24,.5,.2,true],['pumpkin',25,.87],
  ],4),
  loadObjectAtlas('assets/pilot-painted-props.png',[
    creatureArt('gull-rest'),['radio-body',25,.62],['radio-aerial',2.1,.985],
  ],1),
  loadObjectAtlas('assets/catalog-shoreline.png',[
    ['shell',23,.58],null,['straw-hat',29,.76,.5,true],
    null,null,['pebble',20,.61],
    ['sign',27,.82],['boat',27,.58],['cup',14,.55],
  ]),
  loadObjectAtlas('assets/catalog-visitors.png',[
    ['wizard',59,.98],['wizard-hat',23,.85],['tentacle',52,.965,.44],
    ['periscope',24,.91],['jet-engine',59,.80],['satellite',60,.63],
    ['piano',76,.98],['stool',30,.97],['raincloud',58,.52],
  ]),
  loadObjectAtlas('assets/catalog-holiday.png',[
    ['santa-hat',25,.87,.5,true],null,['nightcap',27,.85,.5,true],
    ['crown',25,.79],['antennae',25,.88],['gift',22,.69],
    ['pie',25,.61],['cake',21,.62],['shamrock',15,.79],
  ]),
  loadObjectAtlas('assets/catalog-keepsakes.png',[
    ['coin',10,.55],['egg',10,.55],['egg-red',10,.57],
    ['egg-blue',10,.57],['egg-gold',11,.57],['bobber',6.6,.51],
    ['card-heart',20,.55],null,null,
  ]),
  loadObjectAtlas('assets/catalog-poles.png',[
    ['rod',45,.79,.18],['flagpole',2.85,.95],['baton',19,.55],
  ],1),
  loadObjectAtlas('assets/keepsakes-large.png',[
    ['vanity',47,.993],['treasure',52.5,.948,.462],['trunk',45,.985],
    ['trunk-open',51.6,.989,.487],['crate',41,.982],['crate-open',64.4,.983,.318],
    ['tablet',20,.4,.55],['tablet-on',20,.4,.55],['tablet-nosim',20,.4,.55],
  ]),
  loadObjectAtlas('assets/keepsakes-wide.png',[
    ['plane',117.3,.603,.567],['parachute',93,.531],
    ['grill',62.1,.93],['grilled-fish',39,.5],
    ['palm-mat',126,.5],['mat-roll',49.5,.5,.495],
  ],2),
  loadObjectAtlas('assets/keepsakes-small.png',[
    ['pancake',20.8,.407],['green-hat',24.8,.838],
    ['star',21.5,.5],['ghost-hat',34,.95],
  ],2),
]).then(()=>typeof addedArtwork==='function' ? addedArtwork() : undefined)
  .then(()=>{if(typeof prepareThoughtArtwork==='function') prepareThoughtArtwork();});
