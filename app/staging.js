'use strict';

const waterMotions = new Set(['leap','land','drift','wash','breach']);
const handMotions = new Set(['fly','flip','drop','drift','leap','land','build','spark','rise','roll']);

// Orthographic stage with a compressed depth axis. The horizon is fixed by the
// painting; beach-ground objects keep their feet on the same ground plane.
function stageSize(y) {
  return mix(.43,1.05,Math.max(0,Math.min(1,(y-240)/170)));
}

// Where a small animal stands on him, or on something of his. Softer and much smaller than the
// shadow on the sand, and tucked under its feet.
function perchShadow(ctx,x,y,size,opacity=1) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size*9,size*2.6);
  const shade=ctx.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'rgba(52,30,30,'+(.5*opacity)+')');
  shade.addColorStop(.55,'rgba(52,30,30,'+(.3*opacity)+')');
  shade.addColorStop(1,'rgba(52,30,30,0)');
  ctx.fillStyle=shade;
  ctx.beginPath();
  ctx.arc(0,0,1,0,Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function handFor(cue, acting, remaining) {
  const [book,frame]=actingPose(cue,acting,remaining);
  const [offsetX,offsetY]=grips[book][frame];
  return { offsetX,offsetY, book, frame };
}

// Reaction timing is relative to the prop or visitor's arrival, not to the
// start of the overall animation. Leave time to visibly register the event.
function reactingPose(guest,motion,t) {
  if(t<0) return null;
  if(guest==='ufo') {
    if(t<1.2) return ['hands',5];
    if(t<4.6) return ['play',4];
    if(t<7.3) return ['hands',2];
  }
  if(guest==='ship' || guest==='whale') {
    if(t<.8) return ['hands',5];
    if(t<5.5) return ['hands',2];
    if(t<7.5) return ['hands',5];
  }
  if(guest==='fin') {
    if(t<2.3) return ['ground',1];
    if(t<3.2) return ['ground',2];
    return ['ground',1];
  }
  if(guest==='crab' && motion!=='parade') {
    if(t<3.2) return ['ground',0];
    if(t<5.3) return ['ground',2];
  }
  if(motion==='collapse' && t>1.1 && t<3.1) return ['ground',0];
  if(motion==='fly' && t>2.3 && t<5) return ['hands',5];
  return null;
}

function arcPoint(from,to,t,height) {
  const p=Math.min(1,Math.max(0,t));
  return { x:mix(from.x,to.x,p), y:mix(from.y,to.y,p)-Math.sin(Math.PI*p)*height };
}
