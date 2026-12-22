'use strict';

// Timing is in seconds after arrival. Every track has held anticipation and
// recovery poses. The endpoint can hold while the separate event plays out.
const tracks = {
  sit:      [[0,'ground',0],[.34,'ground',1],[3.8,'ground',2],[4.5,'ground',1]],
  work:     [[0,'ground',0],[.35,'ground',3],[.85,'ground',4],[1.2,'ground',3],[1.5,'ground',4],[1.9,'ground',3],[2.23,'ground',4]],
  push:     [[0,'hands',0],[.38,'hands',1],[1.18,'hands',0],[1.56,'hands',1]],
  reach:    [[0,'hands',0],[.45,'hands',1],[1.45,'hands',0],[2.2,'hands',1]],
  throw:    [[0,'hands',0],[.36,'hands',3],[1.85,'hands',3],[2.20,'hands',4],[2.68,'hands',1],[3.14,'hands',0]],
  listen:   [[0,'hands',0],[.4,'hands',1],[1.1,'play',5],[4.8,'hands',0]],
  kite:     [[0,'hands',1],[.48,'hands',2],[1.44,'hands',1],[2.22,'hands',2],[4.2,'hands',5]],
  nap:      [[0,'ground',0],[.38,'ground',1],[1.2,'ground',5]],
  crouch:   [[0,'hands',0],[.42,'ground',0],[2.5,'ground',2],[3.7,'ground',0]],
  balance:  [[0,'hands',0],[.54,'play',1],[1.16,'play',3],[4.2,'play',1],[4.8,'play',3]],
  speak:    [[0,'hands',0],[.35,'play',0],[1.0,'play',1],[1.48,'play',0],[2.22,'hands',1],[2.8,'play',0]],
  conduct:  [[0,'play',1],[.34,'play',2],[.61,'play',1],[.96,'play',2],[1.34,'play',1],[1.59,'play',2],[1.86,'play',1],[2.20,'play',2],[2.62,'play',1],[2.95,'play',2],[3.4,'play',1]],
  wave:     [[0,'hands',0],[.48,'hands',2],[1.1,'play',2],[1.6,'hands',2],[2.1,'play',2],[2.48,'hands',2],[3.12,'hands',5]],
  look:     [[0,'hands',0],[.36,'hands',5],[1.28,'play',5],[3.75,'hands',5]],
  offer:    [[0,'hands',0],[.5,'play',4],[1.05,'hands',1],[1.62,'play',4]],
  juggle:   [[0,'play',4],[.33,'hands',2],[.68,'play',4],[1.02,'play',2],[1.38,'play',4],[1.72,'hands',2],[2.06,'play',4],[2.4,'play',2],[2.75,'play',4]],
};

// Hand positions are relative to the shared floor anchor at display scale.
const grips = {
  moveDown: [[20,-38],[29,-12],[19,-4],[28,-25],[27,-18],[-23,-2]],
  moveArms: [[28,-62],[15,-73],[25,-78],[22,-74],[28,-57],[25,-53]],
  moveWork: [[-27,-67],[31,-64],[27,-56],[-13,-75],[26,-54],[32,-57]],
  moveRest: [[8,-28],[8,-28],[8,-28],[4,-52],[12,-48],[12,-73]],
  hands: [[9,-40],[41,-51],[22,-81],[-23,-69],[42,-56],[12,-79]],
  ground: [[20,-3],[13,-33],[34,-38],[-1,-60],[12,-8],[12,-19],[12,-19],[12,-19],[12,-19],[12,-19]],
  play: [[15,-62],[33,-61],[21,-76],[10,-50],[26,-54],[-9,-68]],
};

