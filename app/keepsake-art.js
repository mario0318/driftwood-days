'use strict';

// The larger things he keeps. They are put together from pieces that are already
// painted (planks, stones, fish, his own walk), so they sit with the rest of the
// island. A painted picture of the same name in atlas.js replaces any of them.

const keepsakeInk='#2b2320';

function paintPiece(ctx,name,px,py,w,h,angle=0,filter) {
  const p=paintedObjects.get(name);
  if(!p) return;
  ctx.save();
  ctx.translate(px,py);
  ctx.rotate(angle);
  if(filter) ctx.filter=filter;
  ctx.drawImage(p.image,p.left,p.top,p.width,p.height,-w/2,-h/2,w,h);
  ctx.restore();
}

// A board cut from the middle of the painted plank.
function board(ctx,px,py,w,h,{tone='',upright=false,edge=true}={}) {
  const p=paintedObjects.get('plank');
  ctx.save();
  ctx.beginPath();ctx.rect(px,py,w,h);
  ctx.save();ctx.clip();
  ctx.fillStyle='#8a5a34';ctx.fill();
  if(p) {
    if(upright) {ctx.translate(px+w/2,py+h/2);ctx.rotate(Math.PI/2);ctx.drawImage(p.image,p.left+p.width*.2,p.top+p.height*.36,p.width*.6,p.height*.28,-h/2,-w/2,h,w);}
    else ctx.drawImage(p.image,p.left+p.width*.2,p.top+p.height*.36,p.width*.6,p.height*.28,px,py,w,h);
  }
  ctx.restore();
  if(tone) {ctx.fillStyle=tone;ctx.fill();}
  if(edge) {ctx.strokeStyle=keepsakeInk;ctx.lineWidth=.9;ctx.stroke();}
  ctx.restore();
}

function ball(ctx,px,py,rx,ry,light,dark,line=.8) {
  const tone=ctx.createRadialGradient(px-rx*.35,py-ry*.45,Math.min(rx,ry)*.1,px,py,Math.max(rx,ry)*1.05);
  tone.addColorStop(0,light);tone.addColorStop(1,dark);
  ctx.beginPath();ctx.ellipse(px,py,rx,ry,0,0,7);
  ctx.fillStyle=tone;ctx.fill();
  if(line) {ctx.strokeStyle=keepsakeInk;ctx.lineWidth=line;ctx.stroke();}
}

// Short brush strokes that follow a shape, in two tones.
function brushwork(ctx,count,place,dark,light) {
  ctx.save();
  ctx.lineCap='round';
  for(let i=0;i<count;i++) {
    const [x0,y0,x1,y1]=place((i*.618)%1,(i*.414)%1);
    ctx.globalAlpha=.16+.2*((i*.37)%1);
    ctx.strokeStyle=i%2 ? dark : light;
    ctx.lineWidth=.5+((i*.53)%1)*.7;
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
  }
  ctx.restore();
}

function propeller(ctx,px,py,phase) {
  ctx.save();
  ctx.globalAlpha*=.3+.12*Math.sin(phase*7);
  ctx.fillStyle='#f3f6f2';
  ctx.beginPath();ctx.ellipse(px,py,1.7,15,0,0,7);ctx.fill();
  ctx.restore();
}

