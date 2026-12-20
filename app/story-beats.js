'use strict';

const keyframedBeats = new Map();

// Extra staging for a beat: where he walks mid-scene, how his body is pushed
// around, and what he fetches from behind the palm.
const beatOptions = new Map();

// Walks the beach during a scene: [at, dx from the mark, pace, facing on arrival].
function moveAt(kind,time) {
  return beatOptions.get(kind)?.moves?.findLast(([at])=>time>=at);
}

function bodyOffsetAt(kind,time) {
  const keys=beatOptions.get(kind)?.body;
  return keys && sampleBeatKeys(keys.map(([at,dx,dy,lift])=>[at,dx,dy,1,0,lift]),time)?.slice(0,2) || [0,0];
}

function beatEnd(title) {
  const plan=stories.get(title);
  if(!plan) return null;
  const times=[plan[1].at(-1)[0]];
  for(const sprite of keyframedBeats.get(plan[0]) ?? []) {
    if(sprite.k) times.push(sprite.k.at(-1)[0]);
  }
  return Math.max(...times);
}

// Loose things are brought in by the surf while he walks over. Anything built or
// planted on the beach stands there already.
const planted=new Set(['castle','flagpole','sign','shamrock']);
function stagePropsBeforeArrival(ctx,title,x,y,elapsed) {
  const kind=stories.get(title)?.[0];
  const sprites=keyframedBeats.get(kind);
  if(!sprites) return;
  const ashore=ease((elapsed-.2)/2.6);
  for(const sprite of sprites) {
    if(!sprite.pre) continue;
    const [dx,dy,scale,angle]=sampleBeatKeys(sprite.k,0);
    let px=x+dx, py=y+dy;
    const beached=sprite.g==='ground' && dy>=-14 && dy<14 && !planted.has(sprite.p);
    if(beached && ashore<1) {
      px+=(1-ashore)*44;
      py+=(1-ashore)*66;
      if(ashore<.7) waterfallRipples(px,py+5,elapsed);
    } else if(sprite.g==='ground' && dy>=-14) castProp(ctx,sprite.p,px,py,sprite.flip?-scale:scale,angle,{level:y-1});
    drawProp(ctx,sprite.p,px,py,sprite.flip?-scale:scale,angle+(beached?(1-ashore)*Math.sin(elapsed*5)*.4:0),
      beached?Math.min(1,elapsed*2):planted.has(sprite.p)?ease(elapsed/.9):1,elapsed*11);
  }
}

function beat(title, kind, poses, sounds, sprites, options) {
  stories.set(title, [kind,poses]);
  storySounds[kind] = sounds;
  if(options) beatOptions.set(kind,options);
  keyframedBeats.set(kind,sprites.map(sprite=>{
    if(!sprite.k) return sprite;
    const keys=sprite.k.map(key=>{
      const [time,anchor,dy,scale,angle,lift]=key;
      if(anchor!=='hand' && anchor!=='head') return key;
      const step=poses.findLast(([start])=>time>=start);
      const [book,frame]=storyPoses[step[1]];
      const face=step[2] ?? 1;
      const held=anchor==='hand' && placeHeld(sprite.p,book,frame,scale,angle*face);
      const [offsetX,offsetY]=held ? [held.x,held.y] : storyHeads[step[1]];
      const [bodyX,bodyY]=bodyOffsetAt(kind,time);
      const walked=moveAt(kind,time)?.[1] ?? 0;
      return [time,walked+bodyX+offsetX*face,bodyY+offsetY+dy,scale,angle,lift];
    });
    return {...sprite,k:keys};
  }));
}

beat('Coconut delivery','coconut_delivery',
 [[0,'scan'],[1.8,'wave'],[2.19,'high'],[2.6,'crouch'],[4.05,'offer'],[5.4,'listen'],
  [6.8,'crouch'],[7.75,'point'],[8.8,'ready']],
 [[1.05,'palm-rustle'],[2.24,'coconut'],[2.65,'coconut-roll'],[4.18,'coconut-lift'],[7.44,'coconut']],
 [{p:'coconut',pre:true,k:[[0,-19,-192,.76,-.08],[1.05,-19,-192,.76,-.08],[1.52,-17,-186,.76,.12],
   [2.24,17,-6,.88,2.2],[2.65,28,-9,.88,3.6,11],[3.3,36,-6,.88,4.75],[4.05,36,-6,.88,4.75],
   [4.43,'hand',0,.84,.1,7]],until:4.43,g:'ground'},
  {p:'coconut',hold:[4.43,7.05,.84,.1]},
  {p:'coconut',k:[[7.05,'hand',0,.84,.1],[7.44,22,-7,.84,.25],[9.0,25,-7,.84,.49]],g:'ground'}]);