// Where each pose can really hold something, in the same units. "fist" is the point
// a handle passes through, "palm" is where the underside of a thing comes to rest,
// and "cover" outlines the fingers that belong in front of it. Poses whose main
// hand is busy pointing, shading his eyes or cupping his ear use the other one.
const poseGrips = {
  moveDown0: {fist:[20,-38],palm:[22,-34],cover:[[15,-43],[22,-43],[26,-37],[22,-33],[16,-34]]},
  moveDown1: {fist:[29,-12],palm:[31,-8],cover:[[24,-17],[31,-17],[33,-10],[29,-6],[24,-8]]},
  moveDown2: {fist:[19,-4],palm:[21,0],floor:true,cover:[[14,-9],[22,-9],[24,-2],[20,2],[14,0]]},
  moveDown3: {fist:[28,-25],palm:[30,-21],cover:[[23,-30],[31,-30],[33,-23],[29,-19],[23,-21]]},
  moveDown4: {fist:[27,-18],palm:[29,-14]},
  moveDown5: {fist:[-23,-2],palm:[-21,0]},
  moveArms0: {fist:[28,-62],palm:[30,-58],cover:[[24,-67],[31,-67],[33,-60],[29,-56],[24,-58]]},
  moveArms1: {fist:[15,-73],palm:[17,-69],cover:[[11,-78],[18,-78],[20,-71],[16,-67],[11,-69]]},
  moveArms2: {fist:[25,-78],palm:[27,-74],cover:[[21,-83],[28,-83],[30,-76],[26,-72],[21,-74]]},
  moveArms3: {fist:[22,-74],palm:[24,-70],cover:[[18,-79],[25,-79],[27,-72],[23,-68],[18,-70]]},
  moveArms4: {fist:[28,-57],palm:[30,-53],cover:[[24,-62],[31,-62],[33,-55],[29,-51],[24,-53]]},
  moveArms5: {fist:[25,-53],palm:[27,-49],cover:[[21,-58],[28,-58],[30,-51],[26,-47],[21,-49]]},
  moveWork0: {fist:[-27,-67],palm:[-25,-63]},
  moveWork1: {fist:[31,-64],palm:[33,-60]},
  moveWork2: {fist:[27,-56],palm:[29,-52],cover:[[22,-61],[30,-61],[32,-54],[28,-50],[22,-52]]},
  moveWork3: {fist:[-13,-75],palm:[-11,-71],cover:[[-18,-80],[-10,-80],[-8,-73],[-12,-69],[-18,-71]]},
  moveWork4: {fist:[26,-54],palm:[28,-50]},
  moveWork5: {fist:[32,-57],palm:[34,-53]},
  moveRest0: {fist:[8,-28],palm:[10,-24]},
  moveRest1: {fist:[8,-28],palm:[10,-24]},
  moveRest2: {fist:[8,-28],palm:[10,-24]},
  moveRest3: {fist:[4,-52],palm:[6,-48]},
  moveRest4: {fist:[12,-48],palm:[14,-44]},
  moveRest5: {fist:[12,-73],palm:[14,-69]},
  hands0: {fist:[10,-41],palm:[15,-34],cover:[[4,-47],[14,-47],[15.5,-38],[9,-35],[4,-38]]},
  hands1: {fist:[40,-51],palm:[41,-46],cover:[[31,-50.5],[38,-49],[46,-50.5],[46,-43],[31,-43]]},
  hands2: {fist:[21,-76],palm:[21,-76],cover:[[13,-82],[18,-79],[23,-77.5],[28,-78.5],[27,-70],[16,-70]]},
  hands3: {fist:[-22,-68],palm:[-18.5,-62],cover:[[-30,-74],[-21.5,-74],[-22.5,-64],[-30,-61]]},
  hands4: {fist:[42,-57],palm:[43,-53],cover:[[33,-64],[42,-62.5],[41,-56],[33,-54]]},
  hands5: {fist:[-3,-41],palm:[2,-34],cover:[[-10,-46.5],[0,-46.5],[2.5,-38],[-5,-35.5],[-10,-37]],
    eye:{fist:[12,-77],cover:[[5,-83],[16,-83],[16,-75],[11,-76.5],[5,-78]]}},
  ground0: {fist:[20,-4],palm:[27,0],floor:true,cover:[[12,-10],[24,-9],[27,2],[12,2]]},
  ground1: {fist:[9,-33],palm:[11,-26.5],cover:[[2,-38],[8,-39],[12,-36.5],[11,-30],[2,-28]]},
  ground2: {fist:[1,-17],palm:[14,-25],lap:true,cover:[[-5,-23],[5,-23],[5,-13],[-4,-13]]},
  ground3: {fist:[0,-61],palm:[2,-57],cover:[[-6,-67],[6,-67],[6,-57],[-5,-55]]},
  ground4: {fist:[13,-5],palm:[15,0],floor:true,cover:[[6,-9],[12,-9.6],[16,-8],[20,-5],[20,2],[6,2]]},
  ground5: {fist:[3,-18],palm:[8,-14],cover:[[-4,-25],[10,-25],[10,-13],[-3,-14]]},
  walk: {fist:[0,0],palm:[3,6.5],cover:[[-4.5,-4.5],[4.5,-5],[5.5,3],[0,5],[-5,3]]},
  play0: {fist:[15,-62],palm:[14,-58],cover:[[6,-62],[13,-60],[13,-53],[5,-53]]},
  play1: {fist:[33,-62],under:[34,-64.5],cover:[[27,-69],[39,-69],[39,-62],[33,-59.5],[27,-60]]},
  play2: {fist:[21,-73],palm:[22,-72.5],cover:[[14,-76],[20,-74],[28,-75],[28,-68],[16,-68]]},
  play3: {fist:[10,-50],palm:[10,-47]},
  play4: {fist:[23,-57],palm:[21,-55.5]},
  play5: {fist:[17,-31],palm:[19,-25.5],cover:[[12.5,-37],[22,-37],[22,-26],[12.5,-26]],
    ear:{fist:[-10,-67],cover:[[-16,-77],[-9,-77],[-8,-64],[-15,-61]]}},
};
// Sitting awake with his arms on his knees. There is no painting of that, so frames 6 to 9 are his
// sleeping body with the head from his sitting picture (drawResting in shore.js). Each one is how far
// his head tips and whether his eyes are shut.
const restingLooks = {6:[0,false],7:[-.27,false],8:[.2,false],9:[-.05,true]};
const restingNeck = [-3,-41];
for(const frame in restingLooks) poseGrips['ground'+frame]=poseGrips.ground5;

