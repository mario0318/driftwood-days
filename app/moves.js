'use strict';

// Times belong to the pose that follows,
// not to the story clock, so a sound or a prop never waits for the movement.
// `moment` names the intention; scripts still own the actual prop contact and timing.
const standardMoves={
  'turn':{frames:[['front',.11]],loop:false,moment:null},
  'sit-down':{frames:[['bend',.12],['bend-deep',.14],['lower-seat',.14],['hand-to-sand',.14]],heldFrames:[['bend',.11],['bend-deep',.12],['crouch',.23]],loop:false,moment:null},
  'stand-up':{frames:[['hand-to-sand',.12],['lower-seat',.14],['rising',.14],['bend',.14]],heldFrames:[['crouch',.23],['bend-deep',.12],['bend',.11]],loop:false,moment:null},
  'bend-down':{frames:[['bend',.11],['bend-deep',.12]],loop:false,moment:null},
  'straighten':{frames:[['bend-deep',.12],['bend',.11]],loop:false,moment:null},
  'half-bend':{frames:[['bend',.14]],loop:false,moment:null},
  'quick-bend':{frames:[['bend',.09]],loop:false,moment:null},
  'settle':{frames:[['lower-seat',.14]],loop:false,moment:null},
  'pick-up':{frames:[['grip-close',.14],['rising',.14]],heldFrames:[['bend-deep',.12],['bend',.12]],loop:false,moment:'closed'},
  'put-down':{frames:[['rising',.14],['grip-close',.14]],heldFrames:[['bend',.09],['bend-deep',.09]],loop:false,moment:'open'},
  'take':{frames:[['half-reach',.2]],loop:false,moment:'closed'},
  'give':{frames:[['half-reach',.2]],loop:false,moment:'open'},
  'look-out':{frames:[['brow-rise',.22]],loop:false,moment:null},
  'wave':{frames:[['wave-out',.25],['wave-in',.25]],loop:true,moment:null},
  'point':{frames:[['rest',.16]],loop:false,moment:null},
  'listen':{frames:[['half-reach',.18]],loop:false,moment:null},
  'cheer':{frames:[['arms-rise',.2]],loop:false,moment:null},
  'shrug':{frames:[['shrug-rise',.2]],loop:false,moment:null},
  'throw':{frames:[['throw-pull',.18]],loop:false,moment:'release'},
  'follow-through':{frames:[['throw-through',.18]],loop:false,moment:null},
  'hammer':{frames:[['strike',.12]],loop:false,moment:'strike'},
  'hammer-rebound':{frames:[['hammer-down',.12],['hammer-rebound',.12]],heldFrames:[['reach',.12]],loop:false,moment:'strike'},
  'push':{frames:[['push-brace',.16],['push-lean',.2]],loop:true,moment:null},
  'pull':{frames:[['pull-reach',.2],['pull-heave',.3]],heldFrames:[['reach',.16]],loop:true,moment:null},
  'fall-asleep':{frames:[['nod-off',.2],['head-down',.2]],loop:false,moment:null},
  'wake-up':{frames:[['wake-seat',.16],['yawn-seat',.16],['stretch-seat',.16]],loop:false,moment:null},
  'scratch':{frames:[['scratch-head',.2]],loop:false,moment:null},
};

// Things small enough for the painted reach down and back up.
const fittedPickups=new Set(['book','shell','pebble','coconut','bottle','cup']);

// On his feet with his back straight. Down to the sand and up again he goes through a bend, whatever he has in his hand.
const upright=new Set(['ready','scan','reach','offer','listen','wide','high','wave']);

// How high his body is in each pose. Whenever that changes there is a picture in between, also in stories nobody has written yet.
const bodyHeights={stand:new Set([...upright,'windup','release']),kneel:new Set(['crouch','raise','strike']),
  seat:new Set(['sit','rest','gaze','ponder','meditate','cupped','point','sleep'])};
const heightOf=pose=>Object.keys(bodyHeights).find(name=>bodyHeights[name].has(pose));
// The first that fits into the time the pose has.
const heightMoves={
  'stand kneel':['bend-down'],'kneel stand':['straighten'],'stand seat':['sit-down','bend-down'],'seat stand':['stand-up','straighten'],
  'kneel seat':['settle'],'seat kneel':['settle'],
};
const moveTime=(name,held)=>(held && standardMoves[name].heldFrames || standardMoves[name].frames).reduce((sum,[,time])=>sum+time,0);

