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

// Where each pose really holds something, read off the paintings at 13 times their size and checked on the
// rendered pixels. All of it is in painted units from his feet, facing right.
//   fist    the point a handle passes through. It lies on the skin of the hand that is free.
//   palm    where the underside of a thing comes to rest, for a hand that lies open under it.
//   under   where the upper edge of a thing hangs, for a hand that closes over it from above.
//   centred the palm is the middle of the thing: it is caught between his fingers.
//   cover   outlines the fingers that belong in front. It may run over empty air, only paint is repeated.
//   front   how many of those corners also go over a thing on his palm. A thumb belongs over a handle, not on a page.
//   floor   his hand is on the sand, so the thing stands on the sand beside it.
// A pose whose main hand is busy (pointing, shading his eyes, scratching his head) uses the other one.
const poseGrips = {
  moveDown0: {fist:[22.5,-36],under:[21.5,-38],cover:[[15,-43],[22,-43.5],[27.5,-38],[26.5,-31.5],[20,-31.5],[16,-34]]},
  moveDown1: {fist:[31,-14],under:[30,-16.5],cover:[[22.5,-21],[30,-21.5],[37.5,-16],[36,-9],[29,-9],[23.5,-10.5]]},
  moveDown2: {fist:[16,-5],palm:[23.5,0],floor:true,cover:[[7,-18],[14.5,-18],[16.5,-10.5],[22.3,-7],[21.8,-1.5],[16,0],[10.5,-1],[9.8,-8]]},
  moveDown3: {fist:[28.5,-26.5],palm:[34,-21.5],cover:[[28,-31.5],[35,-31.2],[34.8,-28],[31,-27.4],[28.6,-28.2]]},
  moveDown4: {fist:[24,-15.5],under:[23,-17],cover:[[16.5,-21],[22,-23],[29.5,-17],[29,-9.3],[22,-9.3],[17,-11.5]]},
  moveDown5: {fist:[6.5,-22],under:[6.5,-20],cover:[[2,-24],[5,-29],[10,-28],[10.6,-20],[9,-16.2],[4,-16.2]]},
  moveArms0: {fist:[26,-60.5],palm:[28,-57.5],front:0,cover:[[21.3,-61],[21.8,-65.5],[24.8,-65.5],[25.5,-62.5],[24,-59.8]]},
  moveArms1: {fist:[-5,-43],under:[-5,-42],cover:[[-11.5,-43],[-9,-47],[-3,-47.8],[0,-45],[-1,-42],[-3.5,-38.5],[-6.5,-37.3],[-9.5,-39.3]]},
  moveArms2: {fist:[20.5,-77],palm:[22.5,-75],cover:[[16,-81.5],[19,-81],[21,-78],[21.8,-75],[20,-73],[18.5,-77]]},
  moveArms3: {fist:[17,-75],palm:[19.5,-73],cover:[[11.8,-79.5],[15,-79.2],[17,-76.5],[18.3,-73],[16.2,-71],[14.5,-75]]},
  moveArms4: {fist:[25,-59.5],palm:[25,-60.5],cover:[[19.3,-60],[20.8,-67],[24.4,-66.5],[24.6,-60.5],[27,-60.5],[28.3,-65.5],[30.6,-64],[29.7,-58],[25,-55],[20.3,-55.5]]},
  moveArms5: {fist:[22,-54],palm:[24,-53],cover:[[18.5,-57],[23.5,-59.5],[24.9,-57.5],[22,-55.3],[19.8,-54.3]]},
  moveWork0: {fist:[-22.8,-66.5],palm:[-22,-68],centred:true,cover:[[-32.5,-52],[-32,-58],[-28.5,-67],[-25,-71],[-20,-71],[-18.6,-67],[-19.4,-62.3],[-24.5,-60],[-25.3,-52]]},
  moveWork1: {fist:[39,-57.5],palm:[44,-57],centred:true,cover:[[35,-62.5],[44,-63.5],[48.5,-61],[48.5,-55],[45,-51],[39,-49.5],[35,-54.5]]},
  moveWork2: {fist:[27.5,-57],palm:[28.5,-58],centred:true,cover:[[18,-51],[22.5,-55],[22,-58.5],[25,-62.5],[30,-62.3],[33,-57.5],[31.3,-52.3],[23,-44.5],[18,-45.5]]},
  moveWork3: {fist:[-12.5,-77],palm:[-12,-78],centred:true,cover:[[-26.5,-65],[-17.6,-77],[-15,-82.3],[-9.5,-81.8],[-7.3,-77],[-9,-72.2],[-13.5,-71],[-17.5,-62],[-25,-61.5]]},
  moveWork4: {fist:[25,-50],palm:[31.5,-51],centred:true,front:0,cover:[[25.5,-49],[29,-53],[30.3,-51],[27.5,-46.5]]},
  moveWork5: {fist:[38,-56.5],palm:[44,-57],centred:true,front:0,cover:[[39.5,-56],[42.5,-59.5],[43.7,-57.5],[41,-52]]},
  movePull0: {fist:[22,-60.7],palm:[23.0,-63.1],centred:true,cover:[[13.6,-54.7],[17.5,-59.3],[16.5,-62.7],[18.9,-67.1],[23.9,-67.6],[27.5,-63.2],[26.6,-57.8],[19.4,-49.0],[14.3,-49.3]]},
  movePull1: {fist:[11,-68.3],palm:[11.4,-70.9],centred:true,cover:[[4.3,-60.5],[7.0,-65.9],[5.2,-68.9],[6.5,-73.7],[11.2,-75.4],[15.8,-72.1],[16.1,-66.6],[11.4,-56.3],[6.4,-55.4]]},
  moveRest0: {fist:[14,-20],under:[12.5,-17.5],cover:[[2.3,-24],[6,-28],[15,-29],[19,-24],[18.7,-16],[14,-14],[10,-15],[5,-14.5],[2.3,-17]]},
  moveRest1: {fist:[13.5,-20],under:[11.5,-17.5],cover:[[2,-24],[5.3,-28],[14.3,-29],[18.2,-24],[17.9,-16],[14,-14],[9.5,-15],[5,-14.5],[2,-17]]},
  moveRest2: {fist:[9.5,-20],under:[7,-17.5],cover:[[-2.6,-24],[1,-28],[10,-29],[14.2,-24],[13.9,-16],[10,-14],[5,-15],[1,-14.5],[-2.6,-17]]},
  moveRest3: {fist:[7.5,-65.5],palm:[7.5,-67],centred:true,cover:[[2.3,-66],[3.7,-70.8],[9,-71],[12.6,-67.5],[11.5,-62],[12,-52],[4,-53],[4.3,-61]]},
  moveRest4: {fist:[2.5,-19.5],under:[3,-17.5],cover:[[-2.5,-23],[0,-26.5],[5,-23],[6.7,-19],[5,-14.2],[1,-13.8],[-0.5,-18]]},
  moveRest5: {fist:[-2,-37.5],under:[-1.5,-36.5],cover:[[-7,-38],[-5,-40.7],[0,-41],[3.2,-37.5],[1,-33.2],[-2,-32.8],[-6,-34.6]]},
  hands0: {fist:[9.5,-41.5],under:[9.5,-40.5],cover:[[6,-41.2],[7.3,-44],[9.3,-46],[13.8,-44],[13.2,-39.4],[11.2,-37.5],[8,-38.6]]},
  hands1: {fist:[39,-50.5],palm:[40,-47.5],cover:[[33.5,-50.1],[37,-51.8],[42,-53.4],[43,-51.8],[45,-49.9],[44.6,-47.4],[42.2,-44.9],[37,-44.4],[33.2,-45.5]]},
  hands2: {fist:[17.5,-76],palm:[19.5,-74],cover:[[12.5,-80.2],[15,-80.8],[17.3,-77.9],[18.6,-75.4],[17.9,-73],[15.8,-73],[15,-76.9]]},
  hands3: {fist:[-23,-69.5],palm:[-20.5,-68],centred:true,cover:[[-33,-56],[-32,-60],[-27,-70],[-23,-72.8],[-19.8,-71.8],[-19.5,-69.6],[-22.5,-68.6],[-24,-67.5],[-22.5,-66.7],[-19.7,-67],[-19.7,-64.8],[-23,-63.5],[-25.5,-62],[-25,-53],[-31,-53]]},
  hands4: {fist:[40,-58],palm:[45,-57.5],centred:true,cover:[[34,-62],[44,-62.5],[49.3,-60.5],[49.3,-57],[46.5,-54],[42.5,-51.3],[39,-53],[34,-55.5]]},
  hands5: {fist:[-4,-41],under:[-4,-40.5],cover:[[-10.8,-41.4],[-8,-44.6],[-4.2,-45.4],[-0.6,-43.5],[-0.6,-40.6],[-1.7,-38.5],[-5,-37],[-9,-37.6]],
    eye:{fist:[12,-77],cover:[[5,-83],[16,-83],[16,-75],[11,-76.5],[5,-78]]}},
  ground0: {fist:[18,-5.5],palm:[26,0],floor:true,cover:[[5.5,-18],[13,-18],[16,-10.3],[21,-8.8],[25,-4.5],[25,.6],[11.7,.6],[11,-9]]},
  ground1: {fist:[12,-33.5],palm:[11.5,-27.5],cover:[[-7,-28.6],[0,-30.5],[2.5,-34.3],[7,-37],[11,-36.3],[12.4,-37],[12.7,-34.3],[9.5,-30],[4.8,-27.3],[-1,-25],[-7,-23.8]]},
  ground2: {fist:[2.5,-21],palm:[6,-17.5],cover:[[-9,-30.8],[-2,-30.5],[2.4,-27.7],[6,-23.3],[6.2,-17],[3.5,-15.8],[0.6,-17.9],[-1.7,-24.6],[-9,-25]]},
  ground3: {fist:[-1,-61],palm:[0,-64],centred:true,cover:[[-12,-54],[-6.7,-61],[-3,-66.7],[2,-65.9],[4.4,-62],[2.7,-57.3],[-1,-55.8],[-4,-55],[-8,-50.3]]},
  ground4: {fist:[14.5,-5],palm:[21,0],floor:true,cover:[[-4,-38],[16,-38],[16,-17],[17,-9.2],[19.7,-5.5],[18.7,-.6],[9,.3],[3.3,-.8],[3.3,-7]]},
  ground5: {fist:[5,-20],under:[4,-17.5],cover:[[-5.4,-24],[-1,-28],[3,-27],[8.9,-25],[9,-17],[6,-13.8],[1.5,-14.3],[-3,-15.8],[-5.5,-19]]},
  // From the front, as he turns round on his way.
  front0: {fist:[8.5,-42],under:[8.5,-41],cover:[[5.8,-42],[7,-44.5],[9.5,-46],[13,-44.5],[12.5,-40],[10.8,-38.2],[7.5,-39.3]]},
  walk: {fist:[0,0],palm:[3,6.5],cover:[[-4.5,-4.5],[4.5,-5],[5.5,3],[0,5],[-5,3]]},
  play0: {fist:[14.5,-61.5],palm:[13,-60],cover:[[9,-63],[11.5,-66],[16,-66],[18,-62],[17.7,-57],[14.5,-57],[12.3,-60]]},
  play1: {fist:[33,-63.5],under:[34,-64.5],cover:[[27,-69],[39,-69],[39,-59.5],[34,-59],[27,-60]]},
  play2: {fist:[20.5,-73.5],palm:[22,-72],cover:[[15.3,-75.2],[18.5,-75],[20.7,-73],[21.4,-70.8],[20,-69.7],[19,-71],[16,-72.8]]},
  play3: {fist:[9.3,-59.5],palm:[9.3,-63],cover:[[4.5,-51],[6,-58],[8.5,-63.5],[10,-63],[12,-55],[11,-50.5]]},
  play4: {fist:[24.5,-57.5],palm:[21.5,-55],front:7,cover:[[10,-59],[16,-58.5],[17.5,-56.4],[22.7,-55.8],[21,-53.3],[16,-51.2],[10,-52.2],
    [10,-59],[16,-58.5],[17.5,-56.4],[22.5,-58.2],[22.5,-60.7],[26.2,-62.6],[27.1,-61],[24.5,-58.8],[17.5,-56.4],[10,-59]]},
  play5: {fist:[17.5,-32],under:[17.5,-31],cover:[[13.3,-36],[16,-39],[20,-37.5],[21.7,-32],[20,-27.7],[17.5,-26.2],[15,-28.3],[13.5,-31]],
    ear:{fist:[-10,-67],cover:[[-16,-77],[-9,-77],[-8,-64],[-15,-61]]}},
};
// The hand a drawing in a scene script gets is the same one, so nothing can be right in one place and wrong in another.
const grips = {};
for(const key in poseGrips) {
  const [,book,frame]=key.match(/^(\D+)(\d*)$/);
  if(frame) (grips[book]??=[])[frame]=poseGrips[key].fist.slice();
}
// Sitting awake with his arms on his knees. There is no painting of that, so frames 6 to 9 are his
// sleeping body with the head from his sitting picture (drawResting in shore.js). Each one is how far
// his head tips and whether his eyes are shut.
const restingLooks = {6:[0,false],7:[-.27,false],8:[.2,false],9:[-.05,true]};
const restingNeck = [-3,-41];
for(const frame in restingLooks) {poseGrips['ground'+frame]=poseGrips.ground5;grips.ground[frame]=grips.ground[5].slice();}

