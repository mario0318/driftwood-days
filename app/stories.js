'use strict';

// Story clocks begin when the castaway reaches his mark. Coordinates are
// anchored to his feet or the waterline and shared by both sides of a beat.
const storyPoses = {
  ready:['hands',0], bend:['moveDown',0], 'bend-deep':['moveDown',1], 'half-reach':['moveArms',0], 'brow-rise':['moveArms',1],
  'grip-close':['moveDown',2], rising:['moveDown',3], 'lower-seat':['moveDown',4], 'hand-to-sand':['moveDown',5],
  'throw-pull':['moveWork',0], 'throw-through':['moveWork',1],
  'hammer-down':['moveWork',2], 'hammer-rebound':['moveWork',3], 'push-brace':['moveWork',4], 'push-lean':['moveWork',5],
  'nod-off':['moveRest',0], 'head-down':['moveRest',1], 'wake-seat':['moveRest',2],
  'stretch-seat':['moveRest',3], 'yawn-seat':['moveRest',4], 'scratch-head':['moveRest',5],
  'wave-out':['moveArms',2], 'wave-in':['moveArms',3], 'arms-rise':['moveArms',4], 'shrug-rise':['moveArms',5],
  reach:['hands',1], wave:['hands',2], windup:['hands',3],
  release:['hands',4], scan:['hands',5], crouch:['ground',0], sit:['ground',1],
  point:['ground',2], raise:['ground',3], strike:['ground',4], sleep:['ground',5],
  offer:['play',4], listen:['play',5], wide:['play',1], high:['play',2],
  // Hands on his knees: looking out, up, down, or with his eyes shut.
  rest:['ground',6], gaze:['ground',7], ponder:['ground',8], meditate:['ground',9],
  // "sit" is painted with both hands cupped around something, so with nothing in them it turns into
  // "rest" by itself. "cupped" is for the times he really does hold them like that.
  cupped:['ground',1],
};

// Top of the hair for each pose, for anything he wears or that lands on him.
const storyHeads = {
  // The in-between pictures, measured against the paintings. The ones with his eyes shut were placed by hand.
  ready:[-2,-82], bend:[9,-83], 'bend-deep':[14.5,-75], 'grip-close':[7,-64], rising:[9,-70], 'lower-seat':[2,-65], 'hand-to-sand':[-8,-58.5],
  'half-reach':[-3,-83], 'brow-rise':[-5,-83], 'wave-out':[0,-82], 'wave-in':[-5,-82.5], 'arms-rise':[-5,-83], 'shrug-rise':[-5,-83],
  'throw-pull':[-6,-81], 'throw-through':[14,-78], 'hammer-down':[6,-79.5], 'hammer-rebound':[7,-78.5], 'push-brace':[11,-77], 'push-lean':[16,-76],
  'nod-off':[9,-62], 'head-down':[9,-57], 'wake-seat':[3.5,-62], 'stretch-seat':[-13,-66.5], 'yawn-seat':[-3.5,-60], 'scratch-head':[0,-74],
  reach:[14,-71], wave:[-2,-81], windup:[-10,-78], release:[13,-77], scan:[-2,-82],
  crouch:[6,-59], sit:[-4,-61], point:[2,-61], raise:[11,-60], strike:[11,-58], sleep:[2,-59],
  offer:[-5,-83], listen:[-2,-82], wide:[-4,-82], high:[-2,-81],
  rest:[-2,-60], gaze:[-2,-60], ponder:[-2,-60], meditate:[-2,-60], cupped:[-4,-61],
};

// The middle of his face in every painting of him and how far his head tips in it, forward being positive. From his feet,
// facing right, on the picture as it is shown. They are measured on the paintings. In head-down and in the picture from
// the front it cannot, so those two were placed by hand. Whatever he wears is seated by this and never by the tips of his
// hair. The fourth number is how far a hat sits back on a bowed head, where more of its crown is to be seen.
// An added pose gets its own from addPoses.
const faceAt={
  hands0:[2,-69,0], hands1:[17.9,-57.1,0.14], hands2:[-1.3,-67.1,-0.14], hands3:[-4.8,-64.3,-0.02], hands4:[17.2,-64.3,0.07], hands5:[0.4,-69.2,-0.21],
  play0:[0.1,-69.7,0.01], play1:[-0.1,-69.9,-0.02], play2:[0.4,-70.3,0], play3:[6,-71.2,0], play4:[-1.5,-71.1,-0.03], play5:[1.8,-69.4,-0.04],
  ground0:[7.8,-41.3,0.29], ground1:[-1.9,-42.4,0.24], ground2:[5.1,-43.2,0.12], ground3:[14.3,-42,0.57,1], ground4:[11.1,-40.7,0.63,1.5], ground5:[-0.3,-41.4,0.89,2],
  moveDown0:[13.6,-66.1,0.12], moveDown1:[16.2,-54.5,0.26], moveDown2:[10.9,-44.4,0.36], moveDown3:[15,-55.7,0.21], moveDown4:[7.8,-51.3,0.18], moveDown5:[-2.9,-47.9,0.1],
  moveArms0:[0.5,-70.4,-0.02], moveArms1:[-0.3,-71.2,-0.04], moveArms2:[5.2,-70.3,-0.06], moveArms3:[-0.4,-70.3,-0.05], moveArms4:[0,-69.5,-0.05], moveArms5:[0,-70,-0.1],
  moveWork0:[-1.3,-63.4,-0.03], moveWork1:[16.8,-63.6,0.07], moveWork2:[7,-63.7,0.19], moveWork3:[8.2,-63.3,0.17], moveWork4:[12.6,-61.3,0.17], moveWork5:[17.8,-62.4,0.12],
  moveRest0:[6.8,-43,0.3], moveRest1:[5.6,-36.9,0.96,4], moveRest2:[5.9,-42.4,0.22], moveRest3:[-3.9,-45.8,-0.33], moveRest4:[1.7,-44.6,-0.14], moveRest5:[1.6,-63.9,-0.05],
  fishing0:[6,-68,0.04], fishing1:[-1.6,-61.7,-0.05], fishing2:[5.7,-68.3,-0.13], fishing3:[2,-70.1,0.04],
  front0:[.3,-69,0],
};
// Points on his head, from the middle of his face and with his head level: where the edge of a hat runs from the side and
// from the front, and how it slopes. It clears his brow and passes just over his ear.
const brimLine={side:[-3,-7.4,-.17],front:[0,-7,0]};
// How each thing sits. "at" is the spot of its painting that goes on "on", a point on his head, which is the middle of the
// brim line if nothing is said. "tilt" is how far the painting has to be turned to lie level on that line. "hair" is how
// far above the line his hair ends under it, and without it all of his hair shows. "size" is for what has only one.
// "follow" is how much of the tilt of his head it takes on: a gull stands upright and the helmet rests on his shoulders.
const hatFits={
  'straw-hat':{at:[0,1.2],hair:1.4},
  'wizard-hat':{at:[-.2,1.6],hair:1.4},
  'santa-hat':{at:[2.7,1.4],tilt:-.06,hair:2},
  'green-hat':{at:[-.2,1.4],hair:1.4},
  nightcap:{at:[4.2,.6],tilt:-.06,hair:2},
  crown:{at:[0,3.2],hair:4},
  antennae:{at:[-.5,-7.2],on:[-3,-12.2]},
  bucket:{at:[0,-6.7],hair:3.4},
  // On his head like the hood of a cloak, or blown over all of it.
  'head-scarf':{at:[0,0],on:[0,0],hair:3,size:1},
  'cloth-over':{at:[0,0],on:[0,0],hair:3,size:1},
  sail:{at:[0,0],on:[-2,-6]},
  book:{at:[0,0],on:[0,-6]},
  'gull-rest':{at:[-.5,0],on:[-3.5,-12],follow:0},
  // Painted round his head in the standing picture, so they go where they were painted.
  hood:{at:[4,13],on:[0,0],hair:1},
  'hero-mask':{at:[3,13.7],on:[0,0]},
  'space-helmet':{at:[0,10],on:[-1.5,-2.2],follow:.35},
};
for(const name of ['capybara-hood','capybara-yuzu','tanuki-hood','statue-hood','shark-hood']) hatFits[name]=hatFits.hood;
// Hands that are in front of whatever he has on his head, by picture.
const handsOverHat={
  moveRest3:[[[-20.2,-64.4],[-16.5,-64.7],[-14.6,-63.1],[-14.3,-60.4],[-15.1,-57.6],[-17.3,-56],[-17.5,-54.9],[-16.2,-53.1],[-14.4,-50.4],[-13.6,-48.6],[-12,-48.9],[-11,-45.8],[-12.2,-43.3],[-15.4,-40.4],[-19.7,-39.8],[-21.4,-42.6],[-22.4,-45],[-21.5,-48],[-23.3,-53.5],[-24.2,-58.5],[-23.4,-62]],[[3.8,-61.3],[4.5,-63.3],[7.6,-64.7],[11.7,-62.6],[12.4,-59.5],[11.5,-56.7],[12,-48.5],[4.2,-49],[5.8,-56.7],[4,-59]]],
  play2:[[[-16.7,-87],[-15.3,-86.3],[-16,-84],[-13,-84],[-12.6,-82.9],[-14.6,-81.8],[-12.6,-80.9],[-13,-79.3],[-15.1,-78.8],[-16.5,-76.3],[-18,-75.6],[-18,-68.6],[-16.4,-67.9],[-13.9,-66.4],[-13.9,-65],[-15.4,-62.1],[-16.4,-60],[-20,-58.2],[-24.3,-61.7],[-23.9,-65],[-23.2,-69.3],[-21.4,-77.9],[-20.3,-82],[-18.5,-85.2]]],
  play5:[[[-10.5,-73.3],[-8.9,-74.9],[-6.2,-74.9],[-5.9,-72.6],[-5.9,-70.8],[-4.8,-67.6],[-5.1,-65.1],[-7.6,-60.1],[-11.6,-54.4],[-15.9,-50.4],[-20.1,-52.9],[-21.2,-58.3],[-18.4,-62.9],[-14.4,-63.6],[-11.9,-64.7],[-10.1,-65.8],[-11.4,-69.7]]],
  hands3:[[[-27.5,-68.4],[-26.4,-70.6],[-22.1,-72.1],[-20,-71.3],[-19.4,-69.7],[-20.4,-68.8],[-22,-67.4],[-20,-67],[-20,-65.4],[-22.9,-64.5],[-25,-63.8],[-25.4,-59.5],[-36,-55],[-36,-66]]],
  moveWork3:[[[-16.6,-74.2],[-14.3,-78.1],[-12.1,-79.1],[-10.2,-78.3],[-8.4,-76.4],[-7.6,-74.1],[-8.4,-72.4],[-10.4,-70.3],[-12.4,-70.1],[-13.9,-68.1],[-14.9,-66.4],[-19,-59],[-30,-58],[-30,-74]]],
  ground3:[[[-4.6,-61.3],[-1.9,-64],[1.5,-62.9],[2.7,-61.4],[3.7,-59.7],[2.9,-58],[0.8,-56.6],[-1.4,-55.1],[-3.5,-55.1],[-5.3,-52.4],[-4.9,-50.6],[-5.6,-49.3],[-9.6,-48.4],[-16,-52],[-15.3,-54],[-8.9,-59.1]]],
  moveRest5:[[[3.7,-77],[4.6,-78.3],[6.5,-78.8],[9.2,-78.2],[12.4,-75.6],[15.1,-72.5],[19.2,-67.9],[19.9,-66.5],[18.7,-63.4],[16,-63.6],[12.8,-65.2],[10.5,-69.3],[9.6,-70.7],[6.9,-71],[5.1,-72.5],[4.2,-73.8],[3.6,-75.4]]],
  hands5:[[[2.3,-79.7],[3.5,-81],[6.2,-81.5],[9.4,-81.5],[12.5,-80.1],[15.7,-77.6],[18.9,-74.2],[20.7,-71.5],[20.7,-69.2],[18.5,-66.9],[14.4,-68.3],[12.8,-71.9],[11,-75.5],[9.4,-75.3],[5.3,-76.5],[4.6,-77.4],[5.3,-78],[3.5,-79]],[[12.9,-71.5],[20.8,-72.4],[22.7,-70],[22.1,-66],[20.3,-62.7],[12,-55.6],[10,-55],[8.5,-58.5],[9,-63],[10.5,-67]]],
  hands2:[[[13,-82],[26,-88],[26,-66],[16,-62],[9,-54.5],[9,-57],[8.3,-61],[8.2,-67.2],[12.1,-70.4],[13.6,-74]]],
  moveArms2:[[[19.5,-82],[30,-88],[30,-66],[21,-62],[17,-58.8],[13,-59.5],[13.5,-61],[14.8,-64],[14.8,-69.3],[16.1,-69.3],[18.6,-73.6],[18.8,-77]]],
  moveArms3:[[[11.5,-81],[26,-86],[26,-66],[18,-60],[10,-56.5],[9,-59],[9,-64.5],[9.4,-66.4],[12,-68.6],[14.6,-72.5],[12,-76]]],
  moveArms1:[[[8.6,-82],[18,-82],[18,-60],[10,-60],[8.6,-74]]],
};
const onHead=([x,y,turn],[px,py])=>{const c=Math.cos(turn), n=Math.sin(turn);return [x+px*c-py*n,y+px*n+py*c];};
// All of the head a hat covers, from its brow to the back, on a line "above" the edge of the hat: the hair that has to go.
function hairUnder(fit,face,front) {
  const [lx,ly,slope]=front ? brimLine.front : brimLine.side, line=at=>ly-fit.hair+(at-lx)*Math.tan(slope), back=face[3] ?? 0;
  // The hat sits further back on a bowed head and his forehead stays where it is.
  const brow=back<2 ? [[5.6-back,line(5.6)],[6-back,-6.3]] : [[1.6,Math.min(-11,line(1.6))],[4.4,-8.9],[6.4,-8.3],[6.6,-6.5]];
  const behind=back<2 || fit.on ? [[-19.6-back,-1+back*.8],[-14.8-back,-3.7+back*.4]] : [[-19.6-back,-6],[-16.2-back,-6]];
  return (front ? [[-15,-2],[-10,line(-10)],[10,line(10)],[15,-2],[15,-32],[-15,-32]] :
    [...behind,[-10.5-back,line(-10.5)],...brow,[12,back<2 ? -5.2 : -8.5],[12,-32],[-19.6-back,-32]]).map(p=>onHead(face,p));
}
// Where his face is in what is shown of him now. The stage says so in story.face (faceNow in shore.js), which also knows his
// breath, his step and his tilted head. Anywhere else it is the picture of his pose.
function faceOf(story) {
  if(story?.faceAt) return story.faceAt;
  return faceAt[story?.turning ? 'front0' : (story?.pose ?? ['hands',0]).join('')] ?? faceAt.hands0;
}
// Some things have a painting of their own for when they are on him, or for when he faces you.
const wornArt=(p,story)=>(story?.turning || story?.fromFront) && keepsakeArt[p+'-front'] ? p+'-front' : keepsakeArt[p+'-worn'] ? p+'-worn' : p;
// Where a thing on his head goes, from the top of his hair, and how it leans with his head.
function seatHat(p,story,{s=1,a=0}={}) {
  const fit=hatFits[p], face=faceOf(story), front=face===faceAt.front0 || story?.fromFront, [tx,ty]=story?.head ?? storyHeads.ready;
  if(!fit) return [0,0,0];
  const [lx,ly,slope]=front ? brimLine.front : brimLine.side;
  const lean=face[2]*(fit.follow ?? 1)+(fit.on ? 0 : slope)+(fit.tilt ?? 0), size=Math.abs(fit.size ?? s);
  const [px,py]=onHead(face,fit.on ?? [lx-(face[3] ?? 0),ly]), c=Math.cos(lean+a), n=Math.sin(lean+a), [ax,ay]=fit.at;
  return [px-(ax*c-ay*n)*size-tx,py-(ax*n+ay*c)*size-ty,lean];
}

