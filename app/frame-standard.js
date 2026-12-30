'use strict';

// One size, one build, one palette and one place for the feet, for every painting of him.
//
// The sheets were painted at different times and he came out larger, smaller or slimmer on some of them. This is the
// only place that evens them out. Everything measured on a painting (hands, fingers, the top of his hair, rod tips,
// tails) stays in the numbers it was measured in, "painted units", and is carried along by the same row, so a picture
// and what he holds in it cannot drift apart. Don't scale a frame anywhere else.
//
// Each frame is [wide, tall, shift]:
//   wide, tall  how much the painting is stretched about his feet. Keep them equal unless he really is slimmer or taller
//               than the standard on that painting, and never more than .05 apart.
//   shift       stage units he moves forward so that his feet land where the pictures around it have them.
//   heads       [x,y,turn,grow] for a frame whose head was painted too large or too small for his body: the middle of his face in
//               painted units, how far it tips, and what it takes to make it the standard size. It grows out of his neck, once, at
//               load, and hands and hats that are near it go along (headWarp).
// "painted" is the size the hands and heads of a frame were measured at, next to the rest of its sheet. It only differs
// from 1 on four old frames. A new frame is measured at 1.
//
// The result is measured on the finished pictures.
const frameStandard={
  // Measured on the standing picture, hands 0, which is the standard and stays at [1,1,0].
  head:1, headTolerance:.01, walkTolerance:.017, bend:.05, eyeHeight:69, eyeTolerance:1.5,
  // Pictures in which he stands up straight and looks ahead, so his eyes are level.
  upright:['hands0','moveArms0','play1'],
  // How far his soles may be from the sand, how much haze a cut-out may leave round him in square units, and how far the
  // middle of a colour may be from the standing picture's.
  floorTolerance:1.2, haze:6,
  // His sash has few pixels, and most of them are in his own shade when he sits or lies.
  medianTolerance:{skin:22,hair:18,sash:60,shirt:20,trousers:17},
  // The brighter side of each material (its 75th percentile), and how far a sheet may be from it.
  palette:{skin:[228,131,76],hair:[115,51,32],sash:[195,40,33],shirt:[233,200,147],trousers:[76,85,118]},
  paletteTolerance:14,
  // How light he is 1, 2, 3 ... pixels in from his edge on the standing sheet, and the size it is drawn at. Every sheet is
  // brought to this line at load, so his outline is equally dark and thick in all of them.
  outline:{scale:.17872,light:[43,33,55,88,100]}, lineTolerance:12, looseTolerance:20,
  sheets:{
    hands:{file:'assets/hands.png',pivots:[263,725,1263,275,728,1267],height:.45,frames:[[1,1,0],[1,1,0],[1,1,0],[1,1,0],[1,1,0],[1,1,0]],
      heads:{1:[17.9,-57.1,0.14,0.991],2:[-1.3,-67.1,-0.14,1.006],5:[0.4,-69.2,-0.21,0.986]}},
    play:{file:'assets/play.png',pivots:[263,770,1279,225,767,1279],height:.45,frames:[[1,1,0],[1,1,0],[1,1,0],[0.99,0.99,0],[0.99,0.99,0],[1,1,0]],
      heads:{0:[0.1,-69.7,0.01,1.019],1:[-0.1,-69.9,-0.02,1.031],2:[0.4,-69.3,0,1.057],3:[5.9,-70.5,0,1.034],4:[-1.5,-70.4,-0.03,1.057],5:[1.8,-69.4,-0.04,1.005]}},
    // The raised fist in the lower left starts a few rows above the middle of the sheet.
    ground:{file:'assets/ground.png',pivots:[234,731,1202,235,744,1269],height:.60,rows:[0,504/1024,1],
      frames:[[0.955,0.955,0],[0.985,0.985,0],[0.945,0.945,0],[0.975,0.975,0],[0.985,0.985,0],[0.985,0.985,0]],
      heads:{1:[-2,-44.2,0.24,0.978],2:[5.4,-45.5,0.12,0.971]}},
    moveDown:{file:'assets/move-down-v3.png',pivots:[260,735,1284,260,772,1284],height:.45,painted:[1,1,1,.94,.9,.86],
      frames:[[0.915,0.915,3],[0.88,0.88,2.5],[0.875,0.875,5],[0.945,0.945,5],[0.965,0.965,4],[0.985,0.985,3]],
      heads:{0:[11.2,-69.6,0.12,1.017],1:[15,-59.6,0.26,1.013],2:[6.5,-48.8,0.36,1.011],3:[10.2,-56.8,0.21,1.017],4:[3.8,-51.3,0.18,1.018],5:[-5.6,-45.8,0.1,1.045]}},
    moveArms:{file:'assets/move-arms.png',pivots:[256,741,1233,257,738,1249],height:.45,frames:[[0.985,0.985,0],[0.985,0.985,0],[0.99,0.99,0],[0.985,0.985,0],[0.985,0.985,0],[0.98,0.98,0]],
      heads:{0:[0.5,-70.4,-0.02,1.016],1:[-0.3,-70.5,-0.04,1.035],2:[5.1,-69.6,-0.06,1.026],3:[-0.4,-70.3,-0.05,1.015],5:[0,-70.7,-0.1,1.011]}},
    moveWork:{file:'assets/move-work.png',pivots:[250,717,1245,240,712,1219],height:.45,frames:[[0.95,0.95,0],[0.985,0.985,0],[0.97,0.97,0],[0.97,0.97,0],[0.97,0.97,0],[0.99,0.99,0]],
      heads:{1:[17.1,-64.6,0.07,1.022],2:[7.2,-65.7,0.19,0.995],5:[18,-63,0.12,1.01]}},
    movePull:{file:'assets/move-pull.png',pivots:[281,793],sheetWidth:1024,height:.9,columns:[0,.5,1],rows:[0,1],frames:[[0.97,0.97,0],[0.97,0.97,0]],
      heads:{0:[0.8,-67.7,0.05,0.995],1:[-11.2,-70,-0.19,0.995]}},
    moveRest:{file:'assets/move-rest.png',pivots:[230,740,1254,275,742,1260],height:.52,painted:[1,1,1,1.15,1,1],
      frames:[[0.921,0.921,-3],[0.92,0.92,-1],[0.91,0.91,2],[0.924,0.924,1],[0.92,0.92,0],[1.035,1.035,-3]],
      heads:{2:[4.3,-46.6,0.22,0.992],5:[4.4,-61.7,-0.05,1.004]}},
    fishing:{file:'assets/fishing.png',pivots:[262,740,1230,1800],sheetWidth:2160,height:.85,
      columns:[0,455/2160,980/2160,1665/2160,1],rows:[0,1],frames:[[1.02,1.01,0],[1.015,1.015,0],[1.06,1.055,0],[1.055,1.03,0]],
      heads:{0:[5.9,-67.3,0.04,1.012],2:[5.4,-64.7,-0.13,1.036],3:[1.9,-68.1,0.04,1.022]},
      // The cast tip extends over the next cell. Keep it with the casting pose,
      // then omit the painted dangling bobber where the live line takes over.
      fragments:{2:[[980,0,717,72],[980,72,685,640]],3:[[1665,77,495,351],[1665,428,440,284]]}},
    // These two are drawn by the walking code, which has no use for a stretch. They were painted to the standard.
    front:{file:'assets/turn-front.png',columns:[0,1],rows:[0,1]},
    walk:{file:'assets/walk-cycle.png',peel:2},
  },
};