// "at" is the spot on the object a hand closes around. Everything else is carried
// from below: "base" is its underside and "top" its upper edge at full size.
// A thing held at one spot can also reach the sand. "feet" are its lowest corners, and it is kept out of the sand
// by the first that it has: "slide", the lower end of the stretch along which he can hold it, or "tips", he tilts it up.
// Anything else lies on the sand under his fingers. "cocked" is how far he turns it back when that hand is beside or
// over his head, or it would be in his face. For the same reason "ear" can be the edge he holds it by at his ear, and
// "lap" where he has it when he sits, "down" when his arm hangs. "low" is how far a long thing may stand up in his lap, or it is
// at his chin, and in a hand at his side, or it hides that arm. "hip" is how far a long thing at least tips forward from a hand
// on his hip ("hipHands"), so that it does not stand up before his chest and his face.
// "tail" is how much nearer its end he has it for every size above its own, so that a big one stays out of his beard.
// "end" is how far from its middle he always has it, and "wide" how far from him he has it in both hands when he sits.
const propGrips = {
  'fire-ring':{base:0,top:-27.5},'fuel-can':{at:[0,-17],hangs:true,base:0},flashlight:{at:[-4,-5]},
  batteries:{base:0,top:-10},'disco-ball':{base:0,top:-28.5},'light-jar':{base:0,top:-21},
  'fire-drill':{base:0,top:-21},matchbox:{base:0,top:-10},kindling:{base:0,top:-15},
  hammer:{at:[-1,0],feet:[[-2.3,2.7],[19.5,-6.3]],tips:true,cocked:-1,hip:.95}, pan:{at:[-24.2,-9.2],feet:[[-9,8.3],[-1,3.5]],tips:true,cocked:-1.9}, flag:{at:[-2.4,-2.6],feet:[[-1.5,6]],slide:[-1.5,5],hip:.55}, baton:{at:[-5.5,4.5],hip:.95}, rod:{at:[0,0]},
  spool:{base:4,top:-4.5}, kite:{at:[-2,8.5],down:[0,-3]}, sign:{at:[0,1],lap:[0,-7],down:[0,-22],base:5.2}, sail:{at:[-12.5,-2],feet:[[-18,22.5],[20,12]],slide:[-16.6,15],cocked:-.3}, plank:{at:[-7,3],low:.08,hip:.5},
  cloth:{at:[-7,-9],feet:[[-13,11],[1,6],[13,4]]}, shamrock:{at:[-1.5,1]}, scope:{at:[5,-2.5],eyepiece:[-3.6,-6.8]},
  lamp:{at:[1,-20.6],base:10,hangs:true}, bucket:{at:[7.5,-8.5],feet:[[-5.5,10.4],[4.8,10.3],[9.7,-7.3]],base:11,hangs:true,down:[-8.5,-7.5]},
  bottle:{base:10,top:-17,ear:[0,-9]}, coconut:{base:6.4,top:-7,ear:true}, boot:{base:4,top:-8.3},
  fish:{base:5,top:-7,tail:14}, chess:{base:10,top:-11}, shell:{base:8.4,top:-11.5,ear:true}, book:{base:7,top:-7.5},
  paper:{base:9,top:-10}, crab:{base:1.5,top:-12}, cup:{base:6,top:-7.5}, radio:{base:10,top:-9,ear:true},
  'radio-body':{base:7.5,top:-12,ear:true}, boat:{base:6.5,top:-9}, star:{base:11.3,top:-11.5}, 'card-heart':{base:8,top:-10,down:[-8.5,-4]},
  coin:{base:4.2,top:-5.5}, egg:{base:5.7,top:-7}, pie:{base:7,top:-11,wide:4}, gift:{base:6.8,top:-14}, cake:{base:7.2,top:-12,wide:4},
  pancake:{base:6,top:-4}, pumpkin:{base:3,top:-21}, peg:{base:6,top:-7}, 'straw-hat':{base:3,top:-14}, pebble:{base:5.2,top:-8.3},
  tablet:{at:[-4,9.6],ear:[7,2],hip:.9}, 'tablet-on':{at:[-4,9.6],ear:[7,2],hip:.9}, 'tablet-nosim':{at:[-4,9.6],ear:[7,2],hip:.9,aside:.45},
  crown:{base:3.5,top:-14}, 'wizard-hat':{base:2.8,top:-17}, 'space-helmet':{at:[-12.5,28]}, stool:{base:0,top:-32,down:[-10,-28]}, yuzu:{base:4.3,top:-7.5}, 'pawn-dark':{base:.6,top:-6.8}, 'pie-slice':{base:2.4,top:-7.4}, 'pie-tin':{base:7,top:-4,wide:4}, bobber:{at:[0,0]},
  'grilled-fish':{at:[-16.5,0]}, grill:{base:0,top:-24}, 'mat-roll':{base:6.2,top:-6.4,end:-10},
};