beat('Bucket spill','bucket_spill',
 [[0,'ready'],[.55,'crouch'],[1.55,'sit'],[2.36,'point'],[3.15,'crouch'],[3.48,'wide'],
  [4.35,'scan'],[5.04,'reach'],[6.08,'offer'],[7.52,'crouch'],[8.2,'ready']],
 [[1.1,'bucket-sand'],[2.65,'bucket-tip'],[2.92,'shell-rattle'],[3.35,'crab'],[5.42,'shell'],
  [6.98,'shell-rattle'],[7.75,'bucket-sand']],
 [{p:'bucket',hold:[0,.62,.95]},
  {p:'bucket',k:[[.62,'hand',0,.95,0],[1.1,27,-7,.95,0],[2.36,27,-7,.95,0],
   [2.65,32,-8,.95,1.12],[3.1,37,-4,.95,1.57],[7.5,37,-4,.95,1.57],
   [7.98,'hand',0,.95,0]],until:7.98,g:'ground'},
  {p:'bucket',hold:[7.98,99,.95]},
  {p:'shell',k:[[2.65,36,-6,.58,1],[2.98,53,-5,.58,2,11],[5.04,53,-5,.58,2],
   [5.62,'hand',0,.58,0,5]],until:5.62,g:'ground'},
  {p:'shell',hold:[5.62,6.55,.58]},
  {p:'shell',k:[[6.55,'hand',0,.58,0],[6.98,40,-4,.52,2.1]],until:6.98},
  {p:'crab',k:[[2.73,43,-5,.56,0],[3.35,60,-5,.69,0,4],[3.66,65,-8,.69,-.1],
   [4.2,95,-7,.69,0],[5.64,148,25,.68,.1],[6.4,190,44,.60,.1]],until:6.4,g:'ground',fade:[5.98,6.4]}]);

beat('Beach library','beach_library',
 [[0,'ready'],[.62,'crouch'],[1.22,'sit'],[2.55,'point'],[3.85,'sit'],[5.15,'point'],
  [5.83,'high'],[6.43,'scan'],[7.4,'sit'],[9.1,'crouch'],[9.8,'ready']],
 [[1.22,'book-open'],[3.35,'gull-land'],[4.15,'paper'],[5.85,'book-close'],[6.02,'gull-alarm'],[7.46,'book-open']],
 [{p:'book',hold:[0,5.83,.9]},
  {p:'book',hold:[5.83,7.4,.72,-.67]},
  {p:'book',hold:[7.4,99,.9]},
  {p:'bird',k:[[1.65,185,-126,.67,0],[2.52,92,-53,.70,.05],[3.35,49,-6,.74,0,11],
   [3.82,49,-6,.74,0],[4.34,39,-10,.74,-.27],[4.7,52,-7,.74,0],[5.38,46,-6,.74,-.18],
   [5.85,48,-7,.74,0],[6.35,90,-61,.70,-.21],[7.22,243,-170,.64,-.09]],until:7.22}]);

beat('Return to sender','return_sender',
 [[0,'scan'],[1.5,'crouch'],[2.3,'reach'],[3.15,'offer'],[4.6,'listen'],[6.15,'offer'],
  [7.65,'crouch'],[8.4,'reach'],[9.1,'ready']],
 [[.6,'bottle'],[2.35,'bottle-cap'],[3.22,'paper'],[6.88,'paper'],[8.55,'bottle']],
 [{p:'bottle',pre:true,k:[[0,167,30,.60,.73],[.6,139,25,.65,.73],[1.9,32,-6,.81,.86],[2.36,'hand',0,.82,0]],until:2.36,g:'water'},
  {p:'bottle',hold:[2.36,3.14,.82]},
  {p:'bottle',k:[[3.14,'hand',0,.82,0],[3.63,22,-9,.82,.22]],g:'ground',until:7.6},
  {p:'paper',k:[[3.22,23,-18,.42,.9],[3.58,'hand',0,.85,0,7]],until:3.58},
  {p:'paper',hold:[3.58,6.15,.85]},
  {p:'paper',hold:[6.15,6.88,.85,Math.PI]},
  {p:'paper',k:[[6.88,'hand',0,.85,Math.PI],[7.6,22,-16,.38,.3]],until:7.6},
  {p:'bottle',k:[[7.6,22,-9,.82,.22],[8.4,'hand',0,.82,0],[8.55,44,-47,.82,0],
   [9.11,87,20,.77,.8,16],[11.3,165,32,.69,1.54]],g:'water',fade:[10.7,11.6],until:11.6}]);

beat('Supper for one','pan_flip',
 [[0,'ready'],[.65,'crouch'],[1.35,'sit'],[2.85,'windup'],[3.4,'release'],[3.9,'high'],[4.54,'scan'],
  [5.73,'reach'],[6.88,'scan'],[8.6,'offer'],[9.5,'ready']],
 [[1.35,'pan-sizzle'],[3.4,'pan-flip'],[4.35,'cake-sand'],[5.38,'gull-land'],[6.1,'gull-alarm']],
 [{p:'pan',hold:[0,99,.89,.14]},
  {p:'pancake',hold:[1,3.4,.72,.1],o:[-8,-3]},
  {p:'pancake',k:[[3.4,42,-63,.72,.1],[4.35,63,-4,.72,5.95,45],[5.7,63,-4,.72,5.95]],g:'ground',until:5.7},
  {p:'bird',k:[[4.45,181,-102,.67,0],[5.38,72,-7,.73,0,6],[5.75,64,-8,.72,-.19],
   [6.1,76,-13,.72,.16],[7.3,243,-118,.62,-.13,18]],until:7.3},
  {p:'pancake',k:[[5.7,63,-4,.7,0],[6.1,70,-18,.72,.16],[7.3,237,-123,.62,-.13,18]],until:7.3}]);