// Animals are the same size in every scene and in every painting of them. "wide" is the painted width in stage units at
// size 1, "stands" the spot of the painting that is put down where a script places the animal, and "looks" the way it
// faces as painted. The gull has two paintings, and the flying one spreads its wings, so the two widths make its body
// equally large. Both stand on their feet, so it lands without a jump. "drop" is how far those feet are below the middle
// of the flying gull, where the short scenes put it.
const creatureStandard={
  bird:{wide:42,stands:[.37,.98],looks:1,drop:10},
  'gull-rest':{wide:23,stands:[.6,.97],looks:1},
  crab:{wide:29,stands:[.5,.88]},
  turtle:{wide:35,stands:[.5,.8],looks:1},
  whale:{wide:97,stands:[.5,.72],looks:1},
  // The fin leans back, away from where the shark is going.
  fin:{wide:37,stands:[.5,.91],looks:-1},
  jelly:{wide:31,stands:[.5,.37]},
};
const creatureArt=name=>{const {wide,stands:[along,down]}=creatureStandard[name];return [name,wide,down,along];};

function frameFit(sheet,frame) {
  return frameStandard.sheets[sheet]?.frames?.[frame] ?? [1,1,0];
}
// Where a spot of a painting goes when his head is brought to size. All of the head goes, and it runs out over his shoulders.
function headWarp([hx,hy,turn,grow],[px,py]) {
  const c=Math.cos(turn), n=Math.sin(turn), nx=hx-4*c-13*n, ny=hy-4*n+13*c;
  const from=Math.hypot(px-(hx-4*c+2*n),py-(hy-4*n-2*c)), p=Math.max(0,Math.min(1,(from-13)/11)), by=(grow-1)*(1-p*p*(3-2*p));
  return [px+(px-nx)*by,py+(py-ny)*by];
}
// A spot measured on a painting, where it is on the stage.
function fitPoint(sheet,frame,spot) {
  const [wide,tall,shift]=frameFit(sheet,frame), head=frameStandard.sheets[sheet]?.heads?.[frame], [px,py]=head ? headWarp(head,spot) : spot;
  return [px*wide+shift,py*tall];
}
// Draws in painted units from here on.
function fitCanvas(ctx,sheet,frame) {
  const [wide,tall,shift]=frameFit(sheet,frame);
  if(shift) ctx.translate(shift,0);
  if(wide!==1 || tall!==1) ctx.scale(wide,tall);
}

