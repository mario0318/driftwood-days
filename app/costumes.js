'use strict';

// Costumes. Every few days, and never more often than that, he pulls the mirror out from
// behind the palm, tries one thing on, has a proper time in it, and puts it all away again.
// The suits are recolored from his painted frames in wardrobe.js. What is here goes on top
// of that (hoods, a helmet) or behind it (tails, a cape), and each costume has its own story.

Object.assign(outfits,{
  capybara: {shirt:[156,108,66],trousers:[148,101,61],sash:[138,93,56],bib:[206,166,118]},
  tanuki:   {shirt:[168,118,70],trousers:[94,66,48],sash:[104,72,50],bib:[240,222,186]},
  statue:   {shirt:[150,150,146],trousers:[140,140,137],sash:[132,132,130],stone:true},
  shark:    {shirt:[104,132,152],trousers:[98,126,147],sash:[92,119,140],bib:[232,238,238]},
  hero:     {shirt:[46,96,178],trousers:[46,96,178],sash:[236,188,52],bib:[46,96,178],briefs:[196,40,44]},
  astronaut:{shirt:[228,232,236],trousers:[222,227,232],sash:[228,128,52],bib:[196,204,214]},
  wizard:   {shirt:[74,62,142],trousers:[74,62,142],sash:[222,182,84],
    skirt:{flare:7,drop:8,folds:7,sparkle:'#ffe9a0'}},
});

// Hoods are drawn from the top of his hair, looking right.
function hoodShape(ctx,[light,dark,ink='#2b1d15']) {
  const outer=new Path2D('M11 3C8-6-4-9-11-4C-19 2-19 19-12 27C-7 32 4 31 9 25C4 25-2 22-3.4 15C-4.6 8 1 2.6 11 3Z');
  const tone=ctx.createLinearGradient(-4,-9,-14,28);
  tone.addColorStop(0,light);tone.addColorStop(1,dark);
  ctx.fillStyle=tone;ctx.fill(outer);
  ctx.save();ctx.clip(outer);
  brushwork(ctx,70,(u,v)=>[-19+u*28,-8+v*38,-20+u*28,-4+v*38],dark,light);
  ctx.restore();
  ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.lineJoin='round';ctx.stroke(outer);
}

function leafShape(ctx,px,py,size,angle,colors=['#8fc25a','#39702f']) {
  ctx.save();
  ctx.translate(px,py);ctx.rotate(angle);ctx.scale(size,size);
  const leaf=new Path2D('M0 5C-5 2-5-4 0-8C5-4 5 2 0 5Z'), tone=ctx.createLinearGradient(-4,-6,4,4);
  tone.addColorStop(0,colors[0]);tone.addColorStop(1,colors[1]);
  ctx.fillStyle=tone;ctx.fill(leaf);
  ctx.strokeStyle='#1f3419';ctx.lineWidth=.7;ctx.stroke(leaf);
  ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(0,-6);ctx.moveTo(0,1);ctx.lineTo(2.6,-1.6);ctx.moveTo(0,1);ctx.lineTo(-2.6,-1.6);
  ctx.lineWidth=.5;ctx.stroke();
  ctx.restore();
}

function yuzuArt(ctx,px,py,r) {
  ball(ctx,px,py,r,r*.9,'#ffd75e','#dc8518',.8);
  leafShape(ctx,px+r*.5,py-r*1.05,r*.16,1);
}

function tanukiHood(ctx,fur,mask,leaf) {
  for(const [px,py,tilt] of [[-11,-5,-.5],[2,-8.5,.25]]) {
    ctx.save();ctx.translate(px,py);ctx.rotate(tilt);
    ball(ctx,0,0,4.6,5,...fur,.9);ball(ctx,.3,.8,2.5,3,mask,mask,0);
    ctx.restore();
  }
  hoodShape(ctx,fur);
  ctx.save();ctx.globalAlpha*=.85;ctx.fillStyle=mask;
  ctx.beginPath();ctx.ellipse(-1.5,-1,4.4,2.6,.35,0,7);ctx.fill();ctx.restore();
  ball(ctx,-.6,-1.6,1,1.1,'#fffdf2','#e8e0c8',.3);ball(ctx,-.2,-1.5,.55,.65,'#151010','#151010',0);
  leafShape(ctx,-4.5,-10.5,.95,-.35,leaf);
}

Object.assign(keepsakeArt,{
  yuzu:ctx=>yuzuArt(ctx,0,0,4.4),
  'capybara-hood'(ctx) {
    const fur=['#b98350','#78502f'];
    for(const [px,py] of [[-11,-4.5],[-4,-7.5]]) {
      ball(ctx,px,py,2.9,3.1,...fur,.9);ball(ctx,px+.3,py+.5,1.4,1.6,'#5d3b27','#4b2e1f',0);
    }
    hoodShape(ctx,fur);
    // The long blunt muzzle, pulled down like the peak of a cap. It has seen everything.
    const nose=new Path2D('M-1-7C4-10 14-9 17-5C19-2 18 3 14 3.6C9 4.3 2 4-2 2Z'), tone=ctx.createLinearGradient(4,-9,8,4);
    tone.addColorStop(0,'#c08a57');tone.addColorStop(1,'#80532f');
    ctx.fillStyle=tone;ctx.fill(nose);
    ctx.save();ctx.clip(nose);
    brushwork(ctx,26,(u,v)=>[-1+u*18,-8+v*11,-4+u*18,-7+v*11],'#5f3d25','#d8a570');
    ctx.restore();
    ctx.strokeStyle='#2b1d15';ctx.lineWidth=1;ctx.stroke(nose);
    ball(ctx,15.6,-4.4,1.7,1.3,'#4a3226','#2a1b14',.4);
    ctx.beginPath();ctx.moveTo(-1.6,-4.4);ctx.lineTo(2.2,-4.9);ctx.lineWidth=1.3;ctx.stroke();
    ctx.beginPath();ctx.moveTo(16,-2.6);ctx.quadraticCurveTo(14,.4,11,.2);ctx.lineWidth=.7;ctx.stroke();
  },
  'capybara-yuzu'(ctx) {keepsakeArt['capybara-hood'](ctx);yuzuArt(ctx,-3.6,-12.6,4.4);},
  'tanuki-hood':ctx=>tanukiHood(ctx,['#cf9a60','#80532f'],'#3d2a21'),
  'statue-hood':ctx=>tanukiHood(ctx,['#b9b9b4','#767673'],'#5a5a58',['#a8a8a2','#6c6c69']),
  'shark-hood'(ctx) {
    hoodShape(ctx,['#8aa7ba','#4c6a80','#1d2a33']);
    const snout=new Path2D('M-6-6C2-12 13-9 20-3C16 1 8 3.6 1 3.6C-3 2-6-2-6-6Z'), tone=ctx.createLinearGradient(6,-9,5,4);
    tone.addColorStop(0,'#94b1c3');tone.addColorStop(.72,'#5f7f95');tone.addColorStop(.8,'#e4ecec');
    ctx.fillStyle=tone;ctx.fill(snout);ctx.strokeStyle='#1d2a33';ctx.lineWidth=1;ctx.stroke(snout);
    ball(ctx,6.4,-4.4,1.4,1.5,'#20262b','#0a0c0e',.3);ball(ctx,6.9,-4.9,.45,.45,'#fff','#fff',0);
    // Felt teeth, all round the opening.
    ctx.fillStyle='#f8f6ea';ctx.lineWidth=.45;
    for(const [px,py,turn] of [[13,1.4,0],[9.4,2.8,.1],[5.6,3.4,.1],[1.9,4.2,.5],[-1,6.8,1],[-2.8,10.4,1.35],
      [-3,14.4,1.7],[-1.8,18.4,2.1],[.8,21.8,2.5],[4.2,24,2.8]]) {
      ctx.save();ctx.translate(px,py);ctx.rotate(-turn);
      ctx.beginPath();ctx.moveTo(-1.5,0);ctx.lineTo(0,3);ctx.lineTo(1.5,0);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.restore();
    }
    ctx.lineWidth=.8;
    for(let i=0;i<3;i++) {ctx.beginPath();ctx.moveTo(-9.5-i*2.1,16);ctx.quadraticCurveTo(-11.3-i*2.1,19,-9.5-i*2.1,22);ctx.stroke();}
  },
  'hero-mask'(ctx) {
    const band=new Path2D('M-9 6.4C-4 5.4 2 5.2 5 5.8C8 4.6 11 5.6 11 8.2C11 11 8 12 5.6 10.6C3 12.6-1 11.8-2 10C-5 10-8 10.2-9 10.4Z');
    band.addPath(new Path2D('M3.2 8.9a2.1 1.6 0 1 0 4.2 0a2.1 1.6 0 1 0 -4.2 0Z'));
    ctx.fillStyle='#23305c';ctx.fill(band,'evenodd');
    ctx.strokeStyle='#10162c';ctx.lineWidth=.6;ctx.stroke(band);
  },
  'space-helmet'(ctx) {
    const py=10, r=19, glass=ctx.createRadialGradient(-6,py-8,2,0,py,r);
    glass.addColorStop(0,'#ffffff66');glass.addColorStop(.55,'#bfe4f023');glass.addColorStop(1,'#8fc3d877');
    ctx.beginPath();ctx.arc(0,py,r,0,7);ctx.fillStyle=glass;ctx.fill();
    ctx.strokeStyle='#e9eef2';ctx.lineWidth=2.4;ctx.stroke();
    ctx.beginPath();ctx.arc(0,py,r+1.3,0,7);ctx.strokeStyle='#27303a';ctx.lineWidth=.8;ctx.stroke();
    ctx.lineCap='round';ctx.strokeStyle='#ffffffd0';ctx.lineWidth=2.2;
    ctx.beginPath();ctx.arc(0,py,r-5,3.5,4.4);ctx.stroke();
    ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,py,r-5,4.6,4.85);ctx.stroke();
    // The ring it sits in.
    const ring=ctx.createLinearGradient(0,25,0,31);
    ring.addColorStop(0,'#f4f6f7');ring.addColorStop(1,'#96a1ab');
    ctx.beginPath();ctx.roundRect(-13,25.4,26,5,2.4);ctx.fillStyle=ring;ctx.fill();
    ctx.strokeStyle='#27303a';ctx.lineWidth=.8;ctx.stroke();
    ball(ctx,12.6,27.8,1.6,1.6,'#ff9a5a','#b4401c',.5);
  },
});