beat('Crab inspection','crab_inspection',
 [[0,'scan'],[.64,'crouch'],[1.7,'point'],[3.25,'crouch'],[4.9,'offer'],[5.65,'high'],
  [6.3,'scan'],[7.3,'crouch'],[8.4,'ready']],
 [[1.2,'shell'],[2.45,'crab-walk'],[3.85,'crab-walk'],[5.31,'crab-pinch'],[6.36,'shell-rattle']],
 [{p:'shell',pre:true,k:[[0,26,-4,.77,.14],[3.25,26,-4,.77,.14],[3.95,'hand',0,.77,0]],until:3.95,g:'ground'},
  {p:'shell',hold:[3.95,6.02,.77]},
  {p:'shell',k:[[6.02,'hand',0,.77,0],[6.36,37,-5,.77,4,14],[8.65,37,-5,.77,4]],g:'ground'},
  {p:'crab',flip:1,k:[[0,178,19,.65,0],[2.45,55,2,.72,0],[3.01,46,-8,.73,0],[3.85,59,-11,.73,.05],
   [4.72,62,-5,.73,0],[5.31,35,-41,.71,-.24,24],[5.65,46,-7,.71,.12,8],
   [6.4,83,3,.71,0],[8.69,217,37,.62,0]],fade:[8.4,9.3],until:9.3}]);

beat('Antenna adjustment','antenna',
 [[0,'ready'],[1.1,'crouch'],[3.2,'sit'],[5,'crouch'],[7.1,'listen'],[10,'point'],
  [12.4,'crouch'],[14.8,'listen'],[17,'scan'],[19.5,'crouch'],[22.6,'offer'],[24.4,'ready'],
  [28.2,'crouch'],[30.9,'point'],[33,'listen'],[36.2,'crouch'],[39,'listen'],[42.5,'sit'],
  [45.5,'point'],[47.3,'high'],[49.2,'scan'],[51,'crouch'],[53.6,'listen'],[55.2,'wide'],
  [56.3,'crouch'],[58.8,'offer'],[61,'ready']],
 [[2.4,'wood-thump'],[5.4,'radio-tune'],[7.2,'radio-static'],[12.9,'antenna-click'],
  [14.9,'radio-tune'],[17.2,'radio-static'],[20,'antenna-click'],[22.8,'radio-chirp'],
  [29.4,'wood-thump'],[31.3,'radio-tune'],[33.4,'radio-static'],[36.7,'antenna-click'],
  [39.4,'radio-melody'],[43.1,'radio-melody'],[47,'radio-melody'],[49.5,'wind-gust'],
  [50.3,'antenna-click'],[50.45,'radio-static'],[52.1,'radio-tune'],[54,'radio-chirp'],
  [56.8,'antenna-click'],[59,'wood-drag']],
 [{p:'radio',hold:[0,1.55,.92]},
  {p:'radio-body',k:[[1.55,'hand',0,.92,0],[2.4,27,-7,.92,0],[19.5,27,-7,.92,0],
    [22.2,'hand',0,.92,0]],g:'ground',until:22.2},
  {p:'radio-body',hold:[22.2,28.2,.92]},
  {p:'radio-body',k:[[28.2,'hand',0,.92,0],[29.4,110,-7,.92,0],[49.5,110,-7,.92,0],
    [50.2,110,-7,.92,.10],[50.55,110,-7,.92,0],[56.6,110,-7,.92,0],[58.8,'hand',0,.92,0]],
    g:'ground',until:58.8},
  {p:'radio',hold:[58.8,61.5,.92]}],
 {moves:[[24.4,87,.83]],palm:{prop:'radio',scale:.92,angle:0},pack:61.5,safetyLimit:120});

beat('Flag wrap','flag_repair',
 [[0,'ready'],[.55,'reach'],[1.55,'crouch'],[2.35,'scan'],[3.15,'point'],[4.65,'reach'],
  [5.95,'wave'],[6.62,'wide'],[7.6,'reach'],[8.6,'crouch'],[9.74,'ready']],
 [[1.55,'pole-plant'],[3.08,'cloth-snap'],[4.95,'cloth-catch'],[6.16,'cloth-snap'],[8.8,'pole-plant']],
 [{p:'flag',hold:[0,1.15,.86,.18]},
  {p:'flag',k:[[1.15,'hand',0,.86,.18],[1.55,37,-15,.96,0],[2.75,37,-15,.96,0]],until:2.75,g:'ground'},
  {p:'flagpole',k:[[2.75,37,-15,.96,0],[8.53,37,-15,.96,0],[9.42,'hand',0,.88,.18]],until:9.42,g:'ground'},
  {p:'cloth',k:[[2.75,40,-23,.55,.15],[3.22,35,-28,.5,1.5],[4.61,35,-28,.5,1.5],
   [5.22,'hand',0,.65,0]],until:5.22},
  {p:'cloth',hold:[5.22,6.4,.67]},
  {p:'cloth',k:[[6.4,'hand',0,.67,0],[6.67,54,-57,.62,1,12],[7.18,53,-64,.6,2,8],
   [7.88,'hand',0,.58,3.5]],until:7.88},
  {p:'cloth',hold:[7.88,9.42,.49,.4]},
  {p:'flag',hold:[9.42,99,.86,.18]}]);

beat('Coconut roll','coconut_roll',
 [[0,'scan'],[1.4,'high'],[2.34,'crouch'],[3.11,'offer'],[4.65,'crouch'],[5.25,'strike'],
  [6.2,'crouch'],[7.2,'point'],[8.7,'ready']],
 [[1.05,'coconut-roll'],[2.65,'coconut-lift'],[5.55,'coconut-roll'],[6.53,'coconut']],
 [{p:'coconut',k:[[0,-78,-18,.84,0],[.8,-68,-16,.84,1],[1.62,-29,-9,.84,4],
   [2.02,16,-5,.84,7],[2.47,23,-5,.84,7.5],[3.11,'hand',0,.84,0]],g:'ground',until:3.11},
  {p:'coconut',hold:[3.11,4.9,.84]},
  {p:'coconut',k:[[4.9,'hand',0,.84,0],[5.1,22,-5,.84,.3],[5.55,31,-5,.84,.7],
   [6.53,94,-6,.84,7.7]],g:'ground'},
  {p:'pebble',pre:true,k:[[0,101,-4,.46,0]],g:'ground'}]);

