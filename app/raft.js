'use strict';

// The raft, lifted off the painting so it can ride the water. Its bow rests on the sand, so
// it mostly pivots there while the stern lifts and settles. The sail is its own piece.
const raftBox=[755.02,265.84,135.5,110.24];
// Where the sea meets the logs. It stays level while the raft moves behind it.
const raftWaterline=[[900,364],[884,366],[858,368.4],[836,371],[826,369.6],[814,366.4],[800,362.6],[784,359],[772,357.8],[764,356],[754,353]];
let raftSheet, raftReflection, raftWaves, raftSail;
let raftPose={x:0,roll:0,heave:0,pivot:768,phase:0,wind:.16};

function rigRaft(sheet) {
  raftSheet=sheet;
  if(typeof document==='undefined' || !document.createElement) return;
  const w=sheet.naturalWidth/2, h=sheet.naturalHeight, scale=w/raftBox[2];
  const canvas=tall=>{
    const layer=document.createElement('canvas');
    layer.width=w;layer.height=tall;
    return layer;
  };
  raftSail={rows:canvas(h),cloth:canvas(h),scale};
  // Upside down, squashed, and fading with depth and toward the beach.
  raftReflection=canvas(Math.round(58*scale));
  const paint=raftReflection.getContext('2d');
  const deep=raftReflection.height;
  paint.save();
  paint.translate(0,(366-raftBox[1])*.6*scale);
  paint.scale(1,-.6);
  for(const left of [0,w]) paint.drawImage(sheet,left,0,w,h,0,0,w,h);
  paint.restore();
  paint.globalCompositeOperation='source-atop';
  paint.fillStyle='rgba(20,120,150,.34)';
  paint.fillRect(0,0,w,deep);
  paint.globalCompositeOperation='destination-in';
  const down=paint.createLinearGradient(0,0,0,deep);
  down.addColorStop(0,'rgba(0,0,0,.62)');down.addColorStop(.25,'rgba(0,0,0,.4)');down.addColorStop(.75,'rgba(0,0,0,.18)');down.addColorStop(1,'rgba(0,0,0,0)');
  paint.fillStyle=down;
  paint.fillRect(0,0,w,deep);
  const across=paint.createLinearGradient(40*scale,0,62*scale,0);
  across.addColorStop(0,'rgba(0,0,0,0)');across.addColorStop(1,'#000');
  paint.fillStyle=across;
  paint.fillRect(0,0,w,deep);
}

function poseRaft(phases,weather,slid) {
  const sea=phases.oceanWave, x=slid?.x ?? 0, afloat=ease(x/22);
  const swell=.65*Math.sin(sea*.79)+.35*Math.sin(sea*1.27+1);
  const rough=.7+1.1*weather.wind;
  raftPose={x,wind:weather.wind,phase:sea,
    roll:-(swell*.6+.15)*rough*mix(.0165,.026,afloat),
    heave:Math.sin(sea*.79-1.1)*rough*mix(.15,1.1,afloat),
    pivot:mix(768,823,afloat)};
}

// Where a spot on the painted raft is at this moment.
function raftPoint(px,py) {
  const {x,roll,heave,pivot}=raftPose, c=Math.cos(roll), s=Math.sin(roll);
  const dx=px-pivot, dy=py-360;
  return [pivot+dx*c-dy*s+x,360+dx*s+dy*c+heave];
}

function drawRaftReflection(ctx) {
  if(!raftReflection) return;
  const [left,,w]=raftBox, {x,phase,roll}=raftPose;
  // The rows are laid side by side on a sheet of their own first. Drawn straight onto the sea they would overlap a little,
  // and as they are half clear every seam would show as a line.
  const {width:wide,height:high}=raftReflection, scale=wide/w, room=Math.ceil(8*scale), row=2;
  raftWaves??=Object.assign(document.createElement('canvas'),{width:wide+room*2,height:high});
  const pen=raftWaves.getContext('2d');
  pen.clearRect(0,0,raftWaves.width,high);
  for(let y=0;y<high;y+=row) {
    const i=y/high*29, tall=Math.min(row,high-y), ripple=Math.sin(phase*1.7+i*.9)*.7+Math.sin(phase*2.6-i*1.7)*.5;
    pen.drawImage(raftReflection,0,y,wide,tall,room+(ripple*(.5+i*.07)-roll*i*2)*scale,y,wide,tall);
  }
  ctx.drawImage(raftWaves,left+x-room/scale,368,w+room*2/scale,58);
}