// How big each thing is when he has to do with it, the same in every scene: in his hand, on the sand beside him
// and on the way to and from the palm. beat() in story-beats.js brings the short scenes to these sizes, and
// Every scene keeps within 13% of them. What is not here comes in many sizes.
const propSize={coconut:.9,bucket:1.05,book:.9,bottle:.85,paper:.9,pan:.92,pancake:.7,radio:.92,'radio-body':.92,flag:.92,plank:1,
  baton:1,spool:.88,scope:.9,boot:1,chess:.95,'straw-hat':1.02,pumpkin:1.1,star:1.1,sail:.95,lamp:.9,cup:1,kite:.95,boat:.9,
  hammer:.95,rod:1.06,sign:.95,'card-heart':1.5,pie:1.15,coin:1.05,gift:.95,cake:.98,shamrock:1.1,egg:1,tablet:1,'tablet-on':1,
  'tablet-nosim':1,'grilled-fish':.8,'mat-roll':.8,grill:.8,stick:1,rocket:1,
  'fire-ring':1,'fire-drill':.8,kindling:.65,matchbox:.8,'fuel-can':.8,flashlight:1,batteries:.65,'light-jar':1,'disco-ball':1.2};

// Too long to carry level behind the palm. He tips them up.
const tippedThings=new Set(['plank','rod']);

