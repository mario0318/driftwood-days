'use strict';

// Additional actions are inserted before an existing beat. The original
// timeline continues at its original speed when the added action finishes.
const catalogPolish = new Map();
const catalogActions = {
  listen: {poses:['sit','listen','scan','listen'],sounds:[[1.3,'hum']]},
  inspect: {poses:['crouch','point','offer','listen'],sounds:[[1.6,'huh']]},
  dust: {poses:['crouch','strike','reach','offer'],sounds:[[1.4,'sand-scratch']]},
  tune: {poses:['crouch','point','listen','crouch'],sounds:[[.8,'radio-tune'],[2.9,'radio-static']]},
  station: {poses:['point','listen','high','sit'],sounds:[[.9,'radio-tune'],[2.1,'radio-melody']]},
  announce: {poses:['reach','offer','listen','wide'],sounds:[[1.1,'radio-announce']]},
  test: {poses:['reach','crouch','raise','point'],sounds:[[2,'wood-thump']]},
  brace: {poses:['crouch','reach','wide','strike'],sounds:[[1.1,'wood-drag'],[3.2,'wood-thump']]},
  tap: {poses:['crouch','raise','strike','listen'],sounds:[[2.4,'hammer']]},
  scoop: {poses:['crouch','strike','offer','crouch'],sounds:[[1.2,'sand-scratch'],[3.3,'bucket-sand']]},
  pour: {poses:['crouch','high','offer','crouch'],sounds:[[1.4,'bucket-tip'],[2.5,'boot-water']]},
  rock: {poses:['crouch','point','strike','scan'],sounds:[[2.5,'coconut-roll']]},
  balance: {poses:['offer','raise','wide','reach'],sounds:[[1.7,'huh']]},
  knock: {poses:['offer','strike','listen','scan'],sounds:[[1.55,'coconut']]},
  read: {poses:['crouch','sit','point','sit'],sounds:[[.8,'book-open'],[2.7,'page-turn']]},
  page: {poses:['sit','point','listen','sit'],sounds:[[1.6,'page-turn'],[2.7,'paper']]},
  shade: {poses:['scan','high','crouch','sit'],sounds:[[1.1,'hat-flutter'],[3.5,'sigh']]},
  doze: {poses:['sit','sleep','sleep','sit'],sounds:[[.6,'yawn'],[2.8,'snore']]},
  signal: {poses:['scan','high','wave','scan'],sounds:[[2.2,'cloth-snap']]},
  follow: {poses:['scan','point','listen','scan'],sounds:[[1.4,'huh']]},
  greet: {poses:['scan','offer','wave','sit'],sounds:[[2.3,'hey']]},
  knot: {poses:['crouch','reach','offer','reach'],sounds:[[1.3,'rope-creak'],[2.9,'cloth-catch']]},
  sail: {poses:['reach','high','wide','reach'],sounds:[[1.1,'cloth-snap'],[2.9,'rope-creak']]},
  line: {poses:['ready','crouch','offer','reach'],sounds:[[1.3,'reel-line'],[2.8,'line-twang']]},
  cast: {poses:['windup','release','scan','crouch'],sounds:[[1.25,'cast-line'],[2.6,'bobber']]},
  cook: {poses:['crouch','sit','offer','reach'],sounds:[[1.4,'pan-sizzle'],[3.3,'pan-flip']]},
  sip: {poses:['sit','offer','listen','sit'],sounds:[[1.9,'sigh']]},
  offer: {poses:['crouch','offer','point','offer'],sounds:[[2.1,'huh']]},
  shell: {poses:['crouch','offer','listen','point'],sounds:[[1.3,'shell'],[3.1,'shell-rattle']]},
  count: {poses:['crouch','point','crouch','point'],sounds:[[1.4,'shell'],[3.4,'shell']]},
  cue: {poses:['wide','high','wide','listen'],sounds:[[1.15,'baton-tap'],[2.6,'baton-tap']]},
  key: {poses:['crouch','reach','listen','reach'],sounds:[[1.5,'piano-key'],[4.1,'piano-run']]},
  chessMove: {poses:['sit','point','reach','sit'],sounds:[[2.9,'chess-wood']]},
  chessReply: {poses:['sit','listen','point','sit'],sounds:[[3.2,'chess-shell']]},
  pack: {poses:['crouch','offer','crouch','ready'],sounds:[[1.6,'cloth-catch']]},
};

const gripActions=new Set(['inspect','dust','scoop','pour','rock','balance','knock','read','page',
  'knot','sail','line','cook','sip','offer','shell','count','cue']);
const stationaryProps=new Set(['castle','chess','flagpole','jet-engine','piano','radio','satellite','sign','stool']);
const sceneEffects=new Set(['bang','beam','burst','drop','dust','fire','flame','flames','heart','notes','puff',
  'raincloud','shine','spark','splash','spray','star','zzz']);