// The cloth is tied at the yard, the boom and the mast, so the middle and the loose edge move.
function drawSail(ctx) {
  const [left,top,w,h]=raftBox, sheetWidth=raftSheet.naturalWidth/2, sheetHeight=raftSheet.naturalHeight;
  if(!raftSail) {
    ctx.drawImage(raftSheet,sheetWidth,0,sheetWidth,sheetHeight,left,top,w,h);
    return;
  }
  const {rows,cloth,scale}=raftSail, {phase,wind}=raftPose;
  const flap=.5+4.6*wind, fill=2*wind;
  const first=Math.floor((284-top)*scale), last=Math.ceil((338-top)*scale);
  let paint=rows.getContext('2d');
  paint.clearRect(0,0,rows.width,rows.height);
  for(let y=first;y<last;y++) {
    const v=(y-first)/(last-first);
    const tied=v<.6 ? mix(821,818,v/.6) : mix(818,809,(v-.6)/.4);
    const from=(tied-left)*scale, span=(859-tied)*scale;
    const push=Math.sin(Math.PI*v)*(fill+flap*(.62*Math.sin(phase*1.9-v*4.2)+.38*Math.sin(phase*3.1-v*7.5+2)))*scale;
    paint.drawImage(raftSheet,sheetWidth+from-6,y,span+6,1,from-6,y,span+6+push,1);
  }
  paint=cloth.getContext('2d');
  paint.globalCompositeOperation='source-over';
  paint.clearRect(0,0,cloth.width,cloth.height);
  const start=Math.floor((806-left)*scale), end=Math.ceil((866-left)*scale);
  for(let x=start;x<end;x++) {
    const u=(x-start)/(end-start);
    const lift=Math.sin(Math.PI*Math.min(1,Math.max(0,(u-.12)/.6)))*flap*.42*Math.sin(phase*2.2-u*4)*scale;
    paint.drawImage(rows,x,first,1,last-first,x,first,1,last-first+lift);
  }
  // Folds travel across it as it fills.
  paint.globalCompositeOperation='source-atop';
  const fold=paint.createLinearGradient(start,first,end,first+(last-first)*.5);
  for(let i=0;i<=8;i++) {
    const shade=Math.sin(phase*1.9-i*1.15)*Math.min(1,.35+wind);
    fold.addColorStop(i/8,shade>0 ? 'rgba(120,84,52,'+shade*.17+')' : 'rgba(255,252,236,'+-shade*.2+')');
  }
  paint.fillStyle=fold;
  paint.fillRect(0,0,cloth.width,cloth.height);
  ctx.drawImage(cloth,left,top,w,h);
}

// "shape" lays down only the raft as it is now, without its foam, to hide what is behind it. "still" is the raft at rest.
function drawRaft(ctx,part) {
  if(!raftSheet) return;
  if(part==='still') {
    const [left,top,w,h]=raftBox, half=raftSheet.naturalWidth/2;
    for(const from of [0,half]) ctx.drawImage(raftSheet,from,0,half,raftSheet.naturalHeight,left,top,w,h);
    return;
  }
  const [left,top,w,h]=raftBox, {x,roll,heave,pivot,phase,wind}=raftPose;
  const line=raftWaterline.map(([px,py],i)=>[px+x,py+Math.sin(phase*1.5+i*1.3)*.35]);
  ctx.save();
  ctx.beginPath();
  polygon(ctx,[[740+x,240],[910+x,240],...line]);
  ctx.clip();
  ctx.translate(pivot+x,360+heave);
  ctx.rotate(roll);
  ctx.translate(-pivot,-360);
  const sheetWidth=raftSheet.naturalWidth/2;
  ctx.drawImage(raftSheet,0,0,sheetWidth,raftSheet.naturalHeight,left,top,w,h);
  if(part && raftSail) ctx.drawImage(raftSail.cloth,left,top,w,h);
  else drawSail(ctx);
  ctx.restore();
  if(part) return;
  // Water breaks along the logs, more as they settle into it.
  ctx.save();
  ctx.lineCap='round';
  const settle=.5+.5*Math.sin(phase*.79);
  for(let i=1;i<line.length-1;i++) {
    const [ax,ay]=line[i], [bx,by]=line[i+1];
    for(let k=0;k<3;k++) {
      const show=Math.sin(phase*(1.1+k*.23)+i*2.1+k*1.9);
      if(show<=0) continue;
      const a=(k+.1)/3, b=(k+.45+show*.45)/3;
      ctx.strokeStyle='rgba(238,252,248,'+show*(.34+.3*settle+.25*wind)+')';
      ctx.lineWidth=.8+show*.7;
      ctx.beginPath();
      ctx.moveTo(mix(ax,bx,a),mix(ay,by,a)+.5);
      ctx.lineTo(mix(ax,bx,b),mix(ay,by,b)+.6);
      ctx.stroke();
    }
  }
  ctx.restore();
}