// "at" is the spot on the object a hand closes around. Everything else is carried
// from below: "base" is its underside and "top" its upper edge at full size.
const propGrips = {
  'fire-ring':{base:0,top:-24},'fuel-can':{at:[0,-17],hangs:true,base:0},flashlight:{at:[-4,-5]},
  batteries:{base:0,top:-12},'disco-ball':{base:0,top:-25},'light-jar':{base:0,top:-21},
  'fire-drill':{base:0,top:-20},matchbox:{base:0,top:-7},kindling:{base:0,top:-15},
  hammer:{at:[-1,0]}, pan:{at:[-24.2,-9.2]}, flag:{at:[-1.6,1]}, baton:{at:[-5.5,4.5]}, rod:{at:[0,0]},
  spool:{at:[0,0]}, kite:{at:[-2,8.5]}, sign:{at:[0,1]}, sail:{at:[-12.5,-2]}, plank:{at:[-7,3]},
  cloth:{at:[-7,-9]}, shamrock:{at:[-1.5,1]}, scope:{at:[5,-2.5],eyepiece:[-3.6,-6.8]},
  lamp:{at:[1,-20],base:10,hangs:true}, bucket:{at:[7.5,-8.5],base:11,hangs:true},
  bottle:{base:10,top:-17,ear:true}, coconut:{base:6.4,top:-7,ear:true}, boot:{base:4,top:-10.5},
  fish:{base:5,top:-7}, chess:{base:10,top:-11}, shell:{base:8.4,top:-11.5,ear:true}, book:{base:7,top:-7.5},
  paper:{base:9,top:-10}, crab:{base:1.5,top:-12}, cup:{base:6,top:-7.5}, radio:{base:10,top:-9,ear:true},
  'radio-body':{base:7.5,top:-12,ear:true}, boat:{base:6.5,top:-9}, star:{base:10,top:-11}, 'card-heart':{base:8,top:-10,ear:true},
  coin:{base:4.2,top:-5.5}, egg:{base:5.7,top:-7}, pie:{base:7,top:-11}, gift:{base:6.8,top:-15.5}, cake:{base:7.2,top:-12},
  pancake:{base:6,top:-4}, pumpkin:{base:3,top:-20}, 'straw-hat':{base:3,top:-14}, pebble:{base:5,top:-7},
  tablet:{at:[-4,9.6],ear:true}, 'tablet-on':{at:[-4,9.6],ear:true}, 'tablet-nosim':{at:[-4,9.6],ear:true},
  'grilled-fish':{at:[-16.5,0]}, grill:{base:0,top:-24}, 'mat-roll':{base:5,top:-5},
};