const swimmers=new Set(['crab','fin','jelly','periscope','tentacle','turtle','whale']);
const flyers=new Set(['bird','ship','ufo']);
// Far out or high up, where a shadow would fall somewhere else than on this beach.
const farOff=new Set([...flyers,'boat','plane','balloon']);
const catalogExitTime=5.2;
const actionTiming=new Map([
  ['listen',[5.8,.52,1.5,4.2]],['inspect',[4.8,.55,1.7,3.15]],['dust',[4.7,.58,1.6,3.5]],
  ['tune',[6.4,.36,2.45,4.6]],['station',[6.8,1.02,3.1,5.25]],['announce',[4.9,.4,2.25,3.55]],
  ['test',[6,.8,1.64,3.85]],['brace',[6.3,.7,2.45,4.6]],['tap',[4.6,1.15,2.2,3.4]],
  ['scoop',[5.7,.8,2.25,4.1]],['pour',[6.5,1.1,2.8,4.75]],['rock',[5.5,.52,2.35,4.25]],
  ['balance',[4.6,.9,1.65,3.1]],['knock',[5.1,1.32,2.35,3.9]],
  ['read',[7.4,.62,2.7,3.5]],['page',[6.7,1.25,2.55,3.6]],['shade',[5.8,1.38,2.55,4.2]],
  ['doze',[7.5,.6,3.25,6.5]],['signal',[5.5,.42,1.9,4.14]],['follow',[5.6,.73,2.63,4.8]],
  ['greet',[5.3,.63,2.08,3.6]],['knot',[6.2,.75,2.7,4.05]],['sail',[6.7,1,2.55,5.05]],
  ['line',[5.5,.61,2.25,4.15]],['cook',[6.8,.95,2.6,5.08]],['sip',[5.6,.87,1.7,3.8]],
  ['offer',[5.7,.6,2.52,3.85]],['shell',[6.4,.5,1.8,4.8]],['count',[5.8,1.28,2.62,3.52]],
  ['cue',[4.95,.9,1.8,3.9]],['key',[6.3,1.2,2.1,3.85]],
  ['chessMove',[5.6,.7,2.6,4.1]],['chessReply',[5.8,1.35,3.0,4.5]],
]);

// Use the active copy on the set. An item in somebody else's possession
// or beyond reach keeps its story trajectory.
function handleCatalogProp(scene,sprite,at) {
  const extra=scene.extra;
  if(!extra?.props?.includes(sprite.p) || scene.walking || sprite.wear) return at;
  const [x,y,scale,angle,dy]=at;
  const {hand,face}=scene;
  const phase=extra.phase;
  const {name}=extra.action;
  const contact=ease(phase/.55)*(1-ease((phase-extra.action.length+.9)/.9));
  const pulse=Math.sin(phase*4)*contact;
  if(stationaryProps.has(sprite.p) || !gripActions.has(name)) {
    return [x,y,scale,angle+pulse*(sprite.p==='piano'?.007:.034),dy];
  }
  const tilt=({pour:1.12,rock:.36,knock:.27,page:.3,cook:.58,scoop:.55,line:.46,cue:.42})[name] ?? .16;
  const turned=angle+face*(pulse*tilt+contact*(name==='pour'?.55:0));
  if(sprite.hold) return [x,y,scale,turned,dy];
  if(sprite!==handledSprite(scene)) return at;
  // Right into his fingers, and there it stays from one action to the next. Half way to his hand is nowhere.
  const {actions}=extra.span, index=actions.indexOf(extra.action);
  const keepsIt=gripActions.has(actions[index+1]?.name), had=gripActions.has(actions[index-1]?.name);
  // What lies on the sand waits for his hand to be down there, comes up with it and is put back the same way.
  const lift=extra.span.lies ?
    (had ? 1 : graspOf({at:.1,since:0,up:extra.action.changes[0],by:graspTime},phase,hand.y>y-24))*(keepsIt ? 1 : 1-ease((phase-extra.action.length+.45)/graspTime)) :
    (had ? 1 : ease(phase/.55))*(keepsIt ? 1 : 1-ease((phase-extra.action.length+.9)/.9));
  // What lay on its side or upside down he holds the right way up.
  const lying=Math.atan2(Math.sin(angle),Math.cos(angle)), upright=Math.abs(lying)>.8 ? lying : 0;
  const grip=scene.holdAt?.(sprite.p,scale,(turned-upright)*face) ?? hand;
  return [mix(x,grip.x,lift),mix(y,grip.y,lift),scale,mix(angle,(grip.angle ?? (turned-upright)*face)*face,lift),dy,undefined,undefined,
    lift>.9 ? grip.cover : undefined,lift>.9];
}