// The same things while he faces you. wornArt in stories.js picks "-front" then.
function hoodFront(ctx,[light,dark,ink='#2b1d15']) {
  const outer=new Path2D('M-7 28C-13 22-14 4-9.6-3C-5-10.5 13-10.5 17.6-3C22 4 21 22 15 28C9 31-1 31-7 28Z'), opening=new Path2D('M4 4.4C10 4.4 12.6 8.6 12.6 13.2C12.6 18.6 9 22.2 4 22.2C-1 22.2-4.6 18.6-4.6 13.2C-4.6 8.6-2 4.4 4 4.4Z');
  const cloth=new Path2D(outer), tone=ctx.createLinearGradient(-6,-9,14,30);
  cloth.addPath(opening);
  tone.addColorStop(0,light);tone.addColorStop(1,dark);
  ctx.fillStyle=tone;ctx.fill(cloth,'evenodd');
  ctx.save();ctx.clip(cloth,'evenodd');
  brushwork(ctx,90,(u,v)=>[-13+u*34,-9+v*39,-13.6+u*34,-5+v*39],dark,light);
  ctx.restore();
  ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.lineJoin='round';ctx.stroke(outer);ctx.stroke(opening);
}
function tanukiHoodFront(ctx,fur,mask,leaf) {
  for(const side of [-1,1]) {
    ctx.save();ctx.translate(4+side*9.4,-6.5);ctx.rotate(side*.45);
    ball(ctx,0,0,4.6,5,...fur,.9);ball(ctx,0,.8,2.5,3,mask,mask,0);
    ctx.restore();
  }
  hoodFront(ctx,fur);
  for(const side of [-1,1]) {
    ctx.save();ctx.globalAlpha*=.85;ctx.fillStyle=mask;
    ctx.beginPath();ctx.ellipse(4+side*6,-2.6,3.9,2.4,side*.3,0,7);ctx.fill();ctx.restore();
    ball(ctx,4+side*5.6,-2.9,1,1.1,'#fffdf2','#e8e0c8',.3);ball(ctx,4+side*5.4,-2.8,.55,.65,'#151010','#151010',0);
  }
  leafShape(ctx,4,-11,.95,.1,leaf);
}

// A cloth that is on him: the weave of the painted one inside an outline of its own.
function clothPiece(ctx,outline,folds,[left,top,wide,high]) {
  const shape=new Path2D(outline), p=paintedObjects.get('cloth');
  ctx.fillStyle='#c23a2a';ctx.fill(shape);
  ctx.save();ctx.clip(shape);
  if(p) ctx.drawImage(p.image,p.left+p.width*.13,p.top+p.height*.12,p.width*.28,p.height*.45,left,top,wide,high);
  ctx.lineCap='round';
  for(const fold of folds) {
    const line=new Path2D(fold);
    ctx.strokeStyle='#7d1c1666';ctx.lineWidth=1.5;ctx.stroke(line);
    ctx.strokeStyle='#4c100c99';ctx.lineWidth=.5;ctx.stroke(line);
  }
  ctx.restore();
  ctx.strokeStyle='#34120d';ctx.lineWidth=.8;ctx.lineJoin='round';ctx.stroke(shape);
}