beat('Driftwood prize','driftwood_prize',
 [[0,'scan'],[1.85,'point'],[2.65,'crouch'],[3.4,'reach'],[4.48,'wide'],[5.35,'crouch'],
  [6.35,'reach'],[7.22,'offer'],[8.6,'ready']],
 [[.6,'wood-water'],[2.64,'wood-drag'],[4.45,'wood-thump'],[5.73,'wood-drag'],[6.98,'wood-thump']],
 [{p:'plank',pre:true,k:[[0,166,33,.96,.36],[1.28,118,23,.98,.17],[2.32,46,6,1.03,.28],
   [2.72,37,1,1.03,.10],[3.53,'hand',0,1.02,.02],[4.68,36,-3,1.01,.21,10],
   [5.55,35,-3,1.01,.19],[6.64,'hand',0,1.01,-.18]],g:'water',until:6.64},
  {p:'plank',hold:[6.64,99,.94,-.30]}]);

beat('Sand writing','sand_writing',
 [[0,'scan'],[.65,'crouch'],[2.8,'point'],[4.20,'scan'],[5.35,'crouch'],[6.65,'wide'],
  [7.7,'crouch'],[8.6,'ready']],
 [[.76,'sand-scratch'],[1.65,'sand-scratch'],[2.5,'sand-scratch'],[4.8,'crab-walk'],
  [5.5,'sand-scratch'],[6.45,'boot-water'],[7.72,'sand-scratch']],
 [{p:'crab',flip:1,k:[[3.1,168,19,.57,0],[4.6,59,7,.59,0],[5.4,36,8,.59,0],
   [5.78,20,4,.58,0],[6.61,74,12,.57,0],[7.55,156,32,.55,.19]],until:7.55}]);

beat('Tangled line','tangled_line',
 [[0,'ready'],[.5,'windup'],[.95,'release'],[1.6,'scan'],[3.05,'reach'],[4.25,'wide'],
  [4.92,'crouch'],[5.85,'reach'],[6.62,'crouch'],[7.5,'offer'],[8.65,'scan'],[9.5,'ready']],
 [[.95,'cast-line'],[1.7,'pin-click'],[3.28,'reel-line'],[4.11,'line-twang'],[5.89,'line-twang'],
  [6.72,'cloth-catch'],[8.15,'reel-line']],
 [{p:'cloth',k:[[0,69,-31,.56,.3],[4.25,69,-31,.56,.22],[5.89,66,-29,.59,.3],
   [6.44,32,-4,.62,2.7,13],[7.12,'hand',0,.62,3,8],[7.95,60,-4,.63,3.2,12]],g:'ground',until:8.2}]);

beat('The crooked mast','crooked_mast',
 [[0,'ready'],[.6,'reach'],[1.64,'crouch'],[2.54,'reach'],[3.44,'wide'],[4.68,'reach'],
  [5.85,'point'],[6.7,'crouch'],[7.88,'reach'],[9.1,'ready']],
 [[1.44,'wood-thump'],[2.7,'rope-creak'],[3.93,'rope-creak'],[5.2,'pin-click'],[7.7,'wood-drag']],
 [{p:'plank',hold:[0,1.13,.92,-.22]},
  {p:'plank',k:[[1.13,'hand',0,.92,-.22],[1.72,37,-36,.94,-.93],[3.21,40,-37,.94,-.66],
   [4.85,37,-35,.94,-.99],[7.15,37,-35,.94,-.99],[8.1,'hand',0,.92,-.22]],until:8.1},
  {p:'plank',hold:[8.1,99,.92,-.22]}]);

beat('One more coconut','coconut_toss',
 [[0,'offer'],[.58,'windup'],[1.08,'release'],[1.36,'scan'],[2.1,'high'],[2.78,'offer'],
  [3.55,'windup'],[4.1,'release'],[4.6,'scan'],[5.14,'wide'],[6.38,'crouch'],[7.62,'offer'],[8.8,'ready']],
 [[1.08,'cast-line'],[2.4,'coconut-lift'],[4.1,'cast-line'],[4.95,'gull-alarm'],[5.88,'coconut'],[7.26,'coconut-lift']],
 [{p:'coconut',hold:[0,1.08,.87]},
  {p:'coconut',k:[[1.08,'hand',0,.87,0],[2.1,'hand',0,.87,3.8,42]],until:2.1},
  {p:'coconut',hold:[2.1,4.1,.87]},
  {p:'coconut',k:[[4.1,'hand',0,.87,0],[4.95,53,-102,.87,2.3,26],
   [5.88,47,-6,.87,4,7],[6.66,36,-6,.87,5.2],[7.26,'hand',0,.87,0,9]],until:7.26,g:'ground'},
  {p:'coconut',hold:[7.26,99,.87]},
  {p:'bird',flip:1,k:[[3.8,190,-182,.66,-.09],[4.95,64,-104,.75,0],
   [5.7,-19,-131,.7,-.12,15],[7.2,-214,-174,.66,0]],until:7.2}]);