// He picks up one thing at a time: the first one the actions name that lies within his reach, and none at all
// while he already has one of them in his hand. The story waits meanwhile, so the choice is made once.
function handledSprite({kind,extra:{span}}) {
  if(span.handled!==undefined) return span.handled;
  // What stands or rides on something else stays there, unless that is only the plank he uses as a table.
  const sprites=(keyframedBeats.get(kind) ?? []).filter(({p,on})=>span.props.includes(p) && (!on || on==='plank')), t=span.at;
  const stands=moveAt(kind,t)?.[1] ?? 0, face=(settledSprites(kind) ?? sprites).poses?.findLast(([time])=>time<=t)?.[2] ?? 1;
  const reach=sprite=>{
    const at=sprite.k && t<(sprite.until ?? Infinity) && !stationaryProps.has(sprite.p) && sampleBeatKeys(sprite.k,t,sprite.flow);
    // Behind his back is out of reach.
    const ahead=at && (at[0]-stands)*face;
    return at && ahead>0 ? Math.hypot(ahead-20,at[1]+3) : Infinity;
  };
  const full=(keyframedBeats.get(kind) ?? []).some(({hold})=>hold && t>=hold[0] && t<hold[1]);
  const near=full ? [] : sprites.filter(sprite=>reach(sprite)<=68)
    .sort((a,b)=>span.props.indexOf(a.p)-span.props.indexOf(b.p) || reach(a)-reach(b));
  span.handled=near[0] ?? null;
  span.lies=Boolean(near[0]) && sampleBeatKeys(near[0].k,t,near[0].flow)[1]>-26;
  if(span.lies) span.actions.forEach(bendFor);
  return span.handled;
}

// He bends down to take it and again to put it back. The action is as long as it was.
const bendTime=.75;
function bendFor(action,index,actions) {
  if(!gripActions.has(action.name)) return;
  const poses=[...action.poses], changes=[...action.changes];
  if(!gripActions.has(actions[index-1]?.name)) {
    if(poses[0]!=='crouch' && changes[0]>bendTime+.4) {poses.unshift('crouch');changes.unshift(bendTime);}
    else {poses[0]='crouch';changes[0]=Math.max(changes[0],bendTime);}
  }
  if(!gripActions.has(actions[index+1]?.name)) {
    const last=action.length-bendTime;
    if(poses.at(-1)!=='crouch' && last-changes.at(-1)>.4) {poses.push('crouch');changes.push(last);}
    else {poses[poses.length-1]='crouch';changes[changes.length-1]=Math.min(changes.at(-1),last);}
  }
  Object.assign(action,{poses,changes});
}

// Whatever is in the air while the story waits rides the wind in place.
const hoverers=new Set(['bird','kite','ufo','jelly']);
function catalogHover(scene,y,ground) {
  const extra=scene.extra;
  if(!extra?.pose || ground-y<45) return [0,0,0];
  const strength=ease(extra.spanAge/1.2)*ease(extra.spanLeft/1.2);
  return [Math.sin(extra.spanAge*.83)*13*strength,Math.sin(extra.spanAge*1.37)*7*strength,
    Math.sin(extra.spanAge*.83+.9)*.07*strength];
}

function drawCatalogContact(ctx,scene,sprite,x,y,scale) {
  const extra=scene.extra;
  if(!extra?.props?.includes(sprite.p) || scene.walking ||
    Math.hypot(x-scene.hand.x,y-scene.hand.y)>33) return;
  const {phase,action}=extra;
  let particles;
  if(action.name==='pour' && sprite.p==='bucket' && phase>1.23 && phase<3.75) {
    particles={kind:'drop',direction:1,x:9,y:5};
  } else if(action.name==='scoop' && sprite.p==='bucket' && phase>.8 && phase<2.6) {
    particles={kind:'dust',direction:-1,x:6,y:-2};
  } else if(action.name==='cook' && sprite.p==='pan' && phase>1.1 && phase<4.6) {
    particles={kind:'puff',direction:-1,x:-7,y:-8};
  }
  if(!particles) return;
  for(let i=0;i<3;i++) {
    const life=(phase*1.75+i*.34)%1;
    drawProp(ctx,particles.kind,x+(particles.x+i*2+life*11)*Math.sign(scale),
      y+particles.y+particles.direction*life*25,.25+life*.19,0,(1-life)*.68,phase*5);
  }
}

const exitingPassengers=new Map([
  ['crab_king',['crab','crown']],['clover',['crab','green-hat','shamrock']],
  ['egg_hunt',['crab','egg-gold']],['secret_santa',['crab','santa-hat']],
  ['ufo_checkup',['crab','antennae']],['reef_taxi',['turtle','shell']],
  ['courier_turtle',['turtle','bottle']],['chapter_nine',['crab','book']],
  ['whistling_shell',['crab','shell']],['crab_antenna',['crab','shell']],
  ['hermit_house',['crab','bucket']],
]);

