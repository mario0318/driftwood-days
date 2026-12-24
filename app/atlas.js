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
    ['crab',29,.88],['bird',34,.5],['ship',90,.88],
    ['fin',37,.91],['whale',97,.72],['ufo',49,.62],
    ['turtle',35,.8],['jelly',31,.37],['fish',31,.55],
  ]),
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
    ['gull-rest',25,.97],['radio-body',25,.62],['radio-aerial',2.1,.985],
  ],1),
  loadObjectAtlas('assets/catalog-shoreline.png',[
    ['shell',23,.58],null,['straw-hat',29,.76],
    null,null,['pebble',20,.61],
    ['sign',27,.82],['boat',27,.58],['cup',14,.55],
  ]),
  loadObjectAtlas('assets/catalog-visitors.png',[
    ['wizard',59,.98],['wizard-hat',23,.85],['tentacle',52,.965,.44],
    ['periscope',24,.91],['jet-engine',59,.80],['satellite',60,.63],
    ['piano',76,.98],['stool',30,.97],['raincloud',58,.52],
  ]),
  loadObjectAtlas('assets/catalog-holiday.png',[
    ['santa-hat',25,.87],null,['nightcap',27,.85],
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