// Whether there is anything in his hands for him to be looking at.
function handsFull(kind,time,extra) {
  // The rod in these three and the straw hat are drawn by the scene itself.
  if(['fish_land','boot_land','crabline'].includes(kind)) return true;
  // While the wind has the hat his hands are empty.
  if(kind==='hat_break') return time<4.15 || time>=6.7;
  if(extra?.pose && gripActions.has(extra.action.name) && extra.props?.some(p=>!stationaryProps.has(p))) return true;
  return (keyframedBeats.get(kind) ?? []).some(({hold,k})=>hold && time>=hold[0] && time<hold[1] ||
    k?.some(([at,px],i)=>px==='hand' && time>=at-.05 && time<(k[i+1]?.[0] ?? at+.4)));
}

const stories = new Map([
  ['Something on the line',['fish_land',[[0,'ready'],[5.7,'crouch'],[6.55,'offer'],[7.38,'high'],
    [7.82,'wide'],[8.4,'scan'],[9.35,'crouch'],[10.35,'ready']]]],
  ['The boot of the sea',['boot_land',[[0,'ready'],[5.7,'crouch'],[6.6,'reach'],[7.45,'offer'],
    [8.05,'windup'],[8.6,'release'],[8.95,'scan'],[9.65,'crouch'],[10.45,'ready']]]],
  ['Crab on the line',['crabline',[[0,'ready'],[5.7,'crouch'],[6.6,'point'],[7.35,'offer'],
    [7.9,'high'],[8.43,'wide'],[8.9,'scan'],[9.65,'crouch'],[10.45,'ready']]]],
  ['Shade break',['hat_break',[[0,'ready'],[1.0,'crouch'],[1.75,'sit'],[3.25,'sleep'],
    [4.45,'high'],[5.2,'scan'],[6.1,'crouch'],[7.05,'reach'],[8.1,'offer'],[9.55,'ready']]]],
  ['Dear mainland', ['bottle', [[0,'windup'],[1.25,'release'],[1.65,'scan'],[5,'wave'],[6.2,'ready']]]],
  ['First contact', ['exchange', [[0,'scan'],[1.6,'reach'],[2.6,'offer'],[4.25,'scan'],[5.5,'wave'],[7.6,'ready']]]],
  ['Shark chess', ['chess', [[0,'crouch'],[.6,'sit'],[2.5,'point'],[3.25,'sit'],[5.5,'point'],[6.1,'scan'],[7.7,'sit']]]],
  ['Raft repairs', ['repair', [[0,'crouch'],[.55,'raise'],[1.2,'strike'],[1.45,'raise'],[2.05,'strike'],
    [2.32,'raise'],[2.96,'strike'],[3.3,'crouch'],[4.3,'point'],[5.2,'scan'],[6.7,'ready']]]],
  ['Supper for two', ['supper', [[0,'crouch'],[.6,'sit'],[2,'point'],[3.35,'crouch'],[4,'reach'],[5.7,'point'],[7,'sit']]]],
  ['The page that got away', ['page', [[0,'crouch'],[.4,'sit'],[2.6,'point'],[3.15,'reach'],[4.2,'scan'],[6.4,'ready']]]],
  ['A kite with opinions', ['kite', [[0,'crouch'],[.7,'reach'],[2,'wave'],[3.7,'reach'],[4.8,'wave'],[6.4,'scan']]]],
  ['The shell that whistles', ['shell', [[0,'crouch'],[.72,'listen'],[2.4,'scan'],[3,'listen'],[4.7,'reach'],[6.1,'ready']]]],
  ['Reef taxi', ['turtle', [[0,'scan'],[2.2,'crouch'],[3.2,'offer'],[5.5,'wave'],[7.8,'ready']]]],
  ['A very small toll', ['toll', [[0,'crouch'],[1.3,'point'],[2.2,'offer'],[4.4,'point'],[6.6,'wave']]]],
  ['Where the wind went', ['flag', [[0,'reach'],[1.2,'crouch'],[2.6,'raise'],[3.3,'scan'],[5.9,'wave']]]],
  ['Midnight tea', ['tea', [[0,'crouch'],[.7,'sit'],[3,'listen'],[3.8,'offer'],[5.3,'scan'],[6.9,'sit']]]],
  ['Weather report', ['radio', [[0,'reach'],[.9,'crouch'],[1.9,'listen'],[3.35,'scan'],[4.75,'point'],[6.1,'wave']]]],
  ['Falling star, falling coconut', ['meteor', [[0,'scan'],[2.3,'point'],[3.1,'wide'],[3.8,'crouch'],[5.5,'offer'],[7,'ready']]]],
  ['The missing sail', ['sail', [[0,'reach'],[1.25,'wave'],[2.75,'scan'],[4.5,'crouch'],[5.4,'reach'],[7.4,'ready']]]],
  ['Keep off the castle', ['siege', [[0,'crouch'],[1.2,'point'],[2.6,'wave'],[4.6,'wide'],[5.4,'crouch'],[7,'ready']]]],
  ['Tide-line inventory', ['tally', [[0,'crouch'],[.6,'reach'],[1.8,'point'],[3.2,'offer'],[5.2,'scan'],[6.6,'ready']]]],
  ['A book with a bookmark', ['bookmark', [[0,'crouch'],[.45,'sit'],[2.2,'point'],[3.4,'listen'],[5.4,'scan'],[7,'sit']]]],
  ['The raft shim', ['shim', [[0,'crouch'],[.6,'raise'],[1.3,'strike'],[1.7,'raise'],[2.4,'strike'],[3.1,'point'],[4.2,'scan'],[5.6,'ready']]]],
  ['Coconut shade', ['shade', [[0,'crouch'],[.5,'sit'],[1.8,'sleep'],[3.4,'point'],[4.4,'scan'],[6.2,'ready']]]],
  ['Radio static', ['static', [[0,'reach'],[.8,'crouch'],[1.8,'listen'],[3.2,'point'],[4.5,'wave'],[6,'ready']]]],
  ['Gull convention', ['gulls', [[0,'scan'],[1,'point'],[2.2,'wide'],[3.4,'wave'],[5.2,'scan'],[6.8,'ready']]]],
  ['The patient hermit', ['swap', [[0,'crouch'],[1,'offer'],[2.6,'point'],[4,'wave'],[5.8,'ready']]]],
  ['Bioluminescent tide', ['glowtide', [[0,'scan'],[1.2,'crouch'],[2.4,'listen'],[4,'point'],[5.6,'offer'],[7,'ready']]]],
  ['Coconut post', ['post', [[0,'windup'],[1,'release'],[1.6,'scan'],[3,'wave'],[5,'ready']]]],
  ['Crab gambit', ['gambit', [[0,'ready'],[.6,'crouch'],[1.3,'sit'],[3.2,'crouch'],[4,'sit'],
    [5.7,'scan'],[6.6,'crouch'],[7.6,'sit'],[9.5,'wide'],[10.3,'crouch'],[11.15,'ready']]]],
  ['The heavy tug', ['heavy_tug', [[0,'reach'],[.55,'windup'],[1.35,'raise'],[1.8,'release'],[2.6,'crouch'],[3.5,'listen'],[5.3,'offer'],[5.9,'ready']]]],
  ['Tide lamp', ['tide_lamp', [[0,'scan'],[1.6,'crouch'],[2.5,'offer'],[3.2,'high'],[4.5,'crouch'],[5.3,'scan'],[6.0,'ready']]]],
  ['Three skips', ['skip_shell', [[0,'crouch'],[.85,'windup'],[1.75,'release'],[2.2,'scan'],[4.4,'high'],[5.3,'ready']]]],
  ['Sun visor', ['sun_visor', [[0,'crouch'],[.45,'sit'],[1.65,'sleep'],[4.2,'sit'],[5.0,'crouch'],[5.5,'scan'],[6.1,'ready']]]],
  ['Leak test', ['leak_test', [[0,'crouch'],[.65,'high'],[2.05,'wide'],[2.75,'raise'],[3.35,'strike'],[4.05,'point'],[4.95,'crouch'],[5.65,'ready']]]],
  ['Crosswind supper', ['crosswind_supper', [[0,'crouch'],[.45,'sit'],[2.1,'wave'],[3.4,'reach'],[4.4,'offer'],[5.3,'crouch'],[5.9,'ready']]]],
  ['The bookmark thief', ['bookmark_thief', [[0,'crouch'],[.4,'sit'],[2.0,'point'],[2.65,'reach'],[3.55,'scan'],[5.3,'ready']]]],
  ['Slow courier', ['slow_courier', [[0,'scan'],[1.3,'crouch'],[2.4,'offer'],[3.35,'high'],[4.6,'wave'],[5.7,'ready']]]],
  ['Paper tide', ['paper_tide', [[0,'crouch'],[1.1,'offer'],[2.2,'wide'],[3.4,'scan'],[4.9,'wave'],[5.9,'ready']]]],
  ['Low brass', ['low_brass', [[0,'crouch'],[.75,'listen'],[1.9,'high'],[2.75,'wide'],[3.5,'high'],[4.5,'wave'],[5.7,'ready']]]],
]);