// How a thing leaves once its story is over. Animals go home. What he sent out to sea keeps
// going, and anything else stays where it lies until he clears it up himself (camp.js).
function exitMode(sprite,end,kind) {
  // Once he has it in his hand or on his head it does not also lie there or fly off.
  if(sceneEffects.has(sprite.p) || sprite.taken) return null;
  if(sprite.k && Number.isFinite(sprite.until) && (keyframedBeats.get(kind) ?? []).some(other=>other.p===sprite.p &&
    Math.abs((other.hold ?? other.wear)?.[0]-sprite.until)<.3)) return null;
  const dy=sprite.k?.at(-1)?.[2];
  if(flyers.has(sprite.p) && (dy<-65 || sprite.k && sprite.until===undefined)) return 'away';
  if(sprite.k && exitingPassengers.get(kind)?.slice(1).includes(sprite.p) &&
    (sprite.until ?? Infinity)>=end-.74) return 'passenger';
  if(swimmers.has(sprite.p) && (sprite.until===undefined || sprite.until>=end-.9 || sprite.fade)) return 'under';
  const rests=dy>=12 ? 'out' : 'stay';
  if(sprite.fade && sprite.k) return dy<-45 ? 'away' : rests;
  if(!sprite.k || sprite.until!==undefined && sprite.until<end-1.75) return null;
  if(dy<-72 && ['straw-hat','fish','cloth'].includes(sprite.p)) return 'away';
  if(sprite.until===undefined || dy>=12) return rests;
  return null;
}

// Visitors move off the stage or dive under their own power.
function catalogPropExit(sprite,at,age,mode,x,y) {
  const [px,py,scale,angle]=at;
  const travel=ease(age/catalogExitTime);
  if(mode==='out') return {x:mix(px,px>=x ? width+70 : -70,travel),y:py+6*travel,scale,angle:angle+Math.sin(age*2.4)*.09};
  if(mode==='away') {
    const east=px>=x;
    return {x:mix(px,east?width+95:-95,travel),
      y:py-(sprite.p==='ship'?15:64)*travel,scale,angle};
  }
  const along=px>=x ? 1 : -1;
  // The water closes over it from the feet up. Cut any higher and part of it would be gone at once.
  const art=typeof paintedObjects==='undefined' ? null : paintedObjects.get(sprite.p);
  const edge=Math.max(y+25,py+12,py+(art ? art.displayHeight*(1-art.anchorY)*Math.abs(scale)+1 : 0));
  return {x:px+along*125*travel,y:mix(py,edge+100,travel),
    scale,angle:angle+.24*travel,
    waterline:edge,foam:edge};
}

// Where everything he left on the sand is lying.
function catalogLeftovers(kind,{end,pickup},px,py) {
  return (settledSprites(kind) ?? []).filter(sprite=>sprite.k && sprite!==pickup && exitMode(sprite,end,kind)==='stay').map(sprite=>{
    const at=sampleBeatKeys(sprite.k,end,sprite.flow);
    return at && {p:sprite.p,x:px+at[0],y:py+at[1],s:sprite.flip ? -at[2] : at[2],a:at[3]};
  }).filter(Boolean);
}

const endCarryOverrides=new Map([['secret_santa','shell'],['first_contact','fish'],
  ['wizard_nap','cake'],['missed_ship','paper'],['kraken_nanny','cloth'],
  ['crab_mimic','shell'],['crab_inspection','shell'],['coconut_delivery','coconut']]);
function catalogEndCarry(kind,end,route) {
  if(endCarryOverrides.has(kind)) return endCarryOverrides.get(kind);
  const sprites=keyframedBeats.get(kind) ?? [];
  const hand=sprites.find(({hold,wear})=>[hold,wear].some(span=>span && span[0]<=end && end<span[1]));
  if(hand) return hand.p;
  if(route && Number.isFinite(route.packAt)) return route.prop;
  return null;
}