beat('Sandcastle inspector','sand_castle_work',
 [[0,'ready'],[.65,'crouch'],[1.45,'offer'],[2.42,'strike'],[3.18,'crouch'],[4.12,'reach'],
  [5.22,'point'],[6.65,'wide'],[7.75,'crouch'],[9.35,'ready']],
 [[1.14,'sand-scratch'],[2.44,'bucket-tip'],[3.18,'bucket-sand'],[4.49,'bucket-sand'],
  [5.57,'gull-land'],[6.56,'sand-crumble'],[7.75,'gull-alarm']],
 [{p:'bucket',hold:[0,1.2,.94]},
  {p:'bucket',k:[[1.2,'hand',0,.94,0],[2.42,29,-11,.94,Math.PI],[3.45,29,-11,.94,Math.PI],
   [4.15,'hand',0,.92,0],[4.76,13,-4,.92,0],[7.7,13,-4,.92,0],[8.93,'hand',0,.92,0]],until:8.93,g:'ground'},
  {p:'bucket',hold:[8.93,99,.92]},
  {p:'castle',k:[[3.42,31,-10,.48,0],[6.37,31,-10,.48,0],
   [6.66,32,-4,.33,.16],[7.62,33,-3,.27,.12]],g:'ground',until:8.82},
  {p:'bird',k:[[4.32,196,-143,.68,0],[5.66,41,-25,.69,.06,9],[6.56,32,-20,.73,-.2],
   [7.66,68,-34,.75,.1],[8.9,145,-144,.65,-.14,16]],until:8.9}]);

beat('A brief reign','sand_reign',
 [[0,'ready'],[.62,'reach'],[1.65,'high'],[2.14,'wave'],[3.8,'point'],[4.36,'wide'],
  [5.23,'crouch'],[6.92,'offer'],[7.74,'wave'],[9.05,'ready']],
 [[1.65,'pole-plant'],[4.36,'boot-water'],[4.66,'sand-crumble'],[6.35,'cloth-catch']],
 [{p:'castle',pre:true,k:[[0,34,-8,.79,0],[4.21,34,-8,.79,0],[4.61,36,-4,.68,.18],[5.1,38,-3,.52,.31]],g:'ground'},
  {p:'flag',hold:[0,1.4,.86,.18]},
  {p:'flag',k:[[1.4,'hand',0,.86,.18],[1.65,38,-31,.82,.14],[4.23,38,-31,.82,.12],
   [4.76,52,-5,.82,1.63,10],[5.63,52,-5,.82,1.63],[6.34,'hand',0,.82,0,9]],until:6.34,g:'ground'},
  {p:'flag',hold:[6.34,99,.82]}]);

beat('Hold that pose','crab_mimic',
 [[0,'ready'],[.85,'crouch'],[1.7,'offer'],[2.5,'wide'],[4.22,'high'],[5.38,'scan'],
  [6.33,'crouch'],[7.8,'point'],[8.68,'offer'],[9.4,'ready']],
 [[1.65,'shell'],[3.06,'crab-walk'],[4.52,'crab-walk'],[5.69,'shell-rattle'],[7.2,'crab-pinch']],
 [{p:'shell',pre:true,k:[[0,22,-4,.66,0],[.85,22,-4,.66,0],[1.7,'hand',0,.66,0]],until:1.7,g:'ground'},
  {p:'shell',hold:[1.7,2.15,.66]},
  {p:'shell',k:[[2.15,'hand',0,.66,0],[2.5,1,-83,.69,.3],[4.26,1,-83,.69,.36],
   [5.38,5,-81,.69,.46],[5.69,32,-5,.67,3,17],[6.5,32,-5,.67,3],[7.32,'hand',0,.66,0]],until:7.32,g:'ground'},
  {p:'shell',hold:[7.32,99,.66]},
  {p:'crab',flip:1,k:[[1.32,179,26,.69,.1],[3.18,57,-5,.77,0],[4.4,57,-5,.77,0],
   [4.68,55,-13,.77,-.42,5],[5.52,55,-5,.77,0],[6.02,62,-4,.76,.17],
   [7.75,105,4,.76,0],[9.15,176,26,.69,.1]],until:9.15}]);

beat('The evening broadcast','beach_broadcast',
 [[0,'ready'],[.7,'crouch'],[1.46,'offer'],[2.66,'wave'],[3.65,'listen'],[4.55,'scan'],
  [5.53,'offer'],[6.66,'wave'],[7.44,'listen'],[8.76,'crouch'],[9.63,'ready']],
 [[1.25,'radio-tune'],[2.14,'radio-announce'],[3.91,'gull-alarm'],[5.66,'radio-announce'],
  [6.97,'bird'],[8.87,'pin-click']],
 [{p:'radio',hold:[0,.73,.87]},
  {p:'radio',k:[[.73,'hand',0,.87,0],[1.25,37,-6,.87,0],[8.7,37,-6,.87,0],
   [9.42,'hand',0,.87,0]],until:9.42,g:'ground'},
  {p:'radio',hold:[9.42,99,.87]},
  {p:'bird',k:[[2.05,256,-182,.66,0],[3.85,74,-9,.72,.06,15],[4.51,65,-7,.72,-.1],
   [6.82,65,-7,.72,0],[7.34,113,-68,.70,.16,12],[8.81,265,-159,.64,0]],until:8.81}]);