// A thing with a bail or a rim hangs from a closed hand, and stands on an open one.
const openHands=new Set(['play4','play2','hands1','hands2','play0']);
// Beside or above his head.
const cockedHands=new Set(['hands3','ground3','moveWork0','moveWork3']);
// His arm hangs. A board that stood up from this hand would lie over his forearm, and so would a bucket he tips.
const loweredHands=new Set(['play5','moveDown0','moveDown1']);
// This hand is on his hip, under his chest and his face. A long thing points forward or down from it, never up at him.
const hipHands=new Set(['hands0','hands5','moveArms1','front0']);
// A thing as tall as this would hide his face on his palm when he sits. It stands in front of him with his hand on it.
const lapHands=new Set(['ground1','ground2']), tallOnLap=25.4;

// Puts a held object properly in his grip. Returns its anchor and the fingers to
// paint back over it, all relative to his feet and facing right.
function placeHeld(prop,book,frame,scale=1,angle=0) {return placeGrip(prop,book,frame,scale,angle);}
function placeGrip(prop,book,frame,scale,angle,tipped) {
  const pose=poseGrips[book+frame], object=propGrips[prop] ?? {base:5,top:-5};
  if(!pose) return {x:grips[book][frame][0],y:grips[book][frame][1],angle};
  scale=Math.abs(scale);
  // As he tips it his hand slides from the handle to the rim. It is not at the one now and at the other in the next picture.
  if(tipped===undefined && object.hangs && object.down && loweredHands.has(book+frame) && angle>.2 && angle<.8) {
    const [handle,rim]=[false,true].map(way=>placeGrip(prop,book,frame,scale,angle,way)), part=(angle-.2)/.6;
    return {...(part<.5 ? handle : rim),x:mix(handle.x,rim.x,part),y:mix(handle.y,rim.y,part)};
  }
  if(object.eyepiece && pose.eye) {
    // Level, with the eyepiece at his eye and his palm over the barrel.
    const [ex,ey]=object.eyepiece;
    const tilt=-.42, c=Math.cos(tilt), s=Math.sin(tilt);
    return {x:6.5-(ex*c-ey*s)*scale,y:-74.5-(ex*s+ey*c)*scale,angle:tilt,cover:pose.eye.cover};
  }
  if(object.low!==undefined && (lapHands.has(book+frame) || book+frame==='play5')) angle=Math.max(angle,object.low);
  // While he points with the other hand it leans away from his beard.
  if(object.aside && book+frame==='ground2') angle=Math.max(angle,object.aside);
  if(object.hip!==undefined && hipHands.has(book+frame)) angle=Math.max(angle,object.hip);
  const cocked=object.cocked && cockedHands.has(book+frame);
  if(cocked) angle+=object.cocked;
  const socket=object.ear && pose.ear ? pose.ear : pose;
  let c=Math.cos(angle), s=Math.sin(angle);
  const stands=object.hangs && (pose.floor || openHands.has(book+frame));
  // [gx,gy] is the spot on the thing and [x,y] the spot on his hand that belong together.
  const hung=(loweredHands.has(book+frame) || object.lap && hipHands.has(book+frame)) && (!object.hangs || (tipped ?? angle>.5)) && object.down;
  let [gx,gy]=cocked && object.slide || socket!==pose && object.ear.length && object.ear || lapHands.has(book+frame) && object.lap || hung || object.at || [0,0], [x,y]=socket.fist, cover=socket.cover;
  if(socket===pose && !hung && (!object.at || stands)) {
    const {base=5,top=-base}=object;
    if(pose.front!==undefined) cover=pose.front ? cover.slice(0,pose.front) : undefined;
    gx=object.end ?? -(object.tail ?? 0)*Math.max(0,scale-1)/scale*(pose.floor || pose.under ? 0 : 1);
    // A pie or a cake on his cupped hands is at the ends of his fingers, or it is in his beard.
    if(book+frame==='ground1' && object.wide) gx-=object.wide;
    gy=pose.under ? top : pose.centred ? (base+top)/2 : base;
    [x,y]=pose.under ?? pose.palm;
    // Tipped over on the sand it would roll away from his fingers.
    if(pose.floor && object.hangs) x-=6*Math.max(0,s)*scale;
  }
  if(object.feet && book!=='walk') {
    // How far its lowest corner would be in the sand. A little is right for something that is put down in it.
    const sunk=()=>Math.max(...object.feet.map(([fx,fy])=>y+((fx-gx)*s+(fy-gy)*c)*scale))-2;
    if(object.slide && sunk()>0) {
      const [lx,ly]=object.slide, reach=((lx-gx)*s+(ly-gy)*c)*scale, part=Math.max(0,Math.min(1,sunk()/reach));
      gx+=(lx-gx)*part;gy+=(ly-gy)*part;
    }
    for(let i=0;object.tips && i<50 && sunk()>0;i++) {angle-=.03;c=Math.cos(angle);s=Math.sin(angle);}
    y-=Math.max(0,sunk());
  }
  const held={x:x-(gx*c-gy*s)*scale,y:y-(gx*s+gy*c)*scale,angle,cover};
  if(lapHands.has(book+frame) && !object.at && (object.base-object.top)*scale>tallOnLap) return {...held,x:x+9,y:-object.base*scale,cover:undefined};
  // A tall thing in a low hand reaches the sand. It stands there and he has it further down.
  if(book!=='walk' && object.base!==undefined) held.y=Math.min(held.y,-Math.max(0,object.base*c)*scale);
  return held;
}

// The painted fishing poses already have the rod in his fists, so they stand in
// for any upright pose while he has it. Tips are relative to his feet.
const rodFrames = {hands3:1,hands4:2,hands2:2,play2:2,hands0:3,hands1:3,play4:3,play1:3,hands5:3,play5:3,play0:3};
// Where the line leaves the loose rod, measured on its painting from the place he grips it.
const rodEnd = [36.5,-35.3];
// The rod set in the sand beside him: its grip from there, and how it leans.
const plantedRod={dx:6,dy:-13,angle:-.36};
const rodEndAt=(x,y,scale,angle,flip=1)=>{
  const c=Math.cos(angle), s=Math.sin(angle);
  return {x:x+scale*(rodEnd[0]*c-rodEnd[1]*s)*flip,y:y+scale*(rodEnd[0]*s+rodEnd[1]*c)};
};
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