function standardMove(from,to,held,seconds,context=null,requested=null) {
  if(!(seconds>0) || from===to) return null;
  const sitting=new Set(['sit','rest','gaze','ponder','meditate']);
  let name;
  if((!held && ['push','pull','scratch'].includes(requested)) || (requested==='pull' && context==='rod')) name=requested;
  else if(context==='hammer' && from==='reach' && to==='windup') name='hammer-rebound';
  else if(sitting.has(to) && ['ready','scan','offer'].includes(from)) name='sit-down';
  else if(sitting.has(from) && to==='ready') name='stand-up';
  else if(from==='crouch' && to==='offer' && held) name='pick-up';
  else if(from==='offer' && to==='crouch' && held) name='put-down';
  else if(from==='strike' && to==='raise') name='hammer';
  else if(!held && sitting.has(from) && to==='sleep') name='fall-asleep';
  else if(!held && from==='sleep' && sitting.has(to)) name='wake-up';
  else if(!held && sitting.has(from) && to==='point') name='point';
  else if(!held && from==='release' && ['ready','reach'].includes(to)) name='follow-through';
  else if(!held && ['ready','scan','reach','offer','listen','wide'].includes(from)) {
    if(to==='reach') name='take';
    else if(to==='offer') name='give';
    else if(to==='scan') name='look-out';
    else if(to==='wave') name='wave';
    else if(to==='listen') name='listen';
    else if(to==='windup') name='throw';
    else if(to==='high') name='cheer';
    else if(to==='wide') name='shrug';
  }
  // Moves from added.js, by name or because he goes from one of its poses to the other.
  if(typeof added!=='undefined' && !held) {
    if(added.moves.has(requested)) name=requested;
    name??=[...added.moves].find(([,move])=>move.to===to && move.from.includes(from))?.[0];
  }
  if(!name || heightOf(from)!==heightOf(to) && seconds<moveTime(name,held)+.2) {
    // With his hand above his head he only goes through half of it, or the thing in it would drop and come up again.
    const between=from==='raise' && heightOf(to)==='stand' || to==='raise' && heightOf(from)==='stand' ? ['half-bend'] :
      heightMoves[heightOf(from)+' '+heightOf(to)] ?? [];
    name=between.find(each=>seconds>=moveTime(each,held)+.2) ?? (between.length && between[0]!=='settle' && seconds>=.18 ? 'quick-bend' : name);
  }
  if(!name) return null;
  const move=standardMoves[name];
  // The hammer frames have a measured grip; other unverified carried things keep their old frames.
  const fittedPickup=['pick-up','put-down'].includes(name) && fittedPickups.has(context);
  const useHeldFrames=held && move.heldFrames && !(name==='hammer-rebound' && context==='hammer') && !fittedPickup;
  const frames=useHeldFrames ? move.heldFrames : move.frames;
  const cycle=frames.reduce((sum,[,time])=>sum+time,0);
  if(seconds<cycle+(name==='quick-bend' ? .09 : .2)) return null;
  const duration=move.loop ? Math.min(seconds-.2,cycle*3) : cycle;
  return {name,duration,cycle,held:Boolean(useHeldFrames)};
}

function movePicture(move,elapsed,target) {
  if(!move || elapsed<0 || elapsed>=move.duration) return target;
  const definition=standardMoves[move.name];
  if(definition.loop) elapsed%=move.cycle;
  for(const [pose,duration] of move.held ? definition.heldFrames : definition.frames) {
    if(elapsed<duration) return pose;
    elapsed-=duration;
  }
  return target;
}

// Every outfit and every hat has been looked at in every in-between picture. These are the few that
// do not go together: a hand in his hair with something on it, or fists and hands that a hood or the
// glass of the helmet would swallow. There he keeps the older picture.
const hatMisfits={
  hat:['scratch'],
  hood:['scratch','wake-up'],
  'space-helmet':['scratch','wake-up','look-out','hammer-rebound','throw'],
  'hero-mask':[],
};
function hatSafeMove(move,hat='hat') {
  const misfits=hatMisfits[hat] ?? (/-hood$|-yuzu$/.test(hat) ? hatMisfits.hood : hatMisfits.hat);
  if(!move || !misfits.includes(move.name)) return move;
  const {heldFrames}=standardMoves[move.name];
  if(!heldFrames) return null;
  const duration=heldFrames.reduce((sum,[,time])=>sum+time,0);
  return {...move,held:true,duration,cycle:duration};
}