// Hands, fingers and heads follow their paintings. Runs once, before anything reads them.
(function fitMeasurements() {
  const seen=new Set();
  const fitGrip=(sheet,frame,grip)=>{
    if(!grip || seen.has(grip)) return;
    seen.add(grip);
    for(const key of ['fist','palm','under']) if(grip[key]) grip[key]=fitPoint(sheet,frame,grip[key]);
    if(grip.cover) grip.cover=grip.cover.map(at=>fitPoint(sheet,frame,at));
    for(const part of ['eye','ear']) fitGrip(sheet,frame,grip[part]);
  };
  for(const [sheet,{frames}] of Object.entries(frameStandard.sheets)) (frames ?? []).forEach((_,frame)=>{
    if(grips[sheet]?.[frame]) grips[sheet][frame]=fitPoint(sheet,frame,grips[sheet][frame]);
    fitGrip(sheet,frame,poseGrips[sheet+frame]);
    if(sheet==='fishing') rodTips[frame]=fitPoint(sheet,frame,rodTips[frame]);
  });
  // The pictures of him resting are put together from ground 5 and 1.
  for(const frame in restingLooks) grips.ground[frame]=grips.ground[5].slice();
  for(const [name,[sheet,frame]] of Object.entries(storyPoses)) storyHeads[name]=fitPoint(sheet,restingLooks[frame] && sheet==='ground' ? 5 : frame,storyHeads[name]);
})();
// Where a tail starts, by the name of the pose. costumes.js loads later, so shore.js asks for this.
function fitTails(tails) {
  for(const name in tails) {
    const [sheet,frame]=storyPoses[name];
    tails[name]=fitPoint(sheet,restingLooks[frame] && sheet==='ground' ? 5 : frame,tails[name]);
  }
}

// Every painting of him except the walk, which brings its own landmarks.
function loadStandardBook(name) {
  const {file,pivots,sheetWidth=1536,height=null,rows=[0,.5,1],columns=[0,1/3,2/3,1],fragments,peel,painted,frames,heads}=frameStandard.sheets[name];
  const landmarks=name==='hands' ? {landmarks:castawayLandmarks.idle,referenceBodyHeight:castawayLandmarks.standingHeight} : {};
  return loadFlipbook(file,columns,pivots?.map(x=>x/sheetWidth) ?? null,height,rows,{fragments,painted,outline:frameStandard.outline,peel,fits:frames,heads,palette:frameStandard.palette,...landmarks});
}