const keepsakeArt={
  vanity(ctx) {
    // Round mirror in a frame of lamps, on a dressing table with drawers.
    const warm='rgba(170,74,36,.28)';
    board(ctx,-20,-29,4,29,{tone:warm,upright:true});
    board(ctx,16,-29,4,29,{tone:warm,upright:true});
    board(ctx,-20,-29,14,18,{tone:warm});
    board(ctx,6,-29,14,18,{tone:warm});
    board(ctx,-6,-29,12,6,{tone:'rgba(80,30,16,.4)'});
    for(const [x,y] of [[-13,-24.5],[-13,-15.5],[13,-24.5],[13,-15.5]]) ball(ctx,x,y,1.4,1.1,'#ffe9a8','#a97a2a',.5);
    ctx.strokeStyle=keepsakeInk;ctx.lineWidth=.7;
    for(const x of [-20,6]) {ctx.beginPath();ctx.moveTo(x,-20);ctx.lineTo(x+14,-20);ctx.stroke();}
    board(ctx,-23,-33,46,4.6,{tone:'rgba(255,206,150,.16)'});
    ball(ctx,0,-53,21,20,'#c98a52','#74401f',1.1);
    const glass=ctx.createLinearGradient(-14,-68,14,-38);
    glass.addColorStop(0,'#eefaf8');glass.addColorStop(.45,'#a9cfd6');glass.addColorStop(1,'#6f9fb0');
    ctx.beginPath();ctx.ellipse(0,-53,15.5,14.6,0,0,7);ctx.fillStyle=glass;ctx.fill();
    ctx.strokeStyle='#4a2a17';ctx.lineWidth=.9;ctx.stroke();
    ctx.save();ctx.beginPath();ctx.ellipse(0,-53,15.5,14.6,0,0,7);ctx.clip();
    ctx.strokeStyle='#ffffffa8';ctx.lineWidth=2.4;
    ctx.beginPath();ctx.moveTo(-13,-48);ctx.lineTo(0,-66);ctx.stroke();
    ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(-8,-44);ctx.lineTo(7,-65);ctx.stroke();
    ctx.restore();
    for(let i=0;i<11;i++) {
      const turn=Math.PI*(.86+i*.128);
      ball(ctx,Math.cos(turn)*18.3,-53+Math.sin(turn)*17.4,2,2,'#fffdf0','#e9b765',.5);
    }
    // Scent bottle, brush and a powder pot.
    ball(ctx,-14,-35.4,2.1,2.6,'#ffb9c9','#a83f66',.6);board(ctx,-14.8,-40,1.6,2.2);
    ball(ctx,14,-34.7,3.2,1.9,'#f6f0e2','#a99a86',.6);
    paintPiece(ctx,'shell',8,-34.6,5,4);
  },
  treasure(ctx) {
    const body=ctx.createLinearGradient(-19,-30,17,2);
    body.addColorStop(0,'#c9a26a');body.addColorStop(.5,'#9b7140');body.addColorStop(1,'#5f4123');
    const sack=new Path2D('M-9-31C-25-22-25-2-16 0C-5 2.4 9 2 16 0C25-3 22-23 9-31Z');
    ctx.fillStyle=body;ctx.fill(sack);
    ctx.save();ctx.clip(sack);
    brushwork(ctx,90,(u,v)=>[-22+u*44,-30+v*30,-20+u*41,-26+v*31],'#4c3018','#e7c48c');
    ctx.strokeStyle='#4a2f19a0';ctx.lineWidth=1.1;
    for(const [a,b] of [[-6,-15],[-2,-5],[3,6],[6,14]]) {ctx.beginPath();ctx.moveTo(a,-30);ctx.quadraticCurveTo(b,-20,b*1.1,-7);ctx.stroke();}
    ctx.restore();
    ctx.strokeStyle=keepsakeInk;ctx.lineWidth=1.2;ctx.stroke(sack);
    // Open at the neck, and far too full.
    for(const [x,y,r] of [[-7,-33,3.6],[0,-35,4],[7,-33,3.6],[-3.5,-37,3.4],[3.6,-37.6,3.4],[0,-40,3.1],[-9.5,-30.5,3],[9.5,-30.5,3]]) ball(ctx,x,y,r,r*.8,'#fff1a6','#b87d1d',.7);
    ball(ctx,-5.6,-40,2,2.2,'#ff9aa6','#a3142f',.6);ball(ctx,6.6,-39.5,1.9,2.1,'#a6f0cf','#12794e',.6);
    ctx.strokeStyle='#f3ead8';ctx.lineWidth=1.5;ctx.setLineDash([.1,2.3]);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(8,-33);ctx.quadraticCurveTo(17,-28,13,-17);ctx.stroke();ctx.setLineDash([]);
    ctx.strokeStyle='#6d4a28';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(-11,-29.5);ctx.quadraticCurveTo(0,-26,11,-29.5);ctx.stroke();
    ctx.strokeStyle='#d9b77e';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-10,-30);ctx.quadraticCurveTo(0,-26.8,10,-30);ctx.stroke();
    for(const [x,y] of [[-21,-.5],[20,.4],[25,-.4]]) ball(ctx,x,y,3,1.7,'#ffe98e','#a9701a',.6);
  },
  tablet(ctx,phase,mode) {
    ctx.beginPath();ctx.roundRect(-8.5,-12,17,24,2.2);
    const shell=ctx.createLinearGradient(-8,-12,8,12);
    shell.addColorStop(0,'#79838b');shell.addColorStop(1,'#272d34');
    ctx.fillStyle=shell;ctx.fill();ctx.strokeStyle='#15181c';ctx.lineWidth=1;ctx.stroke();
    const face=ctx.createLinearGradient(-6,-10,7,10);
    if(mode) {face.addColorStop(0,'#d9f3ff');face.addColorStop(1,'#62aee0');}
    else {face.addColorStop(0,'#46545f');face.addColorStop(.5,'#1a2229');face.addColorStop(1,'#0e1317');}
    ctx.fillStyle=face;ctx.fillRect(-6.6,-9.6,13.2,18.6);
    if(mode==='nosim') {
      // A little card with a corner cut off, and a line through it.
      ctx.fillStyle='#fbfdfc';ctx.strokeStyle='#23465c';ctx.lineWidth=.8;
      ctx.beginPath();ctx.moveTo(-3.6,-5.6);ctx.lineTo(1.4,-5.6);ctx.lineTo(3.8,-3.2);ctx.lineTo(3.8,5);ctx.lineTo(-3.6,5);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#e3b04a';ctx.fillRect(-2,-.4,4,3.6);
      ctx.strokeStyle='#cf2f2b';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(-5.3,-7);ctx.lineTo(5.4,6.6);ctx.stroke();
    } else if(mode) {
      for(let i=0;i<6;i++) {ctx.fillStyle=['#f08a4b','#f7d35c','#70c27a','#e7679a','#fff','#4b77c9'][i];ctx.beginPath();ctx.roundRect(-5+i%3*3.7,-7.4+Math.floor(i/3)*4.2,2.7,2.7,.6);ctx.fill();}
    } else {
      ctx.strokeStyle='#b7c8d07a';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-5,3);ctx.lineTo(3,-8.6);ctx.stroke();
    }
    // It has been down there a while.
    ctx.strokeStyle='#3f7a52';ctx.lineWidth=1.5;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-8,9);ctx.quadraticCurveTo(-11.5,12,-9.5,16);ctx.moveTo(-6,11.5);ctx.quadraticCurveTo(-5,15,-7,18);ctx.stroke();
    ball(ctx,7,-10.4,1.6,1.4,'#f0e6d2','#9a8770',.5);
    ctx.fillStyle='#8f9aa2';ctx.beginPath();ctx.arc(0,10.6,.8,0,7);ctx.fill();
  },
  crate(ctx,phase,open) {
    board(ctx,-19,-33,38,33,{tone:'rgba(50,26,12,.45)'});
    if(open) {
      ctx.fillStyle='#1d130c';ctx.fillRect(-16,-31,32,12);
      // Straw packing.
      brushwork(ctx,60,(u,v)=>[-16+u*32,-20+v*3,-20+u*38,-29-v*8],'#9c7a34','#f0d98c');
    } else for(let i=0;i<4;i++) board(ctx,-17+i*8.6,-31,8.2,29,{upright:true});
    if(open) for(let i=0;i<4;i++) board(ctx,-17+i*8.6,-19,8.2,17,{upright:true});
    board(ctx,-20,open ? -21 : -34,40,5.2);
    board(ctx,-20,-5,40,5.2);
    if(!open) {
      board(ctx,-20,-34,5,34,{upright:true});board(ctx,15,-34,5,34,{upright:true});
      ctx.save();ctx.translate(0,-17);ctx.rotate(-.69);board(ctx,-17,-2.4,34,4.8);ctx.restore();
    } else {
      board(ctx,-20,-21,5,21,{upright:true});board(ctx,15,-21,5,21,{upright:true});
      ctx.save();ctx.translate(25,-1);ctx.rotate(-1.02);board(ctx,0,-3,32,5,{});ctx.restore();
    }
    ctx.fillStyle='#4b5157';
    for(const [x,y] of [[-17.5,-2.4],[17.5,-2.4]]) {ctx.beginPath();ctx.arc(x,y,.8,0,7);ctx.fill();}
  },
  parachute(ctx) {
    const gores=8, w=46, base=-6, top=-43;
    ctx.strokeStyle='#e8dfc8c8';ctx.lineWidth=.7;
    for(let i=0;i<=gores;i++) {ctx.beginPath();ctx.moveTo(-w+i*w*2/gores,base);ctx.quadraticCurveTo((-w+i*w*2/gores)*.5,14,(i%2 ? 3 : -3),38);ctx.stroke();}
    for(let i=0;i<gores;i++) {
      const a=-w+i*w*2/gores, b=a+w*2/gores, mid=(a+b)/2;
      ctx.beginPath();
      ctx.moveTo(0,top);
      ctx.bezierCurveTo(a*.72,top+1,a*1.02,top+17,a,base);
      ctx.quadraticCurveTo(mid,base-7,b,base);
      ctx.bezierCurveTo(b*1.02,top+17,b*.72,top+1,0,top);
      ctx.closePath();
      const tone=ctx.createLinearGradient(a,0,b,0), red=i%2===0;
      tone.addColorStop(0,red ? '#8f2a22' : '#b9ab8c');
      tone.addColorStop(.45,red ? '#e2614a' : '#fbf3dd');
      tone.addColorStop(1,red ? '#a63a2c' : '#d0c2a2');
      ctx.fillStyle=tone;ctx.fill();
      ctx.strokeStyle=keepsakeInk;ctx.lineWidth=.8;ctx.stroke();
    }
    const round=ctx.createLinearGradient(0,top,0,base);
    round.addColorStop(0,'#fff6d82e');round.addColorStop(.5,'#0000');round.addColorStop(1,'#2d151547');
    ctx.beginPath();ctx.moveTo(-w,base);ctx.bezierCurveTo(-w*1.04,top-1,w*1.04,top-1,w,base);ctx.closePath();ctx.fillStyle=round;ctx.fill();
  },
  grill(ctx) {
    // A ring of beach stones with a rack across it.
    ctx.fillStyle='#2a1d17';ctx.beginPath();ctx.ellipse(0,-8,23,8,0,0,7);ctx.fill();
    for(let i=0;i<6;i++) paintPiece(ctx,'pebble',-20+i*8,-17,12,11,i,'brightness(.55)');
    for(let i=0;i<4;i++) ball(ctx,-12+i*8,-9,4,2.4,'#ff9d42','#541c12',0);
    for(let i=0;i<6;i++) paintPiece(ctx,'pebble',-23+i*9.2,-4-(i%2),13,11,i*1.7);
    for(const x of [-25,25]) {paintPiece(ctx,'pebble',x,-13,12,10,x);paintPiece(ctx,'pebble',x*.96,-21,11,9,x*2);}
    ctx.lineCap='round';
    for(const [y,w] of [[-25.5,27],[-23.5,28],[-21.5,27]]) {
      ctx.strokeStyle='#1d2024';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(-w,y);ctx.lineTo(w,y);ctx.stroke();
      ctx.strokeStyle='#8d98a0';ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(-w,y-.5);ctx.lineTo(w,y-.5);ctx.stroke();
    }
    ctx.strokeStyle='#24282c';ctx.lineWidth=1.1;
    for(let i=-5;i<=5;i++) {ctx.beginPath();ctx.moveTo(i*5-1.4,-26);ctx.lineTo(i*5+1.4,-21);ctx.stroke();}
  },
  trunk(ctx,phase,open) {
    const tone='rgba(28,54,52,.5)';
    if(open) {
      board(ctx,-22,-44,44,21,{tone:'rgba(20,34,34,.62)'});
      ctx.strokeStyle='#c99b4a';ctx.lineWidth=1.8;ctx.strokeRect(-22,-44,44,21);
      // Sleeves and hems.
      const cloth=paintedObjects.get('cloth'), ratio=cloth ? cloth.height/cloth.width : .8;
      for(const [x,y,w,a,filter] of [[-13,-25,21,.2,'hue-rotate(0deg) sepia(1) saturate(6) hue-rotate(-60deg) brightness(.7)'],[12,-25,22,-.25,'sepia(1) saturate(5) hue-rotate(160deg)'],
        [0,-27,22,.1,'sepia(1) saturate(5) hue-rotate(5deg) brightness(1.1)'],[-17,-21,13,.7,'grayscale(1) brightness(.35)'],[16,-21,13,-.6,'grayscale(1) brightness(1.4)']]) paintPiece(ctx,'cloth',x,y,w,w*ratio,a,filter);
      ctx.beginPath();ctx.moveTo(14,-23);ctx.quadraticCurveTo(27,-22,26,-9);ctx.lineTo(21,-8);ctx.quadraticCurveTo(21,-17,13,-18);ctx.closePath();ctx.fillStyle='#b91c3c';ctx.fill();ctx.strokeStyle=keepsakeInk;ctx.lineWidth=.8;ctx.stroke();
    }
    board(ctx,-22,-20,44,10,{tone});board(ctx,-22,-10,44,10,{tone});
    if(!open) {
      ctx.save();
      const lid=new Path2D('M-22-20V-27Q0-37 22-27V-20Z');
      ctx.save();ctx.clip(lid);board(ctx,-22,-36,44,17,{tone,edge:false});ctx.restore();
      ctx.strokeStyle=keepsakeInk;ctx.lineWidth=1.1;ctx.stroke(lid);ctx.restore();
    }
    const brass=(x,w)=>{const t=ctx.createLinearGradient(x,0,x+w,0);t.addColorStop(0,'#8c6426');t.addColorStop(.4,'#f0cf7c');t.addColorStop(1,'#8c6426');ctx.fillStyle=t;ctx.fillRect(x,open ? -20 : -29.5,w,open ? 20 : 29.5);ctx.strokeStyle=keepsakeInk;ctx.lineWidth=.6;ctx.strokeRect(x,open ? -20 : -29.5,w,open ? 20 : 29.5);};
    brass(-16,3.4);brass(12.6,3.4);
    ball(ctx,0,-18,2.8,3,'#ffe9a0','#9a6d22',.7);
    ctx.fillStyle='#2a1c10';ctx.fillRect(-.5,-18.5,1,2.4);
  },
  'grilled-fish'(ctx) {
    board(ctx,-19,-.9,38,1.9,{});
    paintPiece(ctx,'fish',0,0,29,29*(paintedObjects.get('fish')?.height ?? 1)/(paintedObjects.get('fish')?.width ?? 2),0,'sepia(1) saturate(1.9) hue-rotate(-14deg) brightness(.74)');
    ctx.strokeStyle='#2c120ac0';ctx.lineWidth=1.3;ctx.lineCap='round';
    for(const x of [-6,-1,4]) {ctx.beginPath();ctx.moveTo(x-1.6,-3.6);ctx.lineTo(x+1.6,3.4);ctx.stroke();}
  },
  'palm-mat'(ctx) {
    // Woven palm leaf, seen almost edge on.
    ctx.save();
    ctx.beginPath();ctx.moveTo(-57,-5);ctx.lineTo(53,-6);ctx.lineTo(59,5);ctx.lineTo(-54,6);ctx.closePath();
    const t=ctx.createLinearGradient(0,-6,0,6);t.addColorStop(0,'#8ea651');t.addColorStop(1,'#55702f');
    ctx.fillStyle=t;ctx.fill();ctx.strokeStyle='#2f3d1c';ctx.lineWidth=1;ctx.stroke();ctx.clip();
    for(let i=0;i<30;i++) for(let k=0;k<3;k++) {
      ctx.fillStyle=(i+k)%2 ? '#b4c46e8c' : '#3e58246e';
      ctx.beginPath();ctx.ellipse(-56+i*4,-4+k*4,2.2,1.7,.25,0,7);ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle='#6f8a3c';ctx.lineWidth=1.1;ctx.lineCap='round';
    for(let i=0;i<9;i++) for(const side of [-1,1]) {ctx.beginPath();ctx.moveTo(side*55,-4+i);ctx.lineTo(side*(59+i%3*1.7),-4.6+i*1.1);ctx.stroke();}
  },
  'mat-roll'(ctx) {
    const t=ctx.createLinearGradient(0,-6,0,6);
    t.addColorStop(0,'#a9bf63');t.addColorStop(.5,'#7f9a44');t.addColorStop(1,'#465f27');
    const roll=new Path2D();roll.roundRect(-24,-6,48,12,5);
    ctx.fillStyle=t;ctx.fill(roll);
    ctx.save();ctx.clip(roll);
    brushwork(ctx,70,(u,v)=>[-24+u*48,-6+v*12,-21+u*48,-5+v*12],'#3c5520','#c9d98b');
    ctx.restore();
    ctx.strokeStyle=keepsakeInk;ctx.lineWidth=1;ctx.stroke(roll);
    ball(ctx,21,0,3.6,5.4,'#b8ca78','#5a7433',.8);
    ctx.strokeStyle='#3c5520';ctx.lineWidth=.7;ctx.beginPath();ctx.ellipse(21,0,2,3.2,0,0,7);ctx.stroke();
    ctx.strokeStyle='#d9c08a';ctx.lineWidth=1.5;for(const x of [-13,9]) {ctx.beginPath();ctx.moveTo(x,-6);ctx.quadraticCurveTo(x+2,0,x,6);ctx.stroke();}
  },
  // An old mail plane, flying right with its cargo door open.
  plane(ctx,phase) {
    const skin=ctx.createLinearGradient(0,-12,0,10);
    skin.addColorStop(0,'#e9e2cf');skin.addColorStop(.55,'#b9ad92');skin.addColorStop(1,'#6f6553');
    const red=ctx.createLinearGradient(0,-26,0,4);
    red.addColorStop(0,'#d2543f');red.addColorStop(1,'#7c241b');
    const part=(path,fill)=>{const shape=new Path2D(path);ctx.fillStyle=fill;ctx.fill(shape);ctx.strokeStyle=keepsakeInk;ctx.lineWidth=.9;ctx.stroke(shape);return shape;};
    part('M-49-5L-58-25Q-50-28-44-24L-32-7Z',red);
    part('M-52-4L-66-7Q-67-3-62-1L-44 1Z','#97896e');
    const hull=part('M-54-4C-40-13-8-15 22-13C38-12 48-5 48 0C47 6 36 9 20 9C-6 10-30 5-54-1Z',skin);
    ctx.save();ctx.clip(hull);
    ctx.fillStyle='#a53a2b';ctx.fillRect(-56,-2.6,106,3.2);
    brushwork(ctx,70,(u,v)=>[-54+u*100,-13+v*22,-47+u*100,-13+v*22],'#5f5442','#fff9e6');
    ctx.restore();
    part('M-20 1H-6V8.6L-19 7Z','#241d18');
    const glass=ctx.createLinearGradient(0,-12,0,-4);glass.addColorStop(0,'#dff4f7');glass.addColorStop(1,'#4d7f92');
    part('M25-12.6Q37-11 42-5L27-5Z',glass);
    for(const x of [-34,-25,2,11]) ball(ctx,x,-6,1.9,2,'#cdeaf0','#3f6b7c',.6);
    part('M-14-3L-32 13Q-29 18-20 17L14 1Z',red);
    part('M-2 6Q10 3 20 7Q22 12 14 13Q2 14-3 10Z','#8a7d66');
    propeller(ctx,50,0,phase);
    ball(ctx,48.6,0,2.3,2.6,'#e66c50','#701d15',.7);
  },
  // He is made of the same stuff as the castaway, only less of it.
  'ghost-pirate'(ctx,phase) {
    const steps=ghostFrames();
    if(!steps) return;
    const {image,w,h,foot,hat}=steps[Math.floor(phase*.55)%steps.length];
    ctx.scale(-1,1);
    ctx.drawImage(image,-foot.x,-foot.y,w,h);
    ctx.translate(hat.x-foot.x,hat.y-foot.y);
    if(renderPaintedObject(ctx,'ghost-hat',0)) return;
    const felt=ctx.createLinearGradient(0,-14,0,2);
    felt.addColorStop(0,'#d7fff0e6');felt.addColorStop(1,'#4fae9ee0');
    ctx.beginPath();
    ctx.moveTo(-17,0);ctx.quadraticCurveTo(-13,-15,0,-15);ctx.quadraticCurveTo(13,-15,17,0);
    ctx.quadraticCurveTo(0,-7,-17,0);ctx.closePath();
    ctx.fillStyle=felt;ctx.fill();ctx.strokeStyle='#1d5a58d0';ctx.lineWidth=1.1;ctx.stroke();
    ctx.fillStyle='#f2fffa';ctx.beginPath();ctx.arc(0,-9.6,2.1,0,7);ctx.fill();
    ctx.strokeStyle='#f2fffa';ctx.lineWidth=1;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-3.4,-7.4);ctx.lineTo(3.4,-5);ctx.moveTo(3.4,-7.4);ctx.lineTo(-3.4,-5);ctx.stroke();
  },
};
// For the crab's game of chess.
keepsakeArt['pawn-pale']=ctx=>drawPawn(ctx,0,0,'#fff1bd');
keepsakeArt['pawn-dark']=ctx=>drawPawn(ctx,0,0,'#4a4256');
// What he cuts out of the pie, and what is left of it afterwards.
keepsakeArt['pie-slice']=ctx=>{
  ctx.lineJoin='round';ctx.strokeStyle='#5b3216';ctx.lineWidth=.9;
  ctx.fillStyle='#8d3b22';ctx.beginPath();ctx.moveTo(-8,-1);ctx.lineTo(6,-3.6);ctx.lineTo(6,2);ctx.lineTo(-7.4,2.4);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#d99a4e';ctx.beginPath();ctx.moveTo(-8.4,-1);ctx.quadraticCurveTo(-1,-6.4,5.6,-7.4);ctx.quadraticCurveTo(8.6,-6.4,7,-3.4);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#b9742f';ctx.beginPath();ctx.moveTo(6,-4);ctx.quadraticCurveTo(9,-4.4,8,-.6);ctx.lineTo(6,2);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#f0bd74';ctx.beginPath();ctx.ellipse(.6,-4.6,2.6,.8,-.24,0,7);ctx.fill();
};
// Empty, and just his size.
keepsakeArt['pie-tin']=ctx=>drawProp(ctx,'pie',0,0,1,0,1,0,1);
// One turn of the flag round him: a strip of it as seen from the front, with its folds.
keepsakeArt['flag-band']=ctx=>{
  ctx.lineJoin='round';
  ctx.fillStyle='#c23327';ctx.strokeStyle='#5b1712';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(-17,-7);ctx.quadraticCurveTo(0,-1.4,17,-6);ctx.quadraticCurveTo(19,-1,16.6,5);ctx.quadraticCurveTo(0,9.6,-16.6,4);ctx.quadraticCurveTo(-19,-1,-17,-7);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle='#8e211a';ctx.lineWidth=.9;
  for(const [a,b,c,d] of [[-15,-2.6,-3,1.6],[-8,4.6,6,4.4],[2,-.6,15,-2.4]]) {ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo((a+c)/2,(b+d)/2+1.6,c,d);ctx.stroke();}
  ctx.strokeStyle='#e4604c';ctx.beginPath();ctx.moveTo(-12,-4.4);ctx.quadraticCurveTo(-2,-.8,9,-3.2);ctx.stroke();
};
// The arm that lives in a bottle: the painted one, without the water round its foot and drawn in there to the width of the neck.
let bottleArm=null;
keepsakeArt['bottle-arm']=ctx=>{
  const art=paintedObjects.get('tentacle');
  if(!art) return drawProp(ctx,'tentacle',0,0,1,0,1,0);
  const {left,top,width:w,height:h}=art, by=art.displayWidth/w, foot=Math.round(h*.85);
  if(!bottleArm) {
    const whole=document.createElement('canvas'), out=document.createElement('canvas');
    whole.width=out.width=w;whole.height=out.height=h;
    const from=whole.getContext('2d'), pen=out.getContext('2d'), middle=w*art.anchorX;
    from.drawImage(art.image,left,top,w,h,0,0,w,h);
    const {data}=from.getImageData(0,0,w,h), picture=pen.createImageData(w,h), thin=picture.data;
    for(let y=0;y<foot;y++) {
      let a=w, b=0;
      for(let x=0;x<w;x++) if(data[(y*w+x)*4+3]>90) {a=Math.min(a,x);b=x;}
      if(b<=a) continue;
      // Every point is the middle of all that is squeezed into it.
      const low=ease((y/foot-.42)/.58), wide=1-low*(1-4.6/by/(b-a)), centre=(a+b)/2, at=centre+(middle-centre)*low;
      for(let x=0;x<w;x++) {
        const from=Math.round(centre+(x-at)/wide), to=Math.max(from+1,Math.round(centre+(x+1-at)/wide)), sum=[0,0,0,0];
        for(let i=Math.max(0,from);i<Math.min(w,to);i++) {
          const o=(y*w+i)*4, alpha=data[o+3];
          for(let n=0;n<3;n++) sum[n]+=data[o+n]*alpha;
          sum[3]+=alpha;
        }
        if(sum[3]) for(let n=0;n<4;n++) thin[(y*w+x)*4+n]=n<3 ? sum[n]/sum[3] : sum[3]/(to-from);
      }
    }
    pen.putImageData(picture,0,0);
    bottleArm=out;
  }
  ctx.drawImage(bottleArm,-art.anchorX*art.displayWidth,-foot*by,w*by,h*by);
};
keepsakeArt['tablet-on']=(ctx,phase)=>keepsakeArt.tablet(ctx,phase,'on');
keepsakeArt['tablet-nosim']=(ctx,phase)=>keepsakeArt.tablet(ctx,phase,'nosim');
keepsakeArt['crate-open']=(ctx,phase)=>keepsakeArt.crate(ctx,phase,true);
keepsakeArt['trunk-open']=(ctx,phase)=>keepsakeArt.trunk(ctx,phase,true);