Object.assign(keepsakeArt,{
  // Tied behind his head. From the middle of his face, like the next three.
  'head-scarf'(ctx) {
    clothPiece(ctx,'M-13-5.4C-16-4.6-19.4-1.6-20.6 3.4L-18.4 2.6L-17 5.2C-16.4 1-14.6-2.4-12.2-4Z',['M-13.4-4.6C-16-3-18-.4-18.8 2.4'],[-21,-6,10,12]);
    clothPiece(ctx,'M-12.6-5C-14.6-2.6-15.4 1.8-14.4 7.2L-12.6 5.8L-10.8 7.4C-11.4 3-11-1.6-10.8-4.4Z',['M-12.2-4C-13.2-.6-13.2 2.6-12.7 5'],[-16,-6,8,14]);
    clothPiece(ctx,'M8-8.8C9.4-13.4 4.6-16.4-2.4-16.2C-10.4-16-15.2-11.6-13.8-4.4C-10-4.6-6.6-5.6-3-6.6C.8-7.6 4.4-8.4 8-8.8Z',
      ['M-12.8-5.2C-8-8-1-11.6 7.4-11.4','M-13.2-6.4C-9.4-11-4-13.6 3.4-14.2','M-12.6-4.8C-8.6-6.6-3-9 3-9.6'],[-16,-18,26,16]);
    clothPiece(ctx,'M-14.8-6.6C-12.8-7.8-10.9-6.4-11.2-4.4C-11.6-2.8-14-2.6-15-4C-15.6-5-15.5-6-14.8-6.6Z',['M-14.4-5.4L-12-4.4'],[-16,-9,7,8]);
  },
  'head-scarf-front'(ctx) {
    clothPiece(ctx,'M11.4-6.4C13.4-3.4 14.8 1 14.4 5.4L12.6 4L10.8 5.6C11.4 1.6 10.8-2 9.8-4.4Z',['M11-4.4C12.4-1.6 12.8 1.2 12.6 3.4'],[8,-7,8,13]);
    clothPiece(ctx,'M-10.8-5.8C-12.2-12.4-7-16.4 0-16.4C7-16.4 12.2-12.4 10.8-5.8C7-7.2 3.6-7.6 0-7.6C-3.6-7.6-7-7.2-10.8-5.8Z',
      ['M10.6-6.4C6-10.4 0-12-7.4-11.6','M10.8-7.4C8-12-1-14.4-5.4-14.2','M10-6.4C6-8.8 0-9.8-5-9.4'],[-13,-18,26,16]);
  },
  // The wind has put it over the whole of his head.
  'cloth-over'(ctx) {
    clothPiece(ctx,'M-4-16.4C4-17 9.6-13 10.2-7.6C10.4-5.6 11.8-5 12.4-2.6C12.8-.8 11.2.4 11.4 2.6C12 6 13.4 9.4 12.4 13.6L8.6 12.2L5.6 15.8L1.4 13.4L-2.8 16.6L-7 13.6L-11.6 16L-14.6 12.4L-19.4 13C-20.4 6-19.4-1-17-7C-14.8-12.8-10.4-16-4-16.4Z',
      ['M-3-15C-10-10-14 0-14.6 11','M0-14.6C-5-4-6 4-6.8 12','M4-13.6C5-6 3 4 1.6 12','M9.4-7C7-3 8 6 8.6 11','M11.8-3C8-1.4 4-1.8 1-4'],[-22,-19,38,37]);
  },
  'capybara-hood-front'(ctx) {
    const fur=['#b98350','#78502f'];
    for(const side of [-1,1]) {ball(ctx,4+side*9.2,-6.4,2.9,3.1,...fur,.9);ball(ctx,4+side*9.2,-6,1.4,1.6,'#5d3b27','#4b2e1f',0);}
    hoodFront(ctx,fur);
    const nose=new Path2D('M-3.4-5C-3-10 11-10 11.4-5C12.6-1 12 3.4 9 4C6 4.6 2 4.6-1 4C-4 3.4-4.6-1-3.4-5Z'), tone=ctx.createLinearGradient(4,-9,4,5);
    tone.addColorStop(0,'#c08a57');tone.addColorStop(1,'#80532f');
    ctx.fillStyle=tone;ctx.fill(nose);
    ctx.save();ctx.clip(nose);brushwork(ctx,26,(u,v)=>[-4+u*16,-9+v*13,-4.4+u*16,-6+v*13],'#5f3d25','#d8a570');ctx.restore();
    ctx.strokeStyle='#2b1d15';ctx.lineWidth=1;ctx.stroke(nose);
    ball(ctx,1.6,-.6,1.3,1.1,'#4a3226','#2a1b14',.4);ball(ctx,6.4,-.6,1.3,1.1,'#4a3226','#2a1b14',.4);
    ctx.lineCap='round';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(4,.6);ctx.lineTo(4,2.2);ctx.moveTo(1.4,3);ctx.quadraticCurveTo(4,1.6,6.6,3);ctx.stroke();
    ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-7.4,-3);ctx.lineTo(-4.6,-3.4);ctx.moveTo(15.4,-3);ctx.lineTo(12.6,-3.4);ctx.stroke();
  },
  'capybara-yuzu-front'(ctx) {keepsakeArt['capybara-hood-front'](ctx);yuzuArt(ctx,4,-13,4.4);},
  'tanuki-hood-front':ctx=>tanukiHoodFront(ctx,['#cf9a60','#80532f'],'#3d2a21'),
  'statue-hood-front':ctx=>tanukiHoodFront(ctx,['#b9b9b4','#767673'],'#5a5a58',['#a8a8a2','#6c6c69']),
  'shark-hood-front'(ctx) {
    hoodFront(ctx,['#8aa7ba','#4c6a80','#1d2a33']);
    const snout=new Path2D('M-7.6 1.4C-7-6-1.4-13 4-13.6C9.4-13 15-6 15.6 1.4C11 4 7 4.4 4 4.4C1 4.4-3 4-7.6 1.4Z'), tone=ctx.createLinearGradient(4,-13,4,5);
    tone.addColorStop(0,'#94b1c3');tone.addColorStop(.72,'#5f7f95');tone.addColorStop(.82,'#e4ecec');
    ctx.fillStyle=tone;ctx.fill(snout);ctx.strokeStyle='#1d2a33';ctx.lineWidth=1;ctx.stroke(snout);
    for(const side of [-1,1]) {ball(ctx,4+side*7,-3.6,1.4,1.5,'#20262b','#0a0c0e',.3);ball(ctx,4+side*7+.4,-4.1,.45,.45,'#fff','#fff',0);}
    ctx.fillStyle='#f8f6ea';ctx.lineWidth=.45;
    for(let i=0;i<14;i++) {
      const turn=(i-6.5)*.36;
      ctx.save();ctx.translate(4+Math.sin(turn)*8.6,13.2-Math.cos(turn)*8.8);ctx.rotate(turn);
      ctx.beginPath();ctx.moveTo(-1.5,0);ctx.lineTo(0,3);ctx.lineTo(1.5,0);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.restore();
    }
  },
  'hero-mask-front'(ctx) {
    const band=new Path2D('M-4.8 8C-1.5 7 1 7 3 8C5 7 7.5 7 10.8 8C11.4 11 9.6 13.6 6.8 13.4C5.2 13.4 4 12.8 3 12C2 12.8.8 13.4-.8 13.4C-3.6 13.6-5.4 11-4.8 8Z');
    for(const px of [.8,5.2]) band.addPath(new Path2D(`M${px-1.75} 10.8a1.75 1.5 0 1 0 3.5 0a1.75 1.5 0 1 0-3.5 0Z`));
    ctx.fillStyle='#23305c';ctx.fill(band,'evenodd');
    ctx.strokeStyle='#10162c';ctx.lineWidth=.6;ctx.stroke(band);
  },
  // The band goes down into his hair, so only the top of it is to be seen.
  // Upside down on his head, without the inside and the far edge, because his head is in there.
  'bucket-worn'(ctx,phase) {
    ctx.beginPath();ctx.moveTo(-14,-6.7);ctx.lineTo(-8.7,-6.7);ctx.ellipse(0,-6.7,8.7,2.9,0,Math.PI,0,true);
    ctx.lineTo(14,-6.7);ctx.lineTo(14,16);ctx.lineTo(-14,16);ctx.clip();
    renderPaintedObject(ctx,'bucket',phase);
  },
  'pie-tin-worn'(ctx) {
    ctx.beginPath();ctx.moveTo(-16,-1.6);ctx.lineTo(-11.4,-1.6);ctx.ellipse(0,-1.6,11.4,3.1,0,Math.PI,0,true);
    ctx.lineTo(16,-1.6);ctx.lineTo(16,16);ctx.lineTo(-16,16);ctx.clip();
    keepsakeArt['pie-tin'](ctx);
  },
  'antennae-worn'(ctx,phase) {
    ctx.beginPath();ctx.rect(-20,-60,40,54.4);ctx.clip();
    renderPaintedObject(ctx,'antennae',phase);
  },
});

// What hangs behind him: a tail from his hips, a cape or a pack from his shoulders.
const tailAt={crouch:[-19,-20],sit:[-17,-11],rest:[-17,-11],gaze:[-17,-11],ponder:[-17,-11],meditate:[-17,-11],cupped:[-17,-11],point:[-17,-11],sleep:[-20,-13],raise:[-12,-22],strike:[-15,-20],
  reach:[-7,-34],windup:[-9,-36],release:[-5,-35],
  bend:[-15,-37],'bend-deep':[-20,-36],'grip-close':[-26,-26],rising:[-22,-31],'lower-seat':[-26,-22],'hand-to-sand':[-29,-11],
  'throw-pull':[-7,-35],'throw-through':[-3,-35],'hammer-down':[-10,-36],'hammer-rebound':[-8,-36],'push-brace':[-8,-34],'push-lean':[-2,-34],'pull-reach':[-12.8,-37.2],'pull-heave':[-17.3,-37.2],
  'nod-off':[-15,-17],'head-down':[-17,-15],'wake-seat':[-19,-15],'stretch-seat':[-16.5,-15],'yawn-seat':[-21,-12],'scratch-head':[-4,-33],tree:[-5,-38]};