beat('Crab marching band','crab_band',
 [[0,'ready'],[.92,'wide'],[1.25,'high'],[1.73,'wide'],[2.22,'high'],[2.78,'wide'],[3.36,'high'],
  [4.4,'wide'],[5.1,'crouch'],[5.86,'scan'],[6.17,'wide'],[6.75,'high'],[7.4,'wide'],[8.8,'ready']],
 [[1.25,'baton-tap'],[2.22,'baton-tap'],[3.36,'crab-walk'],[4.4,'baton-tap'],[5.29,'crab-pinch'],
  [6.75,'baton-tap'],[7.24,'crab-walk'],[8.07,'shell-rattle']],
 [{p:'baton',hold:[0,99,.94,.3]},
  ...[0,1,2].map(index=>({p:'crab',flip:1,k:[
    [index*.16,168+index*24,20,.62,0],[2.08+index*.16,108+index*23,3,.65,0],
    [3.6+index*.16,50+index*21,-4,.65,0],[4.7+index*.14,42+index*23,-5,.65,0],
    [5.52+index*.13,43+index*23,-5+index*2,.65,0,index===0?14:3],
    [6.63+index*.15,73+index*21,-5,.65,0],[8.13+index*.13,153+index*22,12,.62,0],
    [9.09+index*.14,190+index*24,38,.60,0],
  ],g:'ground',fade:[8.9,9.5],until:9.5}))]);

beat('Lost kite','kite_retrieve',
 [[0,'ready'],[.62,'reach'],[1.2,'wave'],[2.45,'reach'],[3.32,'wide'],[4.34,'high'],
  [5.39,'scan'],[6.35,'reach'],[7.28,'crouch'],[8.14,'offer'],[9.58,'ready']],
 [[1.04,'cloth-snap'],[2.62,'rope-creak'],[3.35,'line-twang'],[4.46,'cloth-catch'],
  [5.04,'kite'],[8.1,'reel-line']],
 [{p:'spool',hold:[0,99,.83]},
  {p:'kite',k:[[0,31,-49,.8,.12],[2.35,126,-130,.97,-.21,19],[3.35,134,-132,.98,-.32],
   [4.46,60,-86,.98,.65,8],[4.95,81,-80,.97,-.28],[5.6,138,-157,.91,.18,8],
   [8.2,533,-245,.62,.23]],until:8.2}]);

// Standing still between two keys that share a place. The top of a hop is not standing.
function settledAt(keys,t) {
  const index=keys.findLastIndex(key=>key[0]<=t), key=keys[index], next=keys[index+1];
  return Boolean(key) && (!next || typeof key[1]===typeof next[1] && Math.abs(next[1]-key[1])<1.5 && Math.abs(next[2]-key[2])<1.5);
}

function sampleBeatKeys(keys,t,flow) {
  if(t<keys[0][0]) return null;
  const index=keys.findLastIndex(key=>key[0]<=t);
  const [,x,y,scale,angle]=keys[index];
  const next=keys[index+1];
  if(!next) return [x,y,scale,angle];
  const [,nextX,nextY,nextScale,nextAngle,lift=0]=next;
  const fraction=(t-keys[index][0])/(next[0]-keys[index][0]);
  const progress=flow ? fraction : ease(fraction);
  return [mix(x,nextX,progress),mix(y,nextY,progress)-Math.sin(Math.PI*progress)*lift,
    mix(scale,nextScale,progress),mix(angle,nextAngle,progress)];
}