let ghostWalk=null;
function ghostFrames() {
  if(ghostWalk) return ghostWalk;
  const walk=patterns[0];
  if(!walk) return null;
  ghostWalk=walk.frames.filter((_,i)=>i%3===0).map(frame=>{
    const {sx,sy,sw,sh,drawScale}=frame, canvas=document.createElement('canvas');
    canvas.width=sw;canvas.height=sh;
    const paint=canvas.getContext('2d');
    paint.filter='grayscale(1) brightness(1.35) contrast(.92)';
    paint.drawImage(walk.sheet,sx,sy,sw,sh,0,0,sw,sh);
    paint.filter='none';
    paint.globalCompositeOperation='multiply';
    paint.fillStyle='#9ff0dc';paint.fillRect(0,0,sw,sh);
    paint.globalCompositeOperation='destination-in';
    paint.drawImage(walk.sheet,sx,sy,sw,sh,0,0,sw,sh);
    // No feet to speak of.
    const fade=paint.createLinearGradient(0,0,0,sh);
    fade.addColorStop(0,'#000');fade.addColorStop(.62,'#000');fade.addColorStop(.97,'#0000');
    paint.fillStyle=fade;paint.fillRect(0,0,sw,sh);
    const {foot}=frame.anchors, pixels=walkPixels(walk.sheet,frame);
    return {image:canvas,w:sw*drawScale,h:sh*drawScale,foot:{x:foot.x*drawScale,y:foot.y*drawScale},hat:{x:pixels.x*drawScale,y:pixels.y*drawScale}};
  });
  return ghostWalk;
}

// The middle of his hair in one walking frame.
function walkPixels(sheet,{sx,sy,sw,sh}) {
  const canvas=document.createElement('canvas');
  canvas.width=sw;canvas.height=sh;
  const paint=canvas.getContext('2d',{willReadFrequently:true});
  paint.drawImage(sheet,sx,sy,sw,sh,0,0,sw,sh);
  const data=paint.getImageData(0,0,sw,sh).data;
  let top=-1, left=sw, right=0;
  for(let y=0;y<sh;y++) for(let x=0;x<sw;x++) if(data[(y*sw+x)*4+3]>128) {
    if(top<0) top=y;
    if(y<top+sh*.13) {left=Math.min(left,x);right=Math.max(right,x);}
  }
  return {x:(left+right)/2,y:top+sh*.1};
}