// Where his back is: his neck, how far it leans further than when he stands, and a point on it, measured from its middle.
function backOf(face,[hx,hy]) {
  const [nx,ny]=onHead(face,[-5,9]), lean=Math.atan2(nx-hx,hy-ny)-.255, c=Math.cos(lean), n=Math.sin(lean);
  return {neck:[nx,ny],lean,at:(x,y)=>[(nx+hx)/2+x*c-y*n,(ny+hy)/2+x*n+y*c]};
}

const costumeBacks={
  tanuki(ctx,s,{hips:[hx,hy],low,t,stride},stone=false) {
    const whirl=s.tailSpin ? Math.sin(t*17)*.5 : 0;
    ctx.translate(hx,hy);
    ctx.rotate((low ? .45 : .12)+(stone ? 0 : Math.sin(t*1.9)*.07)+stride+whirl);
    const tail=new Path2D('M4-5C-6-11-17-9-24-1C-32 8-37 1-33-7C-39 1-38 14-29 18C-18 23-4 14 5 5Z');
    const tone=ctx.createLinearGradient(0,-9,-4,18);
    tone.addColorStop(0,stone ? '#b7b7b2' : '#d8a468');tone.addColorStop(1,stone ? '#73736f' : '#8a5a33');
    ctx.fillStyle=tone;ctx.fill(tail);
    ctx.save();ctx.clip(tail);
    ctx.strokeStyle=stone ? '#5f5f5d' : '#4a3023';ctx.lineWidth=4.6;
    for(const [a,b] of [[-7,-10],[-17,-9],[-27,-5]]) {
      ctx.beginPath();ctx.moveTo(a+3,b-4);ctx.quadraticCurveTo(a-4,5,a+1,22);ctx.stroke();
    }
    brushwork(ctx,60,(u,v)=>[-38+u*44,-10+v*30,-42+u*44,-8+v*30],stone ? '#5b5b59' : '#3d281c',stone ? '#cfcfca' : '#efc48c');
    ctx.restore();
    ctx.strokeStyle=stone ? '#30302f' : '#2b1d15';ctx.lineWidth=1;ctx.stroke(tail);
  },
  statue(ctx,s,body) {costumeBacks.tanuki(ctx,s,body,true);},
  capybara(ctx,s,{hips:[hx,hy]}) {ball(ctx,hx-5,hy+4,3,2.6,'#a8744a','#6d472b',.8);},
  shark(ctx,s,{hips:[hx,hy],back,low,t,stride}) {
    const skin=py=>{
      const tone=ctx.createLinearGradient(0,py-12,0,py+14);
      tone.addColorStop(0,'#8ba8bb');tone.addColorStop(1,'#48667c');
      return tone;
    };
    ctx.strokeStyle='#1d2a33';ctx.lineWidth=1;
    ctx.save();
    ctx.translate(...back.at(-6,-1.5));ctx.rotate(back.lean);
    const fin=new Path2D('M4-9C-5-12-14-13-20-9C-14-4-11 4-10 10L5 9Z');
    ctx.fillStyle=skin(0);ctx.fill(fin);ctx.stroke(fin);
    ctx.restore();
    ctx.translate(hx,hy);
    ctx.rotate((low ? .35 : 0)+Math.sin(t*2.2)*.09+stride);
    const tail=new Path2D('M5-6C-5-6-13-4-19-1C-23-7-28-11-34-13C-31-5-30 0-31 3C-32 8-31 13-34 18C-27 17-22 13-18 7C-10 9 0 9 5 8Z');
    ctx.fillStyle=skin(0);ctx.fill(tail);ctx.stroke(tail);
  },
  hero(ctx,s,{hips:[hx,hy],back:{neck:[neckX,neckY]},low,t}) {
    // It falls from his neck, and over his back when he bends.
    const nx=neckX-1, ny=neckY+1, bx=Math.min(nx,hx+5), blow=s.gale ?? .35, hem=low ? -3 : -13;
    const wave=k=>Math.sin((s.flutter ?? t*(2.2+blow*4))+k)*(1.5+blow*4);
    const reach=18+blow*34, drop=mix(hem,Math.min(hem,ny+30),Math.max(0,blow-.4)*1.5);
    const cape=new Path2D();
    cape.moveTo(nx+4,ny-2);
    cape.bezierCurveTo(bx-12,ny+4,bx-reach*.6+wave(1),ny+18,bx-reach+wave(0),drop+wave(2)*.6);
    cape.quadraticCurveTo(bx-reach*.6,drop+4+wave(3),bx-reach*.35,drop+wave(4)*.5);
    cape.quadraticCurveTo(bx-2,drop+4,bx+5,hem);
    cape.lineTo(hx+7,hy);cape.lineTo(nx+4,ny+5);cape.closePath();
    const cloth=ctx.createLinearGradient(nx+6,0,bx-reach,0);
    cloth.addColorStop(0,'#8c1c24');cloth.addColorStop(.5,'#d23a3c');cloth.addColorStop(.75,'#a82329');cloth.addColorStop(1,'#d9443f');
    ctx.fillStyle=cloth;ctx.fill(cape);
    ctx.save();ctx.clip(cape);ctx.strokeStyle='#6f141b88';ctx.lineWidth=2.2;
    for(const k of [.25,.55,.8]) {
      ctx.beginPath();ctx.moveTo(nx+4,ny);
      ctx.quadraticCurveTo(bx-reach*k*.5+wave(k*5),ny+20,bx-reach*k+wave(k*7),drop+4);ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle='#34090d';ctx.lineWidth=1;ctx.stroke(cape);
  },
  astronaut(ctx,s,{back,low}) {
    ctx.translate(...back.at(-6,3.5));ctx.rotate(back.lean);
    const left=-9, top=low ? -11 : -13.5, tone=ctx.createLinearGradient(left,0,left+16,0);
    tone.addColorStop(0,'#9aa6b0');tone.addColorStop(.5,'#eef1f3');tone.addColorStop(1,'#b7c0c8');
    ctx.beginPath();ctx.roundRect(left,top,18,low ? 22 : 27,3.5);ctx.fillStyle=tone;ctx.fill();
    ctx.strokeStyle='#27303a';ctx.lineWidth=1;ctx.stroke();
    ctx.beginPath();ctx.moveTo(left+1,top+9);ctx.lineTo(left+17,top+9);ctx.lineWidth=.7;ctx.stroke();
    ball(ctx,left+5,top+14,1.4,1.4,'#8dffa0','#1b8a3c',.4);
  },
};

function drawCostumeBack(ctx,s) {
  const draw=costumeBacks[s.costume];
  if(!draw || s.hidden || s.lying) return;
  // Accessories follow the picture actually being shown, including an in-between frame.
  const pose=s.walking ? 'ready' : s.story().poseName, hips=tailAt[pose] ?? [-9,-37], [book,frame]=storyPoses[pose];
  ctx.save();
  const {dx,dy}=s.story();
  ctx.translate(s.x+(s.walking ? 0 : dx),s.y+(s.walking ? 0 : dy));
  ctx.scale(s.walking ? s.heading() : s.face,1);
  ctx.lineJoin='round';
  draw(ctx,s,{hips,back:backOf(faceAt[book+frame] ?? faceAt.ground1,hips),low:storyHeads[pose][1]>-65,t:s.t,stride:s.walking ? Math.sin(s.t*9)*.07 : 0});
  ctx.restore();
}

// He has the afternoon for it, so every story takes its time and then finishes.
const unhurried=s=>Math.max(.5,s.pace);
function* sitDown(s) {yield* s.act(['ready',1],['crouch',.8],['sit',1.5]);}
function* getUp(s) {yield* s.act(['crouch',.8],['ready',1.2]);}
function* smoke(s) {
  s.play('magic');
  for(const [dx,dy,size] of [[-12,-20,2],[12,-34,2.1],[-4,-56,2],[8,-10,1.8],[0,-76,1.7]]) s.run(puff(s,s.x+dx,s.y+dy,size));
  yield .22;
}
function* eat(s,p,bites,size=propSize[p]) {
  for(let i=0;i<bites;i++) {
    s.play(i%2 ? 'slurp' : 'cake-sand');
    s.hold([p,size]);
    s.held[0].eaten=i/bites;
    yield 2.9*unhurried(s);
  }
  s.hold();
}

const costumes={
  // Nothing on this beach has ever minded a capybara.
  *capybara(s) {
    const slow=unhurried(s);
    s.hold(['yuzu',1]);
    yield* s.go(570,386,1,.55);
    yield* s.act(['offer',3],['listen',2],['offer',2,'huh'],['wave',.4]);
    // From his raised hand on top of his hood.
    const from=s.held[0]?.at ?? {x:s.x+26*s.face,y:s.y-84};
    s.hold();
    const up=s.add('yuzu',from.x,from.y,{thrown:true});
    yield s.to(up,{x:s.x-7*s.face,y:s.y-94},.25,{arc:4});
    s.remove(up);
    s.hat={p:'capybara-yuzu'};
    yield* s.act(['ready',3]);
    yield* sitDown(s);
    yield 16*slow;
    const crab=addCrab(s,990,434,.9);
    yield* crabWalk(s,crab,s.x+60,19*slow,392);
    yield 9*slow;
    const turtle=s.add('turtle',1000,440,{s:.95,flip:-1,ripple:true});
    yield s.to(turtle,{x:s.x+116,y:402},24*slow,{smooth:false});
    turtle.ripple=false;turtle.shadow=true;
    s.play('turtle');
    yield 8*slow;
    const gulls=[s.add('bird',-40,120,{s:.85,flap:8}),s.add('bird',1010,80,{s:.8,flap:8})];
    yield* perch(s,gulls[0],s.x-58,392,6);
    yield 7*slow;
    // And one on top. He does not move.
    yield* perch(s,gulls[1],s.x+16,s.y-57,7);
    gulls[1].shadow=false;gulls[1].rests=.8;
    yield 3;
    s.run(crabWalk(s,crab,s.x+54,3));
    yield 35*slow;
    s.play('sigh');
    yield 35*slow;
    s.play('hum');
    yield 35*slow;
    yield* flyOff(s,gulls[1],1040,6);
    yield 4*slow;
    s.run(flyOff(s,gulls[0],-60,6));
    yield 5*slow;
    // The crab lets him past, on the side nearer to us.
    s.run(crabWalk(s,crab,s.x+44,5,414));
    yield* getUp(s);
    // The turtle came furthest, so the turtle gets the fruit.
    yield* s.act(['wave',.3]);
    s.hat={p:'capybara-hood'};
    s.pickedUp({p:'yuzu',x:s.x-7*s.face,y:s.y-94,s:1});
    s.hold(['yuzu',1]);
    yield .45;
    yield* s.go(turtle.x-44,ground,1,.6);
    yield* s.act(['offer',3],['crouch',1.6]);
    s.hold();
    const fruit=s.add('yuzu',turtle.x-2,turtle.y-19);
    const ride=s.run(function*() {while(true) {fruit.x=turtle.x-2;fruit.y=turtle.y-19;yield;}}());
    s.play('turtle');
    yield* s.act(['ready',3]);
    turtle.flip=1;
    // The crab follows at a distance.
    s.run(function*() {yield 7;yield* crabWalk(s,crab,1010,21*slow,436);}());
    yield s.to(turtle,{x:1014,y:442},22*slow,{smooth:false});
    s.stop(ride);
    s.remove(fruit);
    s.remove(turtle);
    yield* s.act(['wave',2.4],['ready',4*slow,'sigh']);
    yield ()=>crab.x>=1009;
    s.remove(crab);
  },

  // A leaf, a bow, and a very convincing statue.
  *tanuki(s) {
    const slow=unhurried(s);
    const become=(outfit,hood)=>{s.dress(outfit);s.costume=outfit;s.hat={p:hood};};
    yield* s.go(560,386,1,.7);
    yield* s.act(['ready',2*slow]);
    s.tailSpin=true;
    s.play('whoosh');
    yield* s.act(['scan',1.6,'huh']);
    s.tailSpin=false;
    yield* s.act(['ready',2],['wide',1.4,'laugh'],['ready',3*slow]);
    s.ready('statue');
    yield* s.stash(['fish',.95]);
    yield* s.go(600,388,1,.7);
    yield* s.act(['offer',2],['crouch',1.4]);
    s.hold();
    const fish=s.add('fish',640,389,{s:.95,a:.1,shadow:true});
    yield* s.act(['ready',2*slow]);
    const gull=s.add('bird',1010,90,{s:.9,flap:9});
    s.play('bird');
    yield* s.act(['scan',2.4],['ready',1.2,'huh'],['high',.5]);
    yield* smoke(s);
    become('statue','statue-hood');
    s.play('bonk');
    s.ready('tanuki');
    yield 1.5;
    yield* perch(s,gull,700,392,5);
    yield 5*slow;
    // It has a look. Statues do not blink.
    gull.flip=-1;
    yield s.to(gull,{x:668},3);
    yield 4*slow;
    yield* perch(s,gull,s.x+1,s.y-94,1.8);
    gull.shadow=false;gull.rests=.45;
    yield 9*slow;
    for(let i=0;i<3;i++) {
      s.play('chess-wood');
      yield s.to(gull,{a:.3},.14);
      yield s.to(gull,{a:0},.25);
      yield 1.1;
    }
    yield 5*slow;
    yield* perch(s,gull,664,392,1.8);
    gull.flip=-1;
    yield 2.5;
    yield s.to(gull,{x:655},1.6);
    yield* smoke(s);
    become('tanuki','tanuki-hood');
    s.play('hey');
    s.strike('wide');
    gull.p='bird';gull.flap=14;gull.shadow=false;gull.flip=1;
    s.play('gull-alarm');
    yield s.to(gull,{x:850,y:250},1.6);
    yield* s.act(['high',1.4,'laugh'],['wide',1.6],['ready',2]);
    // It was a good joke. The gull has earned the fish.
    yield* s.act(['crouch',1.2]);
    s.remove(fish);
    s.hold(['fish',.95]);
    yield* s.act(['offer',2.4,'hey']);
    gull.flip=-1;
    gull.flap=9;
    yield s.to(gull,{x:s.x+36,y:s.y-58},3.5);
    s.hold();
    const meal=s.add('fish',gull.x,gull.y+9,{s:.95,a:1.2});
    const beak=s.run(function*() {while(true) {meal.x=gull.x+9*gull.flip;meal.y=gull.y+8;yield;}}());
    gull.flip=1;
    s.play('bird');
    yield s.to(gull,{x:1040,y:120},5);
    s.stop(beak);
    s.remove(meal);
    s.remove(gull);
    yield* s.act(['wave',2.2],['ready',4*slow,'sigh']);
    // One more thing a tail like this is for.
    yield* s.go(560,388,1,.8);
    yield* s.act(['scan',2],['ready',1.2],['crouch',1.2,'strain']);
    s.strike('wide');
    s.tailSpin=true;
    const whirr=s.run(function*() {while(true) {s.play('whoosh');yield 1.1;}}()), began=s.t, trip=17;
    while(s.t<began+trip) {
      const p=(s.t-began)/trip, round=ease(p)*Math.PI*2;
      s.dx=118*Math.sin(round);
      s.dy=-56*(1-Math.cos(round))-Math.sin(p*Math.PI)*8*Math.sin(s.t*3);
      s.face=Math.cos(round)>=0 ? 1 : -1;
      yield;
    }
    s.stop(whirr);
    s.tailSpin=false;
    s.dx=s.dy=0;
    s.face=1;
    s.run(puff(s,s.x,390,1.2));
    yield* s.act(['crouch',1.2],['ready',1.4,'gasp'],['high',2,'laugh'],['ready',3*slow]);
    yield* sitDown(s);
    yield 22*slow;
    yield* getUp(s);
  },

  // Somebody out there thinks he has the costume exactly right.
  *shark(s) {
    const slow=unhurried(s);
    yield* s.go(640,ground,1,.7);
    yield* s.act(['ready',2*slow],['crouch',2]);
    const crab=addCrab(s,800,396,.85);
    for(let i=0;i<3;i++) {s.play(i%2 ? 'jelly-high' : 'jelly-low');yield 1.5-i*.3;}
    yield* s.act(['reach',.8,'jelly-low'],['high',1.2,'hey']);
    yield 2;
    s.play('crab-castanet');
    yield* s.act(['ready',1.6,'sigh']);
    // The crab is not impressed. Something behind it is.
    yield 3*slow;
    const fin=s.add('fin',1000,448,{s:.9,ripple:true,flip:-1});
    s.play('fin');
    s.run(crabWalk(s,crab,690,5,392));
    yield s.to(fin,{x:840,y:440},10*slow);
    yield* s.act(['scan',2,'gasp'],['ready',5*slow]);
    s.run(function*() {yield* crabWalk(s,crab,1010,11,430);s.remove(crab);}());
    for(let i=0;i<2;i++) {yield s.to(fin,{y:447},.5);yield s.to(fin,{y:440},.6);}
    yield* s.act(['listen',2,'huh'],['crouch',.7],['ready',.6],['crouch',.7],['ready',1.4]);
    // They go up and down the beach together, very seriously.
    for(const [side,to] of [[-1,430],[1,690],[-1,470],[1,690]]) {
      fin.flip=side;
      const swim=s.run(function*() {while(true) {fin.x=mix(fin.x,s.x+(side>0 ? 46 : 20),.04);yield;}}());
      yield* s.go(to,ground,side,.6);
      s.stop(swim);
      yield* s.act(['ready',2.4*slow],['reach',1,'fin'],['ready',2]);
    }
    yield* sitDown(s);
    for(let i=0;i<4;i++) {yield s.to(fin,{x:fin.x+(i%2 ? -34 : 34)},6*slow);fin.flip=i%2 ? 1 : -1;}
    yield 10*slow;
    const gift=s.add('fish',fin.x,444,{s:.9,a:-.6});
    s.run(splashAt(s,fin.x,438,1.2));
    s.play('splash-big');
    yield s.to(gift,{x:s.x+40,y:391,a:Math.PI*2+.1},1.3,{arc:70,smooth:false});
    gift.shadow=true;
    s.play('fish');
    yield* s.act(['ready',1.2,'gasp'],['ready',1.5],['crouch',1.4]);
    s.remove(gift);
    s.hold(['fish',.95]);
    yield* s.act(['offer',2.4,'laugh'],['high',1.8],['ready',2]);
    fin.flip=1;
    s.to(fin,{x:1040,y:452},12*slow,{smooth:false});
    yield* s.act(['ready',3],['wave',3,'hey'],['ready',6*slow,'sigh']);
    yield ()=>fin.x>=1039;
    s.remove(fin);
    yield* sitDown(s);
    yield* eat(s,'fish',4,.95);
    yield 10*slow;
    yield* getUp(s);
  },

  // A day like any other for the protector of one small beach.
  *hero(s) {
    const slow=unhurried(s);
    yield* s.go(500,384,1,.8);
    s.gale=.35;
    s.play('wind-gust');
    s.run(function*() {yield s.to(s,{gale:.95},2);yield 9;s.to(s,{gale:.35},3);}());
    yield* s.act(['ready',5*slow],['scan',4*slow],['ready',4*slow]);
    // Nobody needs saving. He checks the other way.
    yield* s.go(430,386,-1,.8);
    yield* s.act(['scan',4*slow],['ready',3*slow,'sigh']);
    const turtle=s.add('turtle',1000,444,{s:1.05,flip:-1,ripple:true});
    yield s.to(turtle,{x:712,y:398},21*slow,{smooth:false});
    turtle.ripple=false;
    s.play('turtle');
    yield .6;
    s.play('bonk');
    yield s.to(turtle,{a:Math.PI,y:386},.7,{arc:14});
    turtle.shadow=398;
    const rock=s.run(function*() {while(true) {yield s.to(turtle,{a:Math.PI+.16},.7);yield s.to(turtle,{a:Math.PI-.16},.7);}}());
    yield* s.act(['listen',1.6,'huh']);
    s.face=1;
    yield* s.act(['scan',1.8,'gasp'],['high',1]);
    s.to(s,{gale:1},.5);
    s.play('hey');
    yield* s.go(671,ground,1,1.9);
    // It belongs the other way up.
    if(typeof showThought==='function') showThought(s,{p:'turtle',s:1.1},3);
    yield* s.act(['listen',1.6],['ready',1.4,'huh']);
    s.to(s,{gale:.4},2);
    yield* s.act(['bend-deep',.6]);
    s.stop(rock);
    yield s.to(turtle,{a:Math.PI},.25);
    // His hands are under the rim of the shell, and it goes up as far as he straightens and no farther.
    for(const lift of [.55,.75]) {
      s.play('strain');
      s.strike('rising');
      yield s.to(turtle,{a:Math.PI-lift,y:386-lift*15},.5);
      yield .3;
      s.strike('bend-deep');
      yield s.to(turtle,{a:Math.PI,y:386},.3);
      s.play('bonk');
      yield .5;
    }
    s.play('strain');
    s.strike('rising');
    yield s.to(turtle,{a:Math.PI-1.15,y:372},.6);
    yield s.to(turtle,{a:0,y:398},.6,{arc:8});
    turtle.shadow=true;
    s.play('bonk');
    s.run(puff(s,turtle.x,398));
    yield* s.act(['ready',3*slow],['wide',1.4,'laugh'],['ready',2]);
    // The turtle thinks it over, and says so.
    for(let i=0;i<2;i++) {yield s.to(turtle,{a:-.12},.5);yield s.to(turtle,{a:0},.5);}
    s.play('turtle');
    // Three pats on the shell, and off it goes.
    for(let i=0;i<3;i++) yield* s.act(['bend-deep',.45,i ? 'shell' : 'hum'],['rising',.3]);
    yield* s.act(['ready',1]);
    turtle.flip=1;
    s.to(turtle,{x:1010,y:444},20*slow,{smooth:false});
    yield 1.5;
    yield* s.act(['wave',3,'laugh'],['ready',1]);
    yield ()=>turtle.x>1009;
    s.remove(turtle);
    yield* s.go(560,382,1,.7);
    s.play('wind-gust');
    s.to(s,{gale:1},2);
    yield* s.act(['ready',4],['wide',2.4],['ready',24*slow]);
    s.play('applause');
    yield* s.act(['scan',2,'huh'],['wave',2,'laugh'],['ready',3]);
    yield s.to(s,{gale:.35},2);
  },

  // One small step, taken as slowly as he can manage.
  *astronaut(s) {
    const slow=unhurried(s);
    const bound=function*(to) {
      // Low gravity. He supplies it himself.
      const from=s.x, side=to>from ? 1 : -1, steps=Math.max(1,Math.round(Math.abs(to-from)/44));
      for(let i=1;i<=steps;i++) {
        yield* s.go(from+(to-from)*i/steps,386,side,.45);
        s.strike(i%2 ? 'wide' : 'high');
        const began=s.t;
        while(s.t<began+1.7) {s.dy=-17*Math.sin((s.t-began)/1.7*Math.PI);yield;}
        s.dy=0;
        s.run(puff(s,s.x,389,.7));
      }
      yield* s.act(['ready',1.2]);
    };
    const breath=s.run(function*() {while(true) {yield s.between(9,13);s.play('sigh');}}());
    yield* s.act(['ready',2]);
    yield* bound(520);
    yield* s.act(['scan',4*slow],['ready',3*slow]);
    yield* s.stash(['flag',.95]);
    yield* s.go(470,386,1,.6);
    yield* bound(600);
    yield* s.go(600,378,1,.5);
    yield* s.act(['offer',2],['raise',1],['strike',1.2,'pole-plant']);
    s.hold();
    // Planted a step up the sand, so that he can walk past it.
    const flag=s.add('flag',640,373,{s:.95,a:.03,layer:'back',shadow:380});
    yield* s.go(598,388,1,.5);
    yield* s.act(['ready',2*slow],['scan',5*slow,'hum'],['ready',2*slow]);
    // He comes down before it and beyond it, and never on it.
    yield* bound(610);
    yield* s.go(668,388,1,.5);
    yield* bound(690);
    yield* s.act(['crouch',3*slow,'sand-scratch']);
    // A rock from another world.
    s.hold(['pebble',1]);
    yield* s.act(['offer',4*slow,'gasp'],['listen',2.4],['offer',3*slow],['ready',2]);
    s.hold();
    const ufo=s.add('ufo',1040,120,{s:.8,bob:3});
    s.play('ufo');
    s.to(ufo,{x:700,y:176},9*slow);
    yield 3*slow;
    yield* s.act(['scan',3,'huh'],['ready',3*slow]);
    yield ()=>ufo.x<=701;
    yield* s.act(['wide',1.5,'gasp'],['ready',3*slow]);
    s.strike('wave');
    yield 2.5;
    for(const a of [.16,-.16,.1,0]) yield s.to(ufo,{a},.7);
    s.play('ufo');
    yield* s.act(['high',2,'laugh'],['wave',2]);
    // They have left something. It is, as far as he can tell, a cake.
    const cake=s.add('cake',ufo.x,ufo.y+14,{s:propSize.cake,layer:'back',shadow:388});
    s.play('magic');
    yield* s.act(['scan',s.to(cake,{x:736,y:388},6*slow)]);
    cake.layer=undefined;
    cake.shadow=true;
    s.play('cake-sand');
    s.to(ufo,{x:1060,y:40},4);
    yield* s.act(['wave',3],['ready',2*slow+1]);
    s.remove(ufo);
    yield* s.go(700,ground,1,.6);
    yield* s.act(['crouch',1.6]);
    s.remove(cake);
    s.hold(['cake',propSize.cake]);
    // Not through the glass, though.
    yield* s.act(['offer',2.4],['listen',1.2,'bonk'],['offer',2.6,'huh'],['ready',.8],['crouch',.6]);
    // It takes both his hands, so the cake waits on the sand.
    s.hold();
    const waits=s.add('cake',s.x+39,s.y-6,{s:propSize.cake,shadow:true});
    yield* s.act(['ready',.5]);
    s.hat=null;
    s.hold(['space-helmet',.86]);
    s.play('cork-pop');
    yield* s.act(['offer',.8],['crouch',.6]);
    s.hold();
    const helmet=s.add('space-helmet',s.x+50,s.y-34,{s:.86,layer:'back',shadow:s.y-9});
    yield* s.act(['ready',.6],['crouch',.8]);
    s.remove(waits);
    s.hold(['cake',propSize.cake]);
    yield* s.act(['sit',1.5]);
    yield* eat(s,'cake',6);
    yield* passTime(s,26*slow,[sing,siftSand]);
    yield* getUp(s);
    yield* s.act(['crouch',.8]);
    s.remove(helmet);
    s.hold(['space-helmet',.86]);
    yield .3;
    yield* s.act(['offer',.6]);
    s.hold();
    s.hat={p:'space-helmet',s:.86};
    s.stop(breath);
    yield* s.act(['ready',.6]);
    yield* s.go(flag.x+34,378,-1,.6);
    yield* s.act(['ready',2.4],['crouch',1.4,'strain']);
    s.remove(flag);
    s.hold(['flag',.95]);
    yield* s.act(['ready',2]);
    yield* s.stash();
  },

  // The third try is the one that works. It generally is.
  *wizard(s) {
    const slow=unhurried(s), px=628;
    yield* s.stash(['coconut',.9]);
    yield* s.go(px-34,388,1,.7);
    yield* s.act(['offer',2],['crouch',1.4]);
    s.hold();
    const nut=s.add('coconut',px,385,{s:.9,shadow:391});
    yield* s.stash(['baton',1]);
    yield* s.go(px-72,388,1,.7);
    yield* s.act(['ready',3*slow],['listen',2,'mutter'],['windup',1.6]);
    s.play('fizz');
    yield* s.act(['release',1.4],['ready',4*slow],['crouch',2.4],['ready',1.6,'grumble']);
    yield* s.act(['offer',2],['listen',1.6,'mutter'],['high',1.6]);
    s.play('magic');
    s.run(puff(s,px,380,1.6));
    const hat=s.add('straw-hat',px,381,{s:.8});
    yield* s.act(['release',1.2],['ready',2],['scan',2.4,'huh']);
    // Now it is a coconut with a hat. Close.
    yield 5*slow;
    yield* s.go(px-34,388,1,.7);
    yield* s.act(['crouch',3,'mutter'],['ready',2]);
    yield* s.go(px-80,388,-1,.7);
    s.face=1;
    yield* s.act(['ready',4*slow],['wide',2,'wind-gust'],['high',2.4,'mutter'],['windup',1.8]);
    s.strike('release');
    s.play('boom');
    const spark=s.add('star',s.x+44,330,{s:.6});
    yield s.to(spark,{x:px,y:378,a:5},.7);
    for(const gone of [spark,hat,nut]) s.remove(gone);
    for(const [dx,dy,size] of [[-14,0,2],[14,-4,2],[0,-16,2.4],[0,2,2.6]]) s.run(puff(s,px+dx,384+dy,size));
    s.play('magic');
    const pie=s.add('pie',px,386,{s:propSize.pie,shadow:391});
    yield* s.act(['release',1.8],['ready',2.4,'gasp'],['wide',1.6],['high',2.4,'laugh'],['ready',2*slow]);
    s.hold();
    yield* s.go(px-34,ground,1,.8);
    yield* s.act(['crouch',1.6]);
    s.remove(pie);
    s.hold(['pie',propSize.pie]);
    yield* s.act(['offer',2.4,'sigh']);
    yield* sitDown(s);
    yield* eat(s,'pie',6);
    yield 24*slow;
    yield* getUp(s);
    yield* s.act(['ready',1.4],['wide',2,'sigh'],['ready',1]);
  },

  // One night only.
  *tuxedo(s) {
    const slow=unhurried(s), piano=yield* putTogether(s,560,390,1.1);
    yield* s.go(515,389,1,.7);
    yield* s.act(['ready',2*slow]);
    const crab=addCrab(s,1000,434,.85);
    s.run(crabWalk(s,crab,690,17*slow,393));
    const gull=s.add('bird',1010,90,{s:.85,flap:9});
    yield* s.act(['ready',2],['wide',2,'cloth-snap'],['ready',2*slow]);
    yield* perch(s,gull,740,393,6);
    yield ()=>!crab.moving;
    yield* s.act(['crouch',1],['ready',2*slow],['reach',1,'piano-key'],['listen',2.4],['ready',1.5]);
    for(let i=0;i<26;i++) {
      yield* s.act(['reach',s.between(.9,2)*slow+.3,i%5===4 ? 'piano-run' : 'piano-key'],
        [i%7===6 ? 'listen' : 'ready',s.between(.5,1.6)*slow+.2]);
      if(i===13) yield* s.act(['ready',5*slow,'sigh']);
    }
    yield* s.act(['high',1.4],['reach',3,'piano-run'],['ready',5*slow]);
    s.play('applause');
    yield* s.act(['wide',2],['crouch',1.6],['ready',1.4],['wave',2,'crab-castanet'],['crouch',1.4],['ready',2]);
    yield* flyOff(s,gull);
    yield* crabWalk(s,crab,1010,13*slow,434);
    s.remove(crab);
    yield* s.act(['ready',3*slow,'sigh']);
    yield* takeApart(s,piano);
  },

  // Somebody finally returns the salute.
  *captain(s) {
    const slow=unhurried(s);
    yield* s.stash(['scope',1]);
    yield* s.go(650,384,1,.7);
    yield* s.act(['ready',5*slow],['scan',6*slow],['ready',8*slow,'hum']);
    const ship=s.add('ship',1030,250,{s:.62,flip:-1,layer:'back'});
    s.to(ship,{x:-60},78*slow+20,{smooth:false});
    yield 9*slow;
    yield* s.act(['scan',3,'gasp'],['ready',1.4]);
    s.hold();
    yield* s.act(['ready',3*slow]);
    s.strike('scan');
    yield 9*slow;
    s.play('ship');
    yield 4;
    yield* s.act(['ready',2,'gasp'],['high',2,'laugh'],['ready',1.4]);
    s.strike('scan');
    yield ()=>ship.x<s.x;
    s.face=-1;
    yield ()=>ship.x<150;
    s.play('ship');
    yield* s.act(['ready',2],['wave',4],['ready',2]);
    yield ()=>ship.x<=-59;
    s.remove(ship);
    yield* s.act(['ready',5*slow,'sigh']);
    s.face=1;
    yield* sitDown(s);
    yield 22*slow;
    yield* getUp(s);
  },

  // The crab knows all the steps.
  *disco(s) {
    const slow=unhurried(s);
    const steps=function*(count,speed) {
      for(let i=0;i<count;i++) {
        s.face=i%4<2 ? 1 : -1;
        yield* s.act([['high','wide','wave','offer'][i%4],speed]);
      }
      s.face=1;
    };
    yield* s.stash(['radio',.95]);
    yield* s.go(520,386,1,.8);
    yield* s.act(['crouch',1.4]);
    s.hold();
    const radio=s.add('radio',554,384,{s:.95,shadow:391});
    yield* s.act(['reach',1.4,'radio-tune'],['listen',2,'radio-static'],['reach',1.2,'radio-tune'],['ready',1.4]);
    const tune=s.run(function*() {while(true) {s.play('radio-melody');yield 7;}}());
    yield* s.act(['listen',4*slow],['ready',2]);
    yield* s.go(620,388,1,.8);
    yield* steps(8,1);
    const crab=addCrab(s,1000,434,.9);
    yield* crabWalk(s,crab,690,13*slow,392);
    yield* s.act(['ready',1.4,'huh'],['offer',1.6],['ready',1]);
    const hop=s.run(function*() {
      while(true) {s.play('crab-castanet');yield s.to(crab,{y:381,a:.14},.25);yield s.to(crab,{y:392,a:-.14},.25);yield .5;}
    }());
    yield* steps(20,.85);
    yield* s.act(['ready',3*slow]);
    yield* steps(20,.7);
    s.stop(hop);
    s.stop(tune);
    s.to(crab,{y:392,a:0},.3);
    yield* s.act(['high',2.4,'applause'],['ready',2,'laugh']);
    yield* sitDown(s);
    yield 16*slow;
    yield* s.act(['ready',1.4],['wave',2]);
    yield* crabWalk(s,crab,1010,13*slow,434);
    s.remove(crab);
    yield* s.go(radio.x-34,386,1,.7);
    yield* s.act(['crouch',1.4]);
    s.remove(radio);
    s.hold(['radio',.95]);
    yield* s.act(['ready',1]);
    yield* s.stash();
  },

  // Still funny. Just not every day.
  *dress(s) {
    const slow=unhurried(s);
    yield* s.go(540,384,1,.6);
    yield* s.act(['ready',3*slow],['wide',2,'hum'],['ready',1.4]);
    const gull=s.add('bird',1010,90,{s:.9,flap:9});
    yield* perch(s,gull,650,392,6);
    yield* s.act(['ready',2,'huh'],['offer',2],['crouch',1.8],['ready',1.4]);
    s.play('radio-melody');
    for(let i=0;i<8;i++) {s.face=i%2 ? -1 : 1;yield* s.act(['wide',1.5],['ready',.7]);}
    s.face=1;
    // Bows are for equals.
    yield s.to(gull,{a:.45},.8);
    yield 1.2;
    yield s.to(gull,{a:0},.8);
    yield* s.act(['crouch',2],['ready',1.4],['wide',1.4,'laugh']);
    yield* sitDown(s);
    yield 30*slow;
    yield* getUp(s);
    yield* s.act(['wave',1.8]);
    yield* flyOff(s,gull);
    yield* s.act(['ready',3*slow,'sigh']);
  },
};
const headwear={capybara:{p:'capybara-hood'},tanuki:{p:'tanuki-hood'},shark:{p:'shark-hood'},hero:{p:'hero-mask'},
  astronaut:{p:'space-helmet',s:.86},wizard:{p:'wizard-hat',s:1.05,a:.04}};

const costumeIsDue=world=>world.trunk && Date.now()>=world.nextCostume;

// One he has not worn lately. An animal first, and the dress only when little else is left.
function chooseCostume(s) {
  const all=Object.keys(costumes);
  if(s.world.worn.length>=all.length) s.world.worn=[];
  if(!s.world.worn.length) return s.choose(['capybara','tanuki']);
  const left=all.filter(name=>!s.world.worn.includes(name)), others=left.filter(name=>name!=='dress');
  return s.choose(others.length>2 ? others : left);
}

// Behind the palm with it. He is a modest man.
function* changeInto(s,name) {
  const outfit=name==='dress' ? s.choose(['sundress','gown']) : name;
  if(outfit) s.ready(outfit);
  yield* s.go(palmStash.x,palmStash.y);
  s.hidden=true;
  s.hold();
  for(let i=0;i<4;i++) {s.play(i%2 ? 'cloth-snap' : 'palm-rustle');yield 1.1;}
  if(name) s.play('strain');
  yield 1.4;
  s.dress(outfit);
  s.costume=name;
  s.hat=headwear[name] ?? outfits[outfit]?.hat ?? null;
  s.hidden=false;
}

pastimes.set('Something to wear',{
  length:{relaxed:13,lively:10,wild:8},
  // The mirror stands beside the bush, and what he does in it happens on the right half.
  sand:[[290,380],[470,650]],
  when:costumeIsDue,
  *play(s) {
    const slow=unhurried(s), name=s.world.wanted ?? chooseCostume(s);
    s.world.worn.push(name);
    s.world.nextCostume=s.now()+costumeGap(s.random);
    yield* s.go(500,384,-1,.7);
    yield* s.act(['ready',5*slow],['listen',2.4,'huh'],['ready',2*slow]);
    let mirror=null, light=null;
    if(s.world.vanity) {
      mirror=yield* bringOut(s,'vanity',345,354,keepsakeSize.vanity);
      light=s.add('glow',mirror.x,mirror.y-46,{layer:'glow',o:0,draw:vanityGlow,of:mirror});
      s.play('antenna-click');
      yield s.to(light,{o:1},.8);
      yield* s.act(['ready',2*slow]);
    }
    // The costume trunk is behind the palm. He comes out with something over his arm to think about.
    yield* s.stash(['cloth',.95]);
    const glass=mirror ? mirror.x+42 : 350;
    yield* s.go(glass,380,1,.8);
    yield* s.act(['offer',2.6,'huh'],['listen',1.8],['offer',1.4],['ready',1,'laugh']);
    yield* changeInto(s,name);
    yield* s.go(glass,378,-1,.7);
    yield* s.act(['ready',3*slow],['listen',2.4],['ready',1.6,'huh'],['wide',2],['ready',1.6]);
    s.face=1;
    yield* s.act(['ready',1.6]);
    s.face=-1;
    yield* s.act(['ready',1.8],['high',1.6,'laugh'],['ready',2*slow]);
    yield* costumes[name](s);
    yield* s.go(glass,378,-1,.7);
    yield* s.act(['ready',4*slow],['wide',1.8,'sigh'],['wave',1.6],['ready',1.4]);
    yield* changeInto(s,null);
    if(mirror) {
      yield s.to(light,{o:0},.8);
      s.remove(light);
      yield* stow(s,mirror);
    }
    yield* s.go(430,384,1,.7);
    yield* s.act(['ready',3*slow,'sigh']);
  },
});