function playKeyframedBeat(kind,{ctx,t,x,y,hand,opacity,glowing,water,scene}) {
  const sprites=keyframedBeats.get(kind);
  const face=scene.flip ?? scene.face;
  const active=sprite=>{
    const sampleTime=scene.catalog ? catalogEffectTime(sprite,scene) : t;
    const exit=scene.catalog && exitMode(sprite,scene.catalog.end,kind);
    const exitAt=exit==='passenger' ? scene.catalog.end :
      exit ? Math.min(sprite.fade?.[0] ?? Infinity,sprite.until ?? scene.catalog.end) : Infinity;
    const exitAge=t-exitAt;
    if((!exit && sampleTime>=(sprite.until ?? Infinity)) || exit!=='stay' && exitAge>=catalogExitTime) return null;
    const held=sprite.hold ?? sprite.wear;
    if(held) {
      const [start,,size,rotation=0]=held;
      const end=scene.catalog?.keeps.includes(sprite) ? Infinity : held[1];
      if(scene.leftover || t<start || t>=end) return null;
      const [offsetX,offsetY]=sprite.o ?? [0,0];
      if(!sprite.hold) {
        const [hatX,hatY,lean]=seatHat(sprite.p,scene,[offsetX,offsetY]);
        return handleCatalogPropIfNeeded(sprite,
          [scene.headAt.x+hatX*face,scene.headAt.y+hatY,size*face,(rotation+lean)*face]);
      }
      // Something carried in or on another object rides along with it.
      const carrier=sprite.o && sprites.find(other=>other!==sprite && other.hold && !other.o &&
        t>=other.hold[0] && (t<other.hold[1] || scene.catalog?.keeps.includes(other)));
      if(carrier) {
        const [cx,cy,,tilt]=active(carrier);
        const turn=tilt*face-(carrier.hold[3] ?? 0), c=Math.cos(turn), s=Math.sin(turn);
        return [cx+(offsetX*c-offsetY*s)*face,cy+offsetX*s+offsetY*c,size*face,(rotation+turn)*face];
      }
      const [,lift,,turn]=handleCatalogPropIfNeeded(sprite,[0,0,size*face,rotation*face]);
      const grip=scene.holdAt(sprite.p,size,turn*face);
      return [grip.x+offsetX*face,grip.y+offsetY+Math.min(0,lift),size*face,grip.angle*face,undefined,undefined,undefined,grip.cover];
    }
    if(!sprite.k) return null;
    const sample=sampleBeatKeys(sprite.k,Math.min(sampleTime,exitAt),sprite.flow);
    if(!sample || scene.leftover && sprite===scene.catalog?.pickup) return null;
    const [driftX,driftY,tilt]=hoverers.has(sprite.p) || sprite.p==='cloth' && kind==='bookmark_trade' ?
      catalogHover(scene,y+sample[1],y) : [0,0,0];
    const at=[x+sample[0]+driftX,y+sample[1]+driftY,sprite.flip?-sample[2]:sample[2],sample[3]+tilt,sample[1]];
    if(sprite===scene.catalog?.pickup && t>=scene.catalog.end) {
      const lift=ease((t-scene.catalog.end)/1.3);
      return [mix(at[0],hand.x,lift),mix(at[1],hand.y,lift),at[2],at[3],at[4]];
    }
    if(exitAge>=0 && exit!=='stay') {
      const carrier=exit==='passenger' && sprites.findLast(candidate=>candidate.k &&
        candidate.p===exitingPassengers.get(kind)[0]);
      const base=carrier && sampleBeatKeys(carrier.k,exitAt,carrier.flow);
      if(base) {
        const [cx,cy]=base;
        const path=catalogPropExit(carrier,[x+cx,y+cy,1,at[3]],exitAge,'under',x,y);
        return [path.x+at[0]-x-cx,path.y+at[1]-y-cy,at[2],path.angle,path.y-y,path.waterline];
      }
      const path=catalogPropExit(sprite,at,exitAge,exit,x,y);
      return [path.x,path.y,path.scale,path.angle,path.y-y,path.waterline,path.foam];
    }
    return handleCatalogPropIfNeeded(sprite,at);
  };
  const handleCatalogPropIfNeeded=(sprite,at)=>scene.extra?.pose ? handleCatalogProp(scene,sprite,at) : at;
  const locate=name=>{
    if(name==='hand') return hand;
    if(name==='tip' && scene.rodTip) return scene.rodTip;
    if(typeof name!=='string') return {x:x+name[0],y:y+name[1]};
    for(const sprite of sprites) {
      const found=sprite.id===name && active(sprite);
      if(found) return {x:found[0],y:found[1]};
    }
    return null;
  };
  for(const sprite of sprites) {
    if(Boolean(sprite.lum)!==glowing) continue;
    if(sprite.line) {
      const [from,to,start,end,sag=0,color='#e3e8c7']=sprite.line;
      const a=t>=start && t<end && !scene.leftover && locate(from), b=a && locate(to);
      if(!b) continue;
      ctx.save(); ctx.globalAlpha*=opacity;
      ctx.beginPath(); ctx.moveTo(a.x,a.y);
      ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+sag+Math.sin(t*5)*Math.min(3,sag/4),b.x,b.y);
      ctx.strokeStyle=color; ctx.lineWidth=.95; ctx.stroke();
      ctx.restore();
      continue;
    }
    const at=active(sprite);
    if(!at) continue;
    if(sprite.p==='rod' && sprite.hold && scene.rodFrame!==undefined) continue;
    let [px,py,scale,angle,dy,waterline,foam,cover]=at;
    const catalogExit=scene.catalog && exitMode(sprite,scene.catalog.end,kind);
    const sampleTime=scene.catalog ? catalogEffectTime(sprite,scene) : t;
    let alpha=sprite.fade && !catalogExit ? 1-ease((sampleTime-sprite.fade[0])/(sprite.fade[1]-sprite.fade[0])) : 1;
    if(sprite.grow) alpha*=ease((t-sprite.k[0][0])/sprite.grow);
    let show=(scene.catalog && !sceneEffects.has(sprite.p) ? 1 : opacity)*alpha;
    let level=null;
    if(sprite.g==='ground' && dy>=-14) {
      if(opacity<1 && !scene.catalog) {
        // Leftovers go out with the tide instead of dissolving on the sand.
        const out=1-opacity;
        px+=out*out*46; py+=out*66; angle+=Math.sin(t*5)*out*.3;
        show=Math.min(1,opacity*5)*alpha;
        if(out>.3) water(px,py+6);
      } else if(dy<12 && !waterline) level=y-1;
    // Anything falling onto the beach is seen coming.
    } else if(sprite.g==='ground' && sprite.k) level=y-1;
    if(sprite.g==='water' && dy>=12) water(px,py+6);
    let figure=sprite.p;
    if(figure==='bird' && dy>-112 && sprite.k) {
      if(settledAt(sprite.k,sampleTime)) {
        figure='gull-rest';
        scale=Math.abs(scale)*(px>scene.anchorX+2 ? -1 : 1);
      }
    }
    if(level!==null) castProp(ctx,figure,px,py,scale,angle,{level,opacity:show});
    const clipAt=waterline ?? (sprite.submerge===undefined ? undefined : y+sprite.submerge);
    if(clipAt!==undefined) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,0,width,clipAt);
      ctx.clip();
    }
    if(sprite.rests && t<(scene.catalog?.end ?? Infinity) && (sprite.wear || settledAt(sprite.k,sampleTime))) perchShadow(ctx,px,py+.6,Math.abs(scale)*sprite.rests,show);
    drawProp(ctx,figure,px,py,scale,angle,show,sprite.still ? 0 : sampleTime*11);
    if(cover) scene.drawFingers?.(ctx,cover);
    if(scene.extra?.pose) drawCatalogContact(ctx,scene,sprite,px,py,scale);
    if(kind==='antenna' && figure==='radio-body') {
      const extend=ease((t-12.4)/1.35)*(1-.52*ease((t-19.5)/1.5));
      const tune=ease((t-36.2)/1.4)*(1-ease((t-49.5)/.75));
      const fold=ease((t-55.9)/1.35);
      const tilt=.91-.62*extend-.55*tune+fold*.54;
      const bounce=t>=49.5 ? Math.sin((t-49.5)*19)*.19*Math.max(0,1-(t-49.5)/1.1) : 0;
      drawProp(ctx,'radio-aerial',px+7*scale,py-10.5*Math.abs(scale),scale*(.57+.22*extend+.22*tune),
        angle+tilt+bounce,show);
    }
    if(clipAt!==undefined) ctx.restore();
    if(foam!==undefined && py>foam-19 && py<foam+45) water(px,foam+2);
  }
}