// While the story waits everything in it stands still, so it waits when nothing is on its way: a gull that is
// about to land would hang there for as long as he takes, and a crab would stop in the middle of a step.
function quietMoment(kind,at,from,to) {
  const sprites=keyframedBeats.get(kind) ?? [], moves=beatOptions.get(kind)?.moves ?? [];
  const inHand=t=>sprites.filter(({hold,wear})=>(hold ?? wear) && t>=(hold ?? wear)[0] && t<(hold ?? wear)[1]).map(({p})=>p).join();
  const having=inHand(at);
  const unrest=t=>{
    let sum=Math.abs(t-at)*.6;
    if(inHand(t)!==having) sum+=40;
    if(moves.some(([start,,pace],i)=>t>=start-.1 && t<start+.25+Math.abs(moves[i][1]-(moves[i-1]?.[1] ?? 0))/(54*(pace ?? 1)))) sum+=20;
    for(const {p,k,his,until=Infinity} of sprites) {
      if(!k || sceneEffects.has(p) && !['star'].includes(p) || t<k[0][0] || t>=until) continue;
      const i=k.findLastIndex(key=>key[0]<=t), next=k[i+1];
      // Between two keys in his hand it would lie on the sand at his toes while he does something else.
      if(his?.has(i) || his?.has(i+1)) sum+=12;
      // What drifts far out or high up may hang there. It rides the wind in place.
      if(next && Math.hypot(next[1]-k[i][1],next[2]-k[i][2])>4) sum+=k[i][2]<-95 && next[2]<-95 ? 1.5 : 8;
    }
    return sum;
  };
  let best=at;
  for(let t=Math.max(from,at-1.3);t<=Math.min(to,at+1.3);t+=.05) if(unrest(t)<unrest(best)-.01) best=Math.round(t*100)/100;
  return best;
}
// The side on which he can take a few steps without walking into something, or 0.
function freeSide(kind,t,origin,wanted) {
  const taken=side=>(keyframedBeats.get(kind) ?? []).some(({p,k,until=Infinity})=>{
    if(!k || sceneEffects.has(p) && p!=='fire' || t<k[0][0]-1 || t>=until) return false;
    const [,x,y]=k.findLast(key=>key[0]<=t) ?? k[0], off=(x-origin)*side;
    return y>-34 && y<12 && off>-6 && off<86;
  });
  return [wanted,-wanted].find(side=>!taken(side)) ?? 0;
}
// The first coordinate is in the 0.9.7 story. The named actions run in the
// listed order while the relevant existing object is in reach.
function expandStory(kind, additions) {
  additions=additions.map(([at,...rest],i)=>[quietMoment(kind,at,(additions[i-1]?.[0] ?? -1)+1.4,(additions[i+1]?.[0] ?? Infinity)-1.4),...rest]);
  let added=0;
  const spans=[];
  const original=storySounds[kind] ?? [];
  const cues=[];
  for(const [at, sequence, props] of additions) {
    let duration=0;
    const actions=sequence.split(' ').map(name=>{
      const [length,...changes]=actionTiming.get(name);
      const action={name,...catalogActions[name],start:duration,length,changes};
      duration+=length;
      return action;
    });
    const start=at+added;
    spans.push({at,start,duration,actions,props});
    actions.forEach(action=>{
      for(const [when,cue] of action.sounds) cues.push([start+action.start+when,cue]);
    });
    added+=duration;
  }
  const offsetAt=base=>spans.reduce((seconds,span)=>seconds+(base>=span.at ? span.duration : 0),0);
  for(const [time,cue] of original) cues.push([time+offsetAt(time),cue]);
  const options=beatOptions.get(kind);
  const moves=(options?.moves ?? []).map(([time,...move])=>[time+offsetAt(time),...move]);
  const episode=episodes.find(([title])=>stories.get(title)?.[0]===kind);
  if(!options?.body && episode) {
    for(const span of spans) {
      const stop=options?.moves?.findLast(([time])=>time<span.at);
      if(stop && span.at-stop[0]<2.3) continue;
      const origin=stop?.[1] ?? 0;
      // He arrives facing the way the story has him, or he turns round and is turned back in the next picture.
      const face=keyframedBeats.get(kind)?.poses?.findLast(([time])=>time<=span.at)?.[2] ?? 1;
      span.actions.forEach((action,index)=>{
        if(action.name!=='follow' && action.name!=='signal') return;
        const at=span.start+action.start;
        const side=freeSide(kind,span.at,origin,index%2 ? -1 : 1);
        if(!side) return;
        const next=Math.max(155,Math.min(770,episode[1]+origin+28*side))-episode[1];
        moves.push([at+.45,next,.75,face],[at+3.35,origin,.75,face]);
      });
    }
  }
  moves.sort((a,b)=>a[0]-b[0]);
  catalogPolish.set(kind,{spans,added,offsetAt,moves,cues:cues.sort((a,b)=>a[0]-b[0])});
}

function addedSceneAction(kind,time) {
  const additions=catalogPolish.get(kind);
  if(!additions) return {storyTime:time};
  let storyTime=time;
  for(const span of additions.spans) {
    if(time<span.start) break;
    if(time<span.start+span.duration) {
      const local=time-span.start;
      handledSprite({kind,extra:{span}});
      const action=span.actions.findLast(({start})=>local>=start) ?? span.actions[0];
      const phase=Math.max(0,local-action.start);
      const poseIndex=action.changes.findLastIndex(at=>phase>=at)+1;
      return {storyTime:span.at,pose:action.poses[poseIndex],props:span.props,phase,action,span,
        poseAge:phase-(action.changes[poseIndex-1] ?? 0),
        spanAge:local,spanLeft:span.duration-local};
    }
    storyTime-=span.duration;
  }
  return {storyTime};
}