function storyPoseAt(poses,time) {
  return storyPoses[poses.findLast(([start])=>time>=start)[1]];
}

// Every pose of a story in the order it is seen, the added actions among them: [start, pose, which way he faces].
// Seams between the story and an action change his pose like any other moment does.
const poseTracks=new Map();
function poseTrack([kind,steps]) {
  if(poseTracks.has(kind)) return poseTracks.get(kind);
  const spans=typeof catalogPolish==='undefined' ? [] : catalogPolish.get(kind)?.spans ?? [], all=[];
  const stepAt=time=>steps.findLast(([start])=>time>=start) ?? steps[0];
  // What he takes in his hand decides whether he bends down for it.
  for(const span of spans) handledSprite({kind,extra:{span}});
  const later=time=>spans.reduce((sum,{at,duration})=>sum+(at<=time ? duration : 0),0);
  for(const [start,pose,face=1] of steps) all.push([start+later(start),pose,face,start]);
  for(const {at,start,duration,actions} of spans) {
    const [,pose,face=1]=stepAt(at);
    for(const action of actions) action.poses.forEach((each,i)=>all.push([start+action.start+(action.changes[i-1] ?? 0),each,face]));
    // Two actions can follow each other at one point of the story.
    if(!spans.some(other=>other.at===at && other.start>start)) all.push([start+duration,pose,face]);
  }
  all.sort((a,b)=>a[0]-b[0]);
  // An action that begins just after a pose would leave that pose on the stage for a picture or two. It is not seen at all.
  const track=[];
  all.forEach((each,i)=>{
    const last=track.at(-1);
    if((last || heightOf(each[1])!=='stand') && all[i+1] && all[i+1][0]-each[0]<.2 && each[2]===(last ?? all[i+1])[2] || last?.[1]===each[1] && last[2]===each[2]) return;
    track.push(each);
  });
  // Before he turns round he gets up. There is no painting of him turning on the sand.
  for(let i=track.length-1;i>0;i--) if(track[i][2]!==track[i-1][2] && heightOf(track[i-1][1])!=='stand' && track[i][0]-track[i-1][0]>.9)
    track.splice(i,0,[track[i][0]-.35,'ready',track[i-1][2]]);
  poseTracks.set(kind,track);
  return track;
}

function storyState(name,time) {
  const plan=stories.get(name);
  if(!plan || time<0) return null;
  const elapsed=time;
  const extra=typeof addedSceneAction==='function' ? addedSceneAction(plan[0],time) : null;
  time=extra?.storyTime ?? time;
  const step=plan[1].findLast(([start])=>time>=start);
  // The script's clock and prop cues do not move. Only a sufficiently long pose borrows its first moments.
  const track=poseTrack(plan);
  let at=Math.max(0,track.findLastIndex(([start])=>elapsed>=start-1e-6));
  // To the last digit the props' clock decides whether a pose of the story has begun.
  if(at && !extra?.pose && time<track[at][3]) at--;
  const wanted=track[at][1];
  let poseName=wanted;
  const holding=handsFull(plan[0],time,extra);
  if(poseName==='sit' && !holding) poseName='rest';
  const [since,,face]=track[at], [,prior,priorFace]=track[at-1] ?? [0,'ready',face];
  // He swings through the front view when he looks back over his shoulder, and goes down after that. With something
  // in his hand he does not: both hands are on his hips in that painting.
  const turnTime=typeof standardMoves==='undefined' ? .11 : standardMoves.turn.frames[0][1], turned=priorFace!==face, front=turned && !holding;
  const age=Math.max(0,elapsed-since-(front ? turnTime : 0)), turning=front && elapsed-since<turnTime;
  if(typeof standardMove==='function') {
    let move=standardMove(turned ? 'ready' : prior,poseName,holding,(track[at+1]?.[0] ?? Infinity)-since-(front ? turnTime : 0));
    const hat=(keyframedBeats.get(plan[0]) ?? []).find(({wear})=>wear && time>=wear[0] && time<wear[1]);
    if(hat) move=hatSafeMove(move,hat.p);
    poseName=turning && heightOf(wanted)!=='stand' ? 'ready' : movePicture(move,age,poseName);
  }
  const pose=storyPoses[poseName];
  const [dx,dy]=bodyOffsetAt(plan[0],time);
  const [book,frame]=pose;
  const [handX,handY]=grips[book][frame];
  const lean=plan[0]==='gambit' ? 7*Math.max(
    Math.sin(Math.PI*ease((time-3.2)/.8)),Math.sin(Math.PI*ease((time-6.6)/1.0)),
  ) : 0;
  return {kind:plan[0],wanted,holding,poseBegan:since,poseEnds:track[at+1]?.[0] ?? Infinity,pose,grip:[(handX+lean)*face,handY],time,elapsed,lean,face,turning,dx,dy,extra,
    sincePose:extra?.poseAge ?? time-step[0],head:storyHeads[turning ? 'ready' : poseName]};
}