beat('Tide takes the shell','tide',
 [[0,'scan'],[.65,'crouch'],[1.45,'offer'],[2.85,'windup'],[3.4,'release'],
  [3.7,'scan'],[5.7,'wave'],[7.1,'ready']],
 [[1.06,'shell'],[4.12,'skip'],[4.65,'skip']],
 [{p:'shell',k:[[0,20,-8,.82,0]],until:1.06,g:'ground'},
  {p:'shell',hold:[1.06,3.4,.82]},
  {p:'shell',k:[[3.4,42,-56,.82,0],[4.12,85,21,.82,.9,23],[4.65,119,27,.72,1.6,11],
    [5.35,149,33,.62,2.2,5],[6.15,171,37,.52,2.6]],g:'water',until:6.25,fade:[5.38,6.25]}]);

beat('Gull on the bucket','gullbucket',
 [[0,'crouch'],[.6,'sit'],[2.4,'scan'],[3.6,'point'],[5,'reach'],[5.9,'wave'],[7.3,'ready']],
 [[.8,'bucket'],[2.4,'bird'],[5.2,'bird']],
 [{p:'bucket',k:[[0,46,-6,1,0]],g:'ground'},
  {p:'bird',k:[[1,240,-170,.65,0],[2.6,46,-20,.65,0,24],[5,46,-20,.65,0],[7.2,260,-150,.55,0]]}]);


beat('Chapter nine','nodoff',
 [[0,'crouch'],[.5,'sit'],[2.4,'sleep'],[3.5,'high'],[4.3,'scan'],[5.2,'point'],[6,'reach'],[7.2,'sit'],[8,'ready']],
 [[3.9,'paper']],
 [{p:'book',hold:[0,3.3,.82]},
  {p:'book',k:[[3.3,12,-19,.82,0],[3.9,16,-6,.82,.5,12]],until:6},
  {p:'book',k:[[6,16,-6,.82,.5],[6.8,36,-45,.82,0,14]],until:6.9},
  {p:'book',hold:[6.9,99,.82]}]);

beat('Coconut alarm clock','coconutnap',
 [[0,'crouch'],[.45,'sit'],[1.1,'sleep'],[2.7,'high'],[3.4,'scan'],[4.3,'reach'],[5.4,'listen'],[7,'wave'],[7.9,'ready']],
 [[2.6,'coconut'],[6,'coconut']],
 [{p:'coconut',k:[[2,36,-150,.9,0],[2.6,36,-9,.9,3.2],[3.1,54,-6,.9,3.8,14],[4.3,54,-6,.9,3.8],[5.2,41,-51,.9,0,12]],until:5.2,g:'ground'},
  {p:'coconut',hold:[5.2,99,.9]}]);

beat('Static between songs','radio_interlude',
 [[0,'reach'],[.8,'crouch'],[1.6,'listen'],[3,'scan'],[3.8,'point'],[4.2,'strike'],[4.5,'point'],[5,'listen'],[7,'wave'],[8,'ready']],
 [[1.7,'radio-static'],[4.2,'boot'],[4.6,'notes']],
 [{p:'radio',k:[[0,30,0,.85,0],[4.1,30,0,.85,0],[4.2,31,0,.85,.05],[4.35,29,0,.85,-.05],[4.5,30,0,.85,0]],g:'ground'},
  {p:'notes',lum:1,k:[[1.7,36,-24,.78,0],[4.1,48,-42,.78,0]],until:4.1},
  {p:'notes',lum:1,k:[[4.5,36,-24,.78,0],[7.4,70,-70,.78,0]],fade:[6.6,7.4],until:7.4}]);

beat('Nothing on the horizon','horizon',
 [[0,'ready'],[.4,'scan'],[1.2,'listen'],[3.6,'scan'],[4.6,'wave'],[5.6,'ready'],[7,'ready']],
 [[2.3,'bird']],
 [{p:'scope',hold:[0,5,.75]},
  {p:'scope',k:[[5,22,-79,.75,0],[5.7,22,-6,.75,.3,10]]},
  {p:'bird',flip:1,k:[[2.3,380,-215,.5,0],[5.4,-300,-170,.5,0]],until:5.4}]);

beat('Stranded jelly','jellyrescue',
 [[0,'crouch'],[1,'point'],[2,'reach'],[3,'crouch'],[3.9,'wide'],[5,'wave'],[6.8,'ready']],
 [[2.7,'bucket'],[4.6,'jelly']],
 [{p:'bucket',k:[[0,34,-5,.95,0],[1.9,34,-5,.95,0],[2.7,66,8,.95,.4,10]],until:2.8,g:'ground'},
  {p:'bucket',hold:[2.8,5,.95]},
  {p:'bucket',k:[[5,30,-5,.95,0]]},
  {p:'jelly',lum:1,k:[[0,70,14,.68,0]],until:2.7},
  {p:'jelly',lum:1,hold:[2.7,4.2,.68],o:[0,-8]},
  {p:'jelly',lum:1,k:[[4.2,41,-59,.68,0],[5,105,28,.68,0,30],[8.2,150,-10,.68,0]],fade:[7,8.2],until:8.2}]);