function catalogCueTrack(kind) {
  return catalogPolish.get(kind)?.cues ?? storySounds[kind] ?? [];
}

// A firework, splash or puff that already started keeps moving while the castaway
// takes another action. Its original clock never starts a later effect early.
function catalogEffectTime(sprite,scene) {
  const time=scene.time;
  if(scene.elapsed===undefined || !sprite.k || !Number.isFinite(sprite.until) ||
    !sceneEffects.has(sprite.p) || sprite.p==='beam' || time<sprite.k[0][0]) return time;
  const spans=catalogPolish.get(scene.kind)?.spans ?? [];
  return spans.reduce((running,span)=>span.at>=sprite.k[0][0] && span.at<sprite.until ?
    running+Math.max(0,Math.min(span.duration,scene.elapsed-span.start)) : running,time);
}

function catalogMoveAt(kind,time) {
  return catalogPolish.get(kind)?.moves?.findLast(([at])=>time>=at) ??
    (!catalogPolish.has(kind) ? moveAt(kind,time) : undefined);
}

// These cues prepare the original payoff. Each line names the things that
// The castaway works with in that interval. Visitors and effects keep their original
// appearance and story entrances.
expandStory('fish_land', [[.18,'line inspect line follow',[]],[.55,'listen follow',[]]]);
expandStory('boot_land', [[.14,'inspect line balance line',[]],[.55,'follow listen',[]]]);
expandStory('crabline', [[.2,'line listen inspect line',[]],[.55,'follow greet',[]]]);
expandStory('beach_library', [[1.24,'read page listen page',['book']],[4.25,'read greet page',['book']]]);
expandStory('runaway_page', [[.8,'read page read listen',['book']],[2.19,'inspect page',['book']]]);
expandStory('raft_repairs', [[.1,'test brace tap inspect',['hammer','plank']],[7.3,'rock brace test',['plank','coconut']]]);
expandStory('crooked_mast', [[.28,'test brace knot test',['plank']],[5.95,'inspect brace listen',[]]]);
expandStory('coconut_delivery', [[.23,'follow listen inspect follow',[]],[4.8,'knock balance offer',['coconut']]]);
expandStory('coconut_toss', [[.12,'knock balance inspect balance',['coconut']],[2.9,'knock offer listen',['coconut']]]);
expandStory('dear_mainland', [[.15,'inspect knock offer balance',['bottle']],[4.35,'inspect dust offer',['bottle']]]);
expandStory('return_sender', [[2.55,'dust inspect knock listen',['bottle']],[4.95,'page read offer',['paper']]]);
expandStory('whistling_shell', [[1.4,'shell listen shell greet',['shell']],[5.35,'dust shell listen',['shell']]]);
expandStory('stubborn_kite', [[.15,'knot sail line balance',['kite','spool']],[5.7,'line knot sail',['spool']]]);
expandStory('drying_day', [[.25,'test brace knot inspect',['flagpole']],[9.18,'sail listen knot',['cloth']]]);
expandStory('pan_flip', [[1.42,'cook inspect cook listen',['pan','pancake']],[5.38,'inspect offer listen',['pancake']]]);
expandStory('supper_for_two', [[1.3,'cook inspect cook sip',['pan','fish']],[5.55,'offer listen cook',['pan','fish']]]);
expandStory('hat_break', [[.18,'shade inspect listen shade',[]],[2.2,'shade doze',[]]]);
expandStory('crab_inspection', [[1.84,'shell count inspect listen',['shell']],[4.62,'shell offer listen',['shell']]]);
expandStory('crab_mimic', [[.27,'inspect cue follow greet',[]],[6.52,'cue balance greet',[]]]);
expandStory('sand_castle_work', [[.28,'scoop pour scoop test',['bucket']],[5.66,'inspect dust test',['castle']]]);
expandStory('sand_reign', [[.28,'sail knot test brace',['flag']],[3.0,'signal inspect greet',['flag']]]);
expandStory('beach_broadcast', [[1.7,'tune station announce listen',['radio']],[5.1,'announce greet tune',['radio']]]);
expandStory('crab_band', [[.15,'cue inspect cue listen',['baton']],[3.96,'cue greet cue',['baton']]]);
expandStory('neighborhood', [[.22,'sail signal follow signal',['flag']],[8.8,'follow greet signal',['flag']]]);
expandStory('wrong_island', [[.26,'inspect follow listen follow',['scope']],[8.2,'greet follow signal',['scope']]]);
expandStory('first_contact', [[.15,'knock inspect offer listen',['coconut']],[7.35,'dust inspect balance',['boot']]]);
expandStory('coconut_liftoff', [[.23,'knock balance inspect offer',['coconut']],[9.0,'follow signal listen',[]]]);
expandStory('shark_chess', [[.17,'inspect test balance inspect',['chess']],[3.94,'count listen offer',['chess']]]);
expandStory('large_hello', [[.22,'shade listen signal follow',['straw-hat']],[6.5,'follow greet signal',[]]]);
expandStory('orchestra', [[.12,'cue inspect cue listen',['baton']],[6.44,'cue offer cue listen',['baton']]]);
expandStory('belt_orion', [[.21,'dust inspect follow listen',['scope']],[8.5,'follow signal listen',['scope']]]);
expandStory('pumpkin_watch', [[.22,'inspect dust tap test',['pumpkin']],[4.75,'knock listen greet',['pumpkin']]]);
expandStory('holiday_lantern', [[.31,'balance offer inspect balance',['star']],[6.2,'dust signal offer',['star']]]);
expandStory('midnight_sandbar', [[.17,'inspect knock balance listen',['bottle']],[6.65,'follow inspect signal',['bottle']]]);
expandStory('reef_taxi', [[.24,'shell signal offer listen',['shell']],[3.99,'greet shell offer',['shell']]]);
expandStory('crab_toll', [[.12,'inspect test count offer',['plank','shell']],[9.25,'shell count greet',['shell']]]);
expandStory('no_wind', [[.2,'sail knot signal listen',['flag']],[7.36,'follow inspect sail',['flagpole']]]);
expandStory('midnight_tea', [[2.47,'inspect test cook listen',['lamp','cup']],[7.84,'sip offer sip listen',['cup']]]);
expandStory('private_rain', [[1.04,'tune announce station listen',['radio']],[11.55,'inspect tune station',['radio']]]);
expandStory('wish_coconut', [[.27,'follow listen signal follow',['bucket']],[6.64,'inspect shade knock',['bucket','coconut']]]);
expandStory('sail_tug', [[.2,'sail knot brace sail',['sail']],[9.45,'listen follow brace',['sail']]]);
expandStory('crab_king', [[.17,'test inspect brace inspect',['sign','castle']],[10.4,'greet offer inspect',['castle']]]);
expandStory('shell_count', [[.13,'count shell dust count',['shell']],[8.15,'listen count offer',['shell']]]);
expandStory('reading_partner', [[.87,'read page listen page',['book']],[7.85,'read greet page',['book']]]);
expandStory('spirit_level', [[.15,'test brace rock inspect',['plank','pebble']],[7.5,'brace shell test',['plank','shell']]]);
expandStory('coconut_pillow', [[.22,'knock rock shade test',['coconut']],[7.5,'shade listen doze',['coconut']]]);
expandStory('crab_antenna', [[1.02,'tune station tune listen',['radio']],[8.29,'shell offer announce',['radio','shell']]]);
expandStory('gull_convention', [[1.4,'shade inspect signal greet',['straw-hat']],[5.17,'greet listen signal',['straw-hat']]]);
expandStory('hermit_house', [[.21,'shell inspect rock offer',['shell','coconut']],[6.81,'shell count greet',['shell','coconut']]]);
expandStory('glowing_tide', [[.28,'inspect follow listen greet',[]],[9.22,'inspect follow signal',[]]]);
expandStory('coconut_post', [[.2,'knock dust balance offer',['coconut']],[5.92,'inspect knock balance',['coconut']]]);
expandStory('flag_repair', [[.25,'knot sail test signal',['flag']],[5.22,'sail brace knot',['cloth','flagpole']]]);
expandStory('gambit', [[1.18,'inspect balance count listen',[]],
  [4.02,'chessMove chessReply chessMove chessReply inspect listen',[]]]);