function drawSandWriting(x,y,t,hand) {
  const trail=[[15,3],[21,2],[29,7],[33,4],[34,1],[30,-1],[26,0],[27,5],[37,9],[49,4],[55,5]];
  const progress=ease((t-.7)/1.95)*(trail.length-1);
  const index=Math.min(trail.length-2,Math.floor(progress));
  const edge=trail[index].map((value,axis)=>mix(value,trail[index+1][axis],progress-index));
  const marks=[...trail.slice(0,index+1),edge].map(([dx,dy])=>[x+dx,y+dy]);
  const wash=ease((t-6.19)/.55);
  ctx.save();
  ctx.globalAlpha=1-wash;
  if(progress>0) stroke(marks,'#9d794e',1.3);
  ctx.restore();
  if(t>.7 && t<2.8) stroke([[hand.x,hand.y],marks.at(-1)],'#735541',2);
  if(wash>0 && t<7.05) {
    const foamY=y+18-ease(1-Math.abs(t-6.62)/.43)*17;
    ctx.save();ctx.globalAlpha=Math.sin(ease((t-6.16)/.9)*Math.PI)*.72;
    stroke([[x+4,foamY+4],[x+23,foamY-2],[x+52,foamY],[x+72,foamY+5]],'#edfff0',2.3);
    ctx.restore();
  }
}

// The rod in his hand in a pose or on a walk that has no painting with a rod.
function drawLooseRod(ctx,scene,hand,angle,opacity) {
  const flip=scene.flip ?? 1, {x:px,y:py,angle:turn,cover}=scene.holdAt?.('rod',1.06,angle) ?? {...hand,angle};
  const paint=pen=>drawProp(pen,'rod',px,py,1.06*flip,turn*flip,opacity);
  paint(ctx);
  joinHim(ctx,'rod',px,py,paint);
  if(cover) scene.drawFingers?.(ctx,cover);
}

function drawTangledLine(scene,t,x,y,hand,opacity,tip) {
  const pull=ease((t-2.5)/1.18)*(1-ease((t-4.1)/.8));
  const angle=.48-pull*.88+(t>5.84?Math.sin(t*16)*.16*(1-ease((t-5.84)/2)):0);
  if(!tip) {
    drawLooseRod(ctx,scene,hand,angle,opacity);
  }
  const flip=scene.flip ?? 1, held=scene.holdAt?.('rod',1.06,angle) ?? {...hand,angle};
  const {x:tipX,y:tipY}=tip ?? rodEndAt(held.x,held.y,1.06,held.angle,flip);
  // Wound in again as soon as he has the cloth.
  if(t<.95 || t>7.12) return;
  const flight=ease((t-.95)/.74);
  const release=ease((t-5.89)/.91), wind=Math.sin(t*16)*pull*4;
  // The hook sits in the cloth until he has it in his hand.
  const caught=settledSprites('tangled_line').find(({p})=>p==='cloth'), cloth=t<7.12 && sampleBeatKeys(caught.k,t);
  const snagX=cloth ? x+cloth[0] : mix(x+72,hand.x,release),snagY=cloth ? y+cloth[1]+2 : mix(y-7,hand.y+13,release);
  const endX=mix(tipX,snagX,flight),endY=mix(tipY,snagY,flight)-Math.sin(flight*Math.PI)*22;
  ctx.save();ctx.globalAlpha=opacity;
  stroke([[tipX,tipY],[(tipX+endX)/2,(tipY+endY)/2+wind+release*9],[endX,endY]],'#e1e7cf',.9);
  ctx.restore();
}

const storySounds = {
  fish_land:[[.95,'cast-line'],[1.65,'bobber'],[3.05,'bobber'],[4.65,'reel-line'],[5.2,'fish'],
    [6.1,'rod-sand'],[7.5,'fish-wriggle'],[8.42,'fish']],
  boot_land:[[.95,'cast-line'],[1.65,'bobber'],[4.65,'reel-line'],[6.1,'rod-sand'],[6.29,'boot'],
    [7.31,'boot-drip'],[8.6,'cast-line'],[9.37,'boot-water']],
  crabline:[[.95,'cast-line'],[1.65,'bobber'],[3.4,'bobber'],[4.65,'reel-line'],[6.1,'rod-sand'],
    [6.3,'crab-walk'],[7.89,'crab-pinch'],[8.49,'crab-walk'],[9.24,'skip']],
  hat_break:[[4.15,'hat-flutter'],[5.22,'hat-sand'],[7.15,'hat-flutter']],
  bottle:[[1.25,'paper'],[2.17,'bottle']], exchange:[[.9,'ufo'],[3.22,'notes'],[5.3,'ufo']],
  repair:[[1.2,'hammer'],[2.05,'hammer'],[2.96,'hammer'],[4.3,'boot']],
  chess:[[1.2,'fin'],[2.8,'boot'],[5.7,'boot'],[6.3,'fin']],
  supper:[[.3,'fire'],[2.7,'crab'],[4.9,'crab']], page:[[2.6,'paper']],
  kite:[[1.3,'kite'],[5.9,'kite']], shell:[[1,'notes'],[3,'notes']],
  turtle:[[.7,'bottle'],[5.1,'bottle']], toll:[[1,'crab'],[3.2,'boot']],
  flag:[[1.3,'boot'],[3,'cloth']], tea:[[.3,'fire'],[3,'jelly']],
  radio:[[2,'notes'],[3.5,'ship']], meteor:[[1,'star'],[3.7,'coconut']],
  sail:[[1.25,'cloth'],[4.1,'bottle']], siege:[[1,'crab'],[3.4,'boot']],
  tally:[[1,'crab'],[4.8,'crab']], bookmark:[[1.2,'bird'],[4.6,'paper']],
  shim:[[1.3,'hammer'],[2.4,'hammer'],[3.1,'boot']], shade:[[2.6,'coconut']],
  static:[[1.6,'notes'],[3.6,'crab']], gulls:[[.4,'bird'],[5.4,'bird']],
  swap:[[1,'crab'],[5,'crab']], glowtide:[[2.2,'jelly'],[3.2,'notes']],
  post:[[1.1,'coconut'],[3.8,'paper']],
  gambit:[[1.15,'chess-wood'],[3.8,'chess-wood'],[5.4,'crab'],[6.05,'chess-shell'],
    [7.5,'chess-wood'],[9.3,'chess-shell'],[9.85,'crab']],
  heavy_tug:[[1.4,'fish'],[2.65,'boot'],[4.0,'notes']],
  tide_lamp:[[.6,'bottle'],[3.2,'star'],[4.9,'bottle']],
  skip_shell:[[1.75,'shell'],[2.55,'skip'],[3.25,'skip'],[3.85,'skip']],
  sun_visor:[[.9,'paper'],[3.15,'bird'],[4.2,'paper']],
  leak_test:[[1.65,'bottle'],[3.4,'boot'],[3.8,'crab']],
  crosswind_supper:[[.35,'fire'],[2.0,'kite'],[3.65,'fish']],
  bookmark_thief:[[1.35,'bird'],[2.15,'cloth'],[3.2,'bird']],
  slow_courier:[[.5,'turtle'],[2.6,'paper'],[4.4,'bottle']],
  paper_tide:[[1.7,'bottle'],[2.2,'jelly'],[3.5,'notes'],[4.8,'jelly']],
  low_brass:[[1.05,'notes'],[1.75,'whale'],[2.55,'ship'],[3.8,'notes']],
};

function isFishingStory(kind) {
  return kind==='fish_land' || kind==='boot_land' || kind==='crabline';
}

function fishingFrame(time) {
  if(time<.52) return 0;
  if(time<.95) return 1;
  if(time<1.24 || (time>=4.55 && time<5.05)) return 2;
  if(time>=9.4) return 0;
  return 3;
}

function fishingAction(ctx,scene,x,y,opacity) {
  const {kind,time:t}=scene;
  if(t>=5.7) {
    fishingPayoff(ctx,scene,x,y,opacity);
    return;
  }
  if(t<.95) return;
  const frame=fishingFrame(t);
  const [tipX,tipY]=rodTips[frame===2 ? 2 : 3];
  const fly=ease((t-.95)/.7);
  const pull=ease((t-4.62)/1.08);
  const nibble=(Math.sin(t*23)*2.7)*(
    Math.max(0,1-Math.abs(t-3.08)*3)+Math.max(0,1-Math.abs(t-4.31)*4)
  );
  const catchX=x+mix(mix(57,114,fly),49,pull);
  const catchY=y+mix(mix(-90,27,fly)-Math.sin(fly*Math.PI)*21+nibble,-29,pull);

  ctx.save();
  ctx.globalAlpha*=opacity;
  stroke([[x+tipX,y+tipY],[catchX,catchY]],'#d6e2c9',1.1);
  if(t<4.62) {
    ctx.fillStyle='#e98b5a';
    ctx.beginPath();ctx.ellipse(catchX,catchY,3.4,4.3,0,0,Math.PI*2);ctx.fill();
    if(t>=1.65) waterfallRipples(catchX,catchY,Math.max(0,t-1.65));
  } else {
    const prop=kind==='boot_land'?'boot':kind==='crabline'?'crab':'fish';
    const twist=kind==='fish_land'?Math.sin(t*18)*.34:kind==='boot_land'?.38:0;
    castProp(ctx,prop,catchX,catchY,kind==='crabline'?.95:1.22,twist,{level:y-2,lifted:true,contact:false,opacity:opacity*ease((t-4.62)/.2)});
    drawProp(ctx,prop,catchX,catchY,kind==='crabline'?.95:1.22,twist,ease((t-4.62)/.2),t*11);
  }
  ctx.restore();
}