// Too long to carry level behind the palm. He tips them up.
const tippedThings=new Set(['plank','rod']);

// Puts a held object properly in his grip. Returns its anchor and the fingers to
// paint back over it, all relative to his feet and facing right.
function placeHeld(prop,book,frame,scale=1,angle=0) {
  const pose=poseGrips[book+frame], object=propGrips[prop] ?? {base:5,top:-5};
  if(!pose) return {x:grips[book][frame][0],y:grips[book][frame][1],angle};
  scale=Math.abs(scale);
  if(object.eyepiece && pose.eye) {
    // Level, with the eyepiece at his eye and his palm over the barrel.
    const [ex,ey]=object.eyepiece;
    const tilt=-.42, c=Math.cos(tilt), s=Math.sin(tilt);
    return {x:6.5-(ex*c-ey*s)*scale,y:-74.5-(ex*s+ey*c)*scale,angle:tilt,cover:pose.eye.cover};
  }
  // Too big for his lap, so it stands on the sand in front of his feet.
  if(object.hangs && pose.lap) return {x:38,y:-object.base*scale,angle};
  // Cocked over his shoulder the pan has to point up, or it lands in his face.
  if(prop==='pan' && book+frame==='hands3') angle-=1.9;
  const socket=object.ear && pose.ear ? pose.ear : pose;
  const onPalm=object.at && !(object.hangs && (pose.floor || pose.lap || ['play4','play2','hands1','hands2','ground1','ground5','play0'].includes(book+frame))) ? null :
    pose.under ?? (socket===pose ? pose.palm : null);
  if(!onPalm) {
    const c=Math.cos(angle), s=Math.sin(angle);
    const [gx,gy]=object.at ?? [0,0];
    return {x:socket.fist[0]-(gx*c-gy*s)*scale,y:socket.fist[1]-(gx*s+gy*c)*scale,angle,cover:socket.cover};
  }
  // The small cup and coconut otherwise disappear behind the fingers in the rising painting.
  const visibleTip=book==='moveDown' && frame===3 && ['cup','coconut'].includes(prop) ? 6 : 0;
  // Rotate about the point resting on his hand, just as a handle rotates about his fist.
  const support=(pose.under ? object.top ?? -(object.base ?? 5) : object.base)*scale;
  return {x:onPalm[0]+visibleTip+support*Math.sin(angle),y:onPalm[1]-support*Math.cos(angle),angle,
    cover:pose.lap ? undefined : pose.cover};
}

// The painted fishing poses already have the rod in his fists, so they stand in
// for any upright pose while he has it. Tips are relative to his feet.
const rodFrames = {hands3:1,hands4:2,hands2:2,play2:2,hands0:3,hands1:3,play4:3,play1:3,hands5:3,play5:3,play0:3};
const rodTips = [[-30,-86],[-28.5,-81],[63,-89],[44,-37.5]];

function actingPose(cue, time, remaining) {
  // Ground-based actions recover through a crouch as the next walk starts.
  if (remaining < .85 && ['sit','work','nap','crouch'].includes(cue)) return ['ground',0];
  if (remaining < .38) return ['hands',0];
  const track = tracks[cue];
  if (!track) return ['hands',0];
  const loopEnds = {conduct:3.55,juggle:3.25};
  const performanceTime = loopEnds[cue] ? time % loopEnds[cue] : time;
  const frame = track.findLast(([at]) => performanceTime >= at) ?? track[0];
  const index=track.indexOf(frame), before=track[index-1], next=track[index+1];
  const names={hands0:'ready',hands1:'reach',hands2:'wave',hands3:'windup',hands4:'release',hands5:'scan',
    ground0:'crouch',ground1:'sit',ground2:'point',ground3:'raise',ground4:'strike',ground5:'sleep',
    play1:'wide',play2:'high',play4:'offer',play5:'listen'};
  if(before && typeof standardMove==='function') {
    const from=names[before[1]+before[2]], to=names[frame[1]+frame[2]];
    const move=standardMove(from,to,true,next ? next[0]-frame[0] : remaining);
    const shown=movePicture(move,performanceTime-frame[0],to);
    if(shown && storyPoses[shown]) return storyPoses[shown];
  }
  return [frame[1], frame[2]];
}