expandStory('tangled_line', [[.2,'line knot line inspect',[]],[4.45,'brace line follow',[]]]);
expandStory('driftwood_prize', [[2.76,'inspect brace dust test',['plank']],[7.95,'balance test inspect',['plank']]]);
expandStory('bucket_spill', [[1.22,'scoop pour inspect scoop',['bucket']],[4.8,'shell offer count',['shell','bucket']]]);
expandStory('kite_retrieve', [[.3,'line knot sail line',['spool','kite']],[8.2,'inspect line knot',['spool']]]);
expandStory('coconut_roll', [[2.5,'rock inspect knock balance',['coconut']],[4.83,'test rock inspect',['coconut','pebble']]]);
expandStory('sand_writing', [[.34,'dust inspect count test',[]],[3.36,'follow inspect greet',[]]]);
expandStory('shark_shadow', [[.25,'shell listen follow signal',['shell']],[6.9,'inspect balance listen',['shell']]]);
expandStory('moonlit_sail', [[.22,'sail knot test sail',['sail']],[10.48,'listen knot offer',['sail']]]);
expandStory('star_chart', [[.88,'read follow page follow',['book']],[6.3,'read inspect listen',['book']]]);
expandStory('tiny_catch', [[.16,'line knot inspect line',['rod']],[4.08,'listen follow line',['rod']]]);
expandStory('tide_fireflies', [[2.72,'inspect knock offer listen',['bottle']],[8.8,'follow greet inspect',['bottle']]]);
expandStory('skipped_back', [[.15,'shell dust balance inspect',['shell']],[4.55,'shell balance listen',['shell']]]);
expandStory('sleeping_perch', [[.9,'read shade page listen',['book']],[11.6,'inspect balance offer',['egg']]]);
expandStory('leak_plug', [[.32,'scoop pour inspect pour',['bucket']],[7.44,'shell inspect pour',['bucket','shell']]]);
expandStory('smoke_follows', [[.85,'cook inspect listen cook',['pan','fish']],[8.93,'cook offer sip',['pan','fish']]]);
expandStory('bookmark_trade', [[.8,'read page inspect read',['book','cloth']],[7.86,'greet follow offer',['cloth']]]);
expandStory('courier_turtle', [[3.91,'read inspect page offer',['paper']],[9.66,'signal greet follow',[]]]);
expandStory('paper_fleet', [[.67,'read inspect knot offer',['paper']],[5.57,'inspect balance greet',['paper','boat']]]);
expandStory('whale_brass', [[.19,'cue listen cue signal',['baton']],[6.91,'listen follow cue',['baton']]]);
expandStory('tide_returns', [[.24,'shell inspect balance shell',['shell']],[5.4,'shell dust listen',['shell']]]);
expandStory('chapter_nine', [[.81,'read page listen read',['book']],[7.85,'page read shade',['book']]]);
expandStory('coconut_snooze', [[.65,'shade listen shade listen',[]],[5.86,'inspect rock shade',['coconut']]]);
expandStory('radio_percussion', [[.77,'tune station cue station',['radio']],[7.8,'station listen tune',['radio']]]);
expandStory('behind_you', [[.3,'dust inspect follow listen',['scope']],[11.65,'follow listen signal',['scope']]]);
expandStory('jelly_rescue', [[.21,'inspect shell offer scoop',['bucket']],[4.27,'scoop test offer',['bucket']]]);
expandStory('valentine', [[.24,'inspect offer balance follow',['card-heart']],[4.83,'balance listen',['card-heart']]]);
expandStory('clover', [[.24,'count inspect dust follow',['shamrock']],[7.38,'shell offer count',['shamrock']]]);
expandStory('egg_hunt', [[.32,'scoop count inspect scoop',['bucket']],[6.61,'follow scoop inspect',['bucket','egg-gold']]]);
expandStory('fourth_july', [[.6,'knot signal test greet',['flag']],[8.89,'greet signal follow',['flag']]]);
expandStory('thanksgiving', [[.7,'cook test inspect offer',['pie','plank']],[8.31,'offer sip greet',['pie','shell']]]);
expandStory('secret_santa', [[.2,'inspect knot offer balance',['gift']],[12.55,'shell greet offer',['shell']]]);
expandStory('jet_engine', [[.9,'cook inspect cook listen',['pan']],[12.62,'test cook offer',['pan','jet-engine']]]);
expandStory('satellite', [[.91,'read page follow listen',['book']],[9.8,'test tune cue',['satellite']]]);
expandStory('piano_drop', [[1.7,'scoop test inspect brace',['bucket','castle']],
  [10.03,'test key cue key listen',['piano']],[15.8,'inspect brace listen',['stool']]]);
expandStory('periscope', [[.25,'inspect dust follow listen',['scope']],[11.82,'inspect follow listen',['periscope']]]);
expandStory('wizard_nap', [[1.97,'shade listen inspect shade',[]],[21.4,'inspect offer cook',['cake']]]);
expandStory('crab_carry', [[1.97,'inspect shade listen shade',[]],[19.67,'inspect dust follow',[]]]);
expandStory('missed_ship', [[1.35,'knot signal follow signal',['flag']],[20.42,'read page follow',['paper']]]);
expandStory('ufo_checkup', [[2.04,'shade inspect listen shade',[]],[18.35,'inspect listen signal',['antennae']]]);
expandStory('kraken_nanny', [[2.04,'shade inspect listen shade',[]],[20.44,'inspect knot offer',['cloth','nightcap']]]);