function fishingPayoff(ctx,scene,x,y,opacity) {
  const {kind,time:t,grip:[hx,hy]}=scene;
  const between=(start,end)=>ease((t-start)/(end-start));
  const boot=kind==='boot_land', crab=kind==='crabline';
  const back=between(9.91,10.47);
  const lay=between(5.7,6.1);
  const rodX=mix(x+32+plantedRod.dx,x+hx,back), rodY=mix(y+plantedRod.dy,y+hy,back), leans=mix(.48,plantedRod.angle,lay*(1-back));
  // Its butt in the wet sand beside him. Laid down it would lie in the sea.
  const rod=['rod',mix(x+34,rodX,lay),mix(y-46,rodY,lay),1.06,leans];
  if(lay>.5 && back<.5) castProp(ctx,...rod,{level:y+1,lifted:true,opacity});
  else joinHim(ctx,...rod.slice(0,3),pen=>drawProp(pen,...rod,opacity));
  drawProp(ctx,...rod,opacity);

  const catchType=boot?'boot':crab?'crab':'fish';
  const catchScale=crab?.95:1.22;
  const down=between(5.7,6.3);
  // While his hand is still down there. Then it comes up with him.
  const grab=between(boot || crab?6.3:6.43,boot || crab?6.58:6.78);
  const leaveAt=boot?8.6:crab?7.9:7.64;
  const waterAt=boot?9.37:crab?9.24:8.42;
  const swim=between(waterAt,waterAt+.47);
  if(swim>=1) return;
  let objectX=mix(x+49,x+(crab?43:23),down);
  let objectY=mix(y-29,y-7,down);
  let angle=boot?.4:0, cover;
  if(t<leaveAt) {
    if(boot && t>=7.09) angle=.9+Math.sin(t*21)*.24*(1-between(7.62,8.0));
    if(!boot && !crab) angle=Math.sin(t*25)*(.17+.35*between(7.12,7.56));
    const held=scene.holdAt?.(catchType,catchScale,angle) ?? {x:x+hx,y:y+hy-5,angle};
    objectX=mix(objectX,held.x,grab);
    objectY=mix(objectY,held.y,grab);
    if(grab===1) cover=held.cover;
    if(boot && t>=7.09) for(const shift of [0,.4,.75]) {
      const drop=((t-7.05)*2.7+shift)%1;
      ctx.fillStyle='rgba(164,222,223,'+((1-drop)*opacity)+')';
      ctx.beginPath();ctx.ellipse(objectX+4.6+shift*8,objectY+9.5+drop*36,.8,1.7,0,0,7);ctx.fill();
    }
  } else {
    // It leaves from the hand it was in.
    const from=placeHeld(catchType,...storyPoses[boot ? 'windup' : crab ? 'offer' : 'high'],catchScale,boot ? .9 : 0);
    const start={x:x+from.x,y:y+from.y};
    const landing={x:x+(crab?124:141),y:y+27};
    const crabLands=8.34;
    const scurry=between(crabLands,waterAt);
    // The boot is heavy. It gathers speed in his hand and goes over his head in one high arc.
    const thrown=(t-leaveAt)/(waterAt-leaveAt), lobbed=(thrown<.25 ? thrown*thrown*2 : thrown-.125)/.875;
    const result=crab ? t<crabLands ? arcPoint(start,{x:x+52,y:y-4},(t-leaveAt)/(crabLands-leaveAt),7) :
      {x:mix(x+52,landing.x,scurry),y:mix(y-4,landing.y,scurry)-2*Math.sin(scurry*Math.PI*6)**2} :
      boot ? arcPoint(start,landing,lobbed,102) : arcPoint(start,landing,thrown,31);
    objectX=result.x+swim*(crab?23:16);
    objectY=result.y+swim*6;
    angle=boot ? .9+(t-leaveAt)*5 : (t-leaveAt)*(crab?0:9);
    if(boot) objectY=overHisHead(scene,catchType,objectX,objectY,catchScale,angle,true);
    if(t>=waterAt) waterfallRipples(objectX,landing.y,t-waterAt);
  }
  if(swim>0) {
    ctx.save();ctx.beginPath();ctx.rect(0,0,width,y+29);ctx.clip();
    objectY+=swim*22;
  }
  // In his hand it is a part of him. Before and after that its shadow is on the sand under it, until the water has it.
  if(cover || t<leaveAt && grab===1) joinHim(ctx,catchType,objectX,objectY,pen=>drawProp(pen,catchType,objectX,objectY,catchScale,angle,opacity,0));
  else castProp(ctx,catchType,objectX,objectY,catchScale,angle,{level:y-2,lifted:true,opacity:opacity*(1-swim)});
  drawProp(ctx,catchType,objectX,objectY,catchScale,angle,opacity,t*11);
  if(cover) scene.drawFingers?.(ctx,cover);
  if(swim>0) ctx.restore();
}

