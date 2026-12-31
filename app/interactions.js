'use strict';

// Full-length scenes in which the castaway handles what is in front of him. Distances
// are from his mark; "hand" and "head" resolve to wherever the pose puts them.
// Props come from behind the palm, from the sea or sky, or wash in on the tide.

{
// go: moves along its keys and is gone after the last. rest: stays where it stops.
const go=(p,k,more)=>({p,k,until:k.at(-1)[0],...more});
const rest=(p,k,more)=>({p,k,...more});
const held=(p,from,to,scale,angle=0,o)=>({p,hold:[from,to,scale,angle],...(o && {o})});
// On his head, where hatFits in stories.js seats it. "as" is another painting of it for while it is there.
const worn=(p,from,to,scale,angle=0)=>({p,wear:[from,to,scale,angle]});
const tied=(from,to,start,end,sag=0,color)=>({line:[from,to,start,end,sag,color]});
// A thing together with what rides on it. "make" gets it and lists the riders.
const carrying=(under,...make)=>[under,...make.map(one=>one(under))];
// A handful of what flies off when something bursts, spills or breaks. It falls back on the sand and is gone.
const shower=(p,t,x,y,size=.6,wide=26,high=30,last=.7,more)=>[-1,-.45,.1,.6,1].map((way,i)=>go(p,[[t,x,y,size*.6,0],[t+last,x+way*wide,-2,size,way*2,high*(1-Math.abs(way)*.4)+i*2]],{fade:[t+last*.7,t+last],...more}));
// Seeing stars: they go round over his head, wherever that is.
const dizzy=(from,to)=>[0,1,2].map(i=>go('star',Array.from({length:Math.round((to-from)/.2)+1},(_,n)=>{const turn=n*.75+i*2.09;return [from+n*.2,Math.cos(turn)*17,Math.sin(turn)*4-9,.6,0];}),{...lit,...steady,over:true}));
// His breath, from his mouth to what he blows at.
const blown=(t,x,y,toX,toY,size=.6)=>go('puff',[[t,x,y,size*.3,0],[t+.5,toX,toY,size,0]],{fade:[t+.25,t+.5]});
// The same way with something else, for a thing that sways the more the higher it stands: from, to, x, y, size and how far.
const swaying=(from,to,x,y,size,far,turn=0,steps=Math.max(1,Math.round((to-from)/.35)))=>Array.from({length:steps+1},(_,i)=>[from+(to-from)*i/steps,x+(i && i<steps ? Math.sin(i*1.9)*far : 0),y,size,turn]);
// Round and round on the spot: [time,pose,side], one picture for each half turn.
const twirl=(from,to,step,pose='wide')=>Array.from({length:Math.round((to-from)/step)},(_,i)=>[from+i*step,pose,i%2?1:-1]);
// What he swings round and round himself: one way across in front of him with every turn, the other way across with the next.
const whirl=(p,scale,spins,mark=0)=>{
  const keys=spins.flatMap(([from,to,step])=>Array.from({length:Math.round((to-from)/step)*4},(_,i)=>[from+i*step/4,mark-Math.sin(i*Math.PI/4)*36,-38-Math.abs(Math.sin(i*Math.PI/4))*19,scale,i*Math.PI/4]));
  return go(p,[[spins[0][0]-.12,'hand',0,scale,0],...keys.filter(([t])=>t<spins.at(-1)[1]-.12),[spins.at(-1)[1]-.1,'hand',0,scale,0]],{...steady,close:true});
};
// Something small that jumps for joy on the spot, up to the end.
const hops=(from,to,x,y,size)=>Array.from({length:Math.round((to-from)/.6)},(_,i)=>[[from+i*.6,x,y,size,0],[from+i*.6+.2,x,y-8,size,i%2?.15:-.15],[from+i*.6+.4,x,y,size,0]]).flat();
// The dance of the crabs: everybody the same, and at the end on one leg, as far as a crab can.
const troupe=(x,turn)=>[[22.6,x,-3,.85,turn],...Array.from({length:12},(_,i)=>[[22.8+i*.45,x,-3,.85,turn],[23+i*.45,x+(Math.floor(i/4)%2?-6:6),-14,.85,turn+(i%2?.3:-.3)],[23.2+i*.45,x,-3,.85,turn]]).flat(),
  [28.3,x,-3,.85,turn],[28.6,x,-6,.85,turn-.62],[30.6,x,-6,.85,turn-.62],[30.9,x,-3,.85,turn],[31.2,x,-3,.85,turn+.25],[31.6,x,-3,.85,turn],[32,x,-3,.85,turn],[36,x+190,32,.7,turn]];
// What comes out of the bottle: [time, x, y, size, lean]. He pushes it back in three goes.
const letterArm=[[11.6,52,-22,.12,0],[12.2,52,-22,.35,0],[12.6,52,-22,.35,.25],[13,52,-22,.35,-.25],[13.4,52,-22,.35,0],[14,52,-22,1.05,0],[14.4,52,-22,1.05,-.2],[15,52,-22,1.3,.1],[15.9,52,-22,1.3,-.05],[16.2,52,-22,1.35,.3],[17,52,-22,1.3,-.05],
  [17.4,52,-22,1.35,.32],[18.2,52,-22,1.3,-.05],[18.6,52,-22,1.35,.3],[19.3,52,-22,1.3,.34],[19.7,52,-22,1.3,-.42],[20.2,52,-22,1.3,0],[21.85,52,-22,1.3,0],[22.25,52,-22,.9,0],[22.75,52,-22,.9,0],[23.15,52,-22,.5,0],[23.65,52,-22,.5,0],[24.05,52,-22,.12,0],[24.1,52,-22,.06,0]];
// How he hops about with the flag round him, and the flag with him: [how high, how wide, from, to] for every turn of it.
const wrapBody=[[0,0,0],[8.8,0,0],[9.05,5,-13],[9.3,10,0],[9.6,10,0],[9.85,15,-13],[10.1,20,0],[10.4,20,0],[10.65,12,-13],[10.9,6,0],[11.4,6,0],[11.7,0,0],[18.2,0,0]];
const wrapped=[[-26,.86,5.5,15],[-36,1,6.1,15.6],[-46,1.06,6.7,16],[-56,.98,7.3,16.3]].map(([up,wide,from,to])=>go('flag-band',[[from,0,up,wide,0],...wrapBody.filter(([t])=>t>from && t<to).map(([t,x,y])=>[t,x,y+up,wide,0]),[to,0,up,wide,0]],{grow:.2,fade:[to-.2,to]}));
// A light from above, on for as long as somebody is being looked at.
const ray=(from,to,x,y,size)=>go('beam',[[from,x,y,.2,0],[from+.3,x,y,size,0],[to-.3,x,y,size,0],[to,x,y,.2,0]],lit);
// A coconut out of the sky onto his head and off again: when it hits, how high his head is, where it ends up lying.
const knocked=(p,from,at,[x,y],[toX,scale=.9],[fromX,fromY]=[0,-230],turn=5)=>rest(p,[[from,fromX,fromY,scale*.6,0],[at,x,y,scale,1.2],[at+.6,toX*.85,-6,scale,turn,22],[at+.9,toX,-6,scale,turn+.6]],{...sand,close:true});
// What swims up there in stars goes under with a bow, and the lines go along.
const starSwim=[[9.4,0,0],[10.1,-26,-14],[10.8,-60,6],[11.5,-96,-10],[12.1,-120,30],[12.7,-128,292]];
// Three shells in a row that will not stay where they were counted. For each: [time, place, height], until it is at the far side
// of him, where they pile up.
const shellRing=(turn,from=9.6)=>Array.from({length:25+Math.round(turn/Math.PI*6)},(_,i)=>{const a=turn-i*Math.PI/6;return [from+i*.2,60+Math.cos(a)*64,8+Math.sin(a)*20];});

// Half of every round they are behind him.
const behindHim=turn=>shellRing(turn).flatMap(([t,,y])=>y<4 ? [[t-.1,t+.1]] : []);
const constellation=[[70,-232],[98,-262],[140,-250],[178,-236],[206,-268],[150,-214]];
const sand={g:'ground'}, sea={g:'water'}, beached={g:'ground',pre:true}, lit={lum:1}, steady={flow:1};
// Logs lie there cold. The flames come up on them or go down, and the logs stay as they are.
const dousing=(t,last)=>Array.from({length:13},(_,i)=>[t+i*last/12,i/12]), lighting=(t,last)=>[[0,1],...dousing(t,last).map(([at,share])=>[at,1-share])];
const pop=(p,t,x,y,size=1,last=.5)=>go(p,[[t,x,y,size*.35,0],[t+last*.4,x,y-3,size,0],[t+last,x,y-1,size*1.15,0]],
  {fade:[t+last*.5,t+last]});
const mark=(t,x,y,more)=>go('bang',[[t,x,y+6,.5,0],[t+.15,x,y,1.15,0],[t+.9,x,y,1.05,0]],more);
// Over his own head, wherever that is, or over an animal that stands at x.
const oops=t=>mark(t,0,-17,{over:true});
const theirs=(t,x,y,toX=x,toY=y)=>go('bang',[[t,x,y+6,.5,0],[t+.15,x,y,1.15,0],[t+.4,toX,toY,1.05,0],[t+.9,toX,toY,1.05,0]]);
const song=(t,x,y,toX,toY,tilt=.2)=>go('notes',[[t,x,y,.45,0],[t+1.2,toX,toY,.8,tilt]],{...lit,fade:[t+.7,t+1.2]});
// For animals. The castaway's own come with his breathing, from drawSleep in shore.js.
const snore=(t,x,y,last=1.5)=>go('zzz',[[t,x,y,.55,0],[t+last,x+9,y-20,.95,0]],{fade:[t+last*.55,t+last]});
const love=(t,x,y)=>go('heart',[[t,x,y,.4,0],[t+1.3,x,y-20,.95,0]],{fade:[t+.8,t+1.3]});

// ------------------------------------------------------------------ visitors

// The flag has had enough of its pole. It winds itself round him, and it takes a crab to get him out of it.
beat('Flag wrap','flag_repair',
 [[0,'ready'],[.6,'bend-deep'],[1.8,'ready'],[2.4,'scan'],[3.8,'half-reach'],[4.8,'high'],...twirl(5.2,7.6,.3,'ready'),[7.6,'ready'],...twirl(14,16.4,.3,'ready'),...twirl(16.4,17.6,.3),[17.6,'high'],[18.2,'lower-seat'],[18.6,'head-down'],[20.2,'gaze'],[21,'ready'],[22.6,'bend-deep'],[23.3,'pull-reach'],[23.8,'pull-heave'],[24.4,'pull-reach'],[24.9,'pull-heave'],[25.6,'high'],
  [26.2,'ready',-1],[27.7,'bend-deep'],[29.2,'high'],[30.4,'bend-deep'],[31.4,'ready']],
 [[1.1,'pole-plant'],[2.6,'wind-gust'],[3.2,'cloth-snap'],[3.9,'huh'],[4.6,'wind-gust'],[4.9,'cloth-catch'],[5.2,'gasp'],[5.8,'cloth-snap'],[6.6,'cloth-snap'],[7.4,'cloth-snap'],[8.2,'mutter'],[9.3,'bonk-far'],[10.1,'bonk-far'],[10.9,'bonk-far'],[11.6,'grumble'],[12.4,'crab-walk'],[13.6,'crab-pinch'],[14,'whoosh'],[15,'cloth-snap'],[16,'whoosh'],[17,'gasp'],[18.2,'bonk'],[18.7,'ouch'],
  [19.6,'crab-castanet'],[21,'hey'],[23.9,'strain'],[25,'strain'],[25.7,'cloth-catch'],[25.9,'laugh'],[28.7,'pole-plant'],[29.2,'cloth-snap'],[29.4,'laugh'],[30.8,'pole-plant']],
 [held('flag',0,.9,.95,.1),go('flagpole',[[.9,'hand',0,.8,0],[1.2,44,-8,.8,0],[30.82,44,-8,.8,0],[31,'hand',0,.8,.1]],{...sand,close:true}),
  {...go('cloth',[[.9,'hand',0,.6,0],[1.2,48,-29,.6,1.45],[2.6,48,-29,.6,1.45],[3,53,-34,.6,.4],[3.4,52,-33,.6,.8],[3.8,53,-35,.6,.1],[4.2,52,-34,.6,.5],[4.6,53,-36,.6,-.2],[4.9,36,-34,.7,-2],[5.3,0,-39,.8,-3]]),hangs:true,close:true},
  ...wrapped,
  ...[[2.6,1.2],[4.4,1.8],[5.6,1.8]].map(([t,size])=>go('dust',[[t,330,-5,size*1.4,0],[t+1.5,-330,-12,size*2.1,0]],steady)),
  // It finds a loose end and does what one does with a loose end.
  {...rest('crab',[[10.6,280,30,.7,0],[13,62,-3,.8,0],[13.6,46,-3,.8,0],[14,46,-3,.8,0],[16.4,168,-3,.8,0],[19.4,168,-3,.8,0],[19.6,168,-10,.8,.2],[19.9,168,-3,.8,0],[23.1,168,-3,.8,0],[23.45,159,-52,.8,.3],[23.8,159,-52,.8,.3],[24.05,148,-60,.8,-.4],[24.4,159,-52,.8,.3],[24.9,159,-52,.8,.3],[25.15,148,-60,.8,-.4],[25.4,146,-60,.8,.2],[26.2,214,-3,.8,6.28,20],[29,330,30,.7,6.28]],{...sand,flip:1,close:true}),id:'thief'},
  ...[-1.5,0,1.5].map(dy=>({line:[[[13.6,16,-26+dy],[14,16,-26+dy],[14.6,17,-26+dy],[15.2,18,-38+dy],[15.8,18,-50+dy],[16.4,18,-56+dy]],[[13.6,36,-6+dy],[14,36,-6+dy],[16.4,158,-6+dy]],13.6,16.15,3,'#c23327']})),
  go('cloth',[[15.85,140,-6,.6,.3],[16.6,150,-6,.7,.3],[22.6,150,-6,.7,.3],[23.1,'hand',0,.7,.3]],{...sand,grow:.3,close:true}),held('cloth',23.1,28.3,.7,.1),
  go('cloth',[[28.3,'hand',0,.6,.1],[28.7,48,-29,.6,1.45],[29.1,48,-29,.6,1.45],[29.5,53,-35,.6,0],[30,53,-34,.6,.3],[30.6,53,-35,.6,0],[31,'hand',0,.6,0]],{hangs:true,close:true}),held('flag',31,99,.95,.1),
  oops(5.1),theirs(13.2,62,-26),pop('dust',18.25,8,-3,1.4),...dizzy(16.6,19.9),...[9.3,10.1,10.9].map((t,i)=>pop('dust',t,8+i*10,-3,.8))],
 {moves:[[21.1,122,1.4],[26.25,0,1.4]],body:wrapBody,palm:{prop:'flag',scale:.95,angle:.1},safetyLimit:120});

// The palm delivers, but never where he stands. With a bucket on his head it can come down as it likes.
beat('Coconut delivery','coconut_delivery',
 [[0,'scan'],[1.5,'high'],[2.9,'wide'],[4,'ready'],[5.2,'high'],[6.3,'wide',-1],[7.4,'ready',-1],[8.7,'scan'],[9.4,'high'],[10.6,'shrug-rise'],[11.6,'lower-seat'],[12,'rest'],[13,'lower-seat'],[13.8,'head-down'],[15.8,'wake-seat'],
  [16.5,'ready',-1],[16.9,'wave',-1],[17.9,'bend-deep',-1],[18.8,'ready',-1],[20,'ready'],[20.5,'wide'],[21.3,'high'],[22.05,'wide'],[22.65,'high'],[23.25,'wide'],[24,'high'],[24.6,'wide'],[25.2,'ready'],[25.8,'offer'],[30,'ready']],
 [[.8,'palm-rustle'],[1.6,'hey'],[2.05,'falling'],[2.7,'coconut'],[3,'huh'],[5.3,'hey'],[5.4,'palm-rustle'],[6.05,'coconut'],[6.4,'gasp'],[9.5,'hum'],[10.7,'grumble'],[12.3,'sigh'],[12.7,'palm-rustle'],[13.5,'bonk'],[13.8,'ouch'],[17,'hey'],[18.3,'bucket'],[19.3,'bucket'],[20.6,'laugh'],
  [21.2,'palm-rustle'],[22,'bonk'],[22.6,'bonk'],[23.2,'bonk'],[24,'laugh'],[25.7,'bucket'],[27.2,'palm-rustle'],[28,'bonk-far'],[28.5,'laugh']],
 [{...rest('coconut',[[0,-19,-192,.8,0],[2,-19,-192,.8,0],[2.7,58,-6,.8,2.2],[3,68,-6,.8,3.2,10],[3.5,92,-6,.8,5]],{...sand,pre:true,close:true})},
  rest('coconut',[[5.3,-30,-192,.8,0],[6.05,-4,-6,.8,2],[6.35,-44,-6,.8,0,12],[7,-112,-6,.8,-4]],{...sand,close:true}),
  rest('coconut',[[12.8,2,-192,.8,0],[13.5,8,-66,.8,2],[14.1,48,-6,.8,4,24],[14.6,62,-6,.8,5.5]],{...sand,close:true}),
  go('bucket',[[0,-50,-9,-.95,0],[17.9,-50,-9,-.95,0],[18.3,'hand',0,-.95,0]],{...beached,close:true}),held('bucket',18.3,19.3,.95),worn('bucket',19.3,25.7,.95,-Math.PI),
  rest('coconut',[[21.3,-8,-192,.8,0],[22,0,-95,.8,1.5],[22.7,112,-6,.8,4,30],[23.1,126,-6,.8,5.5]],{...sand,close:true}),
  rest('coconut',[[21.9,6,-192,.8,0],[22.6,0,-95,.8,1.5],[23.3,-72,-6,.8,-2,30],[23.7,-84,-6,.8,-3]],{...sand,close:true}),
  rest('coconut',[[22.5,-4,-192,.8,0],[23.2,0,-95,.8,1.5],[23.9,150,-6,.8,4,34],[24.3,164,-6,.8,5.5]],{...sand,close:true}),
  // The last one lands where it was ordered.
  go('coconut',[[27.3,20,-192,.8,0],[28,24,-72,.8,1.2],[28.3,24,-61,.8,1.2]]),held('coconut',28.3,29.7,.8,1.2,[0,-4]),held('bucket',25.7,99,.95),
  oops(3.1),oops(6.4),oops(13.6),...dizzy(14,15.7),pop('dust',2.75,58,-3,.8),pop('dust',6.1,-4,-3,.8),pop('spark',22,0,-104,.8,.35),pop('spark',22.6,0,-104,.8,.35),pop('spark',23.2,0,-104,.8,.35),love(28.7,24,-92)],
 {moves:[[4.1,52,.9],[7.5,0,.9]],pack:30.6,safetyLimit:120});

// One, two, three. The fourth has claws. What goes up comes down on his head, all of it, and stays there for as long as he holds his breath.
beat('One more coconut','coconut_toss',
 [[0,'offer'],[2.05,'bend-deep'],[2.8,'offer'],[5.25,'bend-deep'],[6,'offer'],[8.35,'half-reach'],[8.9,'offer'],[10.95,'bend-deep'],[11.7,'offer'],[16.3,'high'],[17,'wide'],[20,'tree'],[23.8,'wide'],[24.3,'lower-seat'],[24.8,'rest'],[26.4,'gaze'],[28,'lower-seat'],[28.8,'offer'],[29.8,'ready']],
 [[.8,'coconut-lift'],[1.9,'coconut-lift'],[2.5,'coconut'],[3.1,'coconut-lift'],[4.1,'coconut-lift'],[5.7,'coconut'],[6.3,'coconut-lift'],[6.8,'laugh'],[7.8,'coconut-lift'],[8,'crab-walk'],[8.8,'coconut-lift'],[9.8,'whoosh'],[10.3,'whoosh'],[10.8,'whoosh'],[11.5,'crab-castanet'],[12.8,'laugh'],[14.3,'crab-castanet'],
  [16.1,'crab-pinch'],[16.3,'ouch'],[16.9,'whoosh'],[17.5,'bonk'],[18.1,'bonk'],[18.7,'bonk'],[19.3,'crab-castanet'],[20.4,'hum'],[21.6,'bird'],[23,'gull-land'],[23.5,'gasp'],[23.9,'gull-alarm'],[24.3,'bonk'],[24.8,'coconut'],[25,'coconut'],[25.2,'ouch'],[25.9,'crab-castanet'],[28.9,'laugh']],
 [
  held('coconut',0,.8,.8),
  // Up and back into his hand: every pair of times is a throw and a catch.
  ...[
   {throws:[[.8,1.7,60],[1.85,3.4,120],[3.6,4.4,60],[4.6,6.6,130],[6.8,8.1,90],[8.3,9.6,90],[9.8,12.6,230],[12.8,14.6,130]],last:14.8,lands:17.5,at:0,out:[-62,24.8]},
   {from:[40,2.5],throws:[[3.1,3.9,60],[4.1,4.9,60],[5.1,7.1,130],[7.3,8.6,90],[8.8,10.1,90],[10.3,13.1,230],[13.3,15.1,130]],last:15.3,lands:18.1,at:1,out:[66,25]},
   {from:[56,5.7],throws:[[6.3,7.6,90],[7.8,9.1,90],[9.3,10.6,90],[10.8,13.6,230],[13.8,15.6,130]],last:15.8,lands:18.7,at:2,out:[42,24.9]}].flatMap(({from,throws,last,lands,at,out},_,all,turned=(throws.length+1)*6.28)=>[
    ...(from ? [rest('coconut',[[0,from[0],-6,.8,0],[from[1],from[0],-6,.8,0],[from[1]+.3,'hand',0,.8,0]],{...beached,close:true,until:from[1]+.3}),held('coconut',from[1]+.3,throws[0][0],.8)] : []),
    rest('coconut',[
     ...throws.flatMap(([up,down,high],i)=>[[up,'hand',0,.8,i*6.28],[down,'hand',0,.8,(i+1)*6.28,high]]),
     [last,'hand',0,.8,throws.length*6.28],[lands,0,-89-at*10.6,.8,turned,150],...swaying(lands+.1,19.95,0,-89-at*10.6,.8,1+at*.7,turned),...swaying(20.1,23.75,5,-89.5-at*10.6,.8,1+at*.7,turned),
     [out[1],out[0],-6,.8,turned+3,26],[out[1]+.4,out[0]*1.15,-6,.8,turned+4]],{...sand,close:true})]),
  go('crab',[[7.4,240,30,.7,0],[9,60,-3,.8,0],[9.6,60,-3,.8,0],[9.8,60,-10,.8,.2],[10.1,60,-3,.8,0],[11.2,44,-3,.8,0],[11.5,'hand',0,.8,0],[12.2,'hand',0,.8,0],[14.1,'hand',0,.8,6.28,130],[14.3,'hand',0,.8,6.28],[16.1,'hand',0,.8,12.56,175],[16.9,'hand',0,.8,12.56],
   [19.3,0,-118.5,.8,12.56,120],...swaying(19.4,19.95,0,-118.5,.8,3,12.56),...swaying(20.1,23.75,5,-119,.8,3,12.56),[24.35,2,-63,.8,12.56,10]],{...sand,flip:1,close:true}),
  // It has never had a better seat.
  rest('crab',[[24.35,2,-63,.8,0],[24.8,-2,-57,.8,0],[25.8,-2,-57,.8,0],[26,-2,-63,.8,.15],[26.2,-2,-57,.8,0],[27.8,-2,-57,.8,0],[28.5,108,-3,.8,0,40],[32,250,30,.7,0]],{...sand,flip:1,close:true}),
  go('bird',[[21.2,360,-200,.7,0],[23,5,-134,.7,0,16],[23.75,5,-134,.7,0],[25.4,-340,-220,.6,0]],{rests:.4}),
  oops(16.3),oops(23.4),pop('dust',24.4,10,-3,1.6),pop('dust',24.85,-62,-3,.8),pop('dust',25.05,66,-3,.8)],
 {body:[[0,0,0],[23.8,0,0],[24.3,0,0]],palm:{prop:'coconut',scale:.8,angle:0},safetyLimit:120});

// There is a letter in it, and it is not addressed to him. The sender comes to the door himself.
beat('Return to sender','return_sender',
 [[0,'scan'],[1.5,'crouch'],[2.2,'bend-deep'],[2.9,'offer'],[4,'pull-reach'],[4.5,'pull-heave'],[5.1,'pull-reach'],[5.6,'pull-heave'],[6.4,'bend-deep'],[7,'lower-seat'],[7.4,'rest'],[8.3,'cupped'],[14.5,'gaze'],[15.2,'ready'],[15.9,'high'],[16.6,'arms-rise'],[17.1,'high'],[17.8,'arms-rise'],[18.3,'high'],[19.1,'wide'],
  [19.8,'lower-seat'],[20.2,'head-down'],[21.4,'bend'],[21.8,'bend-deep'],[22.35,'bend'],[22.7,'bend-deep'],[23.25,'bend'],[23.6,'bend-deep'],[24.15,'bend'],[24.5,'bend-deep'],[26,'ready'],[26.5,'windup'],[27.2,'release'],[27.9,'high'],[29.4,'scan'],[31,'wave'],[32.6,'ready']],
 [[.6,'bottle'],[2.6,'bottle'],[3.1,'huh'],[4.5,'strain'],[5.6,'strain'],[6.8,'bottle'],[7,'cork-pop'],[7.2,'gasp'],[8.4,'paper'],[9.4,'hum'],[11.2,'bottle'],[12,'jelly-low'],[13,'jelly-low'],[14.4,'whoosh'],[14.6,'gasp'],[15.9,'hey'],[17.1,'hey'],[18.3,'grumble'],[19.7,'bonk'],[20,'ouch'],[21.9,'wood-thump'],[22.8,'wood-thump'],[23.7,'wood-thump'],[24.6,'bottle-cap'],
  [25.5,'bottle'],[27.2,'whoosh'],[28,'splash-big'],[28.2,'laugh'],[29.6,'jelly-low'],[31,'huh'],[31.2,'paper']],
 [go('bottle',[[0,167,30,.6,.73],[.6,139,25,.65,.73],[1.9,44,-6,.85,.86],[2.2,44,-6,.85,.86],[2.6,'hand',0,.85,0]],{pre:true,g:'water',close:true}),held('bottle',2.6,6.5,.85),
  go('bottle',[[6.5,'hand',0,.85,0],[6.85,52,-9,.85,0],[11,52,-9,.85,0],[11.1,52,-9,.85,.12],[11.3,52,-9,.85,-.12],[11.5,52,-9,.85,0],[21.9,52,-9,.85,0],[22,52,-9,.85,.1],[22.3,52,-9,.85,0],[22.8,52,-9,.85,0],[22.9,52,-9,.85,-.1],[23.2,52,-9,.85,0],[25.3,52,-9,.85,0],[25.65,'hand',0,.85,0]],{...sand,close:true}),held('bottle',25.65,27.2,.85),
  go('bottle',[[27.2,'hand',0,.85,0],[28,220,22,.6,9,60],[28.4,220,40,.6,9.4]],{fade:[28.1,28.4]}),pop('splash',28,220,24,1.5),
  go('paper',[[7,52,-24,.3,0],[7.4,40,-130,.85,3],[7.9,8,-96,.85,4.6],[8.35,'hand',0,.85,6.28]]),held('paper',8.35,14.4,.85),
  // First only the tip, to see who is there.
  go('bottle-arm',letterArm,{grow:.2,close:true}),
  go('paper',[[14.4,'hand',0,.85,0],...letterArm.filter(([t])=>t>=15 && t<24).map(([t,x,y,size,turn])=>[t,x+(-21*Math.cos(turn)+55*Math.sin(turn))*size,y+(-21*Math.sin(turn)-55*Math.cos(turn))*size,.85,.3+turn])],{fade:[23.8,23.98]}),
  // At home it keeps the letter dry.
  go('tentacle',[[29.2,214,30,.8,0],[30.4,214,28,.9,0],[30.8,214,28,.9,.12],[31.2,214,28,.9,-.12],[31.6,214,28,.9,.12],[32,214,28,.9,-.12],[32.4,214,28,.9,0],[33.6,214,34,.8,0]],{g:'water',fade:[33,33.6]}),
  go('paper',[[30,192,-34,.7,0],[30.4,192,-36,.7,0],[30.8,200,-38,.7,.3],[31.2,184,-34,.7,-.3],[31.6,200,-38,.7,.3],[32,184,-34,.7,-.3],[32.4,192,-36,.7,0],[33,192,-34,.7,0]],{grow:.3,fade:[32.6,33]}),
  ...shower('drop',7.05,52,-28,.8,24,30,.7),...shower('drop',14.1,52,-30,.9,30,36,.7),oops(14.6),oops(19.8),...dizzy(20.2,21.6),pop('dust',19.85,-14,-3,1.4),pop('dust',7.1,-8,-3,1.2),pop('spark',19.7,0,-86,.9,.35)],
 {body:[[0,0,0],[4.5,0,0],[4.8,-6,0],[5.1,0,0],[5.6,0,0],[5.9,-8,0],[6.3,0,0],[7,0,0],[7.3,-6,0],[7.8,0,0],[15.8,0,0],[16,2,-14],[16.25,4,0],[17,4,0],[17.2,6,-18],[17.5,6,0],[18.2,6,0],[18.4,8,-22],[18.7,6,0],[19.65,6,0],[19.95,0,0]],safetyLimit:120});

// His castle, his flag, his people. It holds for about as long as such things hold, and then it is somebody else's turn.
beat('A brief reign','sand_reign',
 [[0,'ready'],[.8,'high'],[1.8,'reach'],[2.8,'scan'],[4.2,'bend'],[5,'wide'],[6.2,'ready'],[6.8,'bend-deep'],[7.2,'high'],[7.9,'reach'],[8.6,'high'],[9.6,'wide'],[10.4,'high'],[11.2,'tree'],[13,'wide'],[13.6,'lower-seat'],[14.2,'rest'],[16.4,'gaze'],[18.8,'ready'],[20,'scan'],[21.6,'bend'],[22.4,'ready'],[24,'wide'],[25.4,'high'],[26.4,'ready'],[27.6,'bend-deep'],[28.6,'high'],[29.6,'ready']],
 [[.9,'laugh'],[2.3,'pole-plant'],[2.9,'hum'],[4.6,'crab-walk'],[5.2,'hey'],[6,'gull-land'],[7.4,'whoosh'],[7.7,'bonk-far'],[8.2,'pole-plant'],[8.6,'hey'],[9.2,'applause'],[10.4,'laugh'],[11.4,'hum'],[12.6,'sand-crumble'],[13,'gasp'],[13.3,'crash'],[13.7,'bonk'],[14.4,'ouch'],[15.4,'crab-pinch'],[16.4,'huh'],[17,'crab-walk'],[18.2,'pole-plant'],[18.6,'crab-castanet'],[20,'sigh'],[21.8,'crab-castanet'],
  [23.6,'splash-big'],[24.2,'gasp'],[25.2,'sand-crumble'],[25.5,'laugh'],[28,'cloth-catch'],[28.7,'laugh']],
 [
  rest('castle',[[0,70,-4,1.4,0],[7.7,70,-4,1.4,0],[7.8,70,-4,1.4,.02],[7.95,70,-4,1.4,0],[12.5,70,-4,1.4,0],[12.7,70,-4,1.38,.05],[12.95,70,-4,1.36,-.05],[13.2,70,-4,1.3,.06],[13.55,70,-9,.8,.12],[13.8,70,-10,.6,.12]],{...beached,close:true,back:true}),
  // The other power in the region.
  rest('castle',[[0,190,-3,.6,0],[23.6,190,-3,.6,0],[24,192,-3,.5,.1],[24.6,196,-2,.3,.2]],{...beached,close:true}),
  held('flag',0,2.1,.86,.1),go('flag',[[2.1,'hand',0,.86,.1],[2.35,69,-45,.86,.05],[7.95,69,-45,.86,.05],[8.2,'hand',0,.86,.1]],{on:'castle',close:true}),held('flag',8.2,13.2,.86,.1),
  go('flag',[[13.2,'hand',0,.86,.1],[13.9,130,-5,.86,1.5,50],[15.3,130,-5,.86,1.5],[15.6,136,-17,.86,.1],[17.4,180,-22,.86,.1],[17.7,180,-22.5,.86,.1],[23.7,180,-22.5,.86,.1],[24.3,170,-8,.86,1.2],[25.4,144,-5,.86,1.55],[27.5,138,-5,.86,1.55],[28,'hand',0,.86,.1]],{...sand,on:'castle',close:true}),held('flag',28,99,.86,.1),
  rest('crab',[[0,190,-20.5,.6,0],[4.4,190,-20.5,.6,0],[5,150,-3,.6,0,10],[8.6,150,-3,.6,0],...hops(8.8,12.4,150,-3,.6),[12.6,150,-3,.6,0],[14.2,150,-3,.6,0],[15.2,136,-3,.6,0],[15.6,136,-3,.6,0],[17,176,-3,.6,0],[17.4,196,-20.5,.6,0,8],[18.4,196,-20.5,.6,0],[18.6,196,-26,.6,.2],[18.8,196,-20.5,.6,0],[21.8,196,-20.5,.6,0],[22,196,-23,.6,.3],[22.3,196,-20.5,.6,0],[23.6,196,-20.5,.6,0],[24.2,214,-6,.6,3.14,16],[25,220,-5,.6,3.14],[25.5,220,-3,.6,6.28,8],[28,330,32,.6,6.28]],{...beached,close:true}),
  rest('bird',[[4.2,380,-170,.7,0],[5.9,116,-13,.75,0,10],...hops(9,12.2,116,-13,.75),[12.6,116,-13,.75,0],[13.1,116,-30,.75,0],[15,-320,-200,.6,0]],{rests:.45}),
  go('splash',[[23.2,300,24,.8,0],[23.7,214,2,2.2,0],[24.2,176,0,2.4,0],[24.8,200,8,1.6,0]],{fade:[24.2,24.8]}),
  oops(13),pop('dust',13.4,50,-4,2),pop('dust',13.5,88,-4,2),...shower('dust',13.45,70,-16,.7,60,40,.8),theirs(23.8,190,-44)],
 {moves:[[18.9,96,1]],body:[[0,0,0],[6.9,0,0],[7.7,66,-37,34],[12.6,66,-37],[12.8,68,-36.5],[13,64,-36.5],[13.2,67,-36],[13.6,62,0],[18.9,62,0],[19,0,0]],palm:{prop:'flag',scale:.86,angle:.1},safetyLimit:120});

// It does what he does. Then it has brought its family, and there is nothing for it but to give them a finale.
beat('Hold that pose','crab_mimic',
 [[0,'ready'],[.6,'bend-deep'],[1.5,'offer'],[3,'scan'],[3.8,'wide'],[5.2,'high'],[6.6,'tree'],[8.6,'ready'],[9.4,'wide'],[9.9,'high'],[10.4,'wide'],[10.9,'high'],[12,'ready'],[12.6,'high'],...twirl(13.2,14.4,.3,'high'),[14.4,'high'],[14.9,'wake-seat'],[18,'gaze'],[19.4,'ready'],[19.9,'bend-deep'],[20.7,'ready'],[21,'scan'],[22.2,'wide'],
  ...Array.from({length:12},(_,i)=>[22.8+i*.45,i%2?'wide':'high',Math.floor(i/4)%2?-1:1]),[28.2,'tree'],[30.6,'bend'],[31.8,'wave'],[33.2,'ready']],
 [[1,'shell'],[2.2,'crab-walk'],[3,'huh'],[3.8,'shell-rattle'],[4.3,'crab-castanet'],[5.2,'shell-rattle'],[5.7,'crab-castanet'],[6.6,'shell-rattle'],[7.1,'crab-castanet'],[8.7,'huh'],[9.4,'shell-rattle'],[9.65,'crab-castanet'],[9.9,'shell-rattle'],[10.15,'crab-castanet'],[10.4,'shell-rattle'],[10.65,'crab-castanet'],[10.9,'shell-rattle'],[11.15,'crab-castanet'],
  [12.6,'whoosh'],[13.2,'whoosh'],[14.9,'bonk'],[20.35,'shell'],[15.2,'ouch'],[15.9,'bonk-far'],[17,'laugh'],[19.6,'crab-walk'],[20.4,'crab-walk'],[21,'gasp'],[22.2,'laugh'],...Array.from({length:6},(_,i)=>[22.8+i*.9,'crab-castanet']),...Array.from({length:6},(_,i)=>[23.25+i*.9,'shell-rattle']),[28.3,'hum'],[29,'applause'],[30.8,'crab-castanet'],[31.9,'laugh']].sort((a,b)=>a[0]-b[0]),
 [go('shell',[[0,44,-6,.66,0],[.6,44,-6,.66,0],[1,'hand',0,.66,0]],{...beached,close:true}),held('shell',1,6.25,.66),go('shell',[[6.25,'hand',0,.66,0],[6.58,2,-87.5,.66,0],[8.4,2,-87.5,.66,0],[8.65,'hand',0,.66,0]],{close:true}),held('shell',8.65,12.95,.66),go('shell',[[12.95,'hand',0,.66,0],[14.5,'hand',0,.66,6.28,120]]),
  // It falls out of his hand when he does, and he picks it up again.
  go('shell',[[14.5,'hand',0,.66,0],[14.95,44,-6,.66,0],[19.95,44,-6,.66,0],[20.35,'hand',0,.66,0]],{...sand,close:true}),held('shell',20.35,27.85,.66),
  go('shell',[[27.85,'hand',0,.66,0],[28.18,2,-87.5,.66,0],[30.5,2,-87.5,.66,0],[30.84,'hand',0,.66,0],[31.74,'hand',0,.66,0]],{close:true}),held('shell',31.74,99,.66),
  rest('crab',[[1.3,220,30,.7,0],[3,86,-3,.85,0],[4.2,86,-3,.85,0],[4.35,86,-10,.85,0],[4.55,86,-3,.85,-.2],[5.6,86,-3,.85,-.2],[5.75,86,-14,.85,.2],[6,86,-3,.85,.2],[7,86,-3,.85,.2],[7.2,86,-10,.85,-.5],[7.5,86,-6,.85,-.62],[8.6,86,-6,.85,-.62],[8.9,86,-3,.85,0],
   ...[9.55,10.05,10.55,11.05].flatMap((t,i)=>[[t,86,-3,.85,0],[t+.15,86,-13,.85,i%2?.25:-.25],[t+.38,86,-3,.85,0]]),[13,86,-3,.85,0],[13.6,86,-34,.85,3.14],[14.2,86,-3,.85,6.28],[15.3,86,-3,.85,6.28],[15.9,96,-9,.85,9.42,14],...Array.from({length:7},(_,i)=>[16.2+i*.25,96,-9,.85,9.42+(i%2?.14:-.14)]),[18.2,96,-9,.85,9.42],[18.7,86,-3,.85,12.56,14],
   ...troupe(86,12.56)],{...sand,flip:1,close:true}),
  // The rest of the family.
  ...[[122,19.1],[158,19.4],[194,19.7]].map(([x,t],i)=>rest('crab',[[t,x+170,30,.7,0],[t+1.6,x,-3,.85,0],...troupe(x,0)],{...sand,flip:1,close:true,id:'family'+i})),
  ...Array.from({length:12},(_,i)=>song(22.8+i*.45,20+i*53%190,-40-i*17%30,30+i*67%200,-120-i%3*18,i%2?.3:-.3)),
  oops(3.1),oops(15),pop('dust',14.95,-20,-3,1.7),pop('dust',15.95,96,-3,.8),...dizzy(15.3,16.8),oops(21),love(29.2,86,-26),love(29.5,158,-26)],
 {lies:[[14.9,17.9,'chest']],body:[[0,0,0],[12.6,0,0],[12.8,0,-4],[13.1,0,-24],[13.5,0,-20],[13.8,0,0],[14.4,0,0],[14.6,-6,-16],[14.9,-26,0],[19.3,-26,0],[19.9,0,0],[22.7,0,0],...Array.from({length:6},(_,i)=>[[22.95+i*.9,0,-7],[23.25+i*.9,0,0]]).flat()],safetyLimit:120});

// It leaves a pawn standing where he cannot miss it. He takes it and dances with his back to the board, and that was the plan.
beat('Crab gambit','gambit',
 [[0,'lower-seat'],[1.3,'rest'],[3.6,'ponder'],[4.9,'crouch'],[5.2,'lower-seat'],[6,'rest'],[8.6,'ponder'],[9.6,'gaze'],[10.3,'crouch'],[10.6,'lower-seat'],[11.4,'high'],
  [12.2,'wide',-1],[12.7,'high',-1],[13.2,'wide',-1],[13.7,'high',-1],[14.2,'wide',-1],[14.7,'high',-1],[15.4,'ready',-1],[15.9,'wide'],[16.7,'ready'],[18.2,'bend-deep'],[18.9,'grip-close'],[19.5,'bend-deep'],
  [20.1,'grip-close'],[20.7,'bend-deep'],[21.35,'lower-seat'],[21.7,'rest'],[23.2,'lower-seat'],[24.4,'wave'],[25.7,'bend-deep'],[26.6,'ready'],[27.4,'ready']],
 [[.8,'chess-wood'],[2.2,'crab-walk'],[3.6,'hum'],[5.5,'chess-wood'],[7.1,'chess-shell'],[8.6,'mutter'],[9.6,'gasp'],[10.9,'chess-wood'],[11.5,'laugh'],[12.7,'hey'],[13.4,'crab-castanet'],[13.8,'laugh'],[14.4,'wood-drag'],
  [15.9,'gasp'],[16.8,'run'],[18.3,'chess-wood'],[18.9,'strain'],[20.1,'strain'],[21,'crab-pinch'],[21.4,'bonk'],[21.9,'ouch'],[23.2,'crab-castanet'],[24.6,'grumble'],[26.2,'chess-wood']],
 [held('chess',0,.5,.9),
  rest('chess',[[.5,'hand',0,.9,0],[.9,49,-6,.95,0],[13.2,49,-6,.95,0],[13.6,58,-6,.95,.06],[14.2,72,-6,.95,-.04],[15.2,96,-6,.95,.05],[16.4,122,-6,.95,-.04],[18.4,128,-6,.95,0],[18.9,128,-6,.95,0],[19.3,116,-6,.95,-.12],[19.5,118,-6,.95,-.08],[20,134,-6,.95,.1],
   [20.2,134,-6,.95,.1],[20.6,114,-6,.95,-.14],[21,'hand',0,.95,0],[21.55,118,-112,.95,-3.4],[22.1,122,-6,.95,-6.28,6],[25.9,122,-6,.95,-6.28],[26.3,'hand',0,.95,-6.28]],{...sand,close:true,until:26.3}),held('chess',26.3,99,.9,-.18),
  rest('crab',[[1.1,220,30,.7,0],[3.2,92,-3,.85,0],[6.4,92,-3,.85,0],[6.9,80,-3,.85,0],[7.4,92,-3,.85,0],[11,92,-3,.85,0],[11.3,92,-9,.85,.2],[11.7,92,-3,.85,0],[12.6,86,-3,.85,0],[13.2,82,-3,.85,0],[14.2,104,-3,.85,0],
   [15.2,128,-3,.85,0],[16.4,154,-3,.85,0],[18.9,160,-3,.85,0],[19.3,148,-3,.85,0],[20,166,-3,.85,0],[20.6,146,-3,.85,0],[21,150,-3,.85,0],[21.6,176,-3,.85,0],[23,176,-3,.85,0],[23.2,176,-9,.85,.2],[23.5,176,-3,.85,0],[23.7,176,-9,.85,-.2],[24,176,-3,.85,0],[27,300,32,.7,0]],{...sand,flip:1,close:true}),
  // His own man, which goes forward one and is gone in the end.
  {on:['chess','crab'],...go('pawn-pale',[[1.2,40,-9,1.1,0],[5.35,40,-9,1.1,0],[5.7,47,-7,1.1,0,5],[13.2,47,-7,1.1,0],[13.6,56,-7,1.1,0],[14.2,70,-7,1.1,0],[15.2,94,-7,1.1,0],[16.4,120,-7,1.1,0],[18.9,126,-7,1.1,0],[19.3,114,-7,1.1,0],[20,132,-7,1.1,0],[20.6,112,-7,1.1,0],[21,114,-9,1.1,0],
   [21.6,173,-12,1.1,0,40],[23,173,-12,1.1,0],[23.2,173,-19,1.1,.2],[23.5,173,-12,1.1,0],[23.7,173,-19,1.1,-.2],[24,173,-12,1.1,0],[27,297,23,.9,0]],{grow:.2})},
  {on:['chess','crab'],...go('pawn-dark',[[1.2,60,-9,1.1,0],[6.85,60,-9,1.1,0],[7.2,53,-6,1.1,0,4],[10.75,53,-6,1.1,0],[11.1,'hand',0,1.1,0]],{grow:.2})},
  held('pawn-dark',11.1,15,1.1),rest('pawn-dark',[[15,'hand',0,-1.1,0],[15.7,-104,-2,-1.1,4.7,40]],sand),
  oops(9.6),oops(15.9),pop('dust',14.3,78,-3,.8),pop('dust',15.4,104,-3,.8),pop('dust',19.2,122,-3,.9),pop('dust',20.4,122,-3,1),pop('dust',21.45,62,-3,1.4)],
 {moves:[[11.9,-46,1.1],[16.8,92,1.9],[24.9,80,1]],body:[[0,0,0],[12.4,0,0],[12.7,0,-6],[13.2,0,0],[13.7,0,-7],[14.2,0,0],[14.7,0,-8],[15.2,0,0],[18.8,0,0],[19.3,-10,0],[19.5,-8,0],[20,6,0],[20.2,6,0],[20.6,-12,0],[21,-10,0],[21.45,-34,0,16],[23.6,-34,0],[24.91,-34,0],[25,0,0]],
  palm:{prop:'chess',scale:.88,angle:-.18},pack:27.6,safetyLimit:120});

// It has caught on something. It has, and now that something has caught him.
beat('Tangled line','tangled_line',
 [[0,'windup'],[.9,'release'],[2,'ready'],[3.2,'pull-reach'],[3.9,'pull-heave'],[4.8,'pull-reach'],[5.5,'pull-heave'],[6.4,'pull-reach'],[7.1,'pull-heave'],[8.2,'scratch-head'],[9.4,'pull-reach'],[10.4,'pull-heave'],[11.35,'wide'],[12.2,'high'],[12.8,'wide',-1],
  [14.4,'high',-1],[15.2,'wide'],[17.6,'high'],[18.5,'lower-seat'],[18.9,'rest'],[20.4,'stretch-seat'],[21.2,'cupped'],[22,'lower-seat'],[22.4,'crouch'],[22.8,'ready'],[24.8,'offer'],[26.2,'ready'],[27.2,'high'],[27.9,'wide'],[28.5,'high'],[29.8,'wide'],[31.2,'high'],[31.6,'wide'],[32.4,'ready'],[34,'bend-deep'],[35.4,'ready']],
 [[.9,'cast-line'],[1.6,'pin-click'],[3,'crab-walk'],[3.9,'strain'],[4.1,'rope-creak'],[5.5,'strain'],[5.7,'line-twang'],[7.1,'strain'],[7.3,'rope-creak'],[8.4,'huh'],[10.4,'strain'],[10.6,'line-twang'],[10.8,'whoosh'],[11.4,'cloth-catch'],[11.7,'gasp'],[12,'crab-pinch'],[13.4,'mutter'],[15,'crab-walk'],[16.4,'ghost'],[16.9,'crab-pinch'],
  [17.2,'crab-walk'],[18.5,'bonk'],[18.8,'ouch'],[20.5,'cloth-snap'],[21.4,'grumble'],[23.4,'gull-land'],[25,'hum'],[26.3,'cloth-snap'],[27.3,'ghost'],[28.6,'ghost'],[28.8,'gull-alarm'],[30,'laugh'],[31.3,'cloth-snap'],[32.6,'laugh'],[34.7,'reel-line']],
 [{...held('rod',0,11.35,1.06,.55),id:'rod'},
  {...rest('rod',[[11.35,'hand',0,1.06,.55],[11.8,52,-22,1.06,.62],[34.65,52,-22,1.06,.62],[34.9,'hand',0,1.06,.3]],{...sand,close:true}),until:34.9,back:[11.8,34.65]},held('rod',34.9,99,1.06,.48),
  {...go('cloth',[[0,132,-5,.62,.3],[3.9,132,-5,.62,.3],[4.3,126,-8,.66,.5],[4.8,132,-5,.62,.3],[5.5,132,-5,.62,.3],[5.9,123,-10,.7,.6],[6.4,132,-5,.62,.3],[7.1,132,-5,.62,.3],[7.5,120,-12,.74,.7],[8.1,132,-5,.62,.3],[10.4,132,-5,.62,.3],[10.65,122,-14,.72,.7],[11.1,60,-150,.9,4],[11.7,'head',0,1,6.28]],{...beached}),id:'snag'},
  go('bobber',[[.9,50,-90,.7,0],[1.6,112,-5,.7,0,26],[2.2,112,-5,.7,0]],{id:'hook',fade:[1.9,2.2]}),
  tied('rod:top','hook',.9,1.7,2),tied('rod:top','snag',1.7,3.2,6),tied('rod:top','snag',3.2,8.1,1),tied('rod:top','snag',8.1,9.4,9),tied('rod:top','snag',9.4,11.3,1),
  {...worn('cloth',11.7,20.4,1),as:'cloth-over'},held('cloth',20.4,26.4,.85,.1),{...worn('cloth',26.4,31.3,1),as:'cloth-over'},held('cloth',31.3,32,.85,.1),
  rest('cloth',[[32,'hand',0,.85,.1],[32.5,78,-5,.8,.3]],{...sand,close:true}),
  // It had the other end. Now it comes to see what became of him, and one look is enough.
  go('crab',[[2.4,250,30,.7,0],[3.8,154,-3,.8,0],[4.3,148,-3,.8,0],[4.8,154,-3,.8,0],[5.5,154,-3,.8,0],[5.9,145,-3,.8,0],[6.4,154,-3,.8,0],[7.1,154,-3,.8,0],[7.5,142,-3,.8,0],[8.1,154,-3,.8,0],[10.4,154,-3,.8,0],[10.65,144,-10,.8,-.3],[11.1,84,-140,.8,-2],[11.45,130,-150,.8,-4],[12,186,-3,.8,-6.28],
   [14.4,186,-3,.8,-6.28],[15.6,96,-3,.8,-6.28],[16.4,96,-3,.8,-6.28],[16.6,96,-20,.8,-5.98],[16.9,96,-3,.8,-6.28],[17.9,250,30,.7,-6.28]],{...sand,flip:1}),pop('dust',12,186,-3,1),theirs(16.45,96,-28),
  go('bird',[[21.8,360,-170,.7,0],[23.4,92,-13,.75,0,10],[28.6,92,-13,.75,0],[28.8,92,-30,.75,-.4],[30.2,430,-230,.6,-.2]]),theirs(28.6,92,-38),
  pop('dust',18.55,10,-3,1.4),oops(11.8),...dizzy(18.8,20.3)],
 {moves:[[12.8,-14,.5],[15.1,30,.7],[23.1,0,.8],[32.5,22,.8]],body:[[0,0,0],[3.9,0,0],[4.3,-7,0],[4.8,0,0],[5.5,0,0],[5.9,-9,0],[6.4,0,0],[7.1,0,0],[7.5,-11,0],[8.1,0,0],[10.4,0,0],[10.8,-14,0],[11.5,-8,0],[12.4,0,0],[17.6,0,0],[18.1,6,-9],[18.5,10,0],[23.11,10,0],[23.2,0,0],[27.2,0,-6],[27.8,0,0],[28.5,8,-10],[29,8,0],[31,0,0]],
  palm:{prop:'rod',scale:1.06,angle:.48},pack:36,safetyLimit:120});

// Three bottles and a coconut. It stops one finger short, and what knocks them down is his temper.
beat('Coconut roll','coconut_roll',
 [[0,'scan'],[1.6,'bend-deep'],[2.8,'offer'],[4.6,'ready'],[5.4,'windup'],[6.4,'throw-through'],[6.8,'bend-deep'],[7.5,'ready'],[8.3,'wide'],[9,'arms-rise'],[9.6,'wide'],[10.6,'shrug-rise'],[12,'ready'],[13,'arms-rise'],[13.6,'bend'],[14.4,'arms-rise'],[15,'bend'],[16.4,'scratch-head'],[17.4,'ready'],
  [17.8,'high'],[18.4,'high'],[19,'high'],[19.7,'ready'],[21.4,'high'],[22,'wide'],[22.5,'high'],[23,'wide'],[23.5,'high'],[24.6,'ready',-1],[25.4,'wide',-1],[27.2,'wake-seat',-1],[32,'gaze'],[33.4,'stretch-seat'],[34.8,'ready']],
 [[.4,'coconut-roll'],[2,'coconut-lift'],[4.6,'hum'],[6.4,'whoosh'],[6.7,'coconut-roll'],[7.6,'coconut-roll'],[10.6,'huh'],[13.6,'blow'],[15,'blow'],[16.5,'grumble'],[18.1,'bonk'],[18.7,'bonk'],[19.3,'crash'],[20.3,'bottle'],[20.6,'bottle'],[20.9,'bottle'],[21.4,'laugh'],[22.5,'hey'],[23.8,'palm-rustle'],[24.3,'coconut'],
  [24.7,'coconut-roll'],[25.4,'gasp'],[26.1,'coconut-roll'],[26.6,'wood-thump'],[26.9,'ouch'],[28.3,'coconut'],[31.8,'sigh'],[33.5,'laugh']],
 [go('coconut',[[0,-88,-6,.85,0],[1.6,24,-6,.85,7.5],[1.9,24,-6,.85,7.5],[2.2,'hand',0,.85,6.28]],{...sand,pre:true,close:true}),
  held('coconut',2.2,6.55,.85),
  rest('coconut',[[6.55,'hand',0,.85,0],[6.95,56,-6,.85,1],[7.6,130,-6,.85,7],[8.6,176,-6,.85,11],[9.8,192,-6,.85,12.5],[18.1,192,-6,.85,12.5],[18.3,193,-7,.85,12.6],[18.7,193,-6,.85,12.6],[18.9,195,-8,.85,12.8],[19.3,195,-6,.85,12.8],[19.7,196,-9,.85,12.9],[20.3,203,-6,.85,13.6]],{...sand,close:true}),
  ...[[212,20.3],[242,20.6],[272,20.9]].map(([x,t])=>rest('bottle',[[0,x,-9,.85,0],[18.1,x,-9,.85,0],[18.2,x,-9,.85,.1],[18.35,x,-9,.85,-.1],[18.5,x,-9,.85,0],[18.7,x,-9,.85,0],[18.8,x,-9,.85,-.14],[19,x,-9,.85,.14],[19.2,x,-9,.85,0],[19.35,x,-10,.85,.2],[19.6,x,-9,.85,-.2],[19.9,x,-9,.85,0],[t,x,-9,.85,0],[t+.35,x+4,-6,.85,1.5]],{...beached,close:true})),
  blown(13.6,20,-60,70,-24,.9),blown(13.9,24,-58,84,-20,.9),blown(15,20,-60,80,-22,1.1),blown(15.3,24,-58,100,-18,1.2),
  ...[[24.1,-128,0],[24.4,-150,.35],[24.7,-110,.8]].map(([t,x,late],i)=>rest('coconut',[[t,x,-190,.85,0],[t+.7,x+10,-6,.85,2],[t+1,x+16,-14,.85,3],[t+1.2,x+24,-6,.85,3.6],[26.6+late*.6,0,-6,.85,10],[28+late,[150,120,96][i],-6,.85,20]],{...sand,close:true})),
  ...[18.1,18.7,19.3].map((t,i)=>pop('dust',t,0,-3,1.2+i*.5)),pop('dust',27.1,10,-3,2),oops(25.5),oops(20),...dizzy(28,30.9)],
 {lies:[[27.15,31,'belly']],body:[[0,0,0],[8.3,8,0],[9,-4,0],[9.6,10,0],[10.4,0,0],[17.7,0,0],[17.78,0,-2],[17.95,0,-12],[18,0,-10.6],[18.1,0,0],[18.25,0,0],[18.33,0,-2],[18.52,0,-16],[18.57,0,-14.6],[18.7,0,0],[18.75,0,0],[18.83,0,-2.4],[19.05,0,-24],[19.11,0,-22],[19.3,0,0],[21.4,0,0],[21.7,8,-10],[22,14,0],[22.3,6,-10],[22.6,0,0],[22.9,8,-12],[23.2,14,0],[23.6,6,-10],[24,0,0],[26.55,0,0],[26.8,4,-26],[27.15,8,0]],safetyLimit:120});

// It is not the wind in there. The bucket goes for a walk, and in the end they bow to each other.
beat('Bucket spill','bucket_spill',
 [[0,'ready'],[.7,'crouch'],[1.8,'rest'],[4,'ponder'],[5.6,'lower-seat'],[6.6,'bend-deep'],[7.8,'lower-seat'],[8.3,'high'],[8.8,'wide'],[9.3,'high'],[9.8,'wide',-1],[10.3,'high',-1],[10.8,'wide',-1],[11.3,'windup'],[12,'release'],[12.8,'ready'],[14.2,'bend-deep'],[15.2,'ready'],[17.4,'bend-deep'],[18.3,'ready'],
  [19,'high'],[19.6,'wide'],[21.6,'wide'],[22.6,'ready'],[24.2,'bend-deep'],[25,'wide'],[25.8,'bend-deep'],[26.6,'ready'],[28,'bend-deep'],[28.9,'lower-seat'],[29.3,'rest'],[31,'offer'],[32.2,'bend-deep'],[33.4,'ready']],
 [[1.1,'bucket-sand'],[2.6,'shell-rattle'],[4,'huh'],[4.7,'shell-rattle'],[5.8,'bucket-tip'],[6.2,'shell'],[6.8,'huh'],[8.1,'crab-pinch'],[8.3,'ouch'],[9.3,'ouch'],[10.3,'ouch'],[12,'whoosh'],[13.1,'crab-walk'],[14.6,'bucket'],[15.6,'crab-walk'],[17.8,'bucket-tip'],[19,'laugh'],[20.8,'shell-rattle'],[21.6,'gasp'],
  [22.6,'run'],[24.4,'bucket'],[25.1,'grumble'],[26,'whoosh'],[28.3,'bucket-tip'],[28.7,'bonk'],[29.2,'huh'],[29.6,'crab-castanet'],[33.4,'sigh']],
 [held('bucket',0,.9,.95),
  go('bucket',[[.9,'hand',0,.95,0],[1.2,44,-9,.95,0],[2.5,44,-9,.95,0],[2.6,44,-10,.95,.12],[2.75,44,-9,.95,-.12],[2.9,44,-9,.95,.1],[3.05,44,-9,.95,0],[4.6,44,-9,.95,0],[4.7,45,-13,.95,.16],[4.85,45,-9,.95,-.16],[5,46,-13,.95,.14],[5.15,46,-9,.95,0],[5.7,46,-9,.95,0],[6.1,50,-8,.95,1.57],
   [14.4,50,-8,.95,1.57],[14.75,'hand',0,.95,0]],{...sand,close:true}),
  held('bucket',14.75,17.6,.95),
  // The bucket is over it, and it goes on.
  {on:'crab',...go('bucket',[[17.6,'hand',0,.95,0],[17.9,58,-12,.95,Math.PI],[20.6,58,-12,.95,Math.PI],[20.75,58,-14,.95,3.3],[20.9,58,-12,.95,3],[21.2,64,-13,.95,3.2],...Array.from({length:14},(_,i)=>[21.5+i*.25,70+i*6.5,i%2?-15:-12,.95,i%2?3.24:3.04]),[25,164,-12,.95,Math.PI],[25.2,176,-15,.95,3.24],[25.5,186,-12,.95,3.04],[26,190,-12,.95,Math.PI],[28.1,190,-12,.95,Math.PI],[28.6,'hand',0,.95,0]],{...sand,close:true})},
  held('bucket',28.6,99,.95),
  rest('shell',[[5.95,60,-6,.6,1],[6.4,80,-14,.6,2.4,6]],{...sand,close:true}),
  go('crab',[[7.7,56,-6,.6,0],[8,'hand',0,.8,0]],{close:true}),held('crab',8,12,.8),
  go('crab',[[12,'hand',0,.8,0],[12.9,176,-3,.8,6.28,46],[13.2,176,-3,.8,6.28],[13.6,176,-10,.8,6.4],[13.9,176,-3,.8,6.28],[15.6,150,-3,.8,6.28],[17.2,58,-3,.8,6.28],[17.95,58,-3,.8,6.28]],{...sand,flip:1,close:true}),
  // There it sits, and makes a bow.
  go('crab',[[28.35,190,-3,.8,0],[29.4,190,-3,.8,0],[29.6,190,-10,.8,.2],[29.9,190,-3,.8,0],[30.5,190,-3,.8,0],[31,176,-3,.8,0],[31.2,176,-3,.8,0],[31.4,176,-9,.8,.2],[31.6,176,-3,.8,0],[33.3,330,32,.7,0]],{...sand,flip:1,close:true}),
  oops(5),oops(8.2),oops(21.7),pop('dust',13,176,-3,1),pop('dust',28.75,128,-3,1.4),pop('dust',24.5,146,-3,.9),pop('dust',26,170,-3,.9),theirs(28.9,190,-24)],
 {moves:[[15.3,14,.8],[22.6,112,1.3],[26.7,140,1]],body:[[0,0,0],[8.3,0,0],[8.6,8,-13],[8.9,14,0],[9.2,6,-14],[9.5,0,0],[9.8,6,-13],[10.1,12,0],[10.4,4,-14],[10.7,-4,0],[11,0,-10],[11.3,0,0],[18.8,0,0],[19.1,0,-9],[19.4,0,0],[28.85,0,0],[29.2,-18,0,12],[30.8,-18,0],[31.4,-8,0]],
  palm:{prop:'bucket',scale:.95,angle:0},pack:34.2,safetyLimit:120});

beat('There goes the neighborhood','neighborhood',
 [[0,'scan'],[1.3,'high'],[2,'wave'],[2.6,'high'],[3.2,'wave'],[5.9,'high'],[6.5,'wave'],[7.1,'high'],[7.8,'wide'],
  [8.8,'crouch'],[9.8,'scan'],[10.7,'crouch'],[11.6,'offer'],[13.2,'high'],[13.9,'release'],[14.9,'wide'],[15.8,'ready']],
 [[.8,'ship'],[2,'hey'],[3.2,'hey'],[6.5,'hey'],[7.5,'ship'],[8.9,'pole-plant'],[10.2,'bottle'],[11.5,'cork-pop'],
  [11.9,'paper'],[13.2,'grumble'],[13.9,'whoosh'],[14.9,'sigh']],
 [held('flag',0,8.8,.95,.1),
  rest('flag',[[8.8,'hand',0,.95,.1],[9.2,146,-5,.95,.04]],sand),
  go('ship',[[.2,-660,-140,.5,0],[10.5,380,-140,.5,0]],steady),
  go('bottle',[[8.4,262,46,.6,.8],[10.2,168,14,.8,.9],[10.9,152,9,.8,.9],[11.5,'hand',0,.8,0]],sea),
  rest('bottle',[[11.5,'hand',0,.8,0],[12,176,14,.8,1.5]],sand),
  held('paper',11.6,13.9,.95),
  go('paper',[[13.9,'hand',0,.8,0],[14.8,232,-66,.6,5,20],[16.2,330,24,.35,9]])],
 {moves:[[3.9,120,1.7]],palm:{prop:'flag',scale:.95,angle:.1}});

beat('Wrong island','wrong_island',
 [[0,'ready'],[.6,'scan'],[2.6,'wave'],[3.2,'high'],[3.8,'wave'],[4.6,'scan'],[6.1,'wide'],[6.9,'reach'],[7.7,'scan'],
  [8.8,'high'],[9.4,'wave'],[10,'high'],[10.7,'wide'],[11.8,'crouch'],[12.6,'sit'],[13.9,'ready']],
 [[1.4,'ship'],[2.6,'hey'],[4.9,'gull-land'],[6.05,'gasp'],[6.9,'gull-alarm'],[8.2,'ship'],[8.8,'hey'],[10.7,'grumble'],[12.6,'sigh']],
 [held('scope',0,15,.9),
  go('bird',[[3.9,250,-170,.6,0],[5.1,26,-76,.72,0,14],[6.05,26,-76,.72,0],[6.9,60,-110,.72,-.2],[8.2,260,-200,.6,0]],{rests:.45}),
  oops(6.1),
  go('ship',[[.4,420,-140,.42,0],[4.6,150,-140,.56,0],[7.7,140,-140,.56,0],[13.6,470,-140,.38,0]],{flip:1})],
 {palm:{prop:'scope',scale:.9,angle:0},pack:14.5});

// They take his coconut and give him a boot for it. He is not having that, and neither are they.
beat('First contact','first_contact',
 [[0,'offer'],[1.4,'scan'],[2.4,'wide'],[3.1,'offer'],[5,'high'],[5.8,'scan'],[6.6,'wide'],[7.1,'bend-deep'],[7.9,'offer'],[8.7,'windup'],[9.4,'release'],[10,'high'],[11,'scan'],[11.9,'wide'],[12.3,'lower-seat'],[13.1,'bend-deep'],[13.8,'windup'],[14.4,'release'],[14.9,'high'],[15.9,'scan'],
  [16.7,'wide'],...twirl(18,20.4,.3,'high'),[20.4,'wide'],[21.1,'wake-seat'],[24.2,'gaze'],[25,'ready'],[25.6,'offer'],[27.4,'high'],[28.4,'offer'],[30.1,'lower-seat'],[30.6,'rest'],[31.8,'ready']],
 [[.5,'ufo'],[1.5,'gasp'],[3.6,'ufo-beam'],[5.2,'laugh'],[6.4,'boot'],[6.7,'huh'],[8,'grumble'],[9.4,'whoosh'],[9.8,'bonk-far'],[10.2,'laugh'],[11,'ufo'],[11.9,'bonk'],[12.6,'bonk'],[12.8,'ouch'],[14.4,'whoosh'],[14.8,'bonk-far'],[15.2,'hey'],[16.6,'ufo-beam'],[17,'gasp'],[18.2,'jelly-chord'],[20.4,'falling'],[21.1,'wood-thump'],[21.3,'ouch'],
  [24.4,'ufo-beam'],[25.8,'fish-wriggle'],[27.4,'laugh'],[28,'ufo'],[30.05,'coconut'],[30.7,'huh']],
 [held('coconut',0,3.7,.9),
  go('ufo',[[.2,330,-215,.5,0],[1.8,64,-150,1.1,-.1],[4,64,-152,1.1,.05],[9.75,64,-150,1.1,0],[9.95,70,-160,1.1,.4],[10.4,60,-150,1.1,-.25],[10.9,64,-152,1.1,0],[14.75,64,-150,1.1,0],[14.95,70,-162,1.1,.45],[15.4,58,-150,1.1,-.3],[15.8,62,-156,1.1,0],[16.4,0,-214,1.1,0],[20.6,0,-214,1.1,0],[21.6,60,-160,1.1,.05],[26.8,60,-158,1.1,0],[30,-420,-260,.4,-.3]]),
  ray(3.3,5,64,-142,1),ray(5.4,6.7,64,-142,1),ray(16.4,20.5,0,-204,1.4),ray(24.1,26,60,-150,1),
  go('coconut',[[3.7,'hand',0,.9,0],[4.2,60,-66,.9,1],[4.9,64,-144,.4,5]]),
  go('boot',[[5.6,64,-140,.4,0],[6.4,56,-6,1,.4],[7.1,56,-6,1,.3],[7.5,'hand',0,1,0]],{...sand,close:true}),held('boot',7.5,9.4,1),
  rest('boot',[[9.4,'hand',0,1,0],[9.8,66,-142,.9,7],[10.6,124,-6,1,12.2,14],[10.9,130,-6,1,12.6]],{...sand,close:true}),
  // Two of them at once, for the dent.
  knocked('boot',11.3,11.9,[0,-90],[-86,1],[60,-142]),
  rest('boot',[[12,60,-142,.5,0],[12.6,6,-72,1,1.2],[13,32,-6,1,.3,16],[13.3,32,-6,1,.3],[13.6,'hand',0,1,0]],{...sand,close:true,until:13.6}),held('boot',13.6,14.4,1),
  rest('boot',[[14.4,'hand',0,1,0],[14.8,66,-142,.9,7],[15.7,158,-6,1,12.2,14],[16,164,-6,1,12.6]],{...sand,close:true}),
  ...[9.85,14.85].map(t=>go('spark',[[t,64,-142,.4,0],[t+.2,64,-142,1.1,.4],[t+.5,64,-142,.2,.8]],lit)),
  go('fish',[[24.6,60,-150,.4,0],[25.8,'hand',0,1.05,.35]]),held('fish',25.8,99,1.05,.35),
  // And there is the coconut again.
  knocked('coconut',29.1,30.05,[-5,-92],[72,.9],[-170,-260]),
  oops(1.5),oops(16.8),pop('dust',21.05,-4,-3,1.8),...dizzy(21.5,23.8)],
 {lies:[[21.1,24.2,'chest']],body:[[0,0,0],[16.8,0,0],[18,0,-74],[18.6,0,-68],[19.2,0,-76],[19.8,0,-68],[20.4,0,-74],[21.05,0,0],[24.2,0,0]],palm:{prop:'coconut',scale:.9,angle:0},takes:{prop:'fish',scale:1.05,angle:.35},pack:33,safetyLimit:120});

// They want his coconut. When it comes back it finds his head, and he heads it home. They have not played anybody this good.
beat('Coconut lift-off','coconut_liftoff',
 [[0,'offer'],[1.4,'scan'],[2.5,'offer'],[3.3,'high'],[6.6,'wide'],[7,'wake-seat'],[9.2,'gaze'],[9.9,'ready'],[10.4,'high'],[11.4,'scan'],[12.1,'wide'],[13,'high'],[14.2,'ready'],[14.9,'wide'],[16,'high'],[16.5,'ready'],[17,'wide'],[17.8,'offer'],[18.9,'bend'],[19.6,'ready'],...twirl(20.2,21.2,.2),[21.2,'windup'],[21.4,'release'],[22,'high'],[23,'scan'],[23.8,'arms-rise'],
  [25.6,'high'],[26.4,'wide'],[27,'high'],[28.2,'bend-deep'],[29,'offer'],[30.2,'high'],[31.4,'wave'],[33,'ready']],
 [[.8,'ufo'],[2.4,'ufo-beam'],[3.6,'strain'],[4.6,'strain'],[5.6,'gasp'],[6.9,'wood-thump'],[7.2,'ouch'],[10.4,'hey'],[11.9,'bonk'],[12.3,'ouch'],[13.1,'laugh'],[14.8,'bonk'],[16,'laugh'],[16.9,'bonk'],[18.3,'coconut-lift'],[19,'grumble'],[20.3,'whoosh'],[21.4,'whoosh'],[21.75,'crash'],[22.1,'laugh'],[23,'ufo'],
  [24,'coconut'],[24.3,'coconut'],[24.6,'coconut'],[24.9,'coconut'],[25.2,'coconut'],[25.6,'laugh'],[28.6,'coconut-lift'],[30.2,'laugh']],
 [held('coconut',0,6.4,.95),
  go('ufo',[[.4,-420,-230,.4,.2],[2.2,22,-206,1.1,0],[6.4,22,-206,1.1,.08],[8.4,44,-196,1.1,-.1],[11.2,44,-196,1.1,0],[12.7,44,-196,1.1,0],[12.85,44,-201,1.1,.12],[13.1,44,-196,1.1,0],[15.5,44,-196,1.1,0],[15.65,44,-201,1.1,-.12],[15.9,44,-196,1.1,0],[17.4,44,-196,1.1,0],[17.55,44,-201,1.1,.12],[17.8,44,-196,1.1,0],
    [21.7,44,-196,1.1,0],[21.9,56,-214,1.1,.6],[22.4,34,-198,1.1,-.5],[22.9,52,-206,1.1,.4],[23.4,40,-198,1.1,-.35],[25.4,60,-204,1.1,.3],[26.2,110,-190,1,-.3],[27.2,200,-214,.8,.35],[29.5,480,-260,.4,-.2]]),
  ray(2.3,6.6,22,-196,1.35),
  go('coconut',[[6.4,'hand',0,.95,0],[7.4,22,-198,.4,6]]),
  // Down on his head and up again, each time quicker.
  go('coconut',[[11.2,44,-190,.4,0],[11.9,0,-91,.95,3],[12.75,44,-188,.45,8]]),
  go('coconut',[[14.1,44,-190,.4,0],[14.8,-2,-91,.95,3],[15.55,44,-188,.45,8]]),
  go('coconut',[[16.3,44,-190,.4,0],[16.9,-2,-91,.95,3],[17.45,44,-188,.45,8]]),
  go('coconut',[[17.7,44,-190,.4,0],[18.3,'hand',0,.95,0]]),held('coconut',18.3,20.08,.95),
  whirl('coconut',.95,[[20.2,21.2,.2]]),held('coconut',21.1,21.4,.95),go('coconut',[[21.4,'hand',0,.95,0],[21.75,46,-190,.6,9]]),
  go('burst',[[21.75,46,-186,.3,0],[22.1,46,-186,1.2,.2],[22.5,46,-184,1.4,.3]],{...lit,fade:[22.1,22.5]}),
  ...[[23.4,24,58],[23.7,24.3,-48],[24,24.6,84],[24.3,24.9,-72],[24.6,25.2,108],[24.9,25.5,34]].map(([from,down,x],i)=>rest('coconut',[[from,46+i*2,-190,.4,0],[down,x,-6,.95,4+i],[down+.3,x*1.1,-6,.95,4.4+i,8]],{...sand,close:true,...(x===34 ? {until:28.6} : {})})),
  ...[24.2,25.2,26.2,27.2].map((t,i)=>go('puff',[[t,[46,64,112,200][i],-210,.5,0],[t+1.2,[30,46,86,170][i],-246,1.3,.3]],{...steady,fade:[t+.4,t+1.2]})),
  held('coconut',28.6,99,.95),oops(2.4),pop('dust',7,0,-3,1.6),...dizzy(7.4,9),...[24.05,24.35,24.65].map((t,i)=>pop('dust',t,[58,-48,84][i],-3,.8))],
 {lies:[[7,9.2,'belly']],body:[[0,0,0],[3.5,0,0],[4.4,2,-26],[4.8,0,-20],[5.6,4,-56],[6,0,-50],[6.4,2,-60],[6.95,0,0]],palm:{prop:'coconut',scale:.95,angle:0},pack:34,safetyLimit:120});

beat('Shark chess','shark_chess',
 [[0,'lower-seat'],[1.2,'rest'],[3,'ponder'],[4.6,'crouch'],[4.9,'lower-seat'],[5.7,'rest'],[8,'head-down'],[9.2,'ponder'],[10.6,'crouch'],[10.9,'lower-seat'],[11.6,'high'],[13.6,'reach'],[14.5,'wide'],[15.5,'wave'],[17.2,'ready']],
 [[.8,'chess-wood'],[1.7,'fin'],[3.2,'hum'],[5.1,'chess-wood'],[7,'splash-big'],[7.4,'chess-shell'],[8,'grumble'],[9.4,'hum'],[11.1,'chess-wood'],[11.7,'laugh'],[13.4,'splash-big'],[13.6,'gasp'],[14.4,'chess-shell'],[15.6,'hey']],
 [held('chess',0,.5,.9),
  go('chess',[[.5,'hand',0,.9,0],[.9,49,-6,.95,0],[13.4,49,-6,.95,0],[14.1,92,14,.9,.2],[17.6,290,44,.6,.5]],{...sand,close:true}),
  rest('fin',[[1,210,34,.8,0],[2.8,98,24,1,0],[6.6,98,24,1,0],[7,88,18,1.05,-.25],[7.7,100,24,1,0],[11.4,100,24,1,0],[12.4,124,28,1,0],[13.4,78,14,1.1,-.3],[14.1,108,20,1,.1],[17.6,306,40,.7,0]],{...sea,flip:1}),
  go('coconut',[[1.2,37,-15,.42,0],[5,37,-15,.42,0],[5.4,46,-14,.42,1],[11,46,-14,.42,1],[11.3,53,-14,.42,2],[13.4,53,-14,.42,2],[14.1,96,6,.42,2.2]],{grow:.2}),
  go('shell',[[1.2,63,-14,.34,0],[7.1,63,-14,.34,0],[7.4,56,-14,.34,0],[11.2,56,-14,.34,0],[11.8,78,-4,.34,5,8]],{grow:.2}),
  pop('splash',7,88,12,1.3),pop('splash',13.4,80,8,1.7,.7),oops(13.7)],
 {palm:{prop:'chess',scale:.88,angle:-.18}});

beat('A large hello','large_hello',
 [[0,'scan'],[1.4,'wave'],[2,'high'],[2.6,'wave'],[4,'wide'],[5.5,'scan'],[6.4,'listen'],[7.3,'high'],[8,'wave'],
  [9.6,'scan'],[10.9,'wide'],[12,'high'],[13,'wave'],[14,'ready']],
 [[.8,'splash-big'],[1.4,'hey'],[3,'whale-song'],[3.9,'splash-big'],[4.1,'gasp'],[6.4,'drip'],[6.9,'drip'],[7.3,'hey'],
  [8.9,'whale-spout'],[10.2,'whale-song'],[11.4,'hat-flutter'],[12,'laugh'],[13,'whale-song']],
 [worn('straw-hat',0,4.1,1.05,.03),
  go('whale',[[.6,220,14,.9,-.5],[1.8,180,-28,1,-.3,20],[3.2,126,14,1,.5],[3.9,118,34,1,.6]],{fade:[3.6,3.9]}),
  pop('splash',.6,216,8,1.8,.8),pop('splash',3.7,110,36,3.4,1.1),pop('splash',3.95,18,-20,2.4,.8),
  go('straw-hat',[[4.1,'head',0,1.05,.03],[5.2,96,-30,.9,3,30],[6.2,132,16,.8,6.28],[8.6,128,0,.8,6.28],[9.2,128,-64,.8,6.28],
   [10.4,120,-68,.85,6.28],[11.5,'head',0,1.05,12.57,16]]),
  go('whale',[[7.8,132,34,.8,-.1],[8.8,128,22,.95,0],[11.2,128,23,.95,0],[13.2,150,22,.95,0],[15.5,260,42,.8,.3]],{fade:[14.6,15.5]}),
  go('spray',[[8.9,130,2,.4,0],[9.3,128,-2,1,0],[10.8,128,-2,1,0],[11.4,128,4,.3,0]]),
  worn('straw-hat',11.5,15,1.05,.03)],
 {palm:{prop:'straw-hat',scale:1.05,angle:.08,wear:true},pack:14.6});

beat('Reef taxi','reef_taxi',
 [[0,'scan'],[1.1,'wave'],[1.8,'high'],[2.5,'wave'],[3.9,'crouch'],[5.6,'high'],[6.6,'listen'],[8,'point'],[9,'sit'],
  [10.4,'wide'],[11.3,'crouch'],[13,'wide'],[14.3,'wave'],[15.4,'ready']],
 [[1.1,'whistle'],[2,'bottle'],[4.3,'coin'],[5.6,'hey'],[6.6,'turtle'],[8,'hum'],[9,'yawn'],[10.4,'grumble'],[12.4,'turtle'],[13,'huh'],[14.3,'sigh']],
 [held('shell',0,4.2,.6),
  go('shell',[[4.2,'hand',0,.6,0],[4.6,40,-30,.5,0],[4.9,98,-20,.5,0],[5.6,98,-20,.5,0],[10.6,114,-20,.5,0],[12.2,114,-20,.5,0],[16.6,242,25,.3,.1]],{back:[4.8,11.2]}),
  go('turtle',[[.9,240,40,.8,0],[3.6,62,-5,1.75,0],[5.6,62,-5,1.75,0],[10.6,78,-5,1.75,.02],[12.2,78,-5,1.75,0],[16.6,236,40,.8,.1]],{...sand,back:[4.8,11.2]})],
 {body:[[0,0,0],[5.2,0,0],[5.6,72,-24,18],[10.4,84,-24],[11.2,6,0,14]],palm:{prop:'shell',scale:.6,angle:0}});

beat('Slow courier','courier_turtle',
 [[0,'scan'],[2.8,'bend'],[3.9,'listen'],[5,'crouch'],[6.2,'offer'],[8,'high'],[9.2,'bend-deep'],[9.9,'ready'],[10.4,'crouch',-1],[11.3,'lower-seat'],[11.7,'rising'],[12.1,'lower-seat'],[12.5,'rising'],
  [12.9,'lower-seat'],[13.5,'crouch',-1],[14.4,'ready'],[14.9,'bend-deep'],[15.6,'crouch'],[16.7,'ready'],[17.8,'bend'],[18.7,'wave'],[20.3,'listen'],[21.5,'bend'],[22,'lower-seat'],[22.35,'bend'],[22.7,'lower-seat'],
  [23.2,'ready'],[24,'wave'],[26,'ready']],
 [[.6,'turtle'],[3.3,'bottle'],[4.1,'shell-rattle'],[5.4,'cork-pop'],[6,'paper'],[8,'laugh'],[9.6,'paper'],[11.4,'sand-scratch'],[12.2,'sand-scratch'],[13,'sand-scratch'],[15.3,'paper'],[16,'bottle-cap'],
  [18.8,'hey'],[19.9,'snore'],[20.5,'huh'],[22.05,'shell'],[22.75,'shell'],[23.1,'turtle'],[24.2,'laugh']],
 [...carrying(go('turtle',[[0,210,38,.8,0],[2.5,50,-4,1.05,0],[4.4,50,-4,1.05,0],[7.6,96,-4,1.05,0],[22.9,96,-4,1.05,0],[23.1,96,-7,1.05,-.06],[23.3,96,-4,1.05,0],[26.4,138,4,1.05,0],[29.5,226,38,.9,.1]],{...sand,close:true}),
    turtle=>riding('bottle',.85,turtle,0,3.1,{dx:-4,sink:5,turn:.3,after:[[3.5,'hand',0,.85,0]],until:3.5}),
    turtle=>riding('bottle',.85,turtle,18.3,29.5,{dx:-4,sink:5,turn:.3,before:[[17.9,'hand',0,.85,0]],until:29.5})),
  held('bottle',3.5,5.1,.85),rest('bottle',[[5.1,'hand',0,.85,0],[5.5,29,-8,.85,0],[16.1,29,-8,.85,0],[16.4,'hand',0,.85,0]],{...sand,close:true,until:16.4}),held('bottle',16.4,17.9,.85),
  go('paper',[[5.7,29,-20,.3,0],[6.1,'hand',0,.95,0]]),held('paper',6.1,9.3,.95),
  go('paper',[[9.3,'hand',0,.95,0],[9.7,50,-4,.95,0],[15,50,-4,.95,0],[15.35,'hand',0,.95,0],[15.5,'hand',0,.95,0],[15.95,29,-22,.2,1]],{...sand,close:true}),
  rest('stick',[[0,-36,-2,-1,-1.57],[10.6,-36,-2,-1,-1.57],[10.95,'hand',0,-1,-.9]],{...beached,close:true,until:10.95}),held('stick',10.95,13.75,1,-.7),
  rest('stick',[[13.75,'hand',0,-1,-.9],[14.1,-36,-2,-1,-1.57]],{...sand,close:true}),
  ...[[11.35,-9],[12.15,-5],[12.95,-1]].map(([t,y])=>({line:[[43,y],[[t,43,y],[t+.35,56,y]],t,14.95,1,'#4a3524']})),
  snore(19.8,114,-24,1.9)],{moves:[[16.8,46,1]]});

beat('The island orchestra','orchestra',
 [[0,'ready'],[.7,'wide'],[1.2,'high'],[1.7,'wide'],[2.4,'high'],[3,'wide'],[3.8,'high'],[4.4,'wide'],[5.2,'listen'],[6.3,'point'],
  [7,'wide'],[7.5,'high'],[8,'wide'],[8.5,'high'],[9,'wide'],[9.5,'high'],[10,'wide'],[10.6,'high'],[11.8,'wide'],[12.6,'crouch'],[13.8,'ready']],
 [[.8,'baton-tap'],[1.15,'baton-tap'],[1.7,'jelly-low'],[2.4,'jelly-high'],[3,'crab-castanet'],[3.8,'bird'],[4.6,'bonk'],[5.2,'grumble'],
  [6.4,'baton-tap'],[7,'jelly-low'],[7.5,'crab-castanet'],[8,'jelly-high'],[8.5,'bird'],[9,'jelly-low'],[9.5,'crab-castanet'],
  [10,'jelly-chord'],[10.6,'whale-song'],[12.6,'applause']],
 [held('baton',0,15,.94,.3),
  go('jelly',[[0,86,-60,.8,0],[1.7,88,-74,.95,0],[2.4,88,-62,.8,0],[7,88,-64,.8,0],[7.3,88,-82,1,0],[8,88,-62,.8,0],[9,88,-84,1,0],
   [10,88,-64,.8,0],[10.8,92,-104,1.15,0],[14.5,120,-170,.7,0]],{...lit,fade:[13,14.5]}),
  go('jelly',[[.3,126,-70,.65,0],[2.4,126,-92,.8,0],[3,126,-74,.65,0],[8,126,-94,.85,0],[9,126,-74,.65,0],[10.3,128,-116,.95,0],
   [14.5,170,-180,.6,0]],{...lit,fade:[13,14.5]}),
  go('crab',[[.2,190,24,.7,0],[2.2,70,-4,.8,0],[3,70,-9,.8,.12],[3.4,70,-4,.8,0],[4.5,70,-9,.8,-.2],[4.9,70,-4,.8,0],[7.2,70,-4,.8,0],[7.5,70,-12,.8,.2],
   [7.9,70,-4,.8,0],[9.2,70,-4,.8,0],[9.5,70,-12,.8,-.2],[9.9,70,-4,.8,0],[12.5,70,-4,.8,0],[15.5,190,26,.7,0]],sand),
  go('bird',[[1.4,260,-170,.6,0],[3.5,112,-8,.75,0,16],[3.8,112,-14,.8,-.1],[4.2,112,-8,.75,0],[8.2,112,-8,.75,0],[8.5,112,-15,.8,-.15],[8.9,112,-8,.75,0],
   [12.6,112,-8,.75,0],[15,300,-180,.6,0]]),
  song(1.7,92,-86,104,-128),song(7,92,-86,78,-132,-.2),song(9,130,-98,146,-140),song(10.6,70,-26,50,-130,-.2),theirs(4.7,70,-24)],
 {palm:{prop:'baton',scale:.94,angle:.3},pack:14.5});

// He joins up a whale, star by star. It has been waiting for that.
beat('The belt of Orion','belt_orion',
 [[0,'scan'],[1.6,'ready'],[2.1,'high'],[3,'wave'],[3.9,'high'],[4.8,'wave'],[5.7,'high'],[6.6,'wave'],[7.6,'wide'],[8.6,'offer'],[9.6,'scan'],[11,'wide'],[12.8,'crouch'],[14.2,'wide',-1],[15,'crouch'],[15.9,'head-down'],[18,'gaze'],[19.2,'ready'],[20.2,'scan'],[21.8,'high'],[23,'wide'],[24.4,'wave'],[26.2,'high'],[27.2,'listen'],[28.4,'wave'],[30.4,'ready']],
 [[.8,'hum'],[2.2,'star'],[3.1,'star'],[4,'star'],[4.9,'star'],[5.8,'star'],[6.7,'star'],[7.6,'jelly-chord'],[8.6,'laugh'],[9.5,'whale-song'],[10,'huh'],[11,'gasp'],[12.8,'splash-big'],[14,'whale-low'],[14.3,'gasp'],[15.8,'splash-big'],[16.2,'drip'],[16.9,'drip'],[19.4,'whale-song'],[20.6,'whale-spout'],[21.8,'gasp'],[22.7,'coin'],[23,'laugh'],[25.8,'whale-song'],[26.4,'laugh'],[28.2,'splash-big']],
 [held('scope',0,99,.9),
  ...constellation.map(([dx,dy],i)=>({p:'star',id:'star'+i,lum:1,until:12.7,
    k:[[2.1+i*.9,dx,dy,.1,0],[2.5+i*.9,dx,dy,.6,0],[2.8+i*.9,dx,dy,.42,0],[8.6,dx,dy,.42,0],[8.9,dx,dy,.62,0],...starSwim.map(([t,x,y],n)=>[t+i*.04,dx+x+140,dy+y+(n%2?1:-1)*(i%2?5:-5)*(n<5?1:0),.45,n*.1]).map((k,n)=>n ? k : [9.4,dx,dy,.42,0])]})),
  ...[[0,1],[1,2],[2,3],[3,4],[4,5],[5,2]].map(([a,b],i)=>({...tied('star'+a,'star'+b,i===5?7.6:3+i*.9,12.5,0,'#dfe9ffb0'),lum:1})),
  pop('splash',12.75,176,50,2.4,.8),
  // Over him from one side of the island to the other.
  go('whale',[[13.2,236,66,1,0],[13.5,206,30,1.05,0],[15.7,-236,46,1.05,0,250],[15.9,-262,70,1,0]],{fade:[15.7,15.9]}),
  pop('splash',13.3,226,50,2.2,.8),pop('splash',15.75,-236,50,3,.9),
  ...[[13.9,60],[14.2,24],[14.5,-10],[14.7,40],[14.9,-34]].map(([t,x])=>go('drop',[[t,x,-190,.9,0],[t+.7,x-10,-3,1.3,0]])),
  go('splash',[[15.8,-130,12,1,0],[16.1,-56,4,2.4,0],[16.6,-6,2,1.7,0],[16.9,8,4,.4,0]],{fade:[16.6,16.9]}),
  ...[17,17.5,18].map((t,i)=>go('drop',[[t,[-12,12,2][i],-46,.8,0],[t+.4,[-12,12,2][i],-3,1.1,0]])),
  // It comes back with one star of its own, for him.
  go('whale',[[18.8,250,72,.9,0],[19.8,196,34,1,0],[26,196,32,1,0],[27.4,196,24,1,-.1],[28.4,250,76,.9,.3]],{fade:[28.1,28.4]}),
  go('spray',[[20.4,190,-6,.3,0],[20.7,190,-8,1.5,0],[21.4,190,-8,1.5,0],[21.7,190,-4,.2,0]]),
  go('star',[[20.6,190,-40,.5,0],[21.4,190,-150,.8,4],[22.7,-4,-94,.8,12.56,40]],lit),go('star',[[22.7,0,-11,.8,0],[28.6,0,-11,.8,0]],{...lit,over:true}),go('star',[[28.6,-2,-93,.8,0],[29.4,40,-150,.8,3],[30.8,160,-280,.4,9]],{...lit,...steady}),
  pop('splash',28.25,236,50,2.2,.9),love(25,196,-20),oops(9.9),oops(14.2)],
 {palm:{prop:'scope',scale:.9,angle:0},pack:32.4,safetyLimit:120});

// He cuts the face into it, one piece after the other, and it walks off with the light in it.
beat('The pumpkin watch','pumpkin_watch',
 [[0,'ready'],[.9,'offer'],[2.1,'crouch'],[3.1,'ready',-1],[3.5,'crouch',-1],[4.5,'crouch'],[5,'lower-seat'],[5.45,'crouch'],[5.9,'lower-seat'],[6.35,'crouch'],[6.8,'sit'],
  [8,'lower-seat'],[8.45,'crouch'],[8.9,'lower-seat'],[9.35,'crouch'],[9.8,'lower-seat'],[10.25,'crouch'],[10.7,'lower-seat'],[11.15,'crouch'],[11.6,'sit'],
  [12.8,'crouch'],[13.5,'lower-seat'],[14.6,'rest'],[16,'meditate'],[18.4,'point'],[19.4,'wide'],[20.8,'scratch-head'],[22,'ready'],[23.9,'bend-deep'],[24.7,'offer'],
  [26.6,'crouch'],[27.6,'rest'],[31,'ready']],
 [[1,'hum'],[2.6,'boot'],[4,'shell'],[5.1,'sand-scratch'],[5.95,'sand-scratch'],[8.05,'sand-scratch'],[8.95,'sand-scratch'],[9.85,'sand-scratch'],[10.75,'sand-scratch'],
  [12,'laugh'],[13.1,'shell'],[13.9,'fire'],[15,'hum'],[16.4,'crab-walk'],[18.2,'crab-pinch'],[19.4,'gasp'],[20.2,'crab-walk'],[20.8,'huh'],[22,'run'],[24.6,'bonk'],
  [25.4,'laugh'],[28.6,'crab-pinch'],[29.4,'hum']],
 [{...held('pumpkin',0,2.5,1.1),carved:[[0,0]]},
  rest('shell',[[0,-36,-4,-.55,0],[3.7,-36,-4,-.55,0],[4,'hand',0,-.55,.5]],{...beached,close:true,until:4}),
  held('shell',4,13,.55,.5),
  rest('crab',[[14.8,182,32,.7,0],[17.6,64,-2,.7,0],[18.2,40,-2,.7,0],[20,40,-2,.7,0],[23.6,132,-1,.7,0],[25.2,132,-4,.7,0],[26.4,166,-4,.7,0],[28.4,166,-4,.7,0],[28.6,166,-9,.7,.2],[28.9,166,-4,.7,0]],{...sand,close:true}),
  rest('pumpkin',[[2.5,'hand',0,1.1,0],[2.8,39,-3,1.1,0],[18,39,-3,1.1,0],[18.3,39,-12,1.1,.1],[18.6,39,-9,1.1,-.1],[18.9,39,-11,1.1,.08],[20,39,-9,1.1,0],
   [20.5,54,-11,1.1,.1],[21,68,-9,1.1,-.1],[21.5,82,-11,1.1,.1],[22,94,-9,1.1,-.1],[22.5,106,-11,1.1,.1],[23,119,-9,1.1,-.1],[23.6,132,-9,1.1,0],[24.3,132,-9,1.1,0],
   [24.8,'hand',0,1.1,0],[26.8,'hand',0,1.1,0],[27.2,138,-4,1.1,0]],{...sand,close:true,carved:[[2.5,0],[5.4,1],[6.3,2],[8.9,3],[11.1,4]]}),
  rest('shell',[[13,'hand',0,.55,.5],[13.3,22,-4,.55,0]],sand),
  ...[5.2,6.1,8.2,9.1,10,10.9].map(t=>pop('dust',t,31,-3,.5,.45)),
  rest('flame',[[13.9,0,0,.4,0],[14.4,0,0,1,0]],{...lit,inside:'pumpkin',within:[-1,-9]}),
  oops(19.4),theirs(24.9,132,-24)],
 {moves:[[22,100,1.5]],body:[[0,0,0],[6.7,0,0],[7.05,-10,0],[7.8,-10,0],[8.1,0,0],[11.5,0,0],[11.85,-10,0],[12.7,-10,0],[13,0,0],[14.5,0,0],[14.9,-11,0],[19.3,-11,0],[19.7,0,0],[27.4,0,0],[27.8,-13,0],[30.9,-13,0],[31.4,-6,0]],palm:{prop:'pumpkin',scale:1.1,angle:0,uncut:4},safetyLimit:120});

// A star for the top of the palm. The palm does not want it, the wiring is not up to it, and it takes a specialist.
beat('The holiday lantern','holiday_lantern',
 [[0,'scan',-1],[2.6,'windup',-1],[3.4,'release',-1],[3.9,'high',-1],[4.4,'lower-seat',-1],[5.2,'bend-deep',-1],[6,'windup',-1],[6.7,'release',-1],[7.2,'high',-1],[8.3,'scan',-1],[9,'wide',-1],[9.4,'head-down',-1],[11,'bend-deep',-1],[11.8,'ready',-1],...twirl(12.3,13.7,.35),...twirl(13.7,14.45,.25).slice(0,3),[14.35,'half-reach',-1],[14.7,'release',-1],[15.4,'high',-1],[16.4,'wide',-1],[17.6,'scan',-1],[18.4,'shrug-rise',-1],[19.3,'high',-1],[20.2,'lower-seat',-1],[20.8,'head-down',-1],
  [23.4,'gaze',-1],[24,'high',-1],[24.8,'wide',-1],[25.4,'high',-1],[26.4,'wide',-1],[27.4,'crouch',-1],[28.6,'offer',-1],[29.8,'high',-1],[31.4,'ready',-1]],
 [[3.4,'whoosh'],[3.85,'palm-rustle'],[4.4,'bonk'],[4.6,'ouch'],[6.7,'whoosh'],[7.2,'laugh'],[8.4,'palm-rustle'],[9.3,'bonk'],[9.5,'ouch'],[11.4,'grumble'],[12.4,'strain'],[13.7,'strain'],[14.7,'whoosh'],[15.2,'bell'],[15.5,'jelly-chord'],[16.4,'laugh'],[17.3,'radio-static'],[17.6,'huh'],[19.3,'hey'],[20.9,'sigh'],[21,'crab-walk'],[22.6,'wood-thump'],[23.2,'bell'],[23.5,'jelly-chord'],[24,'gasp'],[24.8,'laugh'],[27.6,'coin'],[28.8,'bell'],[29.9,'laugh']],
 [held('star',0,3.4,1.1),
  go('star',[[3.4,'hand',0,1.1,0],[3.85,-128,-172,1,-3,10],[4.4,-76,-86,1.1,-6,14],[4.8,-108,-5,1.1,-9,16],[5.2,-108,-5,1.1,-9],[5.65,'hand',0,1.1,-6.28]],{...sand,close:true}),held('star',5.65,6.7,1.1),
  // It stays, it leans, it comes down.
  go('star',[[6.7,'hand',0,1.1,0],[7.15,-100,-212,1.15,-6.28,20],[7.5,-99,-213,1.15,-6.1],[7.85,-100,-212,1.15,-6.4],[8.2,-100,-212,1.15,-6.28],[8.5,-94,-214,1.15,-5.7],[8.7,-98,-212,1.15,-6.4],[9.3,-76,-88,1.1,-3,30],[9.8,-110,-5,1.1,0,18],[11,-110,-5,1.1,0],[11.45,'hand',0,1.1,0]],{...sand,close:true}),held('star',11.45,12.18,1.1),
  whirl('star',1.1,[[12.3,13.7,.35],[13.7,14.45,.25]],-74),held('star',14.35,14.7,1.1),go('star',[[14.7,'hand',0,1.1,0],[15.15,-100,-214,1.15,-6.28,24]]),
  rest('star',[[15.15,-100,-214,1.15,0],[15.7,-100,-214,1.5,0],[17.2,-100,-214,1.4,0],[17.4,-100,-214,1.05,.12],[22.6,-100,-214,1.05,.12],[22.8,-100,-218,1.1,-.1],[23.2,-100,-214,1.7,0],[24,-100,-214,1.5,0]],lit),
  ...[[-100,-214,4],[-150,-196,1.5],[-56,-190,1.5],[-128,-236,1.4]].map(([x,y,size],i)=>go('spark',[[15.3+i*.25,x,y,size*.3,0],[15.8+i*.25,x,y,size,0],[17,x,y,size,0],[17.15,x,y,size*.3,0],[17.25,x,y,size,0],[17.4,x,y,.1,0]],lit)),
  ...[[-100,-214,4.6],[-150,-196,1.8],[-56,-190,1.8],[-128,-236,1.6],[-76,-238,1.6],[-172,-168,1.5],[-34,-166,1.6],[-120,-182,1.6]].map(([x,y,size],i)=>rest('spark',[[22.9+i*.12,x,y,size*.3,0],[23.3+i*.12,x,y,size,0]],lit)),
  ...[[23.4,-110,-206,-150,-246],[24.2,-80,-200,-40,-236],[25,-120,-200,-164,-230]].map(([t,x,y,toX,toY])=>song(t,x,y,toX,toY)),
  // Up the trunk, and one tap in the right place.
  ...carrying(rest('crab',[[19.8,-20,40,.7,0],[20.7,-168,4,.8,0],[20.95,-184,-20,.8,-1.2],[21.4,-206,-92,.8,-1.2],[21.8,-190,-140,.8,-1],[22.2,-160,-190,.8,-.7],[22.5,-122,-214,.8,-.2],[22.65,-116,-220,.8,.3],[22.8,-122,-214,.8,-.2],[24.6,-122,-214,.8,0],[25.3,-122,-2,.8,0],[25.8,-122,-2,.8,0],[27.2,-122,-2,.8,0],[29,-122,-2,.8,0],[29.2,-122,-8,.8,.2],[29.6,-122,-2,.8,0],[33,-30,44,.7,0]],{...sand,close:true}),
    crab=>riding('shell',-.75,crab,19.8,27.5,{sink:3,after:[[28,'hand',0,-.75,0]],until:28})),
  held('shell',28,99,.75),love(29,-122,-24),oops(3.95),oops(17.7),oops(23.4),...dizzy(9.6,10.8)],
 {moves:[[.01,-74,1.2,1]],palm:{prop:'star',scale:1.1,angle:0},takes:{prop:'shell',scale:.75},pack:32.6,safetyLimit:120});

// Two go up as they should. The third one has taken a liking to him.
beat('Midnight on the sandbar','midnight_sandbar',
 [[0,'crouch'],[1.4,'scan'],[1.9,'listen'],[2.8,'scan'],[3.4,'high'],[4,'crouch'],[5,'listen'],[6,'high'],[7.2,'crouch'],[8.4,'listen'],[9.4,'scan'],[10.2,'bend'],[11.3,'wide'],[11.8,'ready'],[13.1,'arms-rise'],[14,'ready'],[15.1,'wide'],[16.2,'ready'],[18.1,'crouch',-1],[19.4,'crouch'],[20.2,'ready'],[20.7,'scan'],[21.6,'arms-rise'],[24.2,'wake-seat'],[26.6,'gaze'],[27.4,'high'],[28.6,'wide'],[29.8,'high'],[31.4,'wave'],[33,'ready']],
 [[.8,'bottle-cap'],[1.4,'fuse'],[2.5,'rocket'],[3.3,'firework'],[4.4,'fuse'],[5.2,'rocket'],[6,'firework'],[6.3,'laugh'],[7.6,'fuse'],[9.5,'huh'],[11,'cork-pop'],[11.3,'gasp'],[12.4,'fuse'],[13.4,'huh'],[14.2,'fuse'],[15.7,'gasp'],[16.6,'run'],[19.4,'fuse'],[20.7,'fuse'],[21.6,'gasp'],[22.6,'fuse'],[24.15,'firework'],[24.4,'cough'],[27,'firework'],[27.4,'laugh'],[27.8,'firework'],[28.5,'firework'],[29.3,'firework'],[30,'applause']],
 [held('bottle',0,.6,.85),rest('bottle',[[.6,'hand',0,.85,0],[.9,34,-6,.9,0]],{...sand,close:true}),
  go('spark',[[1.2,34,-24,.5,0],[2.4,34,-24,1.1,0],[3.2,66,-214,.9,0]],lit),
  go('spark',[[4.2,34,-24,.5,0],[5.1,34,-24,1.1,0],[5.9,20,-240,.9,0]],lit),
  go('spark',[[7.4,34,-24,.5,0],[8.4,34,-24,.9,0],[9.4,34,-24,.15,0]],lit),
  // Out of the bottle it goes where he goes, a little behind him.
  go('spark',[[11,34,-24,.3,0],[11.3,50,-56,1,0],[12.3,46,-60,.9,0],[13.7,-14,-58,1,0,8],[14.2,-14,-62,.9,0],[15.9,-86,-58,1,0,8],[16.4,-88,-60,.9,0],[17,-124,-60,1,0],[18.8,-62,-56,1,0,8],[20,-60,-58,1,0],[20.6,-54,-70,1,0],[21.4,-14,-96,1.1,0,18]],lit),
  go('spark',[[21.4,0,-8,1.1,0],[22,0,-10,.7,0],[22.6,0,-10,1.2,0],[23,0,-10,.7,0],[23.5,0,-10,1.4,0],[24.15,0,-12,2.2,0]],{...lit,over:true}),
  go('burst',[[24.15,-14,-92,.3,0],[24.6,-14,-92,2,-.3],[25.2,-14,-86,2.3,-.4]],{...lit,fade:[24.7,25.2]}),
  ...[[3.2,66,-214,2.5],[5.9,20,-240,3.1],[26.9,30,-230,2.6],[27.7,190,-246,3],[28.4,80,-262,2.7],[29.2,150,-222,3.3],[30,20,-250,2.8]].map(([t,x,y,size],i)=>
    go('burst',[[t,x,y,.3,0],[t+.8,x,y,size,i%2?-.3:.3],[t+1.5,x,y+9,size*1.15,i%2?-.4:.4]],{...lit,fade:[t+.6,t+1.5]})),
  ...[24.3,25.1,25.9].map((t,i)=>go('puff',[[t,-18-i*4,-60+i*8,.6,0],[t+1.4,-2-i*8,-104,1.4,.3]],{...steady,fade:[t+.6,t+1.4]})),
  go('crab',[[20.8,250,34,.7,0],[22.4,84,-2,.8,0],[23,84,-2,.8,0],[23.2,84,-10,.8,.2],[23.4,84,-2,.8,0],[24.6,260,36,.7,0]],{...sand,flip:1}),theirs(23.1,84,-30),
  oops(11.3),oops(15.8),oops(21.7),pop('dust',24.3,-20,-3,1.6),...dizzy(24.7,26.4)],
 {moves:[[12.3,-60,1.4],[14.1,-132,1.4],[16.4,-14,1.5]],lies:[[24.2,26.6,'chest']],palm:{prop:'bottle',scale:.85,angle:0},safetyLimit:120});

beat('Shark shadow','shark_shadow',
 [[0,'ready'],[.9,'reach'],[2.2,'wide'],[4.8,'scan'],[5.8,'crouch'],[6.9,'windup'],[7.7,'release'],[8.2,'scan'],[9.2,'listen'],
  [10.3,'wide'],[11.8,'point'],[12.8,'high'],[13.8,'wave'],[14.9,'ready']],
 [[.9,'boot-water'],[1.6,'fin'],[2.2,'gasp'],[2.9,'run'],[6.2,'shell'],[7.7,'whoosh'],[8.3,'bonk'],[9.2,'huh'],[10.3,'gasp'],
  [11,'crab-walk'],[12.8,'laugh'],[13.8,'crab-pinch']],
 [go('crab',[[9.2,68,22,.7,0],[10.6,44,-3,.85,0],[12.4,44,-3,.85,0],[12.9,44,-8,.85,0],[13.3,44,-3,.85,0],[15.6,190,30,.7,0]],sand),
  go('fin',[[.6,230,40,.7,0],[2.2,96,26,1.05,0],[5,84,24,1.05,0],[6.4,120,26,1.05,0],[8.2,74,22,1.05,0],[8.5,74,26,1.05,.5],
   [9.4,66,14,1,.5],[10.6,44,-11,1,.1],[11.4,44,-11,1,-.1],[12.4,44,-11,1,.1],[15.6,190,22,.8,.1]],{flip:1}),
  go('shell',[[0,-52,-5,.7,0],[6.2,-52,-5,.7,0],[6.9,'hand',0,.7,0]],beached),held('shell',6.9,7.7,.7),
  go('shell',[[7.7,'hand',0,.7,0],[8.25,72,8,.6,5,24],[9,90,28,.5,7]]),
  pop('splash',8.25,72,14,1),oops(2.2),oops(10.3)],
 {moves:[[2.8,-86,2.1]]});

beat('Moonlit sail','moonlit_sail',
 [[0,'ready'],[.7,'reach'],[1.7,'wave'],[2.8,'wide'],[4.9,'reach'],[5.7,'wide'],[8.8,'high'],[9.5,'wide'],[10.8,'listen'],[11.6,'high'],
  [12.6,'scan'],[13.6,'ready']],
 [[.9,'cloth-snap'],[2.2,'wind-gust'],[2.9,'cloth-catch'],[4.2,'ghost'],[5.7,'ghost'],[6.2,'crab-walk'],[7.1,'gull-alarm'],[8.8,'ghost'],
  [10.8,'huh'],[11.6,'cloth-snap'],[12,'laugh']],
 [held('sail',0,2.2,.95,.1),
  go('sail',[[2.2,'hand',0,.95,.1],[2.6,40,-116,1.1,1.2],[3,'head',12,1.3,1.5]]),
  worn('sail',3,11.72,1.3,1.5),
  held('sail',11.72,15,.95,.1),
  go('crab',[[2.4,-210,26,.7,0],[4.4,-122,-4,.8,0],[5.7,-122,-4,.8,0],[6,-124,-18,.8,0],[6.4,-126,-4,.8,0],[7.1,-126,-4,.8,0],[9,-290,10,.8,0]],{...sand,flip:1}),
  go('bird',[[3.4,-260,-150,.6,0],[5.4,-160,-8,.75,0,10],[7,-160,-8,.75,0],[7.3,-164,-30,.75,-.3],[9,-430,-200,.6,0]],{flip:1}),
  theirs(5.8,-122,-22),theirs(6.6,-158,-28)],
 {body:[[0,0,0],[3,0,0],[3.6,-8,0],[4.2,4,0],[4.9,0,0]],moves:[[6.2,-60,.8]],palm:{prop:'sail',scale:.95,angle:.1},pack:14.4});

beat('Star chart','star_chart',
 [[0,'crouch'],[.8,'sit'],[2.2,'point'],[3.2,'sit'],[4.2,'listen'],[5,'sit'],[6.4,'scan'],[7.7,'wide'],[8.6,'crouch'],[9.5,'high'],
  [10.1,'offer'],[10.6,'high'],[11.1,'wide'],[11.7,'crouch'],[12.6,'sit'],[15.4,'ready']],
 [[.8,'book-open'],[2.2,'star'],[3.6,'page-turn'],[4.2,'huh'],[5.2,'page-turn'],[6.2,'star'],[7.4,'bonk'],[7.7,'gasp'],[9.3,'fizz'],
  [9.5,'ouch'],[10.6,'ouch'],[11.9,'fizz'],[12.6,'page-turn'],[13.2,'jelly-chord'],[13.6,'hum']],
 [held('book',0,6.4,.9),
  rest('book',[[6.4,'hand',0,.9,0],[6.9,20,-6,.9,0]],sand),
  go('star',[[1.6,150,-270,.4,0],[6.2,150,-270,.5,0],[7.4,64,-6,.85,7],[8.8,64,-6,.85,7],[9.4,'hand',0,.85,6.28],[9.8,30,-104,.85,8,8],
   [10.1,'hand',0,.85,9],[10.4,36,-100,.85,10,8],[10.7,'hand',0,.85,11],[11.1,40,-104,.85,12.57],[11.9,22,-14,.6,12.57]],lit),
  rest('star',[[11.9,22,-14,.6,0]],lit),
  rest('spark',[[6.2,150,-270,.8,0],[7.4,64,-8,2,0],[8.8,64,-8,2,0],[9.4,21,-76,2,0],[11.1,40,-104,2,0],[11.9,22,-14,1.6,0],[12.8,22,-16,3.2,0]],lit),
  pop('dust',7.4,64,-2,1.1),go('puff',[[9.5,24,-86,.4,0],[10.8,36,-130,.8,0]],{fade:[10,10.8]})],
 {palm:{prop:'book',scale:.9,angle:0}});

beat('Midnight tea','midnight_tea',
 [[0,'ready'],[.7,'bend-deep'],[2.4,'crouch'],[2.8,'lower-seat',-1],[4.6,'crouch'],[5.8,'rest'],[8.2,'wave'],[9.6,'crouch'],[10.6,'offer'],[13,'sit'],[15.6,'high'],[16.8,'wave'],[18.6,'ready']],
 [[1.4,'fire'],[2,'fire'],[3.2,'wood-thump'],[4,'cup'],[5.2,'cup'],[6.2,'hum'],[7.4,'jelly'],[8.2,'hey'],[11.4,'pour'],[13.2,'cup'],[13.6,'slurp'],[14.4,'slurp'],[14.6,'jelly-high'],[15,'jelly-chord'],[15.8,'laugh'],[16.9,'jelly']],
 [held('lamp',0,2.9,.9),rest('lamp',[[2.9,'hand',0,-.9,0],[3.3,-54,-8,-.9,0]],sand),rest('flame',[[3.3,-54,-12,.6,0]],lit),
  rest('fire',[[0,52,-2,.9,0]],{...beached,eaten:lighting(1.4,.9)}),rest('flame',[[1.5,52,-12,.3,0],[2.3,52,-14,1.1,0]],lit),
  rest('cup',[[0,-34,-5,-1,0],[3.7,-34,-5,-1,0],[4.1,'hand',0,-1,0]],{...beached,close:true,until:4.1}),held('cup',4.1,4.9,1),
  rest('cup',[[4.9,'hand',0,1,0],[5.2,31,-5,1,0],[10,31,-5,1,0],[10.4,'hand',0,1,0]],{...sand,close:true,until:10.4}),
  held('cup',10.4,11.2,1),go('cup',[[11.2,'hand',0,1,0],[11.5,'hand',0,1,.9],[12.3,'hand',0,1,.9],[12.6,'hand',0,1,0],[12.9,'hand',0,1,0]],{close:true}),held('cup',12.9,99,1),
  go('jelly',[[6.4,270,-200,.95,0],[8.4,74,-62,.95,0,20],[11,64,-52,.95,0],[12.6,64,-52,.95,0],[13.4,82,-62,.95,0],[14.4,82,-64,.95,0],[15,82,-84,1.25,0],[16.8,86,-88,1.2,0],[19.4,250,-200,.6,0]],lit),
  go('cup',[[6.4,254,-188,.9,0],[8.4,58,-50,.9,0,20],[11,48,-40,.9,0],[12.6,48,-40,.9,0],[13.4,66,-50,.9,0],[13.6,66,-52,.9,-.5],[14.4,66,-52,.9,-1],[15,68,-70,.9,-1],[15.8,72,-5,.9,1.5,6]],{...sand,drifts:1}),
  go('drop',[[11.6,40,-50,.6,0],[11.9,46,-42,.6,0]]),go('drop',[[11.9,40,-50,.6,0],[12.2,46,-42,.6,0]]),
  go('spark',[[14.4,82,-66,1,0],[15.2,82,-84,5,0],[16.8,86,-88,5,0],[19.4,250,-200,1.5,0]],lit),
  go('puff',[[6,31,-20,.2,0],[7.6,36,-52,.5,0]],{fade:[6.8,7.6]}),go('puff',[[8,31,-20,.2,0],[9.4,26,-50,.5,0]],{fade:[8.6,9.4]})],
 {palm:{prop:'lamp',scale:.9,angle:0}});

// Whatever he wishes for, it is delivered to his head. In the end a star asks him nicely.
beat('Falling star, falling coconut','wish_coconut',
 [[0,'scan'],[1.8,'cupped'],[3,'lower-seat'],[3.4,'head-down'],[5.2,'gaze'],[6,'ready'],[6.6,'scan'],[7.8,'listen'],[8.8,'shrug-rise'],[9.6,'ready'],[11.2,'high'],[12,'lower-seat'],[12.5,'head-down'],[14.2,'gaze'],[14.8,'ready'],[15.4,'ready',-1],[16,'scratch-head',-1],[18.4,'scan'],[19.2,'wide'],[20,'arms-rise'],[21,'high'],[21.8,'wide'],[23.2,'lower-seat'],[23.7,'rest'],[25,'gaze'],[26,'ready'],[26.8,'listen'],[28.2,'scan'],[29.4,'offer'],[31.4,'high'],[33,'offer'],[34,'ready']],
 [[.9,'star'],[1.8,'hum'],[2.9,'bonk'],[3.1,'ouch'],[4.6,'coconut-roll'],[6.4,'star'],[7.8,'hum'],[9.2,'huh'],[10,'laugh'],[11.9,'bonk'],[12.1,'ouch'],[15,'star'],[15.6,'grumble'],[17,'star'],[18.2,'bell'],[19,'gasp'],[19.6,'star'],[20.2,'star'],[20.8,'bonk'],[21.3,'boot'],[21.7,'coconut'],[22.1,'fish-wriggle'],[22.6,'bucket'],[22.8,'ouch'],[25.2,'sigh'],[26.6,'star'],[27,'hum'],[28.4,'bell'],[30.6,'coconut-lift'],[31.4,'laugh']],
 [go('star',[[.6,230,-290,.6,0],[2,-60,-220,.4,5]],{...lit,...steady}),go('star',[[6.1,-60,-300,.6,0],[7.5,240,-230,.4,5]],{...lit,...steady}),
  knocked('coconut',2.2,2.9,[11,-66],[-74,.9]),
  // He has stepped aside. It has been told.
  knocked('coconut',11.1,11.9,[64,-90],[-10,.9],[60,-240]),
  // This one he does not want to see. It comes down to him and hovers.
  go('star',[[14.8,240,-290,.5,0],[16.8,118,-48,.9,8],...[17.2,17.7,18.2,18.7].flatMap((t,i)=>[[t,114,-40-i*2,.9,7.8],[t+.25,121,-54-i*2,1,8.3]]),[19.4,118,-46,.9,8],[20,250,-290,.5,14]],{...lit,...steady}),
  ...[[19.2,-140],[19.5,40],[19.8,180],[20.1,-60],[20.4,120],[20.7,-10]].map(([t,x])=>go('star',[[t,x+150,-300,.6,0],[t+1,x-60,-226,.35,5]],{...lit,...steady})),
  knocked('coconut',20.1,20.8,[62,-91],[108,.9],[70,-240]),
  ...[['boot',20.6,21.3,140,1],['coconut',21,21.7,-42,.9],['fish',21.4,22.1,176,1]].map(([p,from,down,x,size])=>rest(p,[[from,x+10,-250,size*.6,0],[down,x,-6,size,6.28],[down+.3,x+4,-6,size,6.28,6]],{...sand,close:true})),
  go('bucket',[[21.9,64,-250,.7,3.14],[22.6,'head',4,1.05,3.14]],sand),worn('bucket',22.6,25.6,1.05,3.14),
  rest('bucket',[[25.6,'head',4,1.05,3.14],[25.75,52,-102,1.03,3.5],[26.2,24,-8,.95,6.28,6]],{...sand,close:true}),
  // The last wish, and it comes with care.
  go('star',[[26.2,-120,-290,.5,0],[27.6,88,-110,.9,6,0],[28.2,88,-104,1,6.3],[28.8,88,-110,.9,6.28],[29.6,220,-290,.4,12]],lit),
  ...[go('parachute',[[28.4,150,-300,.5,0],[29.4,64,-190,.5,.12],[30,98,-140,.5,-.12],[30.6,82,-86,.5,0],[31.4,30,-120,.5,-.5],[32.6,-120,-230,.4,-.8]],{fade:[31.8,32.6]}),
   go('coconut',[[28.4,150,-280,.9,0],[29.4,64,-170,.9,.12],[30,98,-120,.9,-.12],[30.6,'hand',0,.9,0]])],
  held('coconut',30.6,99,.9),oops(3),oops(19.1),...dizzy(3.5,4.9),...dizzy(12.4,13.8),pop('dust',21.35,140,-3,.8),pop('dust',21.75,-42,-3,.8)],
 {moves:[[10,64,1.2]],takes:{prop:'coconut',scale:.9},pack:35.4,safetyLimit:120});

// ------------------------------------------------------------------ wind and paper

beat('The page that got away','runaway_page',
 [[0,'crouch'],[.7,'sit'],[2.2,'point'],[2.9,'high'],[3.5,'reach'],[6.6,'reach'],[7.3,'scan'],[8.4,'listen'],[9.2,'crouch'],[10.2,'offer'],
  [11.2,'high'],[12.8,'ready']],
 [[.7,'book-open'],[2.2,'wind-gust'],[2.3,'paper'],[2.9,'gasp'],[4,'run'],[6.6,'whoosh'],[7.3,'grumble'],[8.2,'crab-walk'],[8.9,'huh'],
  [10.4,'paper'],[11.2,'laugh'],[13,'crab-walk']],
 [held('book',0,2.9,.9),rest('book',[[2.9,'hand',0,.9,0],[3.5,40,-5,.9,.1]],sand),
  go('paper',[[2.2,16,-38,.6,0],[3,62,-84,.8,1.4,10],[3.8,44,-58,.8,2.4],[4.8,120,-110,.8,4,14],[6,158,-78,.8,5],[6.6,196,-120,.8,6.5,14],
   [7.6,240,-60,.8,8],[8.4,228,-20,.8,9.4],[9.6,186,-20,.8,9.4],[10.15,186,-20,.8,9.4],[10.5,'hand',0,.8,9.42]]),held('paper',10.5,18,.85),
  go('crab',[[6.6,330,20,.7,0],[8.2,230,-4,.85,0],[8.4,228,-4,.85,0],[9.6,188,-4,.85,0],[11,188,-4,.85,0],[11.4,188,-12,.85,.2],
   [11.8,188,-4,.85,0],[15,330,24,.7,0]],{...sand,flip:1}),
  oops(2.9),love(11.3,188,-24)],
 {moves:[[3.9,124,1.8]],palm:{prop:'book',scale:.9,angle:0}});

beat('A kite with opinions','stubborn_kite',
 [[0,'ready'],[.7,'crouch'],[2.5,'ready'],[3.1,'pull-reach'],[3.7,'pull-heave'],[4.9,'high'],[6.4,'pull-reach'],[9.5,'pull-heave'],[10.5,'pull-reach'],[11.2,'pull-heave'],
  [12.1,'pull-reach'],[12.7,'pull-heave'],[13.7,'ready'],[15.1,'lower-seat'],[15.35,'rest'],[17.1,'point'],[18.4,'lower-seat'],[19.2,'bend-deep'],[20.1,'offer'],[21.8,'ready']],
 [[1.3,'kite'],[2.2,'reel-line'],[3.7,'cloth-snap'],[4.2,'kite'],[5,'laugh'],[6.3,'wind-gust'],[6.6,'gasp'],[7.2,'rope-creak'],[8.4,'sand-scratch'],[9.5,'strain'],[10.5,'rope-creak'],
  [11.2,'strain'],[12.1,'rope-creak'],[12.7,'strain'],[13.8,'huh'],[14.6,'whoosh'],[15.1,'bonk'],[15.3,'ouch'],[17.2,'grumble'],[19.8,'cloth-catch'],[21.8,'sigh']],
 [held('kite',0,1,.9,.3),
  {p:'kite',id:'kite',close:true,k:[[1,'hand',0,.9,.3],[1.5,54,-6,.9,-.6],[3.7,54,-6,.9,-.6],[4.2,70,-64,.9,.1],[5.4,112,-160,1,-.2,10],[6.2,122,-164,1,.05],[6.9,164,-172,1,.5],
   [9.4,226,-172,1,.5],[9.6,226,-172,1,.5],[10.2,204,-160,1,.2],[10.6,204,-160,1,.2],[11,220,-172,1,.5],[11.3,220,-172,1,.5],[11.9,196,-156,1,.2],[12.2,196,-156,1,.2],[12.6,212,-170,1,.5],
   [12.8,212,-170,1,.5],[13.5,160,-176,1,-.3],[14.3,74,-190,1,-1.4,10],[15.1,54,-84,1,-2.9],[15.7,93,-5,1,-3.3,14],[19.5,93,-5,1,-3.3],[19.95,'hand',0,1,-6.1]],until:19.95},
  rest('spool',[[0,30,-4,.9,0],[1.9,30,-4,.9,0],[2.3,'hand',0,.9,0]],{...beached,close:true,until:2.3}),
  held('spool',2.3,18.7,.9),
  ...[[2.3,3.7,5],[3.7,6.4,12],[6.4,13.5,1],[13.5,15.1,16],[15.1,18.7,6]].map(([from,to,sag])=>({line:['hand','kite',from,to,sag,'#7a684c']})),
  rest('spool',[[18.7,'hand',0,.9,0],[19,69,-4,.9,0]],{...sand,close:true}),{line:[[69,-5],'kite',19,19.95,3,'#7a684c']},
  held('kite',19.95,25,.95,.2),oops(6.5),pop('dust',7.6,8,-2,1),pop('dust',8.5,32,-2,1),pop('dust',9.2,48,-2,.9),pop('dust',15.4,44,-3,1.3)],
 {body:[[0,0,0],[6.9,0,0],[9.4,58,0],[9.6,58,0],[10.1,50,0],[10.6,50,0],[11,62,0],[11.3,62,0],[11.8,52,0],[12.2,52,0],[12.6,62,0],[12.8,62,0],[13.4,48,0],[15.1,48,0],[15.4,40,0]],
  palm:{prop:'kite',scale:.9,angle:.3},pack:22.8});

// There is no wind, so he makes some, until he sees stars. Then it comes, and takes him along.
beat('Where the wind went','no_wind',
 [[0,'ready'],[.6,'bend-deep'],[1.8,'ready'],[2.8,'wave-out'],[4,'shrug-rise'],[5.2,'arms-rise'],[5.9,'bend'],[7,'arms-rise'],[7.7,'bend'],[8.9,'wide'],[9.8,'bend'],[12,'lower-seat'],[12.3,'head-down'],[15,'gaze'],[16.2,'ready'],[17,'high'],
  [18.2,'half-reach'],[18.9,'high'],[23.2,'lower-seat'],[23.5,'rest'],[25.4,'gaze'],[26.6,'ready'],[27.3,'wave'],[28.6,'shrug-rise'],[30,'ready']],
 [[1.1,'pole-plant'],[3,'huh'],[4.2,'sigh'],[6,'blow'],[7.8,'blow'],[9.9,'blow'],[10.7,'blow'],[11.4,'blow'],[12,'bonk'],[12.8,'sigh'],[14.6,'wind-gust'],[15.2,'huh'],[16.4,'cloth-snap'],[17.1,'laugh'],[18,'wind-gust'],[18.9,'cloth-catch'],
  [19.4,'gasp'],[20,'whoosh'],[21,'wind-gust'],[22.6,'gasp'],[23.2,'bonk'],[23.6,'ouch'],[24,'cloth-snap'],[27.4,'grumble'],[28.7,'sigh']],
 [held('flag',0,.9,.95,.1),rest('flagpole',[[.9,'hand',0,.62,0],[1.2,58,-1,.62,0]],{...sand,close:true}),
  {...go('cloth',[[.9,'hand',0,.6,0],[1.2,62,-15,.6,1.45],[6.2,62,-15,.6,1.45],[6.5,66,-18,.6,1],[7,62,-15,.6,1.45],[8,62,-15,.6,1.45],[8.3,67,-20,.6,.6],[8.9,62,-15,.6,1.45],[10.1,62,-15,.6,1.45],[10.4,67,-21,.6,.2],[10.8,66,-19,.6,.6],
   [11.1,67,-22,.6,.1],[11.4,66,-19,.6,.5],[11.8,67,-22,.6,0],[12.5,62,-15,.6,1.45],[15.4,62,-15,.6,1.45],[16.2,67,-20,.6,.1],[16.8,67,-21,.6,-.2],[17.4,67,-20,.6,.2],[18,67,-21,.6,-.25],[18.5,'hand',0,.6,-.2]]),hangs:true,close:true},
  held('cloth',18.5,22.6,.6,-.5),
  go('cloth',[[22.6,'hand',0,.6,-.5],[23.6,150,-190,.65,2,10],[25.6,420,-150,.6,5],[27.4,700,-210,.45,8]],{hangs:true}),
  blown(6,20,-60,54,-30),blown(7.8,20,-60,56,-30,.8),...[9.9,10.3,10.7,11.1,11.5].map((t,i)=>blown(t,20,-60,56,-28+i%2*-5,1)),...dizzy(12.2,14.9),
  ...[[14.6,1.2],[15.8,1.6],[17.6,2],[19,2.2],[20.4,2.2]].map(([t,size])=>go('dust',[[t,-300,-5,size*1.4,0],[t+1.5,330,-12,size*2.1,0]],steady)),
  go('paper',[[14.9,-330,-70,.8,0],[16.4,400,-110,.8,9]],steady),go('bird',[[19.6,-330,-150,.7,.3],[21.6,480,-190,.7,-.2]],{...steady,flip:1}),oops(15.2),oops(19.3),pop('dust',23.25,8,-3,1.7)],
 {body:[[0,0,0],[12,0,0],[18.9,0,0],[19.4,14,-22],[20,70,-70],[20.7,128,-104],[21.3,122,-142],[21.9,56,-150],[22.6,6,-128],[23.2,-6,0],[26.6,-6,0],[27.2,0,0]],palm:{prop:'flag',scale:.95,angle:.1},safetyLimit:120});

// The wind tears the sail from his hands and leaves him its rope. A crab moves in under it, and then both of them pull.
const tent=[[5.1,-112,-22,.95,-6.28],[9.2,-112,-22,.95,-6.28],[9.7,-92,-22,.95,-6.23],[10.1,-92,-22,.95,-6.23],[10.6,-110,-22,.95,-6.3],[11,-110,-22,.95,-6.3],
  [11.5,-88,-22,.95,-6.22],[11.9,-88,-22,.95,-6.22],[12.4,-114,-22,.95,-6.32],[12.8,-114,-22,.95,-6.32],[13.3,-95,-23,.95,-6.2],[13.6,-97,-22,.95,-6.25],[13.9,-94,-23,.95,-6.19],[14.2,-97,-22,.95,-6.25],[14.5,-93,-23,.95,-6.18]];
beat('The missing sail','sail_tug',
 [[0,'ready'],[.9,'offer'],[2.2,'high'],[3.5,'reach'],[4.2,'wide',-1],[5.6,'scan',-1],[7.8,'scratch-head',-1],[8.6,'pull-reach',-1],[9.2,'pull-heave',-1],[10.1,'pull-reach',-1],[11,'pull-heave',-1],
  [11.9,'pull-reach',-1],[12.8,'pull-heave',-1],[14.7,'lower-seat',-1],[14.95,'rest',-1],[16.6,'crouch',-1],[17.6,'offer',-1],[18.8,'high',-1],[20.4,'ready',-1]],
 [[1,'cloth-snap'],[2.6,'cloth-snap'],[3.3,'wind-gust'],[3.6,'gasp'],[5.1,'cloth-catch'],[6,'crab-walk'],[7.6,'crab-pinch'],[7.9,'huh'],[9.2,'strain'],[9.3,'rope-creak'],[10.2,'crab-pinch'],
  [11,'strain'],[11.1,'rope-creak'],[12,'crab-pinch'],[12.8,'strain'],[13.4,'rope-creak'],[14.1,'crab-pinch'],[14.6,'cloth-snap'],[14.95,'bonk'],[16.9,'cloth-catch'],[17.8,'laugh'],[18.9,'crab-castanet']],
 [held('sail',0,3.4,.95,.1),
  go('crab',[[5.4,-236,28,.7,0],[7.2,-166,-4,.9,0],[7.6,-143,-4,.9,0],[7.8,-143,-9,.9,.1],[8,-143,-4,.9,0],[9.2,-143,-4,.9,0],[9.7,-123,-4,.9,.12],[10.1,-123,-4,.9,.12],[10.6,-141,-4,.9,-.12],[11,-141,-4,.9,-.12],
   [11.5,-119,-4,.9,.12],[11.9,-119,-4,.9,.12],[12.4,-145,-4,.9,-.12],[12.8,-145,-4,.9,-.12],[13.3,-126,-4,.9,.12],[14.5,-124,-4,.9,.15],[15.1,-152,-4,.9,-3.1,22],[16.2,-152,-4,.9,-3.1],[16.7,-152,-4,.9,-6.28,8],
   [18.8,-152,-4,.9,-6.28],[19.1,-152,-10,.9,-6.2],[19.4,-152,-4,.9,-6.28]],sand),
  go('sail',[[3.4,'hand',0,.95,.1],[3.7,34,-112,.95,-.3],[4.1,-14,-138,.95,-1.8],[4.6,-72,-84,.95,-4.3],...tent,[15,-60,-22,.95,-6.4],[16.7,-60,-22,.95,-6.4],[17.2,-38,-22,.95,-6.3],[17.5,'hand',0,.95,-6.18]],{id:'sail',g:'ground'}),
  held('sail',17.5,21,-.95,.1),
  {line:['sail:sheet','hand',3.5,5.2,12],rope:1},{line:['sail:sheet','hand',5.2,9,16],rope:1},{line:['sail:sheet','hand',9,14.6,1],rope:1},{line:['sail:sheet',[-14,-1],14.6,17.2,6],rope:1},
  oops(3.7),pop('dust',14.95,8,-3,1.3)],
 {body:[[0,0,0],[9.2,0,0],[9.6,6,0],[10.1,6,0],[10.6,-6,0],[11,-6,0],[11.5,6,0],[11.9,6,0],[12.4,-9,0],[12.8,-9,0],[13.3,2,0],[14.6,4,0],[14.95,14,0],[16.6,10,0],[17.6,0,0]],
  palm:{prop:'sail',scale:.95,angle:.1},pack:21});

beat('Paper tide','paper_fleet',
 [[0,'crouch'],[1,'sit'],[2.6,'offer'],[3.4,'crouch'],[4.6,'scan'],[5.4,'sit'],[6.4,'crouch'],[7.6,'high'],[8.8,'wave'],[9.8,'wide'],
  [10.9,'reach'],[11.9,'listen'],[13,'scan'],[14.2,'ready']],
 [[1,'paper'],[1.6,'paper'],[2.2,'paper'],[3.7,'skip'],[5.4,'paper'],[6.8,'skip'],[7.6,'laugh'],[9.3,'fin'],[9.8,'gasp'],[10.6,'splash-big'],
  [11.9,'sigh'],[13,'jelly-low']],
 [held('paper',0,1.8,.9),held('boat',1.8,3.5,.9),
  go('boat',[[3.5,'hand',0,.9,0],[4.2,74,24,.9,.1,12],[10.5,156,32,.8,-.05],[10.9,158,44,.8,1.2]],sea),
  held('paper',5,5.9,.9),held('boat',5.9,6.6,.9),
  go('boat',[[6.6,'hand',0,.9,0],[7.3,70,26,.9,.1,12],[14.5,190,36,.7,0],[16.5,240,40,.6,0]],sea),
  go('fin',[[8.6,320,40,.7,0],[10.5,162,34,1,0],[12,60,40,.9,0],[13.6,-60,48,.6,0]],{...sea,flip:1}),
  pop('splash',10.55,158,32,1.5,.8),oops(9.8),
  go('jelly',[[12.4,250,10,.5,0],[13.4,246,-24,.9,0],[16.4,296,-30,.7,0]],{...lit,fade:[15.6,16.4]})],
 {palm:{prop:'paper',scale:.9,angle:0}});

// The sea does not want his letter, the other way round the world it finds him again, and a whale has it stuck in its nose.
beat('Dear mainland','dear_mainland',
 [[0,'ready'],[.6,'windup'],[1.3,'release'],[1.9,'scan'],[3.5,'wide'],[4.4,'bend-deep'],[5.2,'ready'],[5.8,'windup'],[6.5,'throw-through'],[7.1,'scan'],[8.6,'bend'],[9.1,'lower-seat'],[9.5,'head-down'],[11.2,'bend-deep'],[12,'ready'],...twirl(12.6,14,.35),...twirl(14,15.4,.23),
  [15.4,'release'],[16,'wide'],[16.8,'high'],[17.6,'wide'],[18.6,'scan'],[20.2,'huh'],[21.5,'wake-seat'],[25.4,'gaze'],[26.1,'ready'],[27.1,'bend-deep'],[27.9,'ready'],[28.5,'bend'],[29.5,'wave'],[31.2,'high'],[32.4,'ready']].map(([t,p,...f])=>[t,p==='huh' ? 'scan' : p,...f]),
 [[1.3,'whoosh'],[2.1,'bottle'],[3.3,'boot-water'],[3.6,'huh'],[4.8,'bottle'],[6.5,'whoosh'],[7.4,'hum'],[8,'whoosh'],[8.6,'bonk'],[8.9,'ouch'],[11.3,'grumble'],[12.7,'strain'],[14,'strain'],[15.4,'whoosh'],[16.8,'laugh'],[17.4,'bonk-far'],[18.4,'whale'],[19.6,'whale-song'],[20.6,'whale-spout'],[21.5,'bonk'],[21.7,'splash-big'],
  [23,'drip'],[23.6,'drip'],[25.6,'sigh'],[26.6,'turtle'],[27.6,'bottle'],[29.8,'hey'],[31.3,'laugh']],
 [held('bottle',0,1.3,.85),
  go('bottle',[[1.3,'hand',0,.85,0],[2.1,120,30,.75,6,40],[2.6,110,30,.75,7],[3.3,46,2,.85,7.8],[4.4,40,-4,.85,7.8],[4.8,'hand',0,.85,6.28]],sea),held('bottle',4.8,6.5,.85),
  go('bottle',[[6.5,'hand',0,.85,0],[7.5,420,-190,.5,8]]),
  go('bottle',[[7.6,-760,-170,.6,0],[8.6,-6,-86,.85,14],[9.2,46,-5,.85,17.2,16],[11.2,46,-5,.85,17.2],[11.6,'hand',0,.85,18.85]],{...sand,close:true}),held('bottle',11.6,12.48,.85),whirl('bottle',.85,[[12.6,14,.35],[14,15.4,.23]]),held('bottle',15.3,15.4,.85),
  go('bottle',[[15.4,'hand',0,.85,0],[16.9,240,-250,.4,9],[17.4,176,-30,.5,12]]),
  go('whale',[[17.6,200,34,.85,0],[18.8,176,20,1,0],[19.6,176,14,1,-.12],[20.4,176,22,1,.05],[20.7,176,10,1.02,-.2],[21.6,176,20,1,0],[23.4,186,22,1,0],[25.4,330,44,.75,.3]],{fade:[24.5,25.4]}),
  go('spray',[[20.55,172,-6,.3,0],[20.8,172,-8,1.7,0],[21.5,172,-8,1.7,0],[21.8,172,-4,.2,0]]),
  go('bottle',[[20.6,172,-30,.6,0],[21,130,-210,.7,4],[21.5,0,-88,.85,9],[22.2,52,-5,.85,14.1,24],[27.4,52,-5,.85,14.1],[27.8,'hand',0,.85,12.56]],{...sand,close:true}),
  go('splash',[[21.1,90,-190,.8,0],[21.6,2,-70,2,0],[22,-10,-6,2.4,0]],{fade:[21.7,22]}),
  held('bottle',27.8,28.9,.85),
  ...carrying(rest('turtle',[[25.4,250,40,.8,0],[27.7,96,0,1.25,0],[28.4,76,-4,1.25,0],[29.7,76,-4,1.25,0],[35.2,280,38,.85,0]],{...sand,close:true}),turtle=>riding('bottle',.85,turtle,29.3,35.2,{sink:5,turn:.3,before:[[28.9,'hand',0,.85,0]],until:35.2})),
  ...[22.8,23.2,23.6,24].map((t,i)=>go('drop',[[t,-44+i*9,-16,.9,0],[t+.4,-44+i*9,-3,1.1,0]])),oops(8.7),...dizzy(9.5,11),pop('dust',9.15,8,-3,1),theirs(18.9,182,-32),pop('dust',21.95,-20,-3,1.6)],
 {lies:[[21.9,25.2,'belly']],moves:[[26.2,16,.8]],body:[[0,0,0],[15.4,0,0],[15.8,8,0],[16.2,-6,0],[16.6,0,0],[21.5,0,0],[21.9,-26,0,14],[26.21,-26,0],[26.3,0,0]],palm:{prop:'bottle',scale:.85,angle:0},safetyLimit:120});

beat('Tide lamp','tide_fireflies',
 [[0,'scan'],[2.2,'crouch'],[3.4,'offer'],[4.6,'listen'],[5.4,'high'],[6.6,'wide'],[8.2,'scan'],[9.4,'wave'],[10.4,'offer'],[11.8,'high'],
  [13,'crouch'],[14,'wave'],[15,'ready']],
 [[.6,'bottle'],[3.4,'jelly-low'],[4.6,'hum'],[5.3,'cork-pop'],[5.8,'jelly-high'],[6.6,'jelly-chord'],[8.2,'gasp'],[10.4,'bell'],[11.2,'jelly-high'],
  [11.9,'bottle-cap'],[13.4,'bottle'],[14,'sigh']],
 [go('bottle',[[0,210,40,.7,.8],[1.9,40,-2,.95,.9],[2.5,38,-4,.95,.9],[2.85,38,-4,.95,.9],[3.3,'hand',0,.95,0]],sea),
  held('bottle',3.3,13.4,.95),go('bottle',[[13.4,'hand',0,.95,0],[14.4,96,28,.85,.5,12],[17,230,42,.6,.8]],sea),
  go('spark',[[0,210,40,1.6,0],[1.9,40,-2,2.2,0],[2.5,38,-4,2.2,0],[2.85,38,-4,2.2,0],[3.3,20,-8,2.2,0],[3.5,26,-54,2.2,0],[5.3,26,-54,2.6,0]],lit),
  ...[0,1,2,3,4].map(i=>go('spark',[[5.4+i*.12,21,-84,.7,0],[6.6+i*.15,12+i*14,-118+i%2*20,1.1,0],[7.8+i*.15,-40+i*18,-96-i%3*14,1.1,0],
   [9+i*.15,34-i*20,-100+i%2*26,1.1,0],[10.2+i*.15,10+i*9,-72-i%3*13,1.1,0],[11.5+i*.12,24,-76,.8,0]],lit)),
  go('spark',[[11.7,21,-76,1.4,0],[13,21,-76,2.6,0],[13.4,20,-8,2.4,0],[14.4,96,26,2,0],[17,230,40,1.3,0]],lit)]);

// ------------------------------------------------------------------ workshop

// Every blow on his end goes to the other end, and there is a coconut on it.
beat('Raft repairs','raft_repairs',
 [[0,'crouch'],[1.2,'raise'],[1.8,'strike'],[2.8,'raise'],[3.4,'strike'],[4.4,'ready'],[5.6,'crouch'],[6.2,'raise'],[7,'strike'],[7.6,'crouch'],[8.2,'ready'],[8.8,'scan'],[10.8,'shrug-rise'],[12,'crouch'],[13.6,'lower-seat'],[13.9,'head-down'],[16.2,'raise'],[16.6,'strike'],[17,'raise'],
  [17.4,'strike'],[17.8,'high'],[18.4,'wide'],[18.9,'high'],[19.4,'wide'],[19.9,'high'],[20.6,'ready'],[21.6,'bend-deep'],[22.4,'ready'],[23,'windup'],[23.8,'bend-deep'],[24.6,'ready'],[25.4,'high'],[26.4,'ready'],[27.3,'bend-deep'],[28.4,'wake-seat'],[32.6,'lower-seat'],[33.6,'cupped'],[36,'ready']],
 [[.7,'wood-thump'],[1.85,'hammer'],[2.1,'coconut'],[3.45,'hammer'],[4,'coconut'],[4.6,'huh'],[7.05,'hammer'],[7.2,'whoosh'],[8.4,'huh'],[11,'grumble'],[12.4,'falling'],[13.55,'bonk'],[13.8,'coconut'],[14,'ouch'],[16.1,'grumble'],[16.65,'hammer'],[17.45,'bonk'],[17.8,'ouch'],
  [18.9,'ouch'],[19.2,'splash-big'],[22,'coconut-lift'],[23.9,'coconut'],[24.1,'pour'],[25.5,'laugh'],[27.7,'whoosh'],[27.95,'bonk'],[28.2,'ouch'],[33,'sigh'],[34,'slurp'],[34.9,'slurp'],[35.6,'laugh']],
 [held('hammer',0,17.8,.95,-.3),
  rest('plank',[[0,52,-5,1.1,.34],[1.8,52,-5,1.1,.34],[1.87,52,-7,1.1,.12],[2.15,52,-5,1.1,.34],[3.4,52,-5,1.1,.34],[3.47,52,-8,1.1,.02],[3.8,52,-5,1.1,.34],[7,52,-5,1.1,.34],[7.07,52,-10,1.1,-.2],[7.5,52,-5,1.1,.34],[16.6,52,-5,1.1,.34],[16.67,52,-8,1.1,.05],[16.95,52,-5,1.1,.34],
   [17.4,52,-5,1.1,.34],[23.8,52,-5,1.1,.34],[23.9,52,-4,1.1,.44],[27.6,52,-4,1.1,.44],[27.95,34,-34,1.1,-1.35],[28.5,34,-34,1.1,-1.35],[29.1,56,-4,1.1,.44]],{...beached,close:true}),
  go('coconut',[[0,66,-15,.85,0],[1.82,66,-15,.85,0],[2.1,67,-34,.85,.6],[2.4,66,-15,.85,1],[3.42,66,-15,.85,1],[3.75,68,-86,.85,2],[4.2,66,-15,.85,3],[7.02,66,-15,.85,3],[7.7,70,-440,.85,9]],{...beached,on:'plank',close:true}),
  rest('coconut',[[12.9,8,-440,.85,0],[13.55,8,-66,.85,3],[13.95,-40,-6,.85,5,22],[21.8,-40,-6,.85,5]],{...sand,close:true,until:21.8}),
  go('coconut',[[21.8,-40,-6,.85,5],[22.1,'hand',0,.85,6.28]],{close:true}),held('coconut',22.1,23.85,.85),
  go('coconut',[[23.85,'hand',0,.85,0],[24.1,40,-13,.85,.4],[24.5,28,-6,.85,1.2],[33,28,-6,.85,1.2],[33.4,'hand',0,.85,0]],{...sand,close:true}),held('coconut',33.4,99,.85),
  go('hammer',[[17.8,'hand',0,.95,.1],[19.1,190,30,.95,14,120],[19.5,196,60,.9,14]],{fade:[19.2,19.5]}),pop('splash',19.15,190,30,1.6),
  ...shower('drop',23.95,40,-16,1,34,34,.7),...shower('drop',34,20,-40,.6,10,4,.5),pop('dust',1.86,40,-3,.6),pop('dust',3.46,40,-3,.7),pop('dust',7.06,40,-3,1.1),pop('dust',16.66,40,-3,.7),oops(4.4),oops(13.6),oops(17.5),...dizzy(14.1,16),pop('dust',28.4,-20,-3,1.8),...dizzy(29,31.5)],
 {lies:[[28.35,31.6,'chest']],moves:[[26.6,10,.5]],body:[[0,0,0],[17.8,0,0],[18.1,6,-13],[18.4,10,0],[18.65,2,-14],[18.9,-6,0],[19.15,0,-14],[19.4,6,0],[19.7,0,-12],[20,0,0],[25.4,0,0],[25.7,0,-8],[26,0,0],[27.3,0,0],[27.65,14,-4,14],[27.9,14,-4],[28.35,-30,0,16],[31.6,-30,0],[36,-30,0]],
  palm:{prop:'hammer',scale:.95,angle:-.3},safetyLimit:120});

// It only has to be level. Two shells and a pebble cannot do it. A turtle can, but it had plans of its own.
beat('The raft shim','spirit_level',
 [[0,'crouch'],[1.2,'ready'],[1.8,'bend-deep',-1],[2.5,'ready'],[2.8,'half-reach'],[3.6,'wide'],[4.3,'high'],[4.8,'wide'],[5.4,'lower-seat'],[6.1,'crouch'],[7,'bend-deep'],[7.6,'ready'],[7.9,'half-reach'],[8.7,'scan'],[9.6,'wide'],[10.6,'lower-seat'],[11,'rest'],[14,'gaze'],[15,'lower-seat'],[15.6,'bend-deep'],[16.2,'half-reach'],[17,'ready'],[17.4,'high'],[18.3,'arms-rise'],
  [18.9,'wide'],[20.2,'high'],[21.4,'wide'],[22.4,'tree'],[24.2,'wide'],[25,'bend-deep'],[25.7,'high'],[26.6,'wide'],[27.3,'lower-seat'],[27.9,'head-down'],[29,'wake-seat'],[29.8,'ready'],[30.6,'wave'],[32.2,'ready']],
 [[.7,'wood-thump'],[2.1,'coconut-lift'],[3.2,'wood-thump'],[3.5,'coconut-roll'],[4.1,'bonk'],[4.3,'ouch'],[5.8,'wood-thump'],[7.3,'coconut-lift'],[8.3,'coconut'],[8.8,'coconut-roll'],[9.3,'coconut'],[9.7,'grumble'],[11.4,'sigh'],[12.6,'turtle'],[13.4,'wood-thump'],[14.1,'huh'],[16.85,'coconut'],[17.4,'laugh'],[18.8,'wood-thump'],[19.2,'gasp'],[20.2,'laugh'],[21.6,'boot-water'],
  [22.6,'hum'],[24.2,'splash-big'],[25.4,'coconut-lift'],[25.8,'laugh'],[26.9,'whoosh'],[27.3,'bonk'],[27.8,'coconut'],[28,'ouch'],[29.4,'turtle'],[30.7,'hey'],[31.4,'laugh']],
 [held('plank',0,.6,1.1,-.2),rest('pebble',[[0,60,-3,.9,0],[12.7,60,-3,.9,0],[13.3,128,-7,.9,6.28,12]],{...beached,close:true}),
  go('shell',[[5.5,'hand',0,.5,0],[5.85,44,-4,.55,0],[12.6,44,-4,.55,0],[13.2,150,-8,.55,7,24],[35,150,-8,.55,7]],{...sand,close:true}),held('shell',4.95,5.5,.5),
  rest('turtle',[[11.4,240,32,1,0],[13.2,64,-4,1.6,0],[18.8,64,-4,1.6,0],[19.1,64,-1,1.6,0],[19.4,64,-4,1.6,0],[22.4,236,34,1.6,0],[23.2,250,38,1.6,0],[24.9,160,12,1.6,0],[25.4,160,12,1.6,0],[26.6,64,0,1.6,0],[26.75,62,-4,1.6,0],[29,62,-4,1.6,0],[33.5,280,36,1.1,0]],{...sand,close:true}),
  rest('plank',[[.6,'hand',0,1.1,-.2],[.95,60,-15,1.25,.2],[5.6,60,-15,1.25,.2],[5.9,60,-15,1.25,.47],[12.9,60,-15,1.25,.47],[13.3,64,-33,1.25,.34],[18.8,64,-33,1.25,.34],[19.1,64,-30,1.25,.34],[19.4,64,-33,1.25,.34],[22.4,236,5,1.25,.34],[23.2,250,9,1.25,.34],[24.9,160,-21,1.25,.34],[25.4,160,-21,1.25,.34],[26.6,64,-29,1.25,.34],[26.75,62,-33,1.25,.34],[29,62,-33,1.25,.34],[33.5,280,12,.9,.34]],{on:'turtle',close:true,...sand}),
  rest('coconut',[[0,-34,-6,-.7,0],[1.9,-34,-6,-.7,0],[2.2,'hand',0,-.7,0]],{...beached,close:true,until:2.2}),held('coconut',2.2,3.15,.7),
  go('coconut',[[3.15,'hand',0,.7,0],[3.3,56,-27,.7,0],[3.75,44,-26,.7,-1.4],[4.05,33,-6,.7,-3],[7.1,33,-6,.7,-3],[7.4,'hand',0,.7,-6.28]],{...sand,close:true}),held('coconut',7.4,8.25,.7),
  go('coconut',[[8.25,'hand',0,.7,0],[8.45,58,-27,.7,0],[8.8,74,-25,.7,1.2],[9.2,88,-6,.7,2.6],[9.8,96,-6,.7,3.4],[12.3,96,-6,.7,3.4],[13.1,40,-6,.7,0],[15.75,'hand',0,.7,0]],{...sand,close:true}),held('coconut',15.75,16.6,.7),
  // On board, in front of him.
  rest('coconut',[[16.6,'hand',0,.7,0],[16.85,78,-46,.7,0],[18.8,78,-46,.7,0],[19.1,78,-43,.7,0],[19.4,78,-46,.7,0],[22.4,250,-8,.7,0],[23.2,264,-4,.7,0],[24.9,174,-30,.7,0],[25.1,174,-30,.7,0]],{...sand,on:'plank',close:true,until:25.1}),held('coconut',25.1,26.7,.7),
  go('coconut',[[26.7,'hand',0,.7,0],[27.2,20,-150,.7,-4],[27.8,8,-66,.7,-6],[28.4,-40,-6,.7,-9,20],[28.9,-52,-6,.7,-10]],{...sand,close:true}),
  ...[21.2,22,22.8,23.6,24.4].map((t,i)=>pop('splash',t,[150,206,240,212,160][i],[18,32,40,36,26][i],1.1)),oops(4.2),theirs(14.1,92,-44),oops(19.2),pop('dust',27.35,-6,-3,1.5),...dizzy(28.1,29),pop('dust',13.2,64,-3,1.4)],
 {body:[[0,0,0],[18.3,0,0],[18.8,60,-38,26],[19.1,60,-35],[19.4,60,-38],[22.4,232,0],[23.2,246,4],[24.9,156,-22],[25.4,156,-22],[26.6,60,-34],[27.3,0,0,36]],safetyLimit:120});

beat('Leak test','leak_plug',
 [[0,'crouch'],[1,'high'],[2.2,'scan'],[3,'wide'],[4,'crouch'],[5.1,'high'],[6.2,'listen'],[7,'crouch'],[8.6,'offer'],[9.6,'high'],
  [11,'wave'],[12,'crouch'],[13.4,'ready']],
 [[.5,'bucket'],[.9,'pour'],[1.4,'drip'],[1.9,'drip'],[2.4,'drip'],[3,'grumble'],[4.4,'shell'],[5.4,'drip'],[5.9,'drip'],[6.2,'huh'],
  [7.1,'crab-walk'],[8,'crab-pinch'],[9.6,'laugh'],[11,'bucket'],[12.3,'bucket-tip'],[12.9,'crab-walk']],
 [go('shell',[[0,46,-5,.6,0],[4,46,-5,.6,0],[4.5,'hand',4,.4,0]],beached),held('shell',4.5,12.3,.4,0,[0,9]),
  go('crab',[[5.6,190,28,.7,0],[7.2,48,-4,.8,0],[7.6,46,-4,.8,0],[8.2,'hand',1.5,.6,0]],{...sand,flip:1}),
  held('crab',8.2,12.3,-.6,0,[0,12]),
  held('bucket',0,12.3,1),
  go('bucket',[[12.3,'hand',0,1,0],[12.7,40,-8,1,1.5],[13,40,-8,1,1.5],[13.4,'hand',0,1,0]],sand),held('bucket',13.4,15,1),
  ...[[1.1,21,-64],[1.45,21,-64],[1.8,21,-64],[2.3,-11,-20],[2.55,-11,-20],[2.85,-11,-20],[3.2,33,-50],[3.55,33,-50],
   [5.3,21,-62],[5.7,21,-62],[6.35,12,-14],[6.7,12,-14]].map(([t,x,y])=>go('drop',[[t,x,y,1,0],[t+.42,x,-4,1.3,0]])),
  go('crab',[[12.3,'hand',1.5,.6,0],[12.6,60,-4,.7,0],[12.9,72,-4,.8,0],[15.4,200,30,.7,0]],{...sand,flip:1}),love(9.8,36,-74)],
 {palm:{prop:'bucket',scale:1,angle:0},pack:14.3});

beat('The heavy tug','tiny_catch',
 [[0,'windup'],[.8,'release'],[1.7,'ready'],[3.3,'pull-reach'],[4,'pull-heave'],[4.9,'pull-reach'],[5.6,'pull-heave'],[6.5,'pull-reach'],[7.3,'pull-heave'],[8.35,'lower-seat'],[8.6,'rest'],
  [10.7,'lower-seat'],[11.5,'bend-deep'],[12.3,'offer'],[13.6,'high'],[14.9,'windup'],[15.7,'release'],[16.6,'scan'],[18,'bend'],[18.4,'lower-seat'],[19.3,'ready']],
 [[.8,'cast-line'],[1.4,'bobber'],[2.9,'bobber'],[3.2,'gasp'],[3.4,'rope-creak'],[4,'strain'],[4.9,'reel-line'],[5.6,'strain'],[6.5,'rope-creak'],[7.3,'strain'],[8.2,'line-twang'],[8.3,'splash-big'],
  [8.6,'bonk'],[9.4,'fish-wriggle'],[10.4,'huh'],[11.3,'fish-wriggle'],[13.6,'laugh'],[14.3,'fin'],[14.8,'gasp'],[15.7,'whoosh'],[16.5,'splash-big'],[17,'sigh']],
 [{...held('rod',0,10.8,1.06,.55),id:'rod'},
  // He sticks it in the sand to have his hands free.
  rest('rod',[[10.8,'hand',0,1.06,.55],[11.3,28,-13,1.06,-.36],[18.6,28,-13,1.06,-.36],[18.9,'hand',0,1.06,-.3]],{...sand,close:true,until:18.9}),held('rod',18.9,24,1.06,.3),
  {p:'bobber',id:'float',g:'water',until:8.3,k:[[.8,70,-60,1,0],[1.4,116,30,1,0,30],[2.8,116,30,1,0],[2.95,117,37,1,.2],[3.1,116,31,1,0],[3.3,122,37,1,0],[3.9,142,36,1,0],[4.1,142,36,1,0],[4.7,124,32,1,0],
   [4.9,124,32,1,0],[5.4,144,37,1,0],[5.7,144,37,1,0],[6.3,122,32,1,0],[6.5,122,32,1,0],[7.1,146,38,1,0],[7.4,146,38,1,0],[8.1,112,28,1,0],[8.3,108,22,1,0]]},
  tied('rod:top','float',.8,3.2,5),tied('rod:top','float',3.2,8.3,1),
  go('fish',[[8.3,110,22,.45,0],[9.2,42,-5,.45,7,80],[9.9,42,-5,.45,6.6],[10.1,43,-9,.45,6],[10.3,42,-5,.45,6.4],[11.7,42,-5,.45,6.28],[12.1,'hand',0,.45,6.4]],{...sand,close:true}),
  held('fish',12.1,15.7,.45,.2),
  go('fin',[[12.6,250,44,.8,0],[14.2,140,32,1.6,0],[16.4,128,34,1.9,0],[19.2,290,50,1,0]],{...sea,flip:1}),
  go('fish',[[15.7,'hand',0,.45,0],[16.5,118,22,.45,5,30]]),pop('splash',8.35,110,26,1.3),pop('splash',16.45,118,28,1.5),oops(3.15),oops(14.75),pop('dust',8.65,-14,-2,1.4)],
 {body:[[0,0,0],[3.3,0,0],[3.9,18,0],[4.1,18,0],[4.6,7,0],[4.9,7,0],[5.4,22,0],[5.7,22,0],[6.2,8,0],[6.5,8,0],[7.1,24,0],[7.4,24,0],[8.1,6,0],[8.6,-10,0]],
  palm:{prop:'rod',scale:1.06,angle:.48},pack:20.2});

beat('Three skips','skipped_back',
 [[0,'ready'],[.6,'windup'],[1.3,'release'],[1.8,'scan'],[3.2,'high'],[4.2,'crouch'],[5,'windup'],[5.7,'release'],[6.2,'scan'],[7.4,'wide'],
  [8.4,'scan'],[9.4,'wide'],[10.2,'crouch'],[11.4,'offer'],[12.6,'wave'],[13.8,'ready']],
 [[1.3,'whoosh'],[1.9,'skip'],[2.4,'skip'],[2.8,'skip'],[3.2,'laugh'],[5.7,'whoosh'],[6.3,'splash-big'],[7.4,'grumble'],[8.2,'skip'],[8.6,'skip'],
  [8.95,'skip'],[9.35,'bonk'],[9.5,'ouch'],[11.4,'huh'],[12.2,'turtle'],[12.6,'laugh']],
 [held('shell',0,1.3,.65),
  go('shell',[[1.3,'hand',0,.65,0],[1.9,98,26,.6,4,14],[2.4,140,30,.55,8,16],[2.8,172,33,.5,11,10],[3.2,196,36,.4,14,6]]),
  ...[[1.88,98,28,.6],[2.38,140,32,.5],[2.78,172,35,.4],[3.2,196,38,.4],[8.18,170,34,.4],[8.58,126,30,.5],[8.93,86,26,.6]].map(args=>pop('splash',...args)),
  go('shell',[[0,47,-3,.65,0],[4.2,47,-3,.65,0],[4.7,'hand',0,.65,0],[5,-23,-69,.65,0]],beached),held('shell',5,5.7,.65),
  go('shell',[[5.7,'hand',0,.65,0],[6.3,84,28,.65,5,20]]),pop('splash',6.28,84,28,1.5,.8),
  go('shell',[[7.8,210,36,.4,0],[8.2,170,32,.5,-3,10],[8.6,126,28,.6,-6,14],[8.95,86,22,.65,-9,14],[9.35,2,-66,.7,-13,10],[9.9,28,-5,.7,-16,10],
   [10.4,28,-5,.7,-16],[11.2,20,-8,.7,-18.85],[11.5,26,-54,.7,-18.85]]),
  held('shell',11.5,19,.7),
  go('turtle',[[7,260,42,.7,0],[8,214,38,.8,0],[12.2,150,34,.95,0],[13,150,32,.95,-.15],[13.4,150,34,.95,0],[16.5,270,44,.7,0]],{...sea,flip:1}),oops(9.4)],
 {palm:{prop:'shell',scale:.65,angle:0}});

// ------------------------------------------------------------------ food and fire

beat('Supper for two','supper_for_two',
 [[0,'crouch'],[1.2,'sit'],[2.4,'reach'],[3.4,'sit'],[4.4,'listen'],[5.4,'sit'],[6.6,'offer'],[7.8,'wide'],[8.8,'sit'],[10.4,'scan'],[11.4,'crouch'],
  [12.4,'offer'],[13.4,'high'],[14.6,'ready']],
 [[.6,'fire'],[1.2,'pan-sizzle'],[3,'pan-flip'],[3.5,'pan-sizzle'],[4.4,'crab-walk'],[5.4,'hum'],[6.9,'fish'],[7.6,'crab-walk'],[7.8,'huh'],
  [8.8,'sigh'],[10.2,'crab-walk'],[12,'coin'],[13.4,'laugh']],
 [held('pan',0,15.6,.95,.05),
  rest('fire',[[0,58,-2,.9,0]],{...beached,eaten:lighting(.15,.6)}),rest('flame',[[.4,58,-12,.3,0],[.8,58,-14,1.1,0]],lit),
  held('fish',0,2.9,.7,0,[-9,-4]),go('fish',[[2.9,53,-46,.7,0],[4.05,24,-28,.7,6.28,56]]),held('fish',4.05,6.8,.7,0,[-9,-4]),
  go('crab',[[3.4,210,28,.75,0],[5.2,92,-4,.95,0],[7.4,92,-4,.95,0],[9.6,212,24,.75,0],[9.8,212,24,.75,0],[11.4,30,10,.95,0],[13.4,34,10,.95,0],
   [13.8,34,3,.95,.2],[14.2,34,10,.95,0],[17,220,30,.7,0]],{...sand,flip:1}),
  go('fish',[[6.8,38,-53,.7,0],[7.4,90,-18,.7,.3,16],[9.6,210,10,.6,.1]]),
  go('shell',[[9.8,212,12,.6,0],[11.4,26,-4,.75,0],[12,20,-10,.75,0],[12.5,38,-54,.75,0]]),held('shell',12.5,15.6,.75,0,[-9,-5]),
  go('puff',[[1.4,58,-34,.3,0],[3,66,-80,.8,0]],{fade:[2.2,3]}),love(13.5,34,-14)],
 {palm:{prop:'pan',scale:.95,angle:.05},pack:15.1});

beat('Crosswind supper','smoke_follows',
 [[0,'crouch'],[1,'sit'],[2.2,'point'],[3,'wide'],[3.7,'high'],[6.6,'crouch'],[7.2,'sit'],[8,'wide'],[11.2,'listen'],[12,'reach'],[12.8,'high'],
  [13.8,'wide'],[14.8,'ready']],
 [[.6,'fire'],[1.2,'pan-sizzle'],[2.1,'wind-gust'],[3,'cough'],[3.7,'cough'],[6.6,'pan-sizzle'],[7.2,'wind-gust'],[7.9,'cough'],[11.2,'cough'],
  [12.1,'pour'],[12.3,'fizz'],[12.8,'laugh'],[13.6,'cough']],
 [held('pan',0,16,.95,.05),held('fish',0,12,.7,0,[-9,-4]),held('pancake',12,16,.6,0,[-9,-3]),
  rest('fire',[[0,52,-13,1,0],[2,52,-13,1,0],[2.4,52,-13,1,-.35],[6.6,52,-13,1,-.2],[7.2,52,-13,1,.35],[10.4,52,-13,1,.35],[10.9,52,-13,1,-.35],
   [12.2,52,-13,1,-.3],[12.6,52,-13,1,0]],{...beached,back:true,eaten:[...lighting(.15,.6),...dousing(12.2,.4)]}),
  go('flame',[[.4,52,-21,.3,0],[.8,52,-25,1.2,0],[12.2,52,-25,1.2,0],[12.6,52,-21,.2,0]],{...lit,back:true}),
  ...[2.2,2.7,3.2,3.7,10.9,11.3,11.7].map(t=>go('puff',[[t,44,-46,.5,0],[t+1.3,-10,-74,1.5,-.4]],{fade:[t+.8,t+1.3]})),
  ...[7.2,7.6,8,8.4].map(t=>go('puff',[[t,60,-46,.5,0],[t+1.2,118,-74,1.5,.4]],{fade:[t+.7,t+1.2]})),
  ...[12.4,12.7,13.1].map(t=>go('puff',[[t,52,-36,.8,0],[t+1.5,16,-86,2.2,.3]],{fade:[t+.9,t+1.5]})),
  pop('splash',12.15,52,-28,.9)],
 {moves:[[4.2,118,1.5,1],[9.55,0,1.4]],palm:{prop:'pan',scale:.95,angle:.05},pack:15.5});

beat('Coconut shade','coconut_pillow',
 [[0,'crouch'],[1.5,'lower-seat'],[1.9,'crouch'],[2.3,'lower-seat'],[2.7,'crouch'],[3.2,'ready'],[3.8,'rest',-1],[4.8,'sleep',-1],[8.6,'wake-seat',-1],[9.4,'ready',-1],[10.1,'scan'],[11.4,'ready'],
  [13.1,'bend-deep'],[14.1,'ready'],[14.4,'ready',-1],[15.8,'crouch',-1],[17,'ready',-1],[17.6,'rest'],[18.6,'sleep'],[22.6,'wake-seat'],[23.4,'ready'],[24.1,'rest',-1],[27.4,'ready',-1]],
 [[1.2,'coconut'],[1.55,'sand-scratch'],[2.35,'sand-scratch'],[4,'yawn'],[5.4,'snore'],[7.3,'crab-walk'],[8.2,'coconut-roll'],[8.55,'bonk'],[8.7,'ouch'],[9.5,'huh'],[10.4,'hey'],[13.5,'coconut-lift'],[16.3,'coconut'],
  [19,'snore'],[21.3,'crab-walk'],[22.1,'coconut-roll'],[22.55,'bonk'],[22.7,'grumble'],[24.6,'snore'],[25.8,'laugh'],[27.4,'sigh']],
 [held('coconut',0,.9,.95),
  rest('coconut',[[.9,'hand',0,.95,0],[1.3,47,-6,1,0],[8,47,-6,1,0],[8.9,84,-6,1,6],[13.2,84,-6,1,6],[13.7,'hand',0,1,6.28]],{...sand,close:true,until:13.7,back:[4.8,8.6]}),
  held('coconut',13.7,16.1,1),rest('coconut',[[16.1,'hand',0,-1,0],[16.5,-47,-6,-1,0],[21.9,-47,-6,-1,0],[22.8,-84,-6,-1,-6]],{...sand,close:true,back:[18.6,22.6]}),
  // It goes round him by the water and comes back on the other side.
  rest('crab',[[5.4,170,40,.7,0],[7.5,62,-3,.8,0],[8,56,-3,.8,0],[8.9,104,-3,.8,0],[12.6,104,-3,.8,0],[13.4,128,0,.8,0],[15,124,14,.8,0],[19.4,-40,24,.8,0],[21.3,-68,-3,.8,0],[21.9,-56,-3,.8,0],
   [22.8,-104,-3,.8,0],[23.4,-104,-3,.8,.3]],sand),
  snore(24.4,-104,-20,1.6),snore(26.2,-104,-20,1.6),oops(8.7),oops(22.7)],
 {lies:[[4.8,8.6,'belly'],[18.6,22.6,'chest']],moves:[[11.8,46,1],[14.4,0,1]],palm:{prop:'coconut',scale:.95,angle:0},safetyLimit:120});

// He pays to get past, he pays to get back, and then he sees how one gets rich here.
beat('A very small toll','crab_toll',
 [[0,'ready'],[1,'scan'],[2.2,'wide'],[3,'crouch'],[3.8,'offer'],[5.2,'wave'],[6.2,'ready'],[9.6,'bend-deep'],[10.4,'offer',-1],[12.4,'scan',-1],[13.6,'shrug-rise',-1],[14.6,'ready',-1],[15.4,'high',-1],[16.5,'wake-seat',-1],[18.6,'gaze',-1],[19.2,'ready',-1],[23.2,'scan'],[24.2,'wide'],[24.9,'crouch'],[25.5,'half-reach'],[26.2,'lower-seat'],[30.4,'high'],[31.6,'offer'],[33,'ready']],
 [[1.4,'crab-walk'],[2,'crab-pinch'],[2.2,'huh'],[3.4,'crab-pinch'],[4.9,'shell'],[5.2,'wood-drag'],[5.4,'hey'],[9.9,'coconut-lift'],[10.6,'laugh'],[12.1,'wood-drag'],[12.3,'crab-pinch'],[12.6,'grumble'],[14.9,'crab-castanet'],[15.4,'whoosh'],[15.85,'bonk'],[16.5,'ouch'],[17.1,'coconut-roll'],[17.9,'crab-castanet'],[18.8,'wood-drag'],[19.8,'grumble'],[23.4,'crab-walk'],[24.3,'laugh'],
  [26.8,'coin'],[28,'coin'],[29.2,'coin'],[29.6,'crab-pinch'],[30.4,'laugh']],
 [// What it earns it wears.
  ...carrying(rest('crab',[[0,106,-4,.95,0],[1.6,106,-4,.95,0],[2,106,-10,.95,.2],[2.4,106,-4,.95,0],[3,106,-4,.95,0],[3.4,106,-10,.95,-.2],[3.8,106,-4,.95,0],[11.9,106,-4,.95,0],
   [12.3,106,-10,.95,.2],[12.7,106,-4,.95,0],[14.8,106,-4,.95,0],[15,106,-10,.95,.2],[15.3,106,-4,.95,0],[17.8,106,-4,.95,0],[18,106,-9,.95,-.15],[18.2,106,-4,.95,0],[29.4,106,-4,.95,0],[29.6,106,-12,.95,.2],[29.9,106,-4,.95,0]],{...beached,back:[6.2,9]}),
   crab=>riding('shell',.6,crab,5,36,{sink:3,before:[[4.4,'hand',0,.6,0],[4.7,68,-52,.6,3]],...sand,close:true,back:[6.2,9],until:undefined})),
  rest('plank',[[0,58,-14,1,1.3],[4.9,58,-14,1,1.3],[5.5,50,-5,1,.34],[11.8,50,-5,1,.34],[12.2,58,-14,1,1.3],[18.6,58,-14,1,1.3],[19.2,50,-5,1,.34]],{...beached,back:[6.2,9]}),
  held('shell',0,4.4,.6),
  // The thing he went over for, and what it costs him.
  rest('coconut',[[0,196,-6,.9,0],[9.8,196,-6,.9,0],[10.1,'hand',0,.9,0]],{...beached,close:true,until:10.1}),held('coconut',10.1,15.85,.9),
  rest('coconut',[[15.85,'hand',0,-.9,0],[16.4,96,8,-.9,-3,20],[17.2,88,12,-.9,-3.6],[17.9,82,13,-.9,-4]],{...sand,close:true}),
  // Three customers of his own.
  ...[0,1,2].flatMap(i=>[...carrying(go('crab',[[21.6+i*.3,-260-i*30,34,.6,0],[24+i*.6,-46-i*34,18,.6,0],[26+i*1.2,-46-i*34,18,.6,0],[26.5+i*1.2,14,18,.6,0],[26.8+i*1.2,14,18,.6,0],[31+i*.8,280,38,.55,0]],{...sand,flip:1}),
     crab=>riding('shell',.45,crab,21.6+i*.3,26.5+i*1.2,{sink:3,until:26.5+i*1.2})),
    rest('shell',[[26.5+i*1.2,14,8,.45,0],[26.75+i*1.2,22+i*13,6,.45,.4+i,6]],{...sand,close:true})]),
  oops(2.2),oops(12.7),theirs(29.5,106,-32),pop('dust',16.5,166,-3,1.4),...dizzy(16.9,18.4)],
 {moves:[[6.2,166,1.3],[19.8,0,1]],lies:[[16.5,18.6,'belly']],body:[[0,0,0],[15.4,0,0],[15.85,-50,-40],[16.45,4,0,10],[19.6,4,0],[19.81,0,0]],palm:{prop:'shell',scale:.6,angle:0},safetyLimit:120});

// His castle, his crown, his sign. One visitor cannot read, and when it lets go of his finger the crown has changed heads.
beat('Keep off the castle','crab_king',
 [[0,'ready'],[.7,'bend-deep'],[1.9,'crouch',-1],[2.9,'bend-deep'],[3.3,'ready'],[3.6,'hammer-rebound'],[4.1,'hammer-down'],[4.7,'hammer-rebound'],[5.2,'hammer-down'],[5.8,'hammer-rebound'],[6.3,'hammer-down'],[7,'crouch',-1],
  [7.7,'ready',-1],[10.2,'half-reach',-1],[10.9,'offer',-1],[11.4,'high',-1],[12.1,'ready',-1],[13.6,'offer'],[15,'push-brace'],[15.5,'push-lean'],[16.2,'wide'],[16.8,'ready',-1],[18,'half-reach',-1],[18.7,'high',-1],[19.2,'wide',-1],[19.7,'high',-1],
  [20.2,'wide',-1],[20.7,'high',-1],[21.2,'wide',-1],[21.7,'high',-1],[22.3,'lower-seat',-1],[22.7,'rest',-1],[24.4,'scratch-head',-1],[25.6,'ready',-1],[26.4,'bend-deep',-1],[27.4,'ready',-1],[28,'bend-deep',-1],[29.2,'ready'],[31.2,'rest',-1],[34,'ready']],
 [[1.1,'wood-drag'],[2.4,'wood-thump'],[4.15,'hammer'],[5.25,'hammer'],[6.35,'hammer'],[7.4,'wood-thump'],[10.8,'coin'],[11.5,'laugh'],[12.6,'crab-walk'],[13.6,'hey'],[14.6,'crab-walk'],[15.2,'grumble'],[16.2,'gasp'],[17.2,'sand-crumble'],
  [18.4,'crab-pinch'],[18.7,'ouch'],[19.7,'ouch'],[20.7,'ouch'],[21.7,'whoosh'],[22.3,'bonk'],[22.6,'coin'],[23.4,'crab-castanet'],[24.4,'huh'],[25.7,'gull-land'],[26.4,'sigh'],[27.2,'bird'],[29.4,'crab-pinch'],[31.2,'sigh'],[32,'crab-castanet']],
 [held('sign',0,1,.95,.1),
  rest('sign',[[1,'hand',0,.95,.1],[1.4,44,-21,.95,.05],[4.1,44,-21,.95,.05],[4.18,44,-15.5,.95,.02],[5.2,44,-15.5,.95,.02],[5.28,44,-10,.95,.05],[6.3,44,-10,.95,.05],[6.38,44,-5,.95,.03]],{...sand,close:true}),
  {p:'hammer',...beached,close:true,k:[[0,-40,-3,-1,.2],[2.2,-40,-3,-1,.2],[2.5,'hand',0,-1,0]],until:2.5},held('hammer',2.5,7.3,1,.1),
  rest('hammer',[[7.3,'hand',0,-1,0],[7.6,-40,-3,-1,.2]],{...sand,close:true}),
  rest('castle',[[0,-136,-4,1.15,0],[17.3,-136,-4,1.15,0],[17.4,-136,-4,1.15,.03],[17.6,-136,-4,1.15,0]],{...beached,close:true}),
  go('crown',[[0,-135,-35.5,-.92,0],[10.4,-135,-35.5,-.92,0],[10.75,'hand',0,-.92,0]],{pre:true,on:'castle',close:true}),held('crown',10.75,11.2,.92),worn('crown',11.2,21.9,.92),
  {on:['castle','crab'],...rest('crown',[[21.9,'head',0,-.92,0],[22.7,-136,-46,-.92,6.28,44],[23.2,-136,-46,-.92,6.28],[23.4,-136,-52,-.92,6.43],[23.7,-136,-46,-.92,6.28],[23.9,-136,-52,-.92,6.13],[24.2,-136,-46,-.92,6.28],[27,-136,-46,-.92,6.28],[27.2,-136,-52,-.92,6.43],[27.5,-136,-46,-.92,6.28],
   [29.3,-136,-46,-.92,6.28],[29.5,-136,-53,-.92,6.5],[29.8,-136,-46,-.92,6.28],[32,-136,-46,-.92,6.28],[32.2,-136,-52,-.92,6.43],[32.5,-136,-46,-.92,6.28]])},
  {on:['castle'],...go('crab',[[11.4,240,30,.7,0],[13,96,-3,.85,0],[14.4,96,-3,.85,0],[15.2,70,14,.85,0],[16.4,10,20,.85,0],[17.2,-90,8,.85,0],[17.8,-136,-34,.85,0,10],[18.3,-136,-34,.85,0],[18.55,'hand',0,.85,0]],{...sand,flip:1,close:true})},
  held('crab',18.55,21.7,.85),
  {on:['castle'],...rest('crab',[[21.7,'hand',0,.85,0],[22.4,-136,-34,.85,0,50],[23.2,-136,-34,.85,0],[23.4,-136,-40,.85,.15],[23.7,-136,-34,.85,0],[23.9,-136,-40,.85,-.15],[24.2,-136,-34,.85,0],[27,-136,-34,.85,0],[27.2,-136,-40,.85,.15],[27.5,-136,-34,.85,0],
   [29.3,-136,-34,.85,0],[29.5,-136,-41,.85,.25],[29.8,-136,-34,.85,0],[32,-136,-34,.85,0],[32.2,-136,-40,.85,.15],[32.5,-136,-34,.85,0]],{...sand,flip:1,close:true})},
  rest('bird',[[23.8,-380,-190,.7,0],[25.8,-190,-13,.75,0,10],[27.2,-190,-13,.75,0],[27.35,-190,-20,.75,0],[27.5,-190,-13,.75,0],[32,-190,-13,.75,0],[32.15,-190,-20,.75,0],[32.3,-190,-13,.75,0]],{rests:.45}),
  theirs(13.1,96,-22),oops(16.3),oops(18.6),pop('dust',22.35,-76,-3,1.3),pop('dust',4.2,44,-2,.6),pop('dust',5.3,44,-2,.6),pop('dust',6.4,44,-2,.7)],
 {moves:[[8.2,-92,1.3],[12.3,0,1.8],[16.7,-92,2],[29.2,2,1.4]],body:[[0,0,0],[18.6,0,0],[18.95,8,-12],[19.3,14,0],[19.65,4,-13],[20,-4,0],[20.35,6,-14],[20.7,14,0],[21.1,4,-13],[21.6,0,0],[21.9,4,-10],[22.3,12,0],[25.4,12,0],[26.2,0,0]],
  palm:{prop:'sign',scale:.95,angle:.1},safetyLimit:120});

// He counts them. They count on that.
beat('Tide-line inventory','shell_count',
 [[0,'crouch'],[1.3,'ready'],[2.3,'crouch'],[2.9,'ready'],[3.9,'crouch'],[4.6,'high'],[5.6,'ready',-1],[6.8,'wide',-1],[7.4,'ready'],[8.4,'scan'],[9.4,'wide'],...twirl(10.2,14.2,.4,'ready'),[14.2,'wide'],[14.6,'head-down'],[16.6,'gaze'],[17.4,'ready'],[18,'wave'],[19.6,'high'],[20.4,'wide'],[21.8,'ready',-1],[23.2,'ready'],[23.8,'lower-seat'],[24.35,'rest'],[26,'gaze'],[26.6,'high'],[27.4,'wide'],[29.4,'high'],[30.4,'wide'],[31.6,'wake-seat'],[33.4,'gaze'],[34.4,'ready']],
 [[.6,'coin'],[2.6,'coin'],[4.2,'coin'],[4.7,'laugh'],[5.4,'crab-walk'],[6.8,'huh'],[8.6,'crab-walk'],[9.4,'gasp'],[10.2,'crab-castanet'],[11.2,'crab-castanet'],[12.2,'crab-castanet'],[13.2,'crab-castanet'],[14.6,'wood-thump'],[14.8,'ouch'],[15.1,'shell-rattle'],[16.05,'shell-rattle'],[17,'shell-rattle'],[18,'laugh'],[19.4,'crab-walk'],[20.4,'huh'],[24.2,'sigh'],[25.8,'shell-rattle'],[26.6,'gasp'],[27.4,'crab-walk'],[29.4,'laugh'],[31.3,'whoosh'],[31.6,'bonk'],[31.8,'ouch'],[34.4,'laugh']],
 [// Each of them has somebody at home, and is only a shell until it walks.
  ...[[30,0],[88,1],[146,2]].flatMap(([x,i])=>{
    const ring=shellRing(i*Math.PI*2/3), home=[60+Math.cos(i*Math.PI*2/3)*64,8+Math.sin(i*Math.PI*2/3)*20], off=i===2 ? 5 : 8.2;
    const way=[...(i===2 ? [[4.6,x,8],[5,x,8],[5.4,124,30],[6.9,-26,30],[8.2,-72,26]] : [[7.8,x,8],[8.2,x,8]]),[9.5,...home],...ring.slice(1),...(i ? [[14.65+i*.8,146,0],[15+i*.9,146,-10-i*12]] : []),[15.1+i*.95,124,-3-i*12],[18.6,124,-3-i*12],...[0,1,2,3,4,5].map(n=>[19+n*.4,124+n*7,-1-i*12+(n%2?-1:0)]),[23.4,250,30-i*12]];
    return carrying(go('crab',way.map(([t,px,py,arc])=>[t,px,py,.6,0,...(arc ? [arc] : [])]),{...sand,flip:1,close:true,...steady,back:behindHim(i*Math.PI*2/3)}),
      crab=>riding('shell',.75,crab,off,23.4,{sink:7,back:behindHim(i*Math.PI*2/3),...beached,...steady,close:true,until:23.4,before:[[0,x,6,.75,0],[off-.01,x,6,.75,0]]}));
  }),
  // And so does the big one he sits down on.
  ...(()=>{
    const under=rest('crab',[[25.3,-60,-1,2,0],[25.7,-60,-1,2,0],[26,-60,-6,2,0],[26.6,-60,-5,2,0],[27.4,-60,-5,2,0],[28.2,-20,-7,2,.04],[29,24,-5,2,-.04],[29.8,68,-7,2,.04],[30.6,112,-5,2,-.04],[31,130,-5,2,0],[31.2,130,-9,2,.3],[31.5,130,-5,2,0],[32,130,-5,2,0],[35,214,4,2,0],[36,214,4,2,0]],{...sand,flip:1,close:true,back:[23.8,31.3]});
    return carrying(under,crab=>riding('shell',2.4,crab,25.7,36,{sink:24,...beached,close:true,back:[23.8,31.3],until:undefined,before:[[0,-60,-16,2.4,0],[25.69,-60,-16,2.4,0]]}));
  })(),
  oops(6.8),oops(9.5),oops(20.4),oops(26.5),pop('dust',14.7,60,-3,1.4),pop('dust',31.6,70,-3,1.6),...dizzy(14.8,16.4),...dizzy(31.9,33.2)],
 {moves:[[1.4,58,1.4],[3,116,1.4],[5.7,60,1],[21.8,-14,1.2]],lies:[[31.6,33.4,'chest']],body:[[0,0,0],[23.8,0,0],[24.35,-46,-34],[25.7,-46,-34],[26,-46,-39],[26.6,-46,-38],[27.4,-46,-38],[28.2,-6,-40],[29,38,-38],[29.8,82,-40],[30.6,126,-38],[31,144,-38],[31.6,84,0,30]],safetyLimit:120});

// He has houses to let. It looks at all of them, and then it looks at his hair.
beat('The patient hermit','hermit_house',
 [[0,'crouch'],[1.2,'offer'],[2,'crouch'],[3.2,'ready'],[4.05,'wide'],[4.7,'shrug-rise'],[5.5,'ready'],[6.4,'crouch'],[7.6,'wide'],[8.6,'bend-deep'],[9.6,'ready'],[10.4,'high'],[11.8,'scan'],[13,'wide'],[13.8,'ready'],[15.2,'arms-rise'],[16.6,'scan'],[17.8,'ready'],...twirl(18.6,20.4,.3),[20.4,'arms-rise'],[21.4,'shrug-rise'],[22.4,'bend-deep'],[23.4,'offer'],[24.2,'crouch'],[25.8,'high'],[27,'wave'],[29.2,'scan'],[30.4,'wide'],[31.6,'lower-seat'],[32.2,'head-down'],[34,'ready']],
 [[.6,'shell'],[1.6,'crab-walk'],[2.4,'crab-pinch'],[3.8,'whoosh'],[4.05,'bonk'],[4.4,'ouch'],[5,'crab-walk'],[6.8,'coconut-lift'],[7.4,'coconut-roll'],[7.8,'gasp'],[8.9,'coconut'],[10.4,'hey'],[11.4,'crab-castanet'],[11.8,'huh'],[13,'crab-walk'],[14.4,'gasp'],[15.6,'hum'],[16.8,'snore'],[18.6,'whoosh'],[19.6,'whoosh'],[20.6,'crab-castanet'],[21.6,'sigh'],[22.8,'bucket'],[24.4,'bucket'],[25,'crab-walk'],[25.4,'bucket'],[25.9,'laugh'],[27.2,'crab-castanet'],[29,'crab-walk'],[30.4,'gasp'],[32.4,'sigh']],
 [go('crab',[[.8,190,24,.65,0],[2.2,44,-3,.7,0],[3.65,44,-3,.7,0],[4.08,30,-62,.7,-.5],[4.5,44,-3,.7,0],[4.6,44,-3,.7,0],[6.2,72,-3,.7,0],[7,72,-3,.7,0],[7.4,80,-8,.7,1.8],[7.7,86,-8,.7,3.14],[8.9,86,-8,.7,3.14],[9.2,78,-14,.7,1.4],[9.5,70,-3,.7,0],[11.2,70,-3,.7,0],[11.4,70,-9,.7,.2],[11.7,70,-3,.7,0],[12.6,70,-3,.7,0],[13.3,22,-3,.7,0],[13.8,14,-34,.7,-.5],[14.3,10,-62,.7,-.4],[14.7,-2,-85,.7,0]],{...sand,flip:1,close:true}),
  // Warm, soft and with a view.
  go('crab',[[14.7,0,1,.7,0],[18.5,0,1,.7,0],[19,2,0,.7,.2],[19.5,-2,0,.7,-.2],[20,2,0,.7,.2],[20.5,0,1,.7,0],[24.5,0,1,.7,0]],{flip:1,over:true,close:true}),
  held('shell',0,.6,.8),rest('shell',[[.6,'hand',0,.8,0],[.9,42,-5,.8,0],[2.4,42,-5,.8,0],[2.6,42,-9,.8,.1],[3.4,42,-9,.8,0],[3.65,42,-5,.8,0],[4.08,8,-90,.8,-3],[4.7,-58,-6,.8,-6,26],[5.1,-68,-6,.8,-6.6]],{...sand,close:true}),
  // The coconut rolls over with it inside.
  rest('coconut',[[0,72,-6,.9,0],[6.6,72,-6,.9,0],[6.9,72,-11,.9,.2],[7.1,74,-11,.9,-.2],[7.6,98,-6,.9,2.6],[8,108,-6,.9,3.2]],{...beached,close:true}),
  rest('bucket',[[0,-32,-8,1,0],[22.5,-32,-8,1,0]],{...beached,close:true,until:22.5}),
  go('bucket',[[22.5,-32,-8,1,0],[22.8,'hand',0,1,1]],{...sand,close:true}),held('bucket',22.8,24.1,1,1),
  go('bucket',[[24.1,'hand',0,1,1],[24.4,46,-12,1,3.14],[25.1,46,-12,1,3.14],[25.3,46,-17,1,3.3],[25.5,46,-12,1,3.14],...hops(25.8,28.2,46,-13,1).map(([t,x,y,s,a])=>[t,x,y,s,3.14+a]),[28.4,46,-13,1,3.14],[29.2,40,14,1,3.14],[34.5,-250,26,.8,3.14]],{...sand,close:true}),
  go('crab',[[24.5,0,-84,.7,0],[25,46,-4,.7,6.28,30],[25.2,46,-4,.7,6.28],...hops(25.8,28.2,46,-3,.7).map(([t,x,y,s])=>[t,x,y,s,6.28]),[28.4,46,-3,.7,6.28],[29.2,40,24,.7,6.28],[34.5,-250,36,.6,6.28]],{...sand,flip:1,close:true}),
  // Word has got round.
  ...[0,1,2,3].map(i=>rest('crab',[[27.6+i*.3,260+i*24,30,.6,0],[30+i*.25,66+i*32,-2,.7,0],[30.9+i*.2,66+i*32,-2,.7,0],[31.1+i*.2,66+i*32,-10,.7,.2],[31.3+i*.2,66+i*32,-2,.7,0]],{...sand,flip:1,close:true})),
  ...[16.4,17.4].map(t=>snore(t,8,-98,1.2)),oops(7.6),oops(14.7),oops(30.3)],
 {palm:{prop:'shell',scale:.8,angle:0},safetyLimit:120});

// It whistles, so he blows it. Somebody lives in there, and has the bigger lungs.
beat('The shell that whistles','whistling_shell',
 [[0,'crouch'],[.7,'listen'],[2.9,'wide'],[3.7,'call'],[4.6,'high'],[5.6,'arms-rise'],[6.3,'call'],[7.3,'scan'],[8.2,'wide'],[9.6,'high'],[10.2,'arms-rise'],[10.8,'call'],[12.6,'offer'],[14,'wide'],[14.4,'wake-seat'],[17,'wake-seat'],[17.6,'high'],[18.1,'wide',-1],[18.6,'high',-1],[19.1,'wide'],[19.6,'high'],[20.1,'wide',-1],
  [20.6,'high',-1],[21.1,'wide'],[21.6,'high'],[22.2,'ready'],[23.6,'scan'],[25,'high'],[25.6,'ready'],[26.4,'wave'],[28.4,'ready']],
 [[1,'shell-whistle'],[2,'shell-whistle'],[2.9,'laugh'],[3.8,'shell-honk'],[4.7,'laugh'],[6.4,'shell-honk'],[7,'falling'],[7.8,'bonk-far'],[8.3,'gasp'],[8.8,'gull-alarm'],[10.9,'shell-honk'],[11.4,'shell-honk'],[11.9,'shell-honk'],[12.7,'huh'],[13.6,'crab-castanet'],[14,'ship'],[14.1,'whoosh'],[14.45,'bonk'],[15.4,'crab-walk'],[17.1,'crab-pinch'],[17.3,'ouch'],
  [18.6,'ouch'],[19.6,'ouch'],[20.6,'ouch'],[21.8,'whoosh'],[22.6,'grumble'],[23.4,'shell'],[24.2,'shell-whistle'],[24.9,'ship'],[25.1,'gasp'],[26.4,'laugh'],[26.8,'shell-whistle']],
 [go('shell',[[0,40,-6,.95,0],[.35,40,-6,.95,0],[.65,'hand',0,.95,0]],{...beached,close:true}),held('shell',.65,14,.95),
  rest('shell',[[14,'hand',0,.95,0],[14.3,44,-64,.95,0],[14.75,44,-8,.95,0],[23.2,44,-8,.95,0],[23.4,44,-11,.95,.12],[23.6,44,-9,.95,0],[24.7,62,-10,.95,0],[24.9,62,-10,.95,-.2],[25.1,62,-10,.95,0],[25.8,62,-10,.95,0],[30,260,24,.75,0]],{...sand,close:true}),
  song(1,-2,-84,28,-124),song(2,-2,-84,-30,-122,-.2),song(24.2,66,-24,84,-66),song(26.9,96,-20,110,-62),
  blown(3.8,20,-66,60,-72,.7),blown(6.4,20,-66,96,-80,1.2),...[10.9,11.4,11.9].flatMap((t,i)=>[blown(t,20,-66,110+i*20,-84,1.5),blown(t+.12,20,-66,100+i*20,-56,1.2)]),
  // Down comes a gull that happened to pass.
  go('bird',[[5.9,-300,-210,.75,0],[7,96,-190,.75,0],[7.8,112,-13,.75,6.28],[8.9,112,-13,.75,6.28],[10.4,460,-220,.6,6.28]]),pop('dust',7.85,112,-3,1.1),theirs(8.1,112,-34),
  // And this is what it sounds like when it is done properly.
  ...[0,1,2,3].map(i=>go('puff',[[14+i*.08,30,-56-i*3,.6,0],[14.9+i*.08,-96-i*26,-90+i*22,3.4,0]],{fade:[14.4+i*.08,14.9+i*.08]})),
  go('crab',[[14.9,44,-6,.4,0],[15.6,30,-3,.6,0],[16.7,-6,-3,.6,0],[17.1,-34,-22,.6,0,10]],{...sand,close:true}),
  go('crab',[[17.6,12,18,.6,0],[21.8,12,18,.6,0]],{over:true}),
  go('crab',[[21.8,14,-66,.6,0],[22.6,70,-3,.6,6.28,30],[23.1,46,-4,.6,6.28],[23.3,44,-6,.4,6.28]],{...sand,close:true}),
  ...[0,1].map(i=>go('puff',[[24.9+i*.1,50,-20,.4,0],[25.5+i*.1,10,-44-i*12,1.5,0]],{fade:[25.1+i*.1,25.5+i*.1]})),
  oops(12.9),oops(17.7),pop('dust',14.5,-70,-3,1.8),...dizzy(14.9,16.6)],
 {lies:[[14.5,16.9,'belly']],body:[[0,0,0],[14,0,0],[14.5,-62,0,34],[17.4,-62,0],[17.9,-56,-9],[18.2,-50,0],[18.7,-44,-10],[19,-38,0],[19.5,-30,-12],[19.8,-24,0],[20.3,-16,-12],[20.6,-10,0],[21.1,-4,-10],[21.4,0,0],[25,0,0],[25.2,-4,-14],[25.5,-6,0],[26.3,-6,0],[26.8,0,0]],safetyLimit:120});

beat('Tide takes the shell','tide_returns',
 [[0,'ready'],[.8,'windup'],[1.5,'release'],[2,'scan'],[3.6,'wide'],[4.4,'crouch'],[5.4,'windup'],[6.1,'release'],[6.6,'scan'],[8.2,'wide'],
  [9.2,'crouch'],[10.2,'listen'],[11.2,'crouch'],[12,'wave'],[13.2,'ready']],
 [[1.5,'whoosh'],[2.2,'skip'],[3.5,'boot-water'],[3.6,'huh'],[6.1,'whoosh'],[6.8,'skip'],[8,'boot-water'],[8.2,'laugh'],[10.2,'shell-whistle'],
  [11.5,'shell'],[12,'hey']],
 [held('shell',0,1.5,.82),
  go('shell',[[1.5,'hand',0,.82,0],[2.2,110,34,.75,5,40],[2.7,96,32,.75,5.6],[3.5,36,-4,.82,6.28],[4.6,34,-5,.82,6.28],[5,20,-8,.82,6.28],[5.4,-23,-69,.82,6.28]],sea),
  held('shell',5.4,6.1,.82),
  go('shell',[[6.1,'hand',0,.82,0],[6.8,140,38,.7,6,50],[7.2,124,36,.7,6],[8,42,-4,.82,6.28],[9.4,34,-5,.82,6.28],[9.9,'hand',0,.82,6.28],[10.2,-9,-68,.82,6.28]],sea),
  rest('coconut',[[7.2,136,40,.7,0],[8.1,76,-4,.85,2]],sand),rest('boot',[[7.3,160,42,.8,0],[8.3,102,-3,.95,.4]],sand),
  held('shell',10.2,11.4,.82),
  rest('shell',[[11.4,'hand',0,.82,0],[11.8,38,-5,.82,0]],sand),
  pop('splash',2.18,110,34,.8),pop('splash',6.78,140,38,.8)],
 {palm:{prop:'shell',scale:.82,angle:0}});

// Letters by coconut, sent off with both feet. The answer weighs more than he does.
beat('Coconut post','coconut_post',
 [[0,'ready'],[1.2,'offer'],[2.4,'ready'],[3.2,'crouch'],[4,'high'],[4.55,'wide'],[5.4,'scan'],[6.6,'wave'],[7.8,'scan'],[8.5,'lower-seat'],[9,'head-down'],[10.6,'bend-deep',-1],[11.8,'ready',-1],[12.4,'offer'],[13.4,'ready'],[14,'crouch'],[14.8,'high'],[15.6,'wide'],[16.4,'high'],[17.4,'scan'],[18.4,'arms-rise'],[18.8,'high'],[19.5,'wide'],[20,'wake-seat'],[22.4,'gaze'],[23.6,'cupped'],[27.2,'ready'],[27.8,'high'],[29.2,'wave'],[30.4,'scan'],[31.2,'ready'],[32,'wide'],[32.8,'lower-seat'],[33.4,'rest'],[34.6,'ready']],
 [[2.1,'coconut'],[4,'strain'],[4.5,'wood-thump'],[4.7,'whoosh'],[6,'bonk-far'],[6.6,'laugh'],[7.6,'falling'],[8.4,'bonk'],[8.7,'ouch'],[13.1,'coconut'],[14.8,'strain'],[15.5,'wood-thump'],[15.7,'whoosh'],[16.6,'laugh'],[17.2,'falling'],[18.2,'gasp'],[18.6,'crash'],[18.8,'gasp'],[20,'wood-thump'],[20.2,'ouch'],[23.2,'paper'],[25,'hum'],[27.8,'laugh'],[29.4,'falling'],[31,'coconut'],[31.3,'coconut'],[31.6,'coconut'],[32.1,'laugh'],[32.7,'bonk'],[33.5,'grumble']],
 [rest('pebble',[[0,54,-4,1,0]],{...beached,close:true}),
  // Up on his side for as long as the letter lies on the other.
  rest('plank',[[0,54,-15,1.5,.56],[4.5,54,-15,1.5,.56],[4.62,54,-15,1.5,.12],[12.95,54,-15,1.5,.12],[13.1,54,-15,1.5,.56],[15.5,54,-15,1.5,.56],[15.62,54,-15,1.5,.12],[18.6,54,-15,1.5,.12],[18.72,54,-15,1.5,.56]],{...beached,close:true}),
  held('coconut',0,1.7,.9),
  go('coconut',[[1.7,'hand',0,.9,0],[2.1,78,-21,.9,1.5,14],[4.5,78,-21,.9,1.5],[5.9,340,-190,.2,9,110]],{...sand,on:'plank',close:true}),
  rest('coconut',[[7.4,330,-200,-.5,0],[8.4,-1,-91,-.9,1.2],[9,-30,-6,-.9,5,22],[9.3,-34,-6,-.9,4.6],[11.2,-34,-6,-.9,4.6],[11.5,'hand',0,-.9,6.28]],{...sand,close:true,until:11.5}),held('coconut',11.5,12.7,.9),
  go('coconut',[[12.7,'hand',0,.9,0],[13.1,78,-21,.9,1.5,14],[15.5,78,-21,.9,1.5],[16.6,350,-240,.2,9,130]],{...sand,on:'plank',close:true}),
  // The answer.
  rest('coconut',[[17,330,-260,.5,0],[18.6,78,-28,2.4,6,30],[19,104,-15,2.4,7.2,10],[19.6,122,-15,2.4,8]],{...sand,close:true}),
  go('paper',[[20.4,120,-280,.8,0],[21,60,-226,.8,.5],[21.6,104,-176,.8,-.4],[22.2,44,-126,.8,.5],[22.8,66,-84,.8,-.3],[23.6,'hand',0,.8,0]],steady),held('paper',23.6,99,.8),
  ...[24.6,25.4,26.2].map((t,i)=>love(t,-34+i*10,-72)),
  ...[[31,-104],[31.3,8],[31.6,-86]].map(([down,x])=>rest('coconut',[[down-1.2,300,-230,.3,0],[down,x,-6,.9,-8,60],[down+.3,x*1.04,-6,.9,-9,8]],{...sand,close:true})),
  knocked('coconut',31.5,32.7,[-36,-91],[-70,.9],[300,-230]),
  oops(8.5),oops(18.1),oops(30.5),pop('dust',4.6,30,-3,1),pop('dust',15.6,30,-3,1.3),pop('dust',18.7,80,-3,2),pop('dust',20,-34,-3,1.8),...dizzy(8.9,10.2),...dizzy(20.5,22)],
 {lies:[[20,22.4,'chest']],body:[[0,0,0],[4,0,0],[4.5,30,-13,40],[5.3,30,-13],[5.6,0,0,8],[14.8,0,0],[15.5,30,-13,70],[18.6,30,-13],[19.3,-6,-150],[20,-36,0],[36,-36,0]],palm:{prop:'coconut',scale:.9,angle:0},takes:{prop:'paper',scale:.8},pack:35.8,safetyLimit:120});

// ------------------------------------------------------------------ reading and rest

beat('A book with a bookmark','reading_partner',
 [[0,'crouch'],[.8,'sit'],[2.4,'scan'],[3.2,'sit'],[7,'listen'],[7.8,'sit'],[9,'wide'],[9.8,'sit'],[11.2,'high'],[12,'sit'],[13.6,'wave'],[14.8,'ready']],
 [[.8,'book-open'],[2,'page-turn'],[2.4,'bird'],[3.6,'gull-land'],[4.6,'hum'],[5.2,'page-turn'],[6.2,'page-turn'],[7,'huh'],[8,'page-turn'],
  [8.4,'page-turn'],[9,'grumble'],[10.2,'page-turn'],[11.2,'laugh'],[11.5,'bird'],[13.8,'gull-land']],
 [held('book',0,16,.95),
  go('bird',[[1.9,260,-170,.6,0],[3.6,44,-9,.8,0,16],[5.9,44,-9,.8,0],[6.2,34,-24,.8,.2],[6.6,44,-9,.8,0],[7.9,44,-9,.8,0],[8.1,34,-24,.8,.2],
   [8.3,42,-12,.8,0],[8.5,34,-24,.8,.2],[8.9,44,-9,.8,0],[11.2,44,-9,.8,0],[11.5,44,-15,.8,-.2],[11.8,44,-9,.8,0],[12,44,-9,.8,0],[12.2,44,-15,.8,-.2],
   [12.5,44,-9,.8,0],[13.8,44,-9,.8,0],[16.4,270,-190,.6,0]],{flip:1}),
  ...[2,5.2,6.2,8.1,8.5,10.2].map(t=>go('paper',[[t,20,-38,.45,0],[t+.35,8,-39,.45,-1.2,8]])),oops(9)],
 {palm:{prop:'book',scale:.95,angle:0},pack:15.4});

beat('The bookmark thief','bookmark_trade',
 [[0,'crouch'],[.7,'sit'],[2.5,'reach'],[3.2,'wide'],[6.2,'high'],[6.8,'wave'],[7.4,'high'],[8.2,'listen'],[9.2,'crouch'],[10.2,'offer'],[11.8,'wide'],
  [12.6,'crouch'],[13.4,'high'],[14.6,'ready']],
 [[.7,'book-open'],[1.9,'gull-land'],[2.3,'cloth-snap'],[2.5,'hey'],[3.2,'grumble'],[4,'run'],[6.2,'hey'],[7.4,'bird'],[8.2,'hum'],[8.6,'skip'],
  [9.6,'fish-wriggle'],[10.8,'bird'],[11.6,'cloth-snap'],[12,'bird'],[13.4,'laugh']],
 [held('book',0,2.5,.9),rest('book',[[2.5,'hand',0,.9,0],[3,42,-5,.9,.1]],sand),
  // His bookmark, sticking out of the book until the gull has it.
  held('cloth',0,2.4,.45,1.4,[5,-7]),{on:'bird',...go('cloth',[[2.4,'hand',-8,.45,1.4],[2.6,46,-34,.45,1],[3.6,150,-120,.5,.6,10],[5.8,166,-150,.5,.4],[8.4,164,-146,.5,.6],
   [10.7,164,-146,.5,.4],[11.6,166,-6,.55,3],[12.8,166,-6,.55,3],[13.2,140,-8,.55,3.14],[13.5,141,-76,.6,3.14]])},held('cloth',13.5,19,.6),
  go('bird',[[.6,250,-180,.6,0],[2.1,34,-38,.8,0,-10],[2.5,40,-46,.8,0],[3.6,156,-130,.75,0,10],[5.8,172,-160,.75,0],[7,160,-154,.75,0],
   [8.4,170,-156,.75,0],[10.6,172,-152,.75,0],[11.2,148,-62,.8,.2],[12.2,240,-120,.75,0,-16],[14.4,440,-220,.5,0]],{flip:1}),
  go('fish',[[8.6,200,26,.6,.5],[9.4,146,-4,.7,0,20],[10,140,-8,.75,0],[10.4,146,-54,.75,0]]),held('fish',10.4,11.2,.75),
  {on:'bird',...go('fish',[[11.2,148,-54,.75,0],[12.2,240,-110,.7,0,-16],[14.4,440,-210,.45,0]])},pop('splash',8.6,200,30,.9)],
 {moves:[[3.9,120,1.8]],palm:{prop:'book',scale:.9,angle:0}});

beat('Sun visor','sleeping_perch',
 [[0,'crouch'],[.8,'sit'],[2.2,'sleep'],[10.2,'high'],[11,'wide'],[12,'crouch'],[13.2,'offer'],[14.8,'ready']],
 [[.8,'book-open'],[1.6,'yawn'],[2.8,'snore'],[3.6,'gull-land'],[4.6,'snore'],[6.4,'snore'],[8.2,'snore'],[8.9,'cork-pop'],[9.6,'gull-alarm'],
  [10.2,'gasp'],[10.8,'book-close'],[11,'huh'],[13.2,'laugh']],
 [held('book',0,2.2,.85),worn('book',2.2,10.2,.85,.1),
  rest('book',[[10.2,'head',6,.85,.1],[10.8,86,-5,.9,.3,10]],sand),
  go('bird',[[2,230,-180,.6,0],[3.7,3,-58.5,.8,0,14],[4.8,3,-58.5,.8,0],[5.1,3,-66,.8,0],[5.4,3,-58.5,.8,0],[6.7,3,-58.5,.8,0],[7,3,-68,.8,0],[7.3,3,-58.5,.8,0],[8.8,3,-58.5,.8,0],
   [9.1,4,-78,.8,0],[9.7,14,-98,.8,-.3],[11.6,270,-200,.6,0]],{rests:1}),
  go('egg',[[8.9,6,-72,.5,0],[9.3,6,-62,1,0],[10.1,6,-62,1,0],[10.5,10,-104,1,2],[11,40,-6,1,6.28],[12.75,40,-6,1,6.28],[13.1,'hand',0,1,6.28],[13.5,'hand',0,1,6.28]]),
  held('egg',13.5,19,1)],
 {palm:{prop:'book',scale:.85,angle:0}});

beat('Chapter nine','chapter_nine',
 [[0,'crouch'],[.7,'sit'],[2.4,'sleep'],[3.6,'high'],[4.1,'crouch'],[4.7,'sit'],[5.6,'sleep'],[6.8,'high'],[7.3,'crouch'],[7.9,'sit'],[8.4,'sleep'],[10.6,'wide'],[11.4,'scan'],
  [12.4,'crouch'],[13.4,'listen'],[14.6,'ready']],
 [[.7,'book-open'],[1.8,'yawn'],[2.6,'snore'],[3.5,'book-close'],[3.65,'gasp'],[4.6,'page-turn'],[5.8,'snore'],[6.7,'book-close'],[6.85,'gasp'],
  [8.6,'snore'],[9.4,'crab-walk'],[10.2,'crab-walk'],[10.6,'gasp'],[12.4,'huh']],
 [held('book',0,3.3,.9),go('book',[[3.3,'hand',0,.9,0],[3.6,20,-8,.9,.5],[4.2,20,-8,.9,.5],[4.5,13,-33,.9,0]]),held('book',4.5,6.5,.9),
  go('book',[[6.5,'hand',0,.9,0],[6.8,20,-8,.9,.5],[7.4,20,-8,.9,.5],[7.7,13,-33,.9,0]]),held('book',7.7,8.6,.9),
  ...carrying(go('crab',[[7.6,200,28,.7,0],[9.4,76,-2,.8,0],[9.9,48,-2,.8,0],[10.2,48,-2,.8,0],[12.6,150,0,.8,0],[15.4,290,30,.7,0]],{...sand,flip:1}),
    crab=>riding('book',.9,crab,10.1,15.4,{sink:3,before:[[8.6,'hand',0,.9,0],[9,48,-7,.9,.1],[9.8,48,-7,.9,.1]],until:15.4})),
  oops(10.6)],
 {palm:{prop:'book',scale:.9,angle:0}});

beat('Coconut alarm clock','coconut_snooze',
 [[0,'crouch'],[.8,'sit'],[1.6,'sleep'],[4,'high'],[4.8,'scan'],[5.6,'crouch'],[6.6,'sleep'],[8.6,'high'],[9.2,'wide'],[10,'crouch'],[10.6,'windup'],
  [11.6,'release'],[12.2,'scan'],[13.2,'high'],[14.4,'ready']],
 [[.9,'yawn'],[2,'snore'],[3.2,'palm-rustle'],[3.95,'bonk'],[4.05,'ouch'],[4.8,'huh'],[5.8,'yawn'],[6.8,'snore'],[8.55,'bonk'],[8.7,'ouch'],[9.2,'grumble'],
  [11.6,'whoosh'],[12.4,'palm-rustle'],[12.9,'gull-alarm'],[13.2,'laugh']],
 [go('coconut',[[3.2,8,-210,.9,0],[3.95,4,-64,.9,2],[4.5,46,-6,.9,6,46],[10.2,46,-6,.9,6],[10.6,20,-8,.9,6.28],[11,-23,-69,.9,6.28]],sand),
  rest('coconut',[[7.9,8,-210,.9,0],[8.55,4,-64,.9,2],[9.1,70,-6,.9,6,46]],sand),held('coconut',11,11.6,.9),
  go('coconut',[[11.6,'hand',0,.9,0],[12.3,10,-206,.7,6]]),go('bird',[[12.3,10,-206,.5,0],[13,40,-170,.8,0],[15,330,-240,.6,0]]),
  oops(4.05),oops(8.6)]);

beat('Gull on the bucket','bucket_gull',
 [[0,'ready'],[1,'crouch'],[3.4,'sit'],[5.4,'scan'],[7.4,'point'],[9.7,'crouch'],[11.4,'reach'],
  [12.6,'wide'],[15.9,'scan'],[18.2,'crouch'],[20.4,'reach'],[22.6,'sit'],[24.6,'scan'],
  [27.4,'point'],[29.1,'reach'],[31,'crouch'],[33.7,'offer'],[35.5,'scan'],[38,'crouch'],
  [40.2,'reach'],[41.2,'high'],[43.4,'ready'],[46.3,'scan'],[48.6,'point'],[50.4,'crouch'],
  [52.7,'ready'],[55.4,'scan'],[57.2,'wave'],[59.5,'scan'],[61,'ready']],
 [[2.5,'bucket-sand'],[3.5,'sigh'],[5.2,'gull-land'],[8.5,'bucket'],[11.9,'gull-alarm'],
  [17.2,'gull-land'],[20.6,'gull-alarm'],[23.25,'bucket-sand'],[24.2,'gull-land'],[28.6,'gull-land'],
  [31.9,'bucket'],[38.4,'bucket-tip'],[40.8,'bucket-sand'],[42.9,'gull-land'],[46.2,'crab-walk'],
  [50.7,'bucket'],[53.9,'crab-walk'],[55.7,'boot-water'],[57.3,'bird']],
 [held('bucket',0,1.1,.95),
  go('bucket',[[1.1,'hand',0,.95,0],[2.5,33,-9,.95,0]],sand),
  go('bucket',[[2.5,33,-9,.95,0],[18.2,33,-9,.95,0],[19.5,'hand',0,.95,0]],sand),
  held('bucket',19.5,22.4,.95),
  go('bucket',[[22.4,'hand',0,.95,0],[23.25,125,-9,.95,0],[38,125,-9,.95,0],
   [39.2,128,-10,.95,1.1],[40.8,144,-9,.95,Math.PI,12],[50.7,144,-9,.95,Math.PI],
   [52,158,-10,.95,3.06],[54.1,200,7,.95,3.2],[55.7,235,25,.95,3.03],[58,266,54,.95,3.45]],{...sand,submerge:24}),
  go('bird',[[1.9,605,-175,.76,0],[4,146,-76,.76,.05],[5.2,33,-25.1,.76,-.08]],{flip:1}),
  go('gull-rest',[[5.2,33,-17.5,.76,0],[7.3,33,-17.5,.76,0],[8.5,30,-16.5,.76,-.27],
   [9.1,33,-17.5,.76,0],[11.9,33,-17.5,.76,0]],{flip:1}),
  go('bird',[[11.9,33,-25.1,.76,0],[13.7,125,-85,.76,.24],[15.4,159,-62,.76,0],
   [17.2,33,-25.1,.76,-.06]],{flip:1}),
  go('gull-rest',[[17.2,33,-17.5,.76,0],[20.6,33,-17.5,.76,0]],{flip:1}),
  go('bird',[[20.6,33,-25.1,.76,0],[22.8,192,-95,.76,0],[24.2,125,-25.1,.76,0]],{flip:1}),
  go('gull-rest',[[24.2,125,-17.5,.76,0],[27.8,125,-17.5,.76,0],[28.6,129,-17.5,.76,-.2],
   [29.3,125,-17.5,.76,0],[38.1,125,-17.5,.76,0]],{flip:1}),
  go('bird',[[38.1,125,-25.1,.76,0],[40.6,164,-120,.76,.1],[42.9,102,-90,.76,0]],{flip:1}),
  {...worn('gull-rest',42.9,57.3,.76),rests:1},
  go('bird',[[57.3,'head',-4.6,.76,0],[58.9,220,-128,.76,0],[61,605,-208,.76,0]],steady),
  go('crab',[[44.3,218,26,.72,0],[47.3,171,-1,.72,0],[50.7,144,-1,.72,0],[52,158,-2,.72,0],
   [54.1,200,14,.72,0],[55.7,235,32,.72,0],[58,266,62,.72,0]],{submerge:24}),
  pop('dust',40.8,144,-2,.9),pop('splash',55.7,235,26,.8)],
 {moves:[[13.2,-32,1],[16,0,.85],[20.7,92,.9],[34.6,57,1],[37,102,1],[48,117,.8],[52.8,102,.85]],
  palm:{prop:'bucket',scale:.95,angle:0}});

// ------------------------------------------------------------------ radio and music

beat('Weather report','private_rain',
 [[0,'crouch'],[1,'listen'],[2.4,'high'],[3.4,'wide'],[4.2,'scan'],[7,'high'],[7.7,'scan'],[8.5,'wide'],[11.2,'listen'],[11.6,'crouch'],[12.6,'wide'],
  [13.6,'point'],[14.8,'ready']],
 [[.6,'radio-tune'],[1.2,'radio-announce'],[2.4,'laugh'],[3.2,'rain-patter'],[3.4,'huh'],[4.2,'grumble'],[4.6,'run'],[7,'laugh'],[7.4,'rain-patter'],
  [8.5,'gasp'],[8.7,'run'],[11.2,'rain-patter'],[12.1,'bonk'],[12.4,'radio-static'],[13.6,'laugh']],
 [held('radio',0,.6,.9),rest('radio',[[.6,'hand',0,.9,0],[.9,38,-6,.95,0],[12.1,38,-6,.95,0],[12.2,38,-6,.95,.12],[12.3,38,-6,.95,-.12],[12.5,38,-6,.95,0]],sand),
  go('raincloud',[[1.8,-260,-150,.8,0],[3.3,-2,-128,1,0],[5,10,-128,1,0],[7.4,106,-128,1,0],[9,104,-128,1,0],[11,2,-128,1,0],[11.7,4,-128,1,0],
   [12.3,40,-118,1,0],[15.8,40,-118,1,0],[18.6,330,-190,.8,0]]),
  song(1.2,44,-30,60,-66),
  ...[[3.6,4],[4.2,4],[7.6,106],[8.2,106],[11.4,2]].map(([t,x])=>pop('splash',t,x,-84,.45)),
  ...[12.5,13.2,14].map(t=>pop('splash',t,38,-16,.45)),oops(8.5)],
 {moves:[[4.6,104,1.6],[8.7,-2,1.7]],palm:{prop:'radio',scale:.9,angle:0}});

beat('Radio static','crab_antenna',
 [[0,'crouch'],[1.2,'lower-seat'],[1.6,'crouch'],[2,'lower-seat'],[2.4,'crouch'],[3.3,'offer'],[5,'crouch'],[6.2,'ponder'],[8.4,'point'],[10,'ready'],[10.6,'crouch',-1],[11.8,'offer'],
  [13.2,'high'],[13.9,'wide'],[14.6,'high'],[15.3,'wide'],[16,'rest'],[18.2,'ready']],
 [[.6,'radio-static'],[1.25,'radio-tune'],[2.05,'radio-tune'],[2.6,'radio-static'],[3.8,'shell-rattle'],[4.3,'shell-rattle'],[4.7,'grumble'],[5.6,'radio-static'],[6.6,'sigh'],[7,'crab-walk'],[8.1,'radio-melody'],
  [8.4,'gasp'],[9.6,'radio-static'],[9.9,'huh'],[11,'shell'],[12.2,'crab-walk'],[12.8,'radio-melody'],[13.4,'crab-castanet'],[14.3,'radio-melody'],[15.3,'laugh'],[16.4,'radio-melody']],
 [held('radio',0,.5,.9),rest('radio',[[.5,'hand',0,.9,0],[.8,38,-6,1,0],[1.25,38,-6,1,0],[1.4,38,-6,1,.05],[1.6,38,-6,1,0],[2.05,38,-6,1,0],[2.2,38,-6,1,-.05],[2.4,38,-6,1,0],[2.6,38,-6,1,0],[3,'hand',0,1,0]],{...sand,close:true,until:3}),
  held('radio',3,3.7,1),go('radio',[[3.7,'hand',0,1,0],[3.85,'hand',0,1,.3],[4,'hand',0,1,-.3],[4.15,'hand',0,1,.3],[4.3,'hand',0,1,-.3],[4.45,'hand',0,1,.3],[4.6,'hand',0,1,0],[4.9,'hand',0,1,0]],{close:true}),held('radio',4.9,5.2,1),
  rest('radio',[[5.2,'hand',0,1,0],[5.6,38,-6,1,0],[12.8,38,-6,1,0],[13.3,38,-6,1,.07],[13.8,38,-6,1,-.07],[14.3,38,-6,1,.07],[14.8,38,-6,1,-.07],[15.3,38,-6,1,0]],{...sand,close:true}),
  go('crab',[[5.6,200,28,.7,0],[7.5,60,-4,.8,0],[8,36,-14.5,.75,0,10],[9.3,36,-14.5,.75,0],[9.7,84,-4,.8,0,10],[12,84,-4,.8,0],[12.7,36,-14.5,.75,0,14],
   [13.2,36,-19,.75,.2],[13.7,36,-14.5,.75,-.2],[14.2,36,-19,.75,.2],[14.7,36,-14.5,.75,-.2],[15.4,36,-14.5,.75,0],[18.6,36,-14.5,.75,0],[19,80,-4,.8,0,10],[22,240,30,.6,0]],{flip:1,rests:1}),
  rest('shell',[[0,-34,-5,-.6,0],[10.9,-34,-5,-.6,0],[11.3,'hand',0,-.6,0]],{...beached,until:11.3}),held('shell',11.3,12.4,.6),
  {on:'crab',...go('shell',[[12.4,'hand',0,.6,0],[12.9,48,-25,.4,3,10],[18.6,48,-24,.4,3],[19,88,-12,.4,3,10],[22,244,22,.3,3]])},
  ...[8.1,8.8,12.8,13.6,14.4,15.2,16.2,17].map((t,i)=>song(t,44,-40,i%2?76:18,-104,i%2?.2:-.2)),oops(8.3)],
 {palm:{prop:'radio',scale:.9,angle:0}});

beat('Static between songs','radio_percussion',
 [[0,'crouch'],[1.1,'lower-seat'],[1.6,'crouch'],[2.2,'wide'],[2.7,'high'],[3.2,'wide'],[3.7,'high'],[4.4,'listen'],[5.4,'bend'],[5.8,'rising'],[6,'lower-seat'],[6.4,'rising'],[6.7,'lower-seat'],[7.2,'ready'],
  [8,'wide'],[8.5,'high'],[9,'wide'],[9.5,'high'],[10.2,'scratch-head'],[11.4,'crouch'],[11.8,'lower-seat'],[12.4,'crouch'],[13,'rest'],[17.2,'ready']],
 [[.6,'radio-static'],[1.15,'radio-tune'],[1.6,'radio-melody'],[2.8,'radio-melody'],[4.3,'radio-static'],[4.6,'huh'],[6.05,'bonk'],[6.75,'bonk'],[7,'radio-melody'],[8.1,'radio-melody'],[9.2,'radio-melody'],
  [10.1,'radio-static'],[10.6,'grumble'],[11.9,'antenna-click'],[13.2,'sigh'],[14.9,'bird'],[15.8,'bird'],[16.2,'laugh']],
 [held('radio',0,.5,.9),rest('radio',[[.5,'hand',0,.9,0],[.8,45,-6,.95,0],[6,45,-6,.95,0],[6.1,48,-5,.95,.2],[6.3,45,-6,.95,0],[6.7,45,-6,.95,0],[6.8,49,-5,.95,.24],[7.05,45,-6,.95,0]],{...sand,close:true}),
  ...[1.6,2.3,3,3.6,7,7.8,8.5,9.2].map((t,i)=>song(t,40,-26,i%2?74:20,-92,i%2?.2:-.2)),
  go('bird',[[12.6,260,-170,.6,0],[14.4,86,-9,.75,0,14],[14.9,86,-9,.75,0],[15,86,-14,.75,-.2],[15.3,86,-9,.75,0],[15.8,86,-14,.75,-.2],[16.1,86,-9,.75,0],[17.6,86,-9,.75,0],[20,280,-190,.6,0]],{flip:1}),
  song(14.9,90,-26,104,-72),song(15.8,90,-26,74,-78)],
 {body:[[0,0,0],[2.2,0,0],[2.7,6,-5],[3.2,-4,0],[3.7,6,-5],[4.2,0,0],[8,0,0],[8.5,7,-6],[9,-5,0],[9.5,7,-6],[10,0,0]],
  palm:{prop:'radio',scale:.9,angle:0}});

beat('Low brass','whale_brass',
 [[0,'ready'],[.7,'wide'],[1.1,'high'],[1.6,'wide'],[2.4,'high'],[3.6,'wide'],[4.6,'high'],[5.8,'wide'],[6.8,'listen'],[7.6,'high'],[8.6,'wide'],
  [9.2,'high'],[9.8,'wide'],[10.4,'high'],[11.6,'wide'],[12.8,'listen'],[14,'ready']],
 [[.7,'baton-tap'],[1.05,'baton-tap'],[1.6,'whale'],[2.5,'whale-song'],[2.7,'whale-spout'],[4.7,'whale-song'],[4.9,'whale-spout'],[7,'whale-low'],
  [7.6,'grumble'],[8.6,'whale-song'],[9.3,'whale-spout'],[10.5,'whale-low'],[10.7,'whale-spout'],[11.5,'splash-big'],[11.7,'gasp'],[12.8,'drip'],[13.3,'drip']],
 [held('baton',0,15,.94,.3),
  go('whale',[[.9,224,24,.7,-.2],[2,140,20,.95,0],[2.6,140,14,.95,-.12],[3.4,140,20,.95,0],[4.7,140,14,.95,-.12],[5.6,140,20,.95,0],[8.9,140,20,.95,0],
   [9.3,140,14,.95,-.12],[9.9,140,20,.95,0],[10.6,140,10,1,-.2],[11.4,140,20,.95,0],[13,148,20,.95,0],[15.4,284,40,.7,.3]],{fade:[14.4,15.4]}),
  ...[[2.6,3.6,.9],[4.8,5.8,1.1],[9.2,10.1,1.1],[10.5,11.8,1.9]].map(([from,to,size])=>
    go('spray',[[from,136,-4,.3,0],[from+.3,136,-6,size,0],[to-.3,136,-6,size,0],[to,136,-4,.2,0]])),
  go('splash',[[10.9,110,-180,.8,0],[11.5,6,-70,2,0],[11.9,4,-6,2.4,0]],{fade:[11.6,11.9]}),
  ...[2.6,4.7,9.3,10.6].map(t=>song(t,130,-46,96,-146,-.2)),
  ...[12.2,12.6,13,13.4].map((t,i)=>go('drop',[[t,-6+i*4,-60,1,0],[t+.45,-6+i*4,-4,1.3,0]]))],
 {palm:{prop:'baton',scale:.94,angle:.3},pack:14.8});

beat('Gull convention','gull_convention',
 [[0,'ready'],[1,'wave'],[2,'wide'],[3,'offer'],[3.8,'high'],[4.6,'wide'],[5.6,'point'],[6.4,'high'],[7.4,'crouch'],[8.6,'wide'],[9.6,'reach'],
  [12.2,'wave'],[13,'wide'],[14,'ready']],
 [[.5,'gull-land'],[1,'hey'],[1.3,'gull-land'],[2.1,'gull-land'],[3,'mutter'],[3.8,'mutter'],[4.6,'mutter'],[5.6,'mutter'],[6.4,'laugh'],[6.9,'bird'],
  [7.4,'applause'],[8.5,'hat-flutter'],[8.6,'gasp'],[9.6,'hey'],[10.2,'run'],[12.2,'gull-alarm'],[13,'sigh']],
 [worn('straw-hat',0,8.5,1.05,.03),
  ...[0,1,2].map(i=>go('bird',[[i*.7,230+i*40,-170,.6,0],[1.4+i*.7,62+i*30,-9,.78,0,16],[3.4+i*.2,62+i*30,-9,.78,0],[3.6+i*.2,62+i*30,-9,.78,.25],
    [4.2+i*.2,62+i*30,-9,.78,0],[6.6+i*.1,62+i*30,-9,.78,0],[6.9+i*.1,62+i*30,-16,.78,-.2],[7.2+i*.1,62+i*30,-9,.78,0],
    ...(i===1 ? [[7.9,92,-9,.78,0],[8.5,8,-76,.8,0,16],[8.72,14,-122,.8,0],[9.8,110,-134,.8,0],[11.6,180,-150,.75,0],[14.6,420,-220,.5,0]] :
      [[8.6+i*.2,62+i*30,-9,.78,0],[11.4+i*.2,330+i*40,-200,.6,0]])],{flip:1})),
  go('straw-hat',[[8.5,'head',0,1.05,.03],[8.72,14,-108,1.05,.03],[9.8,110,-120,1,.2],[11.6,180,-136,.95,.1],[14.6,420,-206,.6,.2]]),oops(8.7)],
 {moves:[[10.1,96,1.8]],palm:{prop:'straw-hat',scale:1.05,angle:.08,wear:true}});

beat('Bioluminescent tide','glowing_tide',
 [[0,'scan'],[1.2,'crouch'],[2.4,'high'],[3.2,'crouch'],[4,'wide'],[4.8,'high'],[5.6,'wide'],[8.6,'crouch'],[9.4,'strike'],[10.2,'scan'],[11.4,'wide'],
  [12.4,'high'],[13.4,'wave'],[14.6,'ready']],
 [[1.5,'jelly-low'],[2.4,'gasp'],[3.5,'jelly-high'],[4.8,'jelly-low'],[5.6,'laugh'],[6.2,'jelly-low'],[6.8,'jelly-high'],[7.4,'jelly-low'],
  [9.5,'splash-big'],[9.7,'jelly-chord'],[11.4,'gasp'],[12.4,'jelly-chord'],[13.4,'hey']],
 [...[[1.5,24],[3.5,24],[4.8,4],[5.6,4],[6.2,34],[6.8,66],[7.4,96],[8,118],[9.5,124]].map(([t,x],i)=>
    go('shine',[[t,x,2,.2,0],[t+.4,x,2,i===8?2.6:1.1,0],[t+3.4,x,2,i===8?3:1,0]],{...lit,fade:[t+1.4,t+3.4]})),
  ...[0,1,2,3,4,5].map(i=>go('spark',[[9.5,124,-6,.4,0],[10.2+i*.06,124+(i-2.5)*18,-60-(i%3)*16,1.2,0],[11.6+i*.1,124+(i-2.5)*26,-6,.5,0]],lit)),
  ...[0,1,2].map(i=>go('jelly',[[10.6+i*.3,170+i*34,24,.3,0],[11.8+i*.3,164+i*32,-40-i%2*22,.85,0],[12.6+i*.2,164+i*32,-58-i%2*22,.95,0],
   [13.4+i*.2,164+i*32,-40-i%2*22,.85,0],[16.8,190+i*40,-70,.6,0]],{...lit,fade:[15.8,16.8]})),
  pop('splash',9.5,124,0,1.3)],
 {body:[[0,0,0],[4,0,0],[4.4,0,-16],[4.8,0,0],[5.2,4,-18],[5.6,0,0]],moves:[[6,110,1.2]]});

beat('Nothing on the horizon','behind_you',
 [[0,'ready'],[.7,'scan'],[2.95,'ready'],[3.4,'scan',-1],[5.75,'ready',-1],[6.2,'scan'],[8.15,'ready'],[8.6,'scan',-1],[11.2,'wide'],[12.2,'sit'],[13,'scan'],[14.4,'wide'],[15.6,'ready']],
 [[1.2,'splash-big'],[1.8,'hum'],[3.8,'hum'],[4.2,'ship'],[6.4,'hum'],[6.8,'ufo'],[8.6,'splash-big'],[9.6,'hum'],[11.2,'sigh'],[12.2,'yawn'],[13.4,'bird'],
  [13.6,'gasp'],[14.4,'laugh']],
 [held('scope',0,17,.9),
  go('whale',[[1.2,-230,56,.7,-.5],[2.2,-170,-14,.85,-.1,20],[3.2,-100,54,.7,.6]]),pop('splash',1.2,-230,50,1.6),pop('splash',3.05,-100,50,1.8),
  go('ship',[[3.4,70,-140,.5,0],[6.2,370,-140,.5,0]],steady),
  go('ufo',[[6.2,-90,-250,.3,0],[7,-190,-150,.9,-.2],[7.8,-250,-170,.9,.2],[8.6,-420,-260,.3,0]]),
  go('whale',[[8.6,90,54,.75,-.5],[9.6,150,-20,.9,-.1,20],[10.6,216,56,.75,.6]]),pop('splash',8.6,90,50,1.8),pop('splash',10.45,216,50,2),
  go('bird',[[12.6,260,-160,.6,0],[13.5,26,-76,.8,0,12],[14.3,26,-76,.8,0],[16.6,-280,-190,.6,0]],{flip:1,rests:.45}),oops(13.6)],
 {palm:{prop:'scope',scale:.9,angle:0},pack:16.3});

beat('Stranded jelly','jelly_rescue',
 [[0,'scan'],[1.2,'reach'],[2,'high'],[2.8,'crouch'],[4,'offer'],[6.8,'windup'],[7.4,'release'],[7.9,'high'],[9,'wave'],[10,'wide'],[11.4,'high'],
  [12.6,'wave'],[13.8,'ready']],
 [[.8,'jelly-low'],[1.5,'fizz'],[1.6,'ouch'],[2.2,'ouch'],[3.2,'bucket'],[3.7,'jelly'],[4.6,'run'],[7.4,'whoosh'],[8,'splash-big'],[8.2,'jelly'],[9,'hey'],
  [10.4,'jelly-chord'],[10.8,'gasp'],[12.6,'laugh']],
 [go('jelly',[[0,52,-2,.85,0],[1.4,52,-2,.85,0],[1.6,52,-5,.95,0],[2,52,-2,.85,0],[3.3,52,-2,.8,0],[3.8,20,-18,.6,0]],beached),
  held('jelly',3.8,7.4,.6,0,[0,-9]),
  held('bucket',0,15,.95),
  go('jelly',[[7.4,132,-64,.6,0],[8,200,24,.75,3,36],[8.8,206,30,.7,3]]),pop('splash',7.95,200,26,1.2),
  go('spark',[[1.5,44,-30,.8,0],[2,44,-40,2.6,0]],lit),
  ...[0,1,2,3].map(i=>go('jelly',[[9.4+i*.2,170+i*26,28,.3,0],[10.6+i*.15,150+i*26,-42-i%2*20,.8,0],[11.6+i*.1,150+i*26,-64-i%2*20,.9,0],
   [12.6,150+i*26,-44-i%2*20,.8,0],[15.4,190+i*40,-150,.5,0]],{...lit,fade:[14.6,15.4]})),
  love(11.4,190,-90),oops(1.6)],
 {moves:[[4.5,90,1.4]],palm:{prop:'bucket',scale:.95,angle:0},pack:14.4});
// Two poles the tide left, and a washing day. The wind takes what hangs on the line, and that is him.
beat('Drying day','drying_day',
 [[0,'crouch'],[1,'reach'],[1.7,'high'],[3.7,'crouch'],[4.45,'reach'],[5.3,'wide'],[7.3,'reach'],[8.2,'high'],[9,'wide'],[9.8,'scan'],[10.5,'high'],[16.6,'wide'],[18.6,'wake-seat'],[22.2,'wake-seat'],[22.8,'ready'],[23.2,'bend-deep'],[24.3,'half-reach'],[25.2,'offer'],[25.6,'half-reach'],[26.8,'ready'],[28.4,'shrug-rise'],[29.5,'scan'],[30.1,'offer'],[31.2,'ready']],
 [[.3,'wood-drag'],[1.6,'pole-plant'],[2,'hum'],[4,'wood-drag'],[5.1,'pole-plant'],[5.5,'rope-creak'],[7.5,'cloth-snap'],[7.9,'pin-click'],[8.3,'laugh'],[9.6,'wind-gust'],[10,'huh'],[10.5,'cloth-snap'],[10.8,'gasp'],[11.4,'wind-gust'],[12,'rope-creak'],[12.8,'laugh'],[13.4,'rope-creak'],[14.2,'wind-gust'],[14.8,'gasp'],[15.6,'rope-creak'],
  [16.5,'line-twang'],[16.8,'whoosh'],[18.6,'bonk'],[18.9,'ouch'],[20.6,'cloth-snap'],[21.2,'drip'],[22.3,'huh'],[24.6,'pour'],[25.8,'pour'],[27,'cloth-catch'],[27.6,'drip'],[28.2,'drip'],[28.5,'sigh']],
 [{...worn('cloth',0,7.35,.62),as:'head-scarf'},
  // He lifts each pole off the sand, gets it upright and rams it in. The line comes along from the first to the second.
  ...[['near',36,0,.5],['far',116,80,3.95]].map(([id,x,from,at])=>rest('flagpole',[[0,x,-4,1.55,1.5],[at,x,-4,1.55,1.5],[at+.6,from+40,-15,1.55,.2],[at+.85,from+40,-17,1.55,0],[at+1.1,from+40,-3,1.55,0],[11,from+40,-3,1.55,0],
    ...[11.8,12.6,13.4,14.2,15,15.8].map((t,i)=>[t,from+40,-3,1.55,(i%2?.05:.14)*(id==='near' ? 1 : -1)]),
    ...(id==='near' ? [[16.4,from+40,-3,1.55,.16],[16.7,from+40,-3,1.55,-.12]] : [[16.4,from+40,-3,1.55,-.16],[17,from+40,-4,1.55,1.5]])],{...beached,back:true,close:true,id})),
  {...tied('near:top','hand',2,5.3,5,'#8d7147'),back:true},
  {...tied('near:top','far:top',5.3,10.9,7,'#8d7147'),back:true},
  {...tied('near:top','hand',10.9,16.5,0,'#5b452b'),back:true},{...tied('hand','far:top',10.9,16.5,0,'#5b452b'),back:true},
  {...tied('near:top','far',17,99,3,'#8d7147'),back:true},
  held('cloth',7.35,7.8,.85,.1),
  go('cloth',[[7.8,'hand',0,.85,.1],[8.1,96,-54,.87,-.15],[9.5,96,-54,.87,-.15],[9.8,99,-57,.87,-.5],[10.1,96,-55,.87,-.1],[10.4,100,-58,.87,-.7],[11.2,190,-150,.9,-2],[12.4,520,-210,.7,-5]]),
  ...[[9.5,1.2],[10.6,1.7],[12,2.1],[13.4,2.3],[14.8,2.3]].map(([t,size])=>go('dust',[[t,-300,-5,size*1.4,0],[t+1.5,360,-12,size*2.1,0]],steady)),
  go('paper',[[11.6,-300,-90,.8,0],[13.2,480,-130,.8,9]],steady),go('bird',[[13.9,-300,-150,.7,.3],[16,480,-190,.7,-.2]],{...steady,flip:1}),
  // It has been to sea in the meantime.
  go('cloth',[[19.4,300,-220,.8,0],[20.6,-40,-64,.85,-3],[21,-70,-5,.85,-3.1],[23.6,-70,-5,.85,-3.1],[24,'hand',0,.85,-3.1]],{...sand,close:true}),held('cloth',24,26.9,.85,.1),
  ...[24.6,24.9,25.2,25.8,26.15].flatMap((t,i)=>[-6,0,6].map((dx,n)=>go('drop',[[t+n*.07,-34+dx,-50,.9,0],[t+.4+n*.07,-34+dx,-3,1.2,0]]))),
  {...worn('cloth',26.9,30.1,.62),as:'head-scarf'},held('cloth',30.1,99,.85,.16),...[27.6,28.2,28.9].map((t,i)=>go('drop',[[t,-66+i*6,-60,.8,0],[t+.42,-66+i*6,-3,1.1,0]])),
  oops(10.7),oops(16.7),pop('dust',18.65,-66,-3,2),...dizzy(19,20.4)],
 {moves:[[2.3,80,1.4],[5.9,48,1.2,1]],lies:[[18.6,22.1,'belly']],
  body:[[0,0,0],[10.9,0,0],[11.4,2,-12],[11.8,8,-34],[12.6,-8,-58],[13.4,12,-40],[14.2,-10,-70],[15,14,-46],[15.8,-10,-80],[16.45,4,-66],[17.1,-24,-118],[17.8,-74,-96],[18.3,-104,-34],[18.6,-112,0]],palm:{prop:'cloth',scale:.85,angle:.16},pack:31.8,safetyLimit:120});

// ------------------------------------------------------------------ holidays

beat('Return to valentine','valentine',
 [[0,'ready'],[.7,'offer'],[2.2,'scan'],[3.4,'listen'],[4.3,'crouch'],[5.2,'sit'],[6.7,'point'],[7.5,'high'],[8.6,'scan'],[10,'wide'],[11.4,'offer'],
  [12.4,'wave'],[13.1,'high'],[13.8,'wave'],[14.8,'listen'],[16,'ready']],
 [[.8,'hum'],[2.4,'sigh'],[4.5,'paper'],[6,'gull-land'],[6.8,'gull-alarm'],[7.5,'grumble'],[9.6,'whale-low'],[10,'gasp'],[10.4,'splash-big'],
  [11.2,'whale-song'],[12.4,'hey'],[14.8,'sigh']],
 [held('card-heart',0,4.6,1.5),
  go('card-heart',[[4.6,'hand',0,1.5,0],[4.9,50,-10,1.5,0],[6.7,50,-10,1.5,0],[7.2,62,-58,1.3,.2],[8.6,120,-60,1.1,-.1],[9.5,128,40,.9,2]]),
  go('bird',[[5.2,280,-150,.7,0],[6.1,74,-8,.75,0,10],[6.5,74,-8,.75,0],[6.7,56,-20,.75,0],[7.2,62,-66,.75,0],[8.6,120,-68,.75,0],[10.6,420,-210,.6,0]]),
  oops(6.8),
  go('whale',[[9.5,104,92,.7,-.5],[10.4,124,44,.95,-.08,16],[14.6,124,46,.95,.04],[16,154,100,.8,.5]]),
  pop('splash',9.6,108,66,1.9),pop('splash',15.8,150,66,1.7),
  ...[0,1,2,3,4].map(i=>love(11+i*.55,136+(i%3-1)*18,8)),love(13.4,14,-92)],
 {palm:{prop:'card-heart',scale:1.4,angle:0}});

beat('Finders keepers','clover',
 [[0,'scan'],[.9,'point'],[1.7,'crouch'],[3.2,'offer'],[4.6,'wide'],[5.6,'high'],[6.6,'scan'],[7.6,'crouch'],[8.6,'point'],[9.6,'offer'],[10.8,'crouch'],
  [11.8,'listen'],[13,'high'],[14,'wave'],[15.2,'ready']],
 [[1,'huh'],[2.2,'whoosh'],[2.9,'bonk-far'],[3.3,'gasp'],[4.7,'laugh'],[6.4,'crab-walk'],[7.4,'crab-castanet'],[8.7,'grumble'],[10,'crab-pinch'],
  [10.9,'coin'],[11.9,'coin'],[13,'laugh'],[14.4,'crab-walk']],
 [rest('shamrock',[[0,40,-8,1.1,0],[1.9,40,-8,1.1,0],[2.5,'hand',0,1.1,0]],{...beached,until:2.5}),
  held('shamrock',2.5,9.9,1.1),
  // Bending for the clover is what saves him.
  go('boot',[[1.7,-280,-150,1,0],[2.35,0,-92,1,5],[2.9,150,-6,1,9],[3.3,176,-6,1,10],[14,176,-6,1,10]],sand),
  oops(3.3),
  ...carrying(rest('crab',[[6,210,28,.7,0],[7.5,50,-4,.85,0],[9.9,50,-4,.85,0],[10.3,50,-12,.85,.1],[10.7,50,-4,.85,0],[12.4,50,-4,.85,0],[12.8,50,-10,.85,-.15],[13.2,50,-4,.85,0],[15,230,32,.7,0]],sand),
    crab=>riding('green-hat',.75,crab,6,15,{sink:4}),
    // It holds the clover up in one claw.
    crab=>riding('shamrock',.8,crab,10.5,15,{dx:12,sink:4,turn:.4,before:[[9.9,'hand',0,1.1,0]],until:15})),
  go('coin',[[10.7,50,-14,.9,0],[11.2,38,-34,1.1,3,12],[11.7,'hand',0,1.1,6.28]]),
  held('coin',11.7,19,1.1),
  go('spark',[[12,14,-52,.5,0],[12.6,18,-56,1.5,0],[13.4,20,-58,.4,0]],lit)]);

beat('The egg with legs','egg_hunt',
 [[0,'scan'],[.9,'point'],[1.5,'crouch'],[2.4,'high'],[4.2,'crouch'],[5.2,'offer'],[6.2,'scan'],[7.1,'reach'],[7.9,'wide'],[8.8,'scan'],[10.4,'crouch'],
  [11.4,'wide'],[12.4,'sit'],[13.6,'offer'],[14.8,'high'],[15.8,'ready']],
 [[1,'huh'],[1.8,'bucket-sand'],[2.5,'laugh'],[4.5,'bucket-sand'],[5.3,'hum'],[7.1,'crab-walk'],[7.9,'gasp'],[8.6,'run'],[9.6,'crab-walk'],
  [11.4,'laugh'],[12.6,'crab-castanet'],[13.8,'shell'],[14.8,'laugh']],
 // He scoops the eggs up with the bucket: it tips over to the egg, and straightens up again with the egg in it.
 [go('egg-red',[[0,52,-6,1,0],[1.8,52,-6,1,0],[1.95,43,-7,1,-.9],[2.1,41,-7,1,-1]],sand),
  go('egg-blue',[[0,112,-6,1,.2],[4.5,112,-6,1,.2],[4.65,105,-7,1,-.7],[4.8,103,-7,1,-.8]],sand),
  held('bucket',0,1.6,.95),go('bucket',[[1.6,'hand',0,.95,0],[1.75,'hand',0,.95,1.2],[2,'hand',0,.95,1.2],[2.2,'hand',0,.95,0]]),
  held('bucket',2.2,4.3,.95),go('bucket',[[4.3,'hand',0,.95,0],[4.45,'hand',0,.95,1.2],[4.7,'hand',0,.95,1.2],[4.9,'hand',0,.95,0]]),
  held('bucket',4.9,12.4,.95),
  rest('bucket',[[12.4,'hand',0,.95,0],[12.8,114,-9,.95,0]],sand),
  rest('crab',[[0,158,-3,.75,0],[6.9,158,-3,.75,0],[7.4,172,-3,.75,0],[8.4,176,-3,.75,0],[10,196,-3,.75,0],[10.6,158,-3,.75,0],[16,158,-3,.75,0]],sand),
  rest('egg-gold',[[0,158,-13,1.25,0],[6.9,158,-13,1.25,0],[7.1,160,-18,1.25,.1],[7.4,172,-14,1.25,0],[8.4,176,-14,1.25,0],[10,196,-14,1.25,.1],
    [10.6,158,-14,1.25,0],[13,158,-14,1.25,0],[13.4,158,-22,1.25,.2],[13.8,158,-14,1.25,0]]),
  oops(7.9),love(14.2,158,-34)],
 {moves:[[2.9,72,1.4],[8.6,86,1.5]],palm:{prop:'bucket',scale:.95,angle:0}});

// The ship has fireworks. He has one rocket, and it will not go off until he picks it up.
beat('Rockets red glare','fourth_july',
 [[0,'ready'],[.7,'bend-deep',-1],[1.8,'ready'],[3.2,'scan'],[5,'high'],[5.6,'wide'],[6.2,'high'],[7.2,'offer'],[8.2,'lower-seat'],[8.6,'crouch'],[9,'lower-seat'],[9.4,'crouch'],[9.8,'lower-seat'],[10.6,'ready',-1],[11.8,'head-down',-1],[14,'wake-seat',-1],
  [14.8,'ready'],[16.6,'bend'],[17.8,'scratch-head'],[18.6,'half-reach'],[19.7,'offer'],[21,'wave'],[25.4,'high'],[26.8,'lower-seat'],[27.2,'gaze'],[28.8,'stretch-seat'],[30.6,'gaze'],[34.4,'ready']],
 [[1.1,'pole-plant'],[2.2,'ship'],[3.2,'rocket'],[3.7,'firework'],[4.6,'rocket'],[5.2,'firework'],[5.3,'hey'],[7.3,'huh'],[8.25,'shell'],[9.05,'shell'],[9.85,'shell'],[10,'fuse'],[10.7,'run'],[13,'huh'],[14.4,'sigh'],[17.9,'huh'],[19.7,'hum'],[20.6,'fuse'],
  [21.2,'gasp'],[21.4,'rocket'],[22.6,'rocket'],[23.6,'gasp'],[24.6,'rocket'],[25.8,'firework'],[26.8,'bonk'],[27,'ouch'],[28.2,'firework'],[28.8,'laugh'],[29.2,'firework'],[29.9,'firework'],[30.4,'firework'],[31,'applause'],[31.4,'firework'],[32,'firework'],[34,'sigh']],
 [held('flag',0,1,.95,.1),rest('flag',[[1,'hand',0,-.95,-.1],[1.4,-52,-5,-1,0]],{...sand,close:true}),
  go('ship',[[1.2,420,-135,.24,0],[8,190,-134,.32,0],[33,60,-134,.32,0],[37,-60,-135,.28,0]],{...steady,flip:1}),
  go('rocket',[[0,112,-19,1,.08],[18.9,112,-19,1,.08],[19.3,'hand',0,1,0]],{...beached,close:true}),held('rocket',19.3,24.9,1,.1),
  go('rocket',[[24.9,'hand',0,1,.1],[25.8,74,-300,1,.05]]),
  held('pebble',8.2,10.5,.42),
  ...[8.25,9.05,9.85].map(t=>pop('spark',t,98,-8,.7,.35)),
  go('spark',[[9.9,114,-10,.4,0],[10.4,114,-11,.8,0],[11.4,114,-13,.7,0],[12.6,114,-15,.15,0]],lit),go('puff',[[12.6,114,-18,.3,0],[14,118,-44,.8,0]],{fade:[13.2,14]}),
  ...[21.4,21.8,22.2,22.6,23,23.4,23.8,24.2,24.6].map((t,i)=>go('puff',[[t,[54,74,116,154,168,146,98,58,58][i],[-10,-50,-104,-146,-176,-196,-196,-186,-190][i]-20,.5,0],[t+1.2,[54,74,116,154,168,146,98,58,58][i]-8,[-10,-50,-104,-146,-176,-196,-196,-186,-190][i]-6,1.3,0]],{fade:[t+.3,t+1.2]})),
  rest('crab',[[27.4,260,30,.7,0],[29.4,134,-3,.8,0],[30.8,134,-3,.8,0],[31,134,-10,.8,.2],[31.3,134,-3,.8,0],[31.6,134,-10,.8,-.2],[31.9,134,-3,.8,0],[32.2,134,-10,.8,.2],[32.5,134,-3,.8,0]],sand),
  ...[[3.2,268,-148],[4.7,242,-148],[27.7,86,-150],[28.7,84,-150],[29.4,80,-150],[29.9,78,-150],[30.9,74,-150],[31.5,70,-150]].map(([t,x,y],i)=>go('spark',[[t,x,y,.4,0],[t+.5,x+(i%2?14:-12),y-74,.8,0]],lit)),
  ...[[3.7,256,-224,2.2],[5.2,256,-226,2.5],[25.8,74,-292,4.4],[28.2,74,-232,2.6],[29.2,130,-226,2.4],[29.9,-20,-238,2.8],[30.4,170,-250,2.6],[31.4,60,-262,3.2],[32,-70,-236,2.6],[32.2,150,-218,2.6]]
    .map(([t,x,y,size],i)=>go('burst',[[t,x,y,.3,0],[t+.8,x,y,size,i%2?-.3:.3],[t+1.6,x,y+10,size*1.15,i%2?-.4:.4]],{...lit,fade:[t+.7,t+1.6]})),
  oops(21.1),pop('dust',26.85,50,-3,1.8)],
 {moves:[[1.8,66,1],[10.7,20,1.8],[15,68,.7]],body:[[0,0,0],[21.3,0,0],[21.8,6,-34],[22.4,48,-92],[23,92,-138],[23.5,96,-166],[24,44,-186],[24.6,-14,-176],[25.2,-24,-176],[25.9,-22,-150],[26.8,-18,0]],
  palm:{prop:'flag',scale:.95,angle:.1},safetyLimit:120});

// Everybody gets a piece. Then there is one left.
beat('Table for three','thanksgiving',
 [[0,'half-reach'],[.9,'crouch'],[1.4,'rest'],[3.6,'gaze'],[4.6,'wave'],[5.3,'high'],[6.2,'lower-seat'],[7.7,'cupped'],[9.6,'rest'],[11,'lower-seat'],[11.8,'cupped'],[13.6,'rest'],[15.2,'point'],[16.8,'crouch'],[17.1,'lower-seat'],[17.6,'crouch'],[18,'lower-seat'],[18.4,'crouch'],
  [18.8,'lower-seat'],[19.2,'stretch-seat'],[20,'lower-seat'],[21.5,'gaze'],[23.6,'stretch-seat'],[25,'cupped'],[26.4,'sleep'],[31,'ready']],
 [[.7,'pan-sizzle'],[1.6,'hum'],[3.6,'crab-walk'],[4.4,'gull-land'],[4.7,'hey'],[6.4,'shell-rattle'],[7.2,'cake-sand'],[8,'slurp'],[8.8,'slurp'],[9.8,'crab-castanet'],[10.5,'bird'],[11.4,'cake-sand'],[12.1,'slurp'],[12.8,'slurp'],[13.8,'huh'],[15.3,'hey'],
  [16.5,'whoosh'],[17.1,'strain'],[17.5,'crab-pinch'],[18,'strain'],[18.4,'gull-alarm'],[18.9,'strain'],[19.3,'whoosh'],[20.8,'bonk'],[21.2,'ouch'],[22.4,'bird'],[23.7,'laugh'],[25.3,'slurp'],[27,'snore'],[28.6,'snore']],
 [held('pie',0,.6,1.15),
  rest('plank',[[0,67,-13,1.45,.34]],{...beached,close:true}),
  go('pie',[[.6,'hand',0,1.15,0],[.95,58,-26,1.15,0],[17.1,58,-26,1.15,0],[17.35,51,-27,1.15,-.12],[17.7,67,-27,1.15,.14],[18.1,50,-27,1.15,-.14],[18.5,68,-28,1.15,.16],[18.9,52,-27,1.15,-.14],[19.15,'hand',0,1.15,0]],
   {right:true,close:true,on:'plank',eaten:[[7.15,.25],[9.9,.38],[10.5,.5],[11.4,.75]]}),
  {...held('pie',19.15,19.6,1.15),right:true,eaten:[[0,.75]]},go('pie-tin',[[19.6,'hand',0,1.15,0],[20.2,30,-215,1.15,-2.4],[20.8,'head',0,1.15,-Math.PI]],{close:true}),
  // The last piece goes to the one who did not pull.
  go('pie-slice',[[19.6,'hand',0,.9,0],[20.5,124,-9,.9,6.28,70],[20.9,124,-9,.9,6.28]],{on:'bird',fade:[20.6,20.9]}),
  worn('pie-tin',20.8,31,1.15,-Math.PI),rest('pie-tin',[[31,'head',0,1.15,-3.14],[31.6,-44,-7,1.15,-6.28,10]],sand),
  go('pie-slice',[[7.15,46,-23,1,0],[7.5,'hand',0,1,0]],{close:true}),held('pie-slice',7.5,8.8,1),
  go('pie-slice',[[11.4,46,-24,1,0],[11.7,'hand',0,1,0]],{close:true}),held('pie-slice',11.7,12.8,1),
  go('pie-slice',[[9.9,64,-25,.8,0],[10.2,97,-7,.8,.3,8],[12.6,97,-7,.8,.3]],{on:'crab',fade:[12.2,12.6]}),
  ...shower('dust',20.85,2,-66,.4,30,14,.6),
  ...carrying(rest('crab',[[2.8,240,28,.7,0],[5,104,3,.8,0],[6.4,104,3,.8,0],[6.7,104,-11,.8,.1],[7.1,104,3,.8,0],[9.7,104,3,.8,0],[9.9,90,3,.8,0],[10.3,104,3,.8,0],[15.6,104,3,.8,0],[17,90,3,.8,0],[17.35,84,3,.8,0],[17.7,97,3,.8,0],[18.1,83,3,.8,0],[18.5,98,3,.8,0],
     [18.9,85,3,.8,0],[19.2,92,3,.8,0],[19.6,112,3,.8,0,12],[31,112,3,.8,0]],{...sand,close:true}),
    crab=>riding('shell',.7,crab,2.8,6.4,{sink:3,after:[[6.9,152,-3,.7,.3,20]],until:7})),rest('shell',[[6.9,152,-3,.7,.3]],{...sand,close:true}),
  rest('bird',[[2.6,340,-150,.7,0],[4.4,132,-13,.75,0,8],[10.3,132,-13,.75,0],[10.5,84,-33,.75,0],[10.8,84,-33,.75,0],[11.2,132,-13,.75,0],[15.6,132,-13,.75,0],[18.2,132,-13,.75,0],[18.45,72,-41,.75,0],[19.2,72,-41,.75,0],[19.7,140,-13,.75,0,16],
   [21.4,140,-13,.75,0],[22.2,1,-68,.75,0,16],[24.2,1,-68,.75,0],[25,140,-13,.75,0,16],[32,140,-13,.75,0]],{rests:.45}),
  oops(14),theirs(14.3,104,-24),theirs(14.6,132,-36),oops(20.9),...dizzy(21,22.1),love(24,88,-40),snore(27.4,112,-26),snore(29,140,-36)],
 {body:[[0,0,0],[17.1,0,0],[17.35,-5,0],[17.7,7,0],[18.1,-6,0],[18.5,8,0],[18.9,-6,0],[19.2,0,0],[19.4,-10,0],[20.4,-4,0],[20.65,0,0]],palm:{prop:'pie',scale:1.15,angle:0},safetyLimit:120});

beat('Secret Santa','secret_santa',
 [[0,'scan'],[.9,'crouch'],[2,'listen'],[2.8,'high'],[5,'crouch',-1],[8,'scan',-1],[9.4,'high',-1],[12.2,'crouch',-1],[13.4,'offer',-1],[14.6,'high',-1],[15.6,'wave',-1],[16.6,'ready',-1]],
 [[.4,'hum'],[1.2,'boot'],[2.8,'whistle'],[3.4,'run'],[5.6,'crab-walk'],[7,'huh'],[7.6,'paper'],[8.2,'cloth'],[8.6,'crab-castanet'],[9.5,'laugh'],
  [11.8,'crab-walk'],[13,'shell'],[13.6,'shell'],[14.6,'laugh']],
 [worn('santa-hat',0,20,.95),
  held('gift',0,1.1,.9),
  go('gift',[[1.1,'hand',0,.9,0],[1.5,42,-3,.95,0],[7,42,-3,.95,0],[7.2,42,-6,.95,.12],[7.4,42,-3,.95,-.12],[7.6,42,-4,1.05,0]],sand),
  pop('burst',7.6,42,-12,.9,.6),
  // Round the shell and back with it, all the way to his feet.
  go('shell',[[0,-46,-5,.75,0],[11.7,-46,-5,.75,0],[13,54,-5,.75,6.28],[13.5,'hand',0,.8,6.28]],beached),
  ...carrying(rest('crab',[[5,-120,34,.65,0],[6.8,14,-4,.8,0],[7.4,14,-4,.8,0],[7.8,14,-12,.8,0],[8.2,14,-4,.8,0],[8.6,14,-4,.8,0],[8.8,14,-14,.8,.15],[9.2,14,-4,.8,0],[9.6,14,-4,.8,0],[9.9,14,-12,.8,-.15],
    [10.3,14,-4,.8,0],[10.6,14,-4,.8,0],[11.1,-44,9,.8,0],[11.5,-66,-4,.8,0],[11.7,-66,-4,.8,0],[13,34,-4,.8,0],[14.4,34,-4,.8,0],[14.8,34,-12,.8,.1],[15.2,34,-4,.8,0]],sand),
    crab=>riding('santa-hat',.6,crab,8.2,30,{sink:3,before:[[7.6,42,-14,.4,0]]})),
  held('shell',13.5,20,.8),love(14.6,34,-30)],
 {moves:[[3,110,1.6,1],[10.4,92,1.3,-1]],palm:{prop:'gift',scale:.9,angle:0},pack:17});
// ------------------------------------------------------------------ out of nowhere

beat('Engine trouble','jet_engine',
 [[0,'crouch'],[.8,'sit'],[3.3,'listen'],[4.1,'scan'],[4.6,'high'],[6.5,'crouch'],[7.6,'scan'],[8.4,'wide'],[10.8,'reach'],[11.5,'high'],[12.3,'crouch'],
  [13.2,'offer'],[16,'high'],[16.8,'wide'],[17.8,'offer'],[19.2,'ready']],
 [[.7,'pan-sizzle'],[1.6,'hum'],[3.1,'falling'],[4.6,'gasp'],[4.9,'run'],[6,'boom'],[6.3,'crash'],[7.5,'cough'],[8.6,'huh'],[11.3,'fizz'],[11.5,'ouch'],
  [13.4,'pan-sizzle'],[14.5,'hum'],[15.8,'cork-pop'],[16,'gull-alarm'],[17.8,'laugh']],
 [held('pan',0,.7,.9),rest('pan',[[.7,'hand',0,.9,0],[.9,56,-7,.9,0],[6,56,-7,.9,0],[6.2,54,-30,.9,-.6],[6.6,56,-7,.9,0]],{...sand,until:12.4}),
  held('pan',12.4,22,.9),
  rest('jet-engine',[[4.5,340,-400,1,-.9],[6,94,4,1,.1],[6.18,94,-3,1,.16],[6.4,94,4,1,.1]],sand),
  ...[0,1,2,3].map(i=>pop('dust',6+i*.05,62+i*28,-3,1.7,1.1)),oops(4.2),
  go('flame',[[6.2,43,-24,1,0],[8,43,-24,.6,0],[19.5,43,-24,.5,0]],{...lit,fade:[18,19.5]}),
  ...[7,8.2,9.4,10.6,11.8,13].map(t=>pop('puff',t,110,-58,1.2,1.3)),
  ...[13.8,14.7,15.6].map(t=>pop('puff',t,34,-62,.9,1)),
  go('bird',[[15.8,142,-18,.4,0],[16.5,190,-70,.8,0],[18.6,440,-230,.6,0]]),oops(15.95),love(18,34,-70)],
 {moves:[[4.7,-92,2.1,1],[9,0,1,1]],palm:{prop:'pan',scale:.9,angle:0}});

beat('Signal lost','satellite',
 [[0,'crouch'],[.7,'sit'],[4.75,'high'],[5.6,'wide'],[6.6,'crouch'],[7.8,'scan'],[8.6,'reach'],[9.4,'listen'],[10.6,'wide'],[11.1,'high'],[11.6,'wide'],[12.1,'high'],
  [12.6,'wave'],[13.1,'high'],[14,'wide'],[15,'crouch'],[16.2,'scan'],[17.2,'wave'],[18.4,'ready']],
 [[.8,'book-open'],[2.2,'page-turn'],[3.4,'falling'],[4.7,'crash'],[4.9,'gasp'],[7,'radio-chirp'],[7.9,'huh'],[8.8,'bonk'],[9.2,'radio-tune'],[10.5,'radio-melody'],
  [12.2,'laugh'],[13.9,'fizz'],[14.2,'gasp'],[14.7,'whoosh'],[17.2,'hey']],
 [held('book',0,4.75,.9),rest('book',[[4.75,'hand',0,.9,0],[4.92,46,-84,.9,.9],[5.1,14,-122,.9,2],[5.4,-34,-112,.9,4],[6.1,-54,-5,.9,6.6]],sand),
  go('satellite',[[4,260,-400,.9,1.2],[4.7,84,4,1,.2],[4.85,84,-7,1,.28],[5.05,84,4,1,.2],[8.8,84,4,1,.2],[8.95,84,1,1,-.04],[9.1,84,2,1,.06],[14.2,84,2,1,.06],[14.5,84,0,1,-.05],
    [15.4,92,-70,1,0],[17.4,150,-420,.5,.1]]),
  ...[0,1,2].map(i=>pop('dust',4.7+i*.05,56+i*28,-3,1.5,1)),oops(4.8),
  ...[10.5,11.2,11.9,12.6,13.3].map((t,i)=>song(t,84,-58,60+i*17,-122-i%2*20,i%2?.3:-.3)),
  go('flame',[[14.2,84,2,.3,0],[15.4,92,-62,.7,0],[17.4,150,-408,.3,0]],lit),pop('puff',14.3,70,-5,1.4,1),pop('puff',14.5,104,-5,1.5,1.1)],
 {palm:{prop:'book',scale:.9,angle:0}});

// Pianos fall, that is how it is. This one is in tune, and then its stool comes.
beat('Grand delivery','piano_drop',
 [[0,'bend-deep',-1],[.7,'ready'],[1.1,'crouch'],[1.4,'lower-seat'],[1.65,'crouch'],[1.9,'lower-seat'],[2.4,'crouch'],[2.9,'lower-seat'],[3.2,'bend-deep',-1],[4.1,'ready',-1],[4.4,'ready'],[4.7,'high'],[5.6,'scan'],[6.5,'wide'],[7.2,'lower-seat'],[8.7,'rest'],[9.4,'offer'],[10.2,'bend-deep',-1],[11.1,'ready'],[13.1,'reach'],[14.2,'listen'],
  [15,'reach'],[17.2,'high'],[17.8,'reach'],[19.4,'scan'],[20.2,'wide'],[21.2,'scratch-head'],[22.7,'high'],[23.2,'lower-seat'],[23.5,'rising'],[23.9,'lower-seat'],[24.4,'rising'],[24.8,'lower-seat'],
  [25.3,'rising'],[25.7,'lower-seat'],[26.2,'stretch-seat'],[26.8,'lower-seat'],[27.2,'rising'],[27.6,'lower-seat'],[28,'rising'],[28.4,'lower-seat'],[29.2,'stretch-seat'],[30.8,'high'],[31.6,'bend-deep'],[32.8,'ready']],
 [[.4,'bucket'],[1.4,'sand-scratch'],[2,'sand-scratch'],[3,'sand-scratch'],[3.8,'bucket'],[4.8,'laugh'],[5.2,'falling'],[6.5,'crash'],[6.7,'piano-jangle'],[7.2,'bonk'],[8.1,'bucket'],[8.5,'gasp'],[9.6,'huh'],[10.6,'bucket'],[13.8,'piano-key'],[14.4,'huh'],[15.4,'piano-run'],[16,'piano-run'],[16.6,'crab-castanet'],[17.2,'laugh'],
  [18.1,'piano-run'],[18.9,'falling'],[20.2,'wood-thump'],[20.4,'gasp'],[21.3,'huh'],[23.35,'piano-run'],[24.1,'piano-run'],[24.9,'piano-run'],[25.2,'gull-land'],[25.8,'piano-run'],[26.9,'piano-run'],[27.7,'piano-run'],[28.5,'piano-run'],[29.2,'piano-jangle'],
  [29.8,'applause'],[31,'laugh']],
 [held('bucket',0,.3,.95),go('bucket',[[.3,'hand',0,-.95,0],[.6,-50,-9,-.95,0],[3.6,-50,-9,-.95,0],[3.85,'hand',0,-.95,0]],{...sand,close:true}),held('bucket',3.85,6.6,.95),go('bucket',[[6.6,'hand',0,.95,0],[7.2,-30,-200,.95,-2],[8.1,'head',0,.95,-Math.PI]],{close:true}),worn('bucket',8.1,9.5,.95,-Math.PI),held('bucket',9.5,10.4,.95),
  rest('bucket',[[10.4,'hand',0,-.95,0],[10.75,-78,-9,-.95,0]],{...sand,close:true}),
  go('castle',[[0,52,-1,.55,0],[1.3,52,-1,.55,0],[1.5,52,-1,.7,0],[1.9,52,-1,.7,0],[2.1,52,-1,.85,0],[2.9,52,-1,.85,0],[3.1,52,-1,1,0],[6.5,52,-1,1,0]],{...beached,close:true}),
  rest('piano',[[5.5,92,-460,-1.15,.3],[6.5,92,2,-1.15,0],[6.66,92,-9,-1.15,-.07],[6.9,92,2,-1.15,0],[23,92,2,-1.15,0],[23.4,92,2,-1.15,.02],[23.8,92,2,-1.15,0],[24.2,92,2,-1.15,-.02],[24.6,92,2,-1.15,0],[25,92,2,-1.15,.02],[25.4,92,2,-1.15,0],[25.8,92,2,-1.15,-.02],[26.2,92,2,-1.15,0],
   [26.8,92,2,-1.15,.02],[27.2,92,2,-1.15,0],[27.6,92,2,-1.15,-.02],[28,92,2,-1.15,0]],{...sand,close:true}),
  ...[0,1,2,3,4].map(i=>pop('dust',6.5+i*.05,40+i*26,-3,1.9,1.3)),...shower('dust',6.55,70,-10,.7,70,60,.9),oops(8.5),
  go('crab',[[16.2,112,-62,.5,.2],[16.6,112,-84,.8,0],[17,105,-81,.8,.2],[17.4,118,-88,.8,0],[17.8,105,-81,.8,.2],[18.2,118,-88,.8,0],[18.6,112,-81,.8,0],[23,112,-81,.8,0],...Array.from({length:13},(_,i)=>[23.3+i*.45,i%2?105:120,i%2?-81:-90,.8,i%2?.2:-.2]),[29.2,112,-81,.8,0],[29.4,112,-92,.8,.3],[29.7,112,-81,.8,0],
   [32.6,112,-81,.8,0],[33.1,150,-3,.8,0,20],[35.4,330,30,.7,0]],{on:'piano',rests:.6}),
  go('bird',[[23.6,360,-190,.7,0],[25.1,86,-91,.75,0,12],[29.8,86,-91,.75,0],[31.8,-320,-210,.6,0]],{on:'piano',rests:.45}),
  ...[15.4,15.8,16.2,16.6,18.1,18.7,...Array.from({length:14},(_,i)=>23.4+i*.42)].map((t,i)=>song(t,62+i%3*12,-50,30+i*37%110,-120-i%3*22,i%2?.3:-.3)),
  rest('stool',[[19.2,26,-420,1,.4],[20.2,26,2,1,0],[20.35,26,-9,1,-.12],[20.5,26,2,1,0]],{...sand,close:true}),...[0,1,2].map(i=>pop('dust',20.2+i*.05,4+i*18,-3,1.4,.9)),oops(20.4)],
 {moves:[[11.2,2,.8]],body:[[0,0,0],[6.5,0,0],[7.2,-34,0,26],[11.21,-34,0],[11.3,0,0],[12.9,0,0],[13.2,10,0],[14.2,10,0],[14.4,4,0],[14.9,4,0],[15.2,10,0],[17.2,10,0],[17.5,8,-9],[17.8,10,0],[19.3,10,0],[19.5,4,0],[19.8,4,0],[20.25,-32,0,18],[22.65,-32,0],[23.2,24,-28,30],[23.35,24,-28],[23.6,26,-30],[23.9,24,-28],[24.4,26,-30],[24.8,24,-28],[25.3,26,-30],[25.7,24,-28],
   [27.2,26,-30],[27.6,24,-28],[28,26,-30],[28.4,24,-28],[30.4,24,-28],[30.9,-22,0,14]],
  palm:{prop:'bucket',scale:.95,angle:0},safetyLimit:120});

beat('Up periscope','periscope',
 [[0,'scan'],[1.6,'point'],[2.6,'scan'],[4.4,'crouch'],[6,'high'],[7,'scan'],[8,'listen'],[9.2,'scan',-1],[10,'crouch',-1],[11.6,'wide',-1],[12.6,'raise',-1],[13.6,'strike',-1],
  [14.8,'scan'],[16,'high'],[17.2,'offer'],[18.4,'ready']],
 [[.8,'hum'],[2.8,'drip'],[3.4,'antenna-click'],[5.9,'gasp'],[6.2,'splash-big'],[8.1,'huh'],[8.4,'drip'],[10.6,'antenna-click'],[11.3,'whale-spout'],[11.9,'cough'],
  [12.7,'grumble'],[14.2,'bell'],[15.4,'fish'],[16.1,'laugh']],
 [held('scope',0,6,.9),rest('scope',[[6,'hand',0,.9,0],[6.5,30,-5,.9,2.2]],sand),
  go('periscope',[[2.6,84,66,.12,0],[3.6,84,64,1.35,0],[4.6,84,64,1.35,.08],[5.2,84,64,1.35,-.06],[5.9,84,64,1.35,0],[6.3,84,66,.12,0]],sea),
  pop('splash',2.6,84,62,.8),pop('splash',6.1,84,62,1.3),oops(5.95),
  go('periscope',[[8,-84,66,-.12,0],[8.8,-84,64,-1.35,0],[10.6,-84,64,-1.35,.1],[11.2,-84,64,-1.35,-.1],[13.4,-84,64,-1.35,0],[13.8,-84,64,-1.35,.3],[14.2,-84,64,-1.35,0],[14.8,-84,66,-.12,0]],sea),
  pop('splash',8,-84,62,.8),pop('splash',14.6,-84,62,1),
  ...[0,1,2,3,4,5].map(i=>go('drop',[[11.2+i*.09,-58,-22,1.6,-1.2],[11.55+i*.09,-8,-70+i%3*7,1.8,-1.2]])),pop('splash',11.55,-4,-58,1),
  ...[0,1,2,3].map(i=>go('drop',[[12.1+i*.3,-8+i*5,-50,1.2,0],[12.6+i*.3,-9+i*5,-3,1,0]])),
  pop('splash',15.3,120,62,.9),go('fish',[[15.3,120,60,.6,-.6],[16.3,'hand',0,1,.35,46]]),held('fish',16.3,22,1,.35)],
 {palm:{prop:'scope',scale:.9,angle:0}});

// ------------------------------------------------------------------ while he sleeps
// Nobody but the viewer sees any of this. All he gets is what was left behind.

beat('The wrong island, says the wizard','wizard_nap',
 [[0,'wide'],[1.1,'crouch'],[1.9,'sit'],[3.2,'sleep'],[16.2,'high'],[17,'listen'],[18.1,'scan'],[20.9,'crouch'],[21.9,'offer'],[23.4,'high'],[24.6,'ready']],
 [[.2,'yawn'],[3.6,'snore'],[5.2,'magic'],[5.5,'fizz'],[6.2,'mutter'],[7.2,'snore'],[8.2,'page-turn'],[9.4,'magic'],[9.7,'cork-pop'],[10.6,'snore'],[11.4,'magic'],
  [12.7,'hum'],[13.4,'snore'],[14,'huh'],[14.9,'magic'],[16.2,'gasp'],[17.2,'huh'],[18.6,'magic'],[22,'cake-sand'],[23.4,'laugh']],
 [pop('burst',5.1,92,-44,1.3,.8),pop('puff',5.15,84,-20,2.2,1),pop('puff',5.25,104,-46,2.2,1.1),
  go('crab',[[5.8,230,30,.7,0],[8,150,0,.8,0],[9.5,146,-3,.8,0]],sand),
  go('wizard',[[5.3,94,0,.95,0],[6.2,94,0,.95,0],[6.4,94,0,-.95,0],[7.3,94,0,-.95,0],[7.5,94,0,.95,0],[8.8,94,0,.95,0],[9,94,0,-.95,0],[9.3,94,0,-.95,.12],[9.6,94,0,-.95,0],[10.5,94,0,-.95,0],
    [10.7,94,0,.95,0],[11.2,94,0,.95,0],[11.4,94,0,.95,-.16],[11.8,94,0,.95,0],[13.6,94,0,.95,0],[13.8,94,-9,.95,0],[14,94,0,.95,0],[15,94,0,.95,0]],{g:'ground',grow:.25}),
  go('book',[[7.8,68,-46,.7,0],[8.8,68,-46,.7,0]]),
  go('spark',[[9.3,118,-60,.5,0],[9.6,146,-10,1.6,0]],lit),pop('burst',9.5,146,-12,1,.7),
  go('cake',[[9.6,146,-6,.95,0],[21.2,146,-6,.95,0],[21.7,'hand',0,.95,0]],sand),held('cake',21.7,30,.95),love(22.6,134,-74),
  go('spark',[[11.4,66,-64,.5,0],[11.8,4,-62,1.6,0]],lit),pop('burst',11.7,4,-62,.9,.7),
  worn('wizard-hat',11.8,18.6,.9),theirs(13.8,94,-104),
  pop('burst',14.8,92,-44,1.3,.8),pop('puff',14.85,84,-20,2.2,1),pop('puff',14.95,104,-46,2.2,1.1),
  pop('puff',18.5,-2,-94,1.1,.8),go('bird',[[18.6,-2,-92,.5,0],[19.2,50,-140,.8,0],[21.4,380,-260,.6,0]]),oops(18.7),oops(16.3)],
 {moves:[[19.3,104,1.5,1]]});

beat('The night shift','crab_carry',
 [[0,'wide'],[1.1,'crouch'],[1.9,'sit'],[3.2,'sleep'],[17.6,'high'],[18.4,'wide'],[19.4,'scan'],[20.6,'crouch'],[21.8,'ready']],
 [[.2,'yawn'],[3.6,'snore'],[5,'crab-walk'],[6.2,'crab-castanet'],[6.8,'strain'],[7.4,'crab-walk'],[8.4,'snore'],[9.2,'crab-walk'],[10.6,'whale-spout'],[11.6,'crab-walk'],[12.6,'snore'],
  [13.4,'crab-walk'],[15,'wood-thump'],[15.6,'crab-castanet'],[16.6,'snore'],[17.5,'crab-pinch'],[17.65,'ouch'],[19.4,'huh'],[20.7,'crab-walk']],
 // Who comes first goes furthest, and each leaves on its own side, so nobody walks through anybody.
 [...[33,11,-11,-33].map((off,i)=>rest('crab',[[4.4+i*.2,-170-i*26,30,.6,0],[6+i*.15,off,2,.74,0],[6.8,off,0,.74,0],[10.4,off+170,0,.74,0],[11.2,off+170,0,.74,0],[14.8,off,0,.74,0],
    ...(i===2 ? [[17.5,off,2,.62,0],[18,off+55,-2,.62,0,26],[20.6,off+58,0,.62,0],[23,off+250,34,.5,0]] :
      [[15.4,off+Math.sign(off)*(68-i*4),6,.62,0],[16.2,off+Math.sign(off)*(74-i*4),6,.62,0],[18.6,Math.sign(off)*(270-i*20),34,.5,0]])],{g:'ground',close:true})),
  go('whale',[[9.6,300,110,.5,-.3],[10.5,300,70,.8,0],[11.6,300,72,.8,0],[12.6,310,116,.5,.4]]),pop('splash',9.8,300,82,1.4),go('spray',[[10.5,310,50,.8,0],[11.5,310,50,.8,0]]),
  oops(17.6)],
 {body:[[0,0,0],[6.2,0,0],[6.8,0,-5],[10.4,170,-5],[11.2,170,-5],[14.8,0,-5],[15,0,0]]});

beat('Sorry we missed you','missed_ship',
 [[0,'crouch'],[1.2,'high'],[2,'scan'],[3,'wide'],[3.9,'sit'],[5,'sleep'],[18.6,'high'],[19.3,'crouch'],[20.2,'offer'],[21.8,'scan'],[22.6,'wave'],[23.3,'high'],[23.9,'wave'],[24.6,'wide'],[25.8,'ready']],
 [[.8,'pole-plant'],[2.2,'sigh'],[3.1,'yawn'],[5.4,'snore'],[7.8,'ship'],[8.8,'snore'],[10.2,'ship'],[11,'bell'],[11.8,'snore'],[13.4,'wood-thump'],[13.9,'paper'],[14.6,'snore'],[17.2,'ship'],
  [18.6,'huh'],[19.5,'paper'],[21.9,'gasp'],[22.7,'hey'],[24,'hey'],[24.8,'grumble']],
 [held('flag',0,.8,.95,.1),rest('flag',[[.8,'hand',0,.95,.1],[1.1,38,-5,1,0]],sand),
  go('ship',[[6,-560,-138,.4,0],[10,96,-112,1.5,0],[15.4,100,-112,1.5,0],[19.5,330,-132,.7,0],[25,430,-141,.22,0]]),
  go('boat',[[11,124,-106,.35,0],[13,96,-84,.75,0],[14.6,96,-84,.75,0],[16.8,140,-110,.3,0]]),
  go('paper',[[13.3,96,-90,.35,0],[14.1,54,3,.8,.2,26],[19.6,54,3,.8,.2],[20.2,'hand',0,.8,0]],sand),held('paper',20.2,30,.85),oops(22)],
 {palm:{prop:'flag',scale:.95,angle:.1}});

beat('Routine checkup','ufo_checkup',
 [[0,'wide'],[1.1,'crouch'],[1.9,'sit'],[3.2,'sleep'],[17.4,'high'],[18.2,'listen'],[19.6,'wide'],[20.2,'high'],[20.8,'wide'],[21.4,'scan'],[22.6,'point'],[23.8,'ready']],
 [[.2,'yawn'],[3.6,'snore'],[4.8,'ufo'],[6.4,'ufo-beam'],[7.6,'snore'],[9.2,'antenna-click'],[9.8,'radio-chirp'],[10.6,'antenna-click'],[11.2,'bell'],[12.2,'ufo-beam'],[13.6,'snore'],[14.8,'ufo'],
  [17.4,'huh'],[18.4,'radio-tune'],[19.5,'radio-melody'],[21.5,'crab-walk'],[22.6,'gasp']],
 [go('ufo',[[4.4,-460,-250,.4,.2],[6,6,-238,1.3,0],[14.6,6,-238,1.3,0],[17,460,-330,.4,-.3]]),
  go('beam',[[6.2,6,-226,.3,0],[6.6,6,-226,1.5,0],[14,6,-226,1.5,0],[14.4,6,-226,.2,0]],lit),
  ...[9.2,9.9,10.6].map((t,i)=>pop('burst',t,[-20,34,6][i],[-120,-128,-160][i],.45,.4)),
  worn('antennae',10.7,30,1),
  ...[18.6,19.3,20,20.7].map((t,i)=>song(t,8,-108,-14+i*18,-158,i%2?.3:-.3)),
  ...carrying(go('crab',[[20.6,230,32,.7,0],[22.6,96,-3,.8,0],[25.6,96,-3,.8,0]],sand),crab=>riding('antennae',.65,crab,20.6,25.6,{sink:4,until:25.6})),oops(22.7)],
 {body:[[0,0,0],[6.8,0,0],[9,0,-82],[11.8,0,-82],[14,0,0]]});

beat('Tucked in','kraken_nanny',
 [[0,'wide'],[1.1,'crouch'],[1.9,'sit'],[3.2,'sleep'],[18.4,'high'],[19.2,'crouch'],[20.2,'offer'],[21.4,'scan'],[22.8,'wave'],[24.2,'wide'],[25.4,'ready']],
 [[.2,'yawn'],[3.6,'snore'],[5,'drip'],[6.6,'cloth'],[7.6,'snore'],[9,'drip'],[10.4,'hum'],[11,'gull-land'],[11.8,'gull-alarm'],[12.5,'gull-alarm'],[13.1,'splash-big'],[14.2,'snore'],
  [15.4,'whale-low'],[17,'drip'],[18.4,'huh'],[20.2,'cloth'],[22.4,'drip'],[24.2,'gasp']],
 [pop('splash',4.8,70,58,1.1),
  go('tentacle',[[4.8,70,62,.1,0],[6.2,70,60,1,.1],[7,62,60,1.08,-.14],[8,66,60,1,.05],[10.8,70,60,1,.12],[12.2,96,60,1.05,.35],[13,110,60,.9,.5],[14.2,70,60,1,.1],[15,58,60,1.12,-.1],
    [15.4,58,60,1.04,-.04],[15.8,58,60,1.12,-.1],[16.4,66,60,1,.1],[17.6,70,64,.1,0]],sea),
  go('cloth',[[5.2,62,46,.5,0],[6.2,30,-60,1.5,-.2],[7,10,-24,1.9,.05],[18.4,10,-24,1.9,.05],[18.8,50,-12,1.5,.1],[19.8,50,-12,1.5,.1],[20.2,'hand',0,1.5,.1]]),held('cloth',20.2,30,1.5,.1),
  pop('splash',8.8,-62,58,1.1),
  go('tentacle',[[8.8,-62,62,-.1,0],[10,-58,60,-1.08,0],[10.6,-52,60,-1.1,.08],[11.2,-60,60,-1,-.1],[16.6,-62,60,-1,0],[17.6,-62,64,-.1,0]],sea),
  go('nightcap',[[9,-52,44,.6,0],[10,-24,-50,.95,-.2],[10.6,2,-57,.95,0]]),worn('nightcap',10.6,30,.95),
  go('bird',[[9.8,300,-190,.6,0],[11.2,54,-12,.8,0,12],[12.2,54,-12,.8,0],[12.7,70,-70,.8,.4],[13.1,140,44,.7,3]]),pop('splash',13.1,140,50,1.3),
  go('bird',[[14.2,150,48,.6,0],[16,420,-200,.6,0]]),
  go('tentacle',[[22,190,70,.1,0],[22.8,190,68,.8,0],[23.2,190,68,.8,.3],[23.6,190,68,.8,-.2],[24,190,68,.8,.3],[24.4,190,68,.8,-.2],[25.2,190,72,.1,0]],sea),pop('splash',22,190,66,.9),oops(24.3)]);
}