function storyEvent(ctx,scene,x,y,opacity,glowing,heldAlready=false) {
  if(scene.pastime) {scene.pastime.draw(ctx,scene,glowing,heldAlready);return;}
  const {kind,time:t,grip:[hx,hy]}=scene;
  const hand=scene.hand ?? {x:x+hx,y:y+hy};
  x=scene.anchorX ?? x;
  // shadow() says the next thing drawn stands on the sand at that height, and its own outline does the rest.
  let sandBelow=null;
  const prop=(name,a,b,scale=1,angle=0)=>{
    if(sandBelow!==null) castProp(ctx,name,a,b,scale,angle,{level:sandBelow,opacity});
    sandBelow=null;
    drawProp(ctx,name,a,b,scale,angle,opacity,t*11);
  };
  // For what he holds or wears.
  const hisProp=(name,a,b,scale=1,angle=0)=>{
    sandBelow=null;
    prop(name,a,b,scale,angle);
    joinHim(ctx,name,a,b,pen=>drawProp(pen,name,a,b,scale,angle,opacity,0));
  };
  const at=(start,end)=>ease((t-start)/(end-start));
  const shadow=(a,b)=>{sandBelow=b;};
  const water=(a,b)=>waterfallRipples(a,b,t);
  if(kind==='hat_break') {
    if(glowing) return;
    if(t<4.15) {
      const [book,index]=scene.pose;
      // Sitting down, he moves from pose to pose and the hat goes with his head.
      const {face}=scene, [dx,dy,lean]=seatHat('straw-hat',scene,{s:1.02,a:.02});
      hisProp('straw-hat',scene.headAt.x+dx*face,scene.headAt.y+dy,1.02*face,(.02+lean)*face);
      scene.drawHandsOverHat?.(ctx);
    } else if(t<6.7) {
      const lift=at(4.15,5.22);
      const hatX=x+mix(5,48,lift),hatY=y+mix(-51,-3,lift)-Math.sin(Math.PI*lift)*42;
      const turn=.26+lift*3.17;
      castProp(ctx,'straw-hat',hatX,hatY,1.02,turn,{level:y-3+propFoot('straw-hat',1.02,3.43),lifted:true,opacity});
      prop('straw-hat',hatX,hatY,1.02,turn);
    } else if(t<7.05) {
      // He has it before he straightens up again.
      const lift=at(6.7,7.05);
      const grip=scene.holdAt?.('straw-hat',1.02,.08) ?? {...hand,angle:0};
      const a=mix(x+48,grip.x,lift), b=mix(y-3,grip.y,lift), turn=mix(3.43,grip.angle,lift);
      if(lift<.6) {
        castProp(ctx,'straw-hat',a,b,1.02,turn,{level:y-3+propFoot('straw-hat',1.02,3.43),lifted:true,opacity});
        prop('straw-hat',a,b,1.02,turn);
      } else hisProp('straw-hat',a,b,1.02,turn);
    } else {
      const grip=scene.holdAt?.('straw-hat',1.02,.08) ?? hand;
      hisProp('straw-hat',grip.x,grip.y,1.02,.08);
      if(grip.cover) scene.drawFingers(ctx,grip.cover);
    }
    return;
  }
  if(isFishingStory(kind)) {
    if(!glowing) {
      if(scene.extra?.pose) {
        if(scene.rodFrame===undefined) drawLooseRod(ctx,scene,hand,.46+.22*Math.sin(scene.extra.phase*3),opacity);
      } else fishingAction(ctx,scene,x,y,opacity);
    }
    return;
  }
  if (keyframedBeats.has(kind)) {
    playKeyframedBeat(kind,{ctx,t,x,y,hand,opacity,glowing,water,scene});
    if(kind==='tangled_line' && !scene.leftover && !glowing && Boolean(scene.lineBehind)===storyBack) drawTangledLine(scene,t,x,y,hand,opacity,scene.rodTip);
    if(scene.leftover || storyBack) return;
    if(kind==='crooked_mast' && !glowing) {
      const p=at(2.4,5.2);
      // From the top of the mast to a peg in the sand, slack at first.
      const mast=settledSprites(kind).find(({p,k})=>p==='plank' && k), [mx,my,size,tilt]=sampleBeatKeys(mast.k,Math.max(t,mast.k[0][0])) ?? [], [tx,ty]=tiePoints.plank;
      if(t>=2.4 && t<8.1) {
        const top=[x+mx+(tx*Math.cos(tilt)-ty*Math.sin(tilt))*size,y+my+(tx*Math.sin(tilt)+ty*Math.cos(tilt))*size], peg=[x+mx+34,y-2];
        stroke([top,[mix(top[0],peg[0],.5),mix(top[1],peg[1],.5)+(1-p)*9],peg],'#daccaa',1.25);
      }
    }
    if(kind==='sand_reign' && !glowing && t>=4 && t<5.25) {
      const reach=at(4,4.5)*(1-at(4.65,5.25));
      ctx.save();ctx.globalAlpha=opacity*reach;
      stroke([[x+4,y+18-reach*16],[x+34,y+14-reach*21],[x+62,y+18-reach*18]],'#e9fff0',2.5);
      ctx.restore();
    }
    if(kind==='kite_retrieve' && !glowing && t<4.7) {
      const flight=keyframedBeats.get(kind).find(sprite=>sprite.p==='kite');
      const [baseX,baseY]=sampleBeatKeys(flight.k,t);
      const [driftX,driftY]=catalogHover(scene,y+baseY,y);
      const dx=baseX+driftX,dy=baseY+driftY;
      const fray=at(3.35,3.9);
      const midX=mix(hand.x,x+dx,.51),midY=mix(hand.y,y+dy,.51)+7;
      if(t<4) stroke([[hand.x,hand.y],[midX,midY],[mix(x+dx,midX,fray),mix(y+dy,midY,fray)+fray*13]],'#e3e8c7',.85);
      if(t>=3.35) stroke([[x+dx,y+dy],[midX+fray*24,midY+fray*18]],'#e3e8c7',.85);
    }
    if(kind==='sand_writing' && !glowing) drawSandWriting(x,y,t,hand);
    return;
  }
  if (glowing) {
    if(kind==='exchange' && t>2.4 && t<5.3) {
      const alpha=at(2.4,2.8)*(1-at(4.8,5.3))*opacity;
      const craftX=x+73;
      ctx.fillStyle='rgba(185,255,193,'+(.27*alpha)+')';
      ctx.beginPath();ctx.moveTo(craftX,y-146);ctx.lineTo(x+30,y+4);ctx.lineTo(x+99,y+4);ctx.fill();
      glow(x+65,y,31,'rgba(174,255,179,'+(.36*alpha)+')');
    }
    if(kind==='meteor' && t>.2 && t<2.28) {
      const px=x+120-170*at(.2,2.28),py=43+100*at(.2,2.28);
      stroke([[px+45,py-25],[px,py]],'#e3ddaff0',2);
      prop('star',px,py,.63);
    }
    if(kind==='tea' && t>2.6) glow(x+42,y-11,32,'#ffb36b80');
    if(kind==='glowtide' && t>2.2) {
      const alpha=at(2.2,3.2)*(1-at(6.8,8.2))*opacity;
      glow(x+72,y-18,42,'rgba(150,255,210,'+(.32*alpha)+')');
      glow(x+36,y-3,18,'rgba(255,220,145,'+(.25*alpha)+')');
    }
    if(kind==='tide_lamp') {
      let bx, by;
      if(t<2.5) {
        const inP=at(.2,2.2);
        bx=x+128-inP*92; by=y+26-inP*29+Math.sin(t*4)*(1-inP)*2.5;
      } else if(t<4.7) {
        bx=hand.x; by=hand.y;
      } else {
        const outP=at(4.7,6.5);
        bx=x+36+outP*110; by=y-2+outP*28+Math.sin(t*4)*outP*2.5;
      }
      const pulse=.38+.14*Math.sin(t*6);
      glow(bx,by-2,24+Math.sin(t*6)*4,'rgba(255,222,142,'+(pulse*opacity)+')');
      prop('star',bx,by-1,.36,t*1.2);
    }
    if(kind==='crosswind_supper') {
      const fireX=x+43;
      const gustPush=Math.sin(Math.PI*at(1.7,4.1));
      glow(fireX,y-8,28+gustPush*8,'rgba(255,179,107,'+(.42*opacity)+')');
      if(gustPush>.05) {
        ctx.save(); ctx.globalAlpha*=opacity*gustPush;
        for(let i=0;i<5;i++) {
          const ep=((t*1.1+i*.23)%1);
          glow(fireX-ep*58,y-14-ep*26+Math.sin(t*7+i)*4,2.4,'#ffd87d');
        }
        ctx.restore();
      }
    }
    if(kind==='paper_tide') {
      const lx=t<1.75 ? hand.x : x+46+at(1.75,6.4)*125;
      const ly=t<1.75 ? hand.y : y+14+Math.sin(t*3.5)*2;
      glow(lx,ly-3,28,'rgba(255,204,126,'+(.52*opacity)+')');
      for(let i=0;i<5;i++) {
        const start=2.0+i*.45;
        const jp=at(start,start+3.2);
        if(jp<=0 || jp>=1) continue;
        const jx=x+68+i*26+Math.sin(t*2.4+i)*9;
        const jy=y+16-jp*(115+(i%2)*24);
        const jAlpha=Math.sin(jp*Math.PI)*opacity;
        glow(jx,jy,22,'rgba(176,244,232,'+(.42*jAlpha)+')');
        drawProp(ctx,'jelly',jx,jy,.62+Math.sin(t*4+i)*.05,Math.sin(t*2+i)*.1,jAlpha,t*9+i);
      }
    }
    if(kind==='low_brass') {
      glow(x+32,y-4,12,'rgba(255,214,136,'+(.38*opacity)+')');
      for(let i=0;i<3;i++) {
        const np=at(2.55+i*.42,4.35+i*.42);
        if(np<=0 || np>=1) continue;
        const nx=x+124+i*14+Math.sin(t*4+i)*6;
        const ny=270-np*48;
        const nAlpha=Math.sin(np*Math.PI)*opacity;
        glow(nx,ny,16,'rgba(255,232,162,'+(.38*nAlpha)+')');
        drawProp(ctx,'notes',nx,ny,.82-np*.18,0,nAlpha,t*11);
      }
    }
    return;
  }
  switch(kind) {
    case 'bottle': {
      if(t<1.25) {prop('bottle',hand.x,hand.y,.7);break;}
      const toss=arcPoint({x:x+42,y:y-56},{x:x+75,y:y+28},(t-1.25)/.92,36);
      const drift=at(2.17,7.8);
      prop('bottle',toss.x+drift*115,toss.y+drift*15+Math.sin(t*5)*drift*2,.74,t*1.35);
      if(t>=2.17) water(toss.x+drift*115,toss.y+drift*15+7);
      break;
    }
    case 'exchange': {
      const arrival=at(0,2.4), departure=at(5.3,8.1);
      const craftX=x+73+187*(1-arrival)+233*departure;
      const craftY=y-146-45*(1-arrival)-88*departure+Math.sin(t*4)*1.5;
      prop('ufo',craftX,craftY,.62+arrival*.35-departure*.35,Math.sin(t*2)*.07);
      if(t>=1.6 && t<3.22) prop('coconut',hand.x,hand.y-4,.83);
      if(t>=3.22 && t<4.9) {
        const p=at(3.22,4.9);
        prop('coconut',mix(x+26,craftX,p),mix(y-54,craftY+6,p),.83-.37*p,p*5);
      }
      break;
    }
    case 'repair': {
      const mark=x+24, impact=[1.2,2.05,2.96].findLast(v=>t>=v);
      shadow(mark,y,1);
      prop('plank',mark+at(3.3,4.3)*19,y-3,.95,-.16-at(3.3,4.3)*.08);
      if(t<3.3) prop('hammer',hand.x,hand.y,.84,scene.pose[1]===4?1.06:-.42);
      if(impact!==undefined && t-impact<.28) {
        const p=(t-impact)/.28;
        ctx.save(); ctx.globalAlpha*=opacity;
        for(let i=0;i<5;i++) stroke([[mark+i*3,y-5-p*18],[mark+i*3+3,y-8-p*18]],'#eed19bb0');
        ctx.restore();
      }
      break;
    }
    case 'chess': {
      const boardX=x+31, boardY=y-7;
      shadow(boardX,boardY,.8);
      prop('chess',boardX,boardY,.85);
      const moveA=at(2.5,3.12),moveB=at(5.5,6);
      ctx.save(); ctx.globalAlpha*=opacity;
      drawPawn(ctx,boardX+7-moveB*7,boardY-6+moveB*5,'#4a4256');
      drawPawn(ctx,boardX-5+moveA*6,boardY-1-moveA*4,'#fff1bd');
      ctx.restore();
      const finX=x+118-65*at(0,2)+110*at(6.2,9);
      prop('fin',finX,y+22,.91-.24*at(6.2,9));
      water(finX,y+23);
      break;
    }
    case 'supper': case 'tea': {
      const fireX=x+43;
      shadow(fireX,y,.8);
      prop('fire',fireX,y,.76);
      prop(kind==='supper'?'pan':'coconut',kind==='tea'&&t>3.8?hand.x:fireX-1,
        kind==='tea'&&t>3.8?hand.y:y-16,.83);
      if(kind==='supper') {
        const crab=fireX+94*(1-at(.9,3.4))+91*at(4.9,7.6);
        shadow(crab,y-1,.55);prop('crab',crab,y-1,.73);
      } else if(t>3) prop('jelly',x+103-at(3,5)*25,y-65-at(5,8)*25,.68);
      break;
    }
    case 'page': {
      if(t<3) prop('book',hand.x,hand.y,.82);
      else prop('book',x+13,y-8,.82);
      if(t>=2.6) {
        const p=at(2.6,6.1);
        prop('paper',x+29+p*125,y-33-78*p+Math.sin(t*8)*p*6,.75,p*4.6);
      }
      break;
    }
    case 'kite': case 'flag': {
      const p=at(.7,3.6), pull=at(4.6,6);
      if(kind==='flag') {
        const planted=t>1.3;
        prop('flag',planted?x+42:hand.x,planted?y:hand.y,1,Math.sin(t*7)*.12);
        if(t>=2.8) {
          const blow=at(2.8,6.2);
          prop('cloth',x+48+blow*155,y-16-blow*72+Math.sin(t*7)*blow*8,.78,blow*3.8);
        }
      } else {
        const kx=x+30+103*p+Math.sin(t*4)*p*18+57*pull;
        const ky=y-15-112*p-Math.sin(t*3)*p*12-36*pull;
        if(t<6.03) {
          ctx.save(); ctx.globalAlpha*=opacity;
          stroke([[hand.x,hand.y],[kx,ky]],'#eedfc0d0',.8);
          ctx.restore();
        }
        prop('spool',hand.x,hand.y,.8);prop('kite',kx,ky,1,Math.sin(t*4)*.26);
      }
      break;
    }
    case 'shell':
      prop('shell',hand.x,hand.y,.75);
      for(let n=0;n<3;n++) {
        const p=at(1+n*.6,3+n*.6);
        if(p>0&&p<1) prop('notes',hand.x+22*p,hand.y-46*p,.8-p*.2);
      }
      break;
    case 'turtle': {
      const tx=x+111-65*at(0,3.4)+125*at(5.1,9);
      const ty=y+30-29*at(0,3.4)+28*at(5.1,9);
      if(ty>y+12) water(tx,ty);else shadow(tx,ty,.76);
      prop('turtle',tx,ty,.85,Math.sin(t*3)*.08);
      if(t>3.1 && t<5.1) prop('shell',hand.x,hand.y,.66);
      break;
    }
    case 'toll': case 'siege': {
      const tx=x+112-82*at(0,3.1)+91*at(4.7,7.9);
      shadow(tx,y,.55);prop('crab',tx,y,.78);
      if(kind==='toll') {
        if(t<3.2) prop('shell',hand.x,hand.y,.57);
        else prop('shell',tx+6,y-9,.57);
      } else {
        const collapse=at(3.4,4.5);
        shadow(x+41,y,.9);
        prop('castle',x+41,y,.88-collapse*.44,collapse*.69);
      }
      break;
    }
    case 'radio':
      shadow(x+30,y,.75);prop('radio',x+30,y,.85);
      if(t>2 && t<4.5) prop('notes',x+36+(t-2)*8,y-24-(t-2)*16,.78);
      if(t>3) prop('ship',28+860*at(3,10),249,.58);
      break;
    case 'meteor':
      if(t>2.8) {
        if(t<5.5) prop('coconut',x+17,y-125*(1-at(2.8,3.7)),.89);
        else prop('coconut',hand.x,hand.y,.89);
      }
      break;
    case 'sail': {
      const p=at(1.25,4.1), get=at(4.1,6.4);
      prop('sail',mix(hand.x,x+54,p)-get*41,mix(hand.y,y-12,p)-Math.sin(p*Math.PI)*88,.9,p*1.22-get*.92);
      break;
    }
    case 'heavy_tug': {
      const rodAngle=t>1.35 && t<1.9 ? -.38 : .08;
      if(t<2.7) prop('rod',hand.x,hand.y,.88,rodAngle);
      else { shadow(x-16,y,.65); prop('rod',x-16,y-3,.82,.52); }
      const tip={x:hand.x+20,y:hand.y-17};
      if(t<1.8) {
        const tugX=x+96+Math.sin(t*14)*4;
        ctx.save(); ctx.globalAlpha*=opacity;
        stroke([[tip.x,tip.y],[tugX,y+20]],'#e0e3c6b8',.85);
        ctx.restore();
        water(tugX,y+21);
      } else if(t<2.7) {
        const toss=arcPoint({x:x+96,y:y+18},{x:x+36,y:y-3},(t-1.8)/.9,54);
        if(t<2.3) {
          ctx.save(); ctx.globalAlpha*=opacity;
          stroke([[tip.x,tip.y],[toss.x,toss.y]],'#e0e3c699',.75);
          ctx.restore();
        }
        prop('shell',toss.x,toss.y,.92,(t-1.8)*4.2);
      } else if(t<3.5) {
        shadow(x+36,y,.62); prop('shell',x+36,y-3,.92,0);
      } else if(t<6.1) {
        prop('shell',hand.x,hand.y,.86,-.15);
      }
      if(t>=4.0 && t<5.6) {
        const np=at(4.0,5.6);
        drawProp(ctx,'notes',hand.x+14+np*18,hand.y-12-np*34,.75-np*.2,0,opacity*(1-np),t*11);
      }
      break;
    }
    case 'tide_lamp': {
      if(t<2.5) {
        const inP=at(.2,2.2);
        const bx=x+128-inP*92, by=y+26-inP*29+Math.sin(t*4)*(1-inP)*2.5;
        if(by>y+8) water(bx,by+5); else shadow(bx,y,.52);
        prop('bottle',bx,by,.8,Math.sin(t*3)*.22);
      } else if(t<4.7) {
        prop('bottle',hand.x,hand.y,.82,-.12);
      } else {
        const outP=at(4.7,6.5);
        const bx=x+36+outP*110, by=y-2+outP*28+Math.sin(t*4)*outP*2.5;
        if(by>y+8) water(bx,by+5); else shadow(bx,y,.52);
        prop('bottle',bx,by,.8,outP*.4);
      }
      break;
    }
    case 'skip_shell': {
      if(t<1.75) {
        prop('shell',hand.x,hand.y,.62);
      } else if(t<4.2) {
        let pt, fade=opacity;
        if(t<2.55) pt=arcPoint({x:x+42,y:y-54},{x:x+102,y:y+18},(t-1.75)/.8,22);
        else if(t<3.25) pt=arcPoint({x:x+102,y:y+18},{x:x+152,y:y+20},(t-2.55)/.7,15);
        else if(t<3.85) pt=arcPoint({x:x+152,y:y+20},{x:x+188,y:y+22},(t-3.25)/.6,8);
        else {
          const sp=at(3.85,4.2);
          pt={x:x+188+sp*8,y:y+22+sp*3}; fade=opacity*(1-sp);
        }
        drawProp(ctx,'shell',pt.x,pt.y,.58,t*8,fade,t*11);
      }
      if(t>=2.55 && t<3.45) water(x+102,y+20);
      if(t>=3.25 && t<4.15) water(x+152,y+22);
      if(t>=3.85 && t<4.75) water(x+188,y+24);
      break;
    }
    case 'sun_visor': {
      const breath=Math.sin(t*3.2)*1.2;
      if(t<1.65) prop('book',hand.x,hand.y,.8);
      else if(t<4.2) prop('book',x+12,y-22+breath,.84,.18);
      else if(t<5.4) prop('book',hand.x,hand.y,.8,-.1);
      else { shadow(x+22,y,.6); prop('book',x+22,y-3,.8); }
      if(t>=1.9 && t<5.8) {
        let bx, by, ba=0;
        if(t<3.0) {
          const ap=at(1.9,3.0);
          bx=mix(x+190,x+14,ap); by=mix(y-140,y-34,ap)-Math.sin(ap*Math.PI)*18;
        } else if(t<4.15) {
          const hop=t>3.3 && t<3.65 ? Math.sin(((t-3.3)/.35)*Math.PI)*6 : 0;
          bx=x+14; by=y-34+breath-hop;
        } else {
          const dp=at(4.15,5.8);
          bx=mix(x+14,x-140,dp); by=mix(y-34,y-155,dp); ba=-.2;
        }
        prop('bird',bx,by,.66,ba);
      }
      break;
    }
    case 'leak_test': {
      if(t<.65 || t>=5.0) {
        shadow(x+26,y,.68); prop('bucket',x+26,y-4,.88);
      } else {
        const ba=t>=1.1 && t<2.2 ? Math.PI : t>=2.75 && t<4.0 ? 2.6 : 0;
        prop('bucket',hand.x,hand.y,.88,ba);
      }
      if(t>=1.55 && t<2.45) {
        ctx.save(); ctx.globalAlpha*=opacity*.85;
        ctx.strokeStyle='#bfe7f2'; ctx.lineWidth=1.4;
        for(let i=0;i<4;i++) {
          const dp=((t-1.55)*2.4+i*.25)%1;
          const dx=hand.x-4+i*2.5, dy=hand.y+8+dp*28;
          ctx.beginPath(); ctx.moveTo(dx,dy); ctx.lineTo(dx,dy+5); ctx.stroke();
        }
        ctx.restore();
      }
      if(t>=3.45 && t<6.4) {
        let cx, cy;
        if(t<4.0) {
          const fall=arcPoint({x:hand.x,y:hand.y},{x:x+46,y:y-1},(t-3.45)/.55,16);
          cx=fall.x; cy=fall.y;
        } else {
          cx=x+46+at(4.0,6.4)*135; cy=y-1;
        }
        shadow(cx,y,.52); prop('crab',cx,cy,.68);
      }
      break;
    }
    case 'crosswind_supper': {
      const fireX=x+43;
      const gustPush=Math.sin(Math.PI*at(1.7,4.1));
      shadow(fireX,y,.82);
      prop('fire',fireX,y,.78,-gustPush*.48);
      const holdingPan=t>=3.4 && t<4.8;
      const panAngle=t>=3.5 && t<3.9 ? -.32 : 0;
      prop('pan',holdingPan ? hand.x : fireX-1,holdingPan ? hand.y : y-16,.84,panAngle);
      if(t>=3.55 && t<4.5) {
        const fp=(t-3.55)/.95;
        const fishPt=arcPoint({x:fireX,y:y-18},{x:fireX,y:y-18},fp,48);
        prop('fish',fishPt.x,fishPt.y,.72,fp*Math.PI*2);
      }
      if(gustPush>.08) {
        ctx.save(); ctx.globalAlpha*=opacity*gustPush*.38;
        ctx.fillStyle='#cfd9de';
        for(let i=0;i<4;i++) {
          const sp=((t*.9+i*.25)%1);
          ctx.beginPath();
          ctx.ellipse(fireX-10-sp*52,y-22-sp*28+Math.sin(t*4+i)*4,6+sp*7,4+sp*4,0,0,Math.PI*2);
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }
    case 'bookmark_thief': {
      if(t<2.5) prop('book',hand.x,hand.y,.8);
      else { shadow(x+16,y,.62); prop('book',x+16,y-6,.8); }
      let bx=x+230, by=y-155;
      if(t>=.8 && t<5.9) {
        if(t<2.15) {
          const inPt=arcPoint({x:x+230,y:y-155},{x:x+36,y:y-10},(t-.8)/1.35,-18);
          bx=inPt.x; by=inPt.y;
        } else {
          const outP=at(2.15,5.9);
          bx=x+36-outP*235; by=y-10-outP*155-Math.sin(outP*Math.PI)*24;
        }
        prop('bird',bx,by,.72,t>=2.15 ? -.18 : .14);
      }
      if(t<2.15) {
        shadow(x+34,y,.45); prop('cloth',x+34,y-3,.62);
      } else if(t<5.9) {
        prop('cloth',bx-6,by+12,.58,Math.sin(t*14)*.28);
      }
      break;
    }
    case 'slow_courier': {
      const arr=at(0,2.3), dep=at(4.1,6.4);
      const tx=x+120-70*arr+92*dep;
      const ty=y+28-27*arr+29*dep;
      if(ty>y+10) water(tx,ty+4); else shadow(tx,y,.76);
      prop('turtle',tx,ty,.84,Math.sin(t*3)*.07);
      if(t<2.4) prop('bottle',tx-16,ty-2,.72,.28);
      else if(t<4.5) prop('bottle',hand.x,hand.y,.74,-.1);
      else { shadow(x+22,y,.45); prop('bottle',x+22,y-3,.72); }
      if(t>=3.2 && t<5.5) prop('paper',hand.x+4,hand.y-14,.68,Math.sin(t*6)*.12);
      break;
    }
    case 'paper_tide': {
      if(t<1.75) {
        prop('lamp',hand.x,hand.y,.66);
      } else {
        const lp=at(1.75,6.4);
        const lx=x+46+lp*125, ly=y+14+Math.sin(t*3.5)*2;
        water(lx,ly+6);
        prop('lamp',lx,ly,.62,Math.sin(t*3)*.09);
      }
      break;
    }
    case 'low_brass': {
      shadow(x+26,y,.72); prop('radio',x+26,y-2,.82);
      if(t>=1.0 && t<2.3) {
        const rp=at(1.0,2.3);
        drawProp(ctx,'notes',x+32+rp*14,y-22-rp*26,.72,0,opacity*(1-rp),t*11);
      }
      if(t>=1.85 && t<5.2) prop('baton',hand.x,hand.y,.88,Math.sin(t*8)*.45);
      if(t>=1.6 && t<4.7) {
        const wp=at(1.6,4.7);
        const wx=x+65+wp*120, wy=320-Math.sin(wp*Math.PI)*56;
        const ws=1.2*stageSize(wy), wa=.42*Math.cos(wp*Math.PI);
        if(t<2.3 || t>3.9) water(wx,326);
        prop('whale',wx,wy,ws,wa);
      } else if(t>=4.7 && t<5.2) {
        water(x+185,326);
      }
      break;
    }
    case 'tally': {
      const rowX=x+34, rowY=y-3;
      for(let i=0;i<3;i++) {
        shadow(rowX+i*17,rowY,.42);
        prop('shell',rowX+i*17,rowY,.52);
      }
      if(t<2.2) prop('shell',hand.x,hand.y,.62);
      const crabX=x+118-72*at(0,3.4)+96*at(4.8,7.6);
      shadow(crabX,rowY,.55);
      prop('crab',crabX,rowY,.72);
      if(t>3.4 && t<5.1) prop('shell',crabX+5,rowY-8,.52);
      break;
    }
    case 'bookmark': {
      prop('book',x+13,y-8,.82);
      if(t<3.2) prop('cloth',hand.x,hand.y,.55,Math.sin(t*4)*.12);
      else prop('cloth',x+28,y-18,.55,.18);
      const perch=at(1.2,3.4), leave=at(4.6,7.2);
      const birdX=x+96-44*perch+88*leave;
      const birdY=y-57-Math.sin(perch*Math.PI)*31-18*leave;
      prop('bird',birdX,birdY,.68,0);
      break;
    }
    case 'shim': {
      const mark=x+26, impact=[1.3,2.4].findLast(v=>t>=v);
      shadow(mark,y,1);
      const slide=at(3.1,4.6);
      prop('plank',mark+slide*23,y-3,.92,-.14-slide*.08);
      if(t<3.1) prop('hammer',hand.x,hand.y,.8,scene.pose[1]===4?1.06:-.42);
      if(impact!==undefined && t-impact<.28) {
        const p=(t-impact)/.28;
        for(let i=0;i<5;i++) stroke([[mark+i*3,y-5-p*16],[mark+i*3+3,y-8-p*16]],'#eed19bb0');
      }
      break;
    }
    case 'shade': {
      if(t<2.8) {
        const p=at(1.8,2.8);
        prop('coconut',x+41,y-142*(1-p),.85,p*4);
      } else {
        prop('coconut',x+41,y-5,.85);
        if(t<4.4) {
          const p=at(2.8,4.4);
          for(let i=0;i<4;i++) stroke([[x+30+i*5,y-18-p*12],[x+36+i*5,y-24-p*12]],'#eed19bb0');
        }
      }
      break;
    }
    case 'static': {
      shadow(x+30,y,.75); prop('radio',x+30,y,.85);
      if(t>1.6 && t<3.6) prop('notes',x+38+(t-1.6)*9,y-24-(t-1.6)*13,.7);
      const crabX=x+112-66*at(0,3.6)+82*at(5,7.6);
      shadow(crabX,y,.55); prop('crab',crabX,y,.72);
      if(t>3.6 && t<5.2) stroke([[crabX-10,y-20],[crabX-2,y-32],[crabX+7,y-22]],'#eed19bb0');
      break;
    }
    case 'gulls': {
      const birds=[[x+73,y-143],[x+98,y-151],[x+124,y-140]];
      for(let i=0;i<birds.length;i++) {
        const arrive=at(.4+i*.5,1.6+i*.5);
        const leave=at(5.4+i*.3,6.8+i*.3);
        const bx=mix(birds[i][0]+72,birds[i][0],arrive)+leave*92;
        const by=birds[i][1]-Math.sin(arrive*Math.PI)*22+leave*20;
        drawProp(ctx,'bird',bx,by,.62,0,opacity,t*9+i*.7);
      }
      break;
    }
    case 'swap': {
      const crabX=x+110-80*at(0,3)+86*at(5,7.6);
      shadow(crabX,y,.55); prop('crab',crabX,y,.75);
      if(t<2.8) prop('shell',hand.x,hand.y,.6);
      else if(t<4.8) prop('shell',crabX+8,y-9,.6);
      else prop('shell',x+40,y-3,.6);
      break;
    }
    case 'glowtide': {
      prop('shell',x+36,y-3,.6);
      const jellyY=y-42-at(2.2,5.2)*18;
      prop('jelly',x+82+Math.sin(t*2)*8,jellyY,.8);
      if(t>2.2) for(let i=0;i<5;i++) {
        const p=at(2.2+i*.2,4.2+i*.2);
        if(p>0&&p<1) prop('notes',x+52+i*9,y-28-p*24,.5-p*.12);
      }
      break;
    }
    case 'post': {
      if(t<1.1) prop('coconut',hand.x,hand.y,.8);
      else {
        const p=at(1.1,3.8);
        prop('coconut',x+42+p*95,y-8-Math.sin(p*Math.PI)*30,.8,p*4);
      }
      const bottleX=x+135+Math.sin(t*2)*4;
      if(t>2.4) { shadow(bottleX,y-1,.45); prop('bottle',bottleX,y-3,.7); }
      if(t>3.8) prop('paper',bottleX+3,y-13,.58,Math.sin(t*3)*.24);
      break;
    }
    case 'gambit': {
      const lower=at(.4,1.15);
      const pack=at(10.25,11.3);
      // From his hand to the sand and back into it, one board of one size.
      const size=propSize.chess, down=lower*(1-pack), grip=scene.holdAt?.('chess',size,-.18) ?? {...hand,angle:0};
      const bx=mix(grip.x,x+50,down), by=mix(grip.y,y-8,down), slope=mix(grip.angle*(scene.flip ?? 1),0,down);
      if(down<.5) hisProp('chess',bx,by,size,slope);
      else {
        castProp(ctx,'chess',bx,by,size,slope,{level:y-8+propFoot('chess',size),lifted:true,opacity});
        prop('chess',bx,by,size,slope);
      }
      // The castaway moves first, the crab answers, then steals the piece the castaway just moved.
      const extra=scene.extra;
      const checking=extra?.action?.name==='chessReply';
      const swap=checking ? Math.sin(Math.PI*ease((extra.phase-1.9)/2.9)) : 0;
      const crabX=x+163-79*at(1.1,3.1)+108*at(9.9,11.9)-12*swap;
      if(t>=1.1) {
        ctx.save();ctx.globalAlpha*=ease(sinceStart(scene,1.1)/.3);
        shadow(crabX,y,.65);
        prop('crab',crabX,y-1,.92);
        ctx.restore();
      }
      if(t>=1.15) {
        const hisMove=at(3.25,3.8), crabMove=at(5.35,6.05), reply=at(6.8,7.5);
        const stolen=at(9.05,9.3);
        const test=extra?.action?.name==='chessMove' ? Math.sin(Math.PI*ease((extra.phase-1.25)/3.55)) : 0;
        const paleX=mix(bx-8+4*hisMove+4*reply+test*7,crabX+pawnInClaw[0],stolen);
        const paleY=mix(by-5-Math.sin(Math.PI*hisMove)*6-Math.sin(Math.PI*reply)*7-test*6,y+pawnInClaw[1],stolen);
        const darkY=by-6-Math.sin(Math.PI*crabMove)*5-swap*5;
        ctx.save();
        ctx.globalAlpha*=opacity;
        ctx.globalAlpha*=ease(sinceStart(scene,1.15)/.3);
        drawPawn(ctx,paleX,paleY,'#fff1bd');
        ctx.globalAlpha*=1-at(10.3,10.6);
        drawPawn(ctx,bx+8-crabMove*6-swap*6,darkY,'#4a4256');
        ctx.restore();
      }
      break;
    }
  }
}
