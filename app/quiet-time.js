'use strict';

// What he does when nothing is happening to him: thinking, meditating, drawing in the sand and
// building himself a roof. The rule here is that while he is awake he is always busy with something
// you can see. If his hands are up there is something in them.

// Materials -------------------------------------------------------------------------

// A frond cut from the painted palm, hung by its stem, fresh and dried. Called once the palm has loaded.
const frondCut=[[244,326],[296,252],[316,190],[390,148],[470,146],[560,172],[601,209],[597,215],[548,212],[528,233],[500,247],
  [478,250],[440,257],[400,263],[360,273],[330,289],[300,297],[262,330]];
function cutFronds(palm) {
  if(!document.createElement) return;
  const wide=150, long=380, turn=Math.PI/2-Math.atan2(326-212,244-598);
  for(const dry of [false,true]) {
    const sheet=document.createElement('canvas');
    sheet.width=wide;sheet.height=long;
    const pen=sheet.getContext('2d',{willReadFrequently:true});
    pen.translate(wide*.55,4);
    pen.rotate(turn);
    pen.translate(-598,-212);
    pen.beginPath();
    frondCut.forEach(([px,py],i)=>i ? pen.lineTo(px,py) : pen.moveTo(px,py));
    pen.clip();
    pen.drawImage(palm,0,0,975,891);
    if(dry) {
      const pixels=pen.getImageData(0,0,wide,long), d=pixels.data;
      for(let i=0;i<d.length;i+=4) if(d[i+3]) {
        // Straw, with the painted light and shade kept.
        const k=Math.min(1,(d[i]*.45+d[i+1]*.5+d[i+2]*.05)/205);
        d[i]=58+k*172;d[i+1]=36+k*142;d[i+2]=22+k*82;
      }
      pen.putImageData(pixels,0,0);
    }
    const displayHeight=52;
    paintedObjects.set(dry ? 'dry-frond' : 'frond',{image:sheet,left:0,top:0,width:wide,height:long,
      displayWidth:displayHeight*wide/long,displayHeight,anchorY:.02,anchorX:.55,mirrored:false});
  }
}

// The painted pole, stretched from one point to another.
function pole(ctx,x1,y1,x2,y2,thick=4.2) {
  const p=paintedObjects.get('flagpole');
  if(!p) return;
  const long=Math.hypot(x2-x1,y2-y1);
  ctx.save();
  ctx.translate(x1,y1);
  ctx.rotate(Math.atan2(y2-y1,x2-x1)+Math.PI/2);
  ctx.drawImage(p.image,p.left,p.top,p.width,p.height,-thick/2,-long,thick,long);
  ctx.restore();
}
keepsakeArt.stick=ctx=>pole(ctx,0,14,0,-30,2.5);
keepsakeArt['drift-pole']=ctx=>pole(ctx,-27,0,27,0,4.6);
keepsakeArt.board=ctx=>board(ctx,-20,-4,40,8);
keepsakeArt.frond=ctx=>pole(ctx,0,0,0,40,1.4);
keepsakeArt['dry-frond']=keepsakeArt.frond;
Object.assign(propGrips,{stick:{at:[0,-2],feet:[[0,13.9]],slide:[0,10],hip:1.85},'drift-pole':{at:[-6,0]},board:{at:[-6,0]},frond:{at:[-2.5,5],feet:[[-.5,49],[-11,29]],tips:true},'dry-frond':{at:[-2.5,5],feet:[[-.5,49],[-11,29]],tips:true},handful:{base:1,top:-5}});
// Sand he has scooped up, running out between his fingers.
keepsakeArt.handful=ctx=>{
  ctx.fillStyle='#e3b878';
  ctx.beginPath();ctx.moveTo(-6.5,1);ctx.quadraticCurveTo(-3,-4.6,.6,-4.8);ctx.quadraticCurveTo(4,-4.4,6.5,1);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#9a7044';ctx.lineWidth=.7;ctx.stroke();
  ctx.fillStyle='#f7dba4';
  ctx.beginPath();ctx.ellipse(-.8,-2.6,2.6,1.1,-.2,0,7);ctx.fill();
};

// Small things he does sitting down ----------------------------------------------------

function* takeASeat(s) {yield* s.act(['ready',s.between(1,2)],['crouch',.8],['sit',s.between(2,3.5)]);}
function* standUp(s) {yield* s.act(['crouch',.8],['ready',s.between(1,1.8)]);}

// A handful of sand, let go slowly.
function* siftSand(s) {
  yield* s.act(['crouch',1.1,'sand-scratch']);
  s.hold(['handful',1]);
  s.strike('sit');
  yield 1.2;
  const sand=s.held[0], seconds=s.between(7,11), ends=s.t+seconds;
  s.to(sand,{s:.25},seconds,{smooth:false});
  while(s.t<ends) {
    s.run(function*() {
      const grain=s.add('dust',s.x+(11+s.between(-2,2))*s.face,s.y-24,{s:.16,o:.9});
      yield s.to(grain,{y:s.y-1,s:.22,o:.5},.55,{smooth:false});
      s.remove(grain);
    }());
    if(s.chance(.12)) s.play('sand-crumble');
    yield .13;
  }
  s.hold();
  yield* s.act(['sit',2.2,s.chance(.5) ? 'sigh' : 'hum']);
}

// Draws something with one finger, looks at it, and rubs it out again.
function* fingerDoodle(s) {
  const mark=s.add('doodle',s.x+25*s.face,s.y+1,{layer:'back',grown:0,draw:drawDoodle,which:Math.floor(s.random()*3)});
  yield* s.act(['crouch',.6]);
  for(let i=1;i<=4;i++) {
    s.strike(i%2 ? 'strike' : 'crouch');
    s.play('sand-scratch');
    yield s.to(mark,{grown:i/4},1.5,{smooth:false});
  }
  yield* s.act(['ponder',s.between(3,5),'huh'],['rest',s.between(2,4)],['ponder',2.4,s.choose(['laugh','sigh','grumble'])]);
  s.strike('crouch');
  s.play('sand-scratch');
  s.run(puff(s,mark.x,mark.y-2,.8));
  yield s.to(mark,{o:0},1);
  s.remove(mark);
  yield* s.act(['sit',2]);
}

// Something a long way off. He follows it until it is gone.
function* farAway(s) {
  if(s.chance(.5)) {
    const px=s.between(620,820), spout=s.add('splash',px,262,{s:.1,o:0,layer:'back'});
    const whale=s.add('whale',px,276,{s:.2,layer:'back',clip:262});
    s.to(whale,{y:261},3);
    yield* s.act(['rest',2.2]);
    if(typeof showThought==='function') showThought(s,'sky-whale',5.8);
    yield* s.act(['point',1.6,'huh']);
    s.play('whale-spout');
    s.to(spout,{s:.3,o:.9,y:246},.5);
    yield .6;
    s.to(spout,{o:0,s:.45},1.2);
    yield* s.act(['rest',3.5,'laugh']);
    yield s.to(whale,{y:277},4);
    s.remove(whale);s.remove(spout);
    yield* s.act(['rest',3],['gaze',2.5,'sigh']);
  } else {
    const west=s.chance(.5), ship=s.add('ship',west ? -30 : 990,259,{s:.2,flip:west ? 1 : -1,layer:'back',bob:.5});
    s.run(function*() {yield s.to(ship,{x:west ? 1000 : -40},95,{smooth:false});s.remove(ship);}());
    yield* s.act(['rest',5],['ponder',3],['rest',1,'huh']);
    if(typeof showThought==='function') showThought(s,'shore');
    yield* s.act(['point',2.2],['ready',1],['scan',4.5]);
    yield* s.act(['wave',2,'hey'],['high',1.2],['wave',1.6],['scan',5],['ready',3,'sigh']);
    yield* s.act(['crouch',.8],['rest',4]);
  }
}

// He has it. No, he doesn't.
function* bigIdea(s) {
  yield* s.act(['ponder',s.between(4,6)],['gaze',s.between(4,6),'huh']);
  if(typeof showThought==='function') showThought(s);
  yield* s.act(['rest',1.4,'gasp'],['ready',.7],['high',1.5,'laugh'],['offer',1.6,'mutter']);
  yield* s.act(['wide',1.5,'mutter'],['ready',s.between(3,4)],['listen',1.5],['ready',1.4,'grumble','scratch'],['crouch',.8],['ponder',3,'sigh'],['rest',3]);
}

// He picks something off the sand and turns it over for as long as it is interesting.
const curios=[['shell',.75,'shell'],['pebble',.95,'sand-scratch'],['coin',1.05,'coin'],['coconut',.9,'coconut'],['bottle',.85,'bottle'],['boot',1,'boot-drip']];
// How high its middle is when it lies on the sand.
const lyingHeight=(p,size,angle)=>typeof footprintOf==='function' ? footprintOf(p,size,angle)?.foot ?? 0 : 0;
function* turnItOver(s,seconds) {
  const [p,size,sound]=s.choose(curios), reach=p==='boot' ? 52 : 42, lamp=s.world.nightLight;
  // Nothing lies in his fire. He looks on the other side of him then.
  if(lamp && !lamp.held && Math.abs(s.x+reach*s.face-lamp.x)<36 && Math.abs(s.y-lamp.y)<30) s.face=-s.face;
  const px=s.x+reach*s.face;
  const thing=s.add(p,px,s.y+3-lyingHeight(p,size,.5),{s:size,a:.5,layer:'back',shadow:true});
  yield* s.act(['ponder',1.6,'huh'],['crouch',1.4,sound]);
  s.remove(thing);
  s.hold([p,size,0]);
  s.strike('sit');
  const until=s.t+seconds;
  while(s.t<until) {
    const held=s.held[0];
    // The bottle is long enough to poke him in the eye.
    s.to(held,{a:s.between(p==='bottle' ? -.1 : -.8,.8)},1.1);
    if(s.chance(.35)) s.play(sound);
    yield s.between(2.2,4.5);
    const next=s.random();
    if(next<.25) {
      // A good rub with his sleeve.
      for(let i=0;i<6;i++) {s.to(held,{a:held.a+(i%2 ? -.3 : .3)},.2);if(i%2) s.play('cloth');yield .24;}
      yield 1.2;
    } else if(next<.5) {
      // Upright again before he gets up, or it lies along his arm.
      yield s.to(held,{a:0},.4);
      yield* s.act(['ready',.8],[p==='shell' || p==='bottle' || p==='coconut' ? 'listen' : 'offer',s.between(2.5,4),p==='shell' ? 'shell-whistle' : 'huh'],
        ['offer',1.6,s.choose(['laugh','hum','huh'])],['crouch',.6]);
      s.strike('sit');
    } else if(next<.7) s.play(s.choose(['hum','huh','mutter']));
  }
  s.to(s.held[0],{a:0},.8);
  yield* s.act(['sit',1.4,'sigh'],['crouch',1,sound]);
  s.hold();
  const back=s.add(p,px+3*s.face,s.y+3-lyingHeight(p,size,.4),{s:size,a:.4,layer:'back',shadow:true});
  yield* s.act(['ponder',2.4]);
  // He pushes it back into the sand for next time.
  s.run(function*() {yield s.to(back,{y:back.y+16},2.6);s.remove(back);}());
  s.play('sand-scratch');
  yield* s.act(['crouch',1.6],['rest',2.2]);
}

// Flat stones and a calm stretch of water. He keeps count.
function* skipStones(s,seconds) {
  yield* s.go(s.between(690,712),388,1,.75);
  const until=s.t+seconds;
  let best=0;
  do {
    yield* s.act(['ready',s.between(.8,2)],['crouch',s.between(1.4,2.4),'sand-scratch']);
    s.hold(['pebble',.5]);
    yield* s.act(['offer',s.between(1.6,3)],['ready',s.between(.6,1.4)],['windup',s.between(.7,1.3)]);
    s.hold();
    s.strike('release');
    s.play('whoosh');
    const count=1+Math.floor(s.random()*s.random()*8)+(s.t>until ? 4 : 0), stone=s.add('pebble',s.x+42,s.y-57,{s:.5,thrown:true});
    let px=786, hop=20;
    yield s.to(stone,{x:px,y:424,a:5},.5,{smooth:false});
    for(let i=0;i<count;i++) {
      s.play('skip');
      s.run(splashAt(s,px,425+i*.6,.34));
      if(i===count-1) break;
      px+=Math.max(9,30-i*2.6);
      yield s.to(stone,{x:px,y:425+i*.6,a:stone.a+3},Math.max(.14,.34-.02*i),{arc:hop,smooth:false});
      hop*=.74;
    }
    s.play('bobber');
    s.remove(stone);
    yield* s.act(['scan',s.between(1.4,2.6)]);
    if(count>best && count>3) yield* s.act(['high',1.6,'laugh'],['wide',1.2]);
    else if(count<2) yield* s.act(['offer',1.3,'grumble'],['ready',.8]);
    else yield* s.act(['ready',1.2,s.chance(.4) ? 'huh' : '']);
    best=Math.max(best,count);
  } while(s.t<until || best<4);
  yield* s.act(['ready',2,'whistle'],['scan',3],['ready',1.5]);
}

// He knots dry fronds into a mat, strip by strip.
function* weave(s,seconds) {
  yield* gatherPalmFrond(s);
  yield* s.go(s.between(470,560),s.between(378,388),1,.75);
  yield* s.act(['ready',1],['crouch',.9]);
  s.hold();
  const pile=s.add('dry-frond',s.x-21,s.y-4,{s:.95,a:1.5,layer:'back',shadow:true});
  s.play('cloth');
  s.hold(['dry-frond',.62,-.6]);
  const mat=s.add('weaving',s.x+15,s.y-21,{grown:.06,draw:drawWeaving});
  s.strike('sit');
  const until=s.t+seconds;
  while(s.t<until) {
    const strip=s.held[0];
    for(let i=0;i<3;i++) {
      s.to(strip,{a:-.1},.7);
      yield .8;
      s.play(s.chance(.5) ? 'cloth' : 'paper');
      s.to(strip,{a:-.8},.6);
      s.to(mat,{grown:Math.min(1,mat.grown+3/seconds)},.8);
      yield s.between(.8,1.4);
    }
    const next=s.random();
    if(next<.2) {
      // That was the wrong way round.
      yield* s.act(['sit',1.6,'grumble']);
      s.play('paper');
      yield s.to(mat,{grown:Math.max(.06,mat.grown-.08)},1);
      yield 1;
    } else if(next<.4) yield* s.act(['sit',2.4,s.choose(['hum','whistle','mutter'])]);
  }
  yield s.to(mat,{grown:1},2.5);
  s.hold();
  s.remove(pile);
  yield* s.act(['ponder',2.4,'huh']);
  s.remove(mat);
  s.hold(['mat-roll',propSize['mat-roll']]);
  s.play('cloth');
  yield* s.act(['ready',1],['offer',2,'laugh'],['ready',1]);
  yield* s.stash();
}

// A few pages, not the whole book.
function* aFewPages(s,seconds) {
  yield* s.stash(['book',.95]);
  yield* s.go(s.between(300,440),s.between(374,388),1,.75);
  yield* s.act(['ready',1],['crouch',.7],['sit',2,'book-open']);
  const until=s.t+seconds;
  while(s.t<until) {
    yield s.between(6,11);
    s.play('page-turn');
    const leaf=s.add('paper',s.x+14*s.face,s.y-40,{s:.6,a:.4});
    yield s.to(leaf,{x:s.x+3*s.face,a:-.5,o:.2},.42,{arc:8});
    s.remove(leaf);
    if(s.chance(.45)) yield* s.act(['sit',s.between(1.5,3)],['sit',1.6,s.choose(['laugh','huh','gasp','hum','sigh'])]);
  }
  yield* s.act(['sit',1.5,'book-close'],['crouch',.7],['ready',1.5,'sigh']);
  yield* s.stash();
}

// A tune he half remembers, with his head going along with it.
function* sing(s) {
  for(let line=0;line<3;line++) {
    s.strike(s.choose(['rest','gaze','ponder']));
    s.play(s.chance(.7) ? 'hum' : 'whistle');
    for(let i=0;i<4;i++) {note(s);yield .62;}
    yield s.between(.8,1.6);
  }
  yield* s.act(['rest',1.6,'sigh']);
}

// However long he has to sit somewhere, this is how he fills it. He is already sitting.
function* passTime(s,seconds,ideas=[siftSand,fingerDoodle,sing,(who)=>turnItOver(who,14)]) {
  const until=s.t+seconds;
  let last=null;
  do {
    last=s.choose(ideas.filter(idea=>idea!==last || ideas.length===1));
    yield* last(s);
    s.strike('rest');
    yield s.between(2.5,5);
  } while(s.t<until);
}

// Meditating. His eyes are shut, his back is straight, and the world will not leave him alone.
function* meditation(s,seconds,visitor) {
  yield* takeASeat(s);
  yield* s.act(['rest',2.4],['rest',1.5,'sigh'],['meditate',s.between(5,7)]);
  const until=s.t+seconds;
  const still=function*(span) {
    const end=s.t+span;
    while(s.t<end) {
      s.play('om');
      yield s.between(6.5,7.8);
    }
  };
  yield* still(seconds*.25);
  // One eye, just to check.
  yield* s.act(['rest',1.3],['meditate',4]);
  if(visitor==='gull') {
    const gull=s.add('bird',-40,120,{s:.8,flap:9});
    s.run(perch(s,gull,s.x-2,s.y-57.5,6.5));
    yield 6.6;
    gull.shadow=false;gull.rests=.9;
    yield* s.act(['meditate',2.4],['rest',2.2],['gaze',2.6,'huh'],['rest',2,'sigh']);
    s.strike('meditate');
    // They come to an understanding.
    yield* still(Math.max(12,until-s.t-10));
    s.run(flyOff(s,gull));
    s.play('gull-alarm');
    yield* s.act(['rest',1.4,'gasp'],['gaze',3]);
  } else if(visitor==='crab') {
    const crab=addCrab(s,1000,436,.9);
    s.run(crabWalk(s,crab,s.x+66,15,s.y+3));
    yield* still(15.4);
    yield* s.act(['meditate',2],['ponder',2.2,'huh'],['rest',1.4],['meditate',2]);
    // So now there are two of them. The crab keeps the same slow time.
    const sway=s.run(function*() {while(true) {yield s.to(crab,{a:.07},1.9);yield s.to(crab,{a:-.07},1.9);}}());
    yield* still(Math.max(14,until-s.t-12));
    s.stop(sway);
    s.to(crab,{a:0},.5);
    yield* s.act(['rest',2],['ponder',2.4,'laugh']);
    s.run(function*() {yield .6;yield* crabWalk(s,crab,1010,15,440);s.remove(crab);}());
    yield* s.act(['point',1.4,'hey'],['rest',3]);
  } else yield* still(Math.max(5,until-s.t));
  yield* s.act(['rest',3,'sigh'],['gaze',3.5],['crouch',.8],['ready',1],['high',2,'yawn'],['wide',1.6,'sigh'],['ready',2]);
}

// The quiet things, for "A quiet while" in camp.js ---------------------------------------

Object.assign(idling,{
  // He looks at the sea and thinks. Every thought has a beginning and an end.
  *watchTheSea(s,seconds) {
    yield* s.go(s.between(400,640),s.between(372,388),s.chance(.75) ? 1 : -1,.75);
    yield* takeASeat(s);
    const until=s.t+seconds;
    let last=null;
    do {
      const ideas=[siftSand,siftSand,fingerDoodle,farAway,bigIdea].filter(idea=>idea!==last);
      last=s.choose(ideas);
      yield s.between(4,7);
      yield* last(s);
    } while(s.t<until);
    yield* s.act(['rest',s.between(3,5),'sigh']);
    yield* standUp(s);
  },
  *studySomething(s,seconds) {
    yield* s.go(s.between(400,650),s.between(374,388),1,.75);
    yield* takeASeat(s);
    yield* turnItOver(s,seconds*.8);
    yield* standUp(s);
  },
  skipStones,weave,aFewPages,
  *meditate(s,seconds) {
    yield* s.go(s.between(430,600),s.between(374,386),1,.75);
    yield* meditation(s,seconds,null);
  },
  // His own front step, once there is a roof over it.
  *atHome(s,seconds) {
    yield* intoTheHut(s);
    yield* s.act(['ready',1.4],['crouch',.8],['rest',3],['gaze',3,s.chance(.5) ? 'sigh' : 'hum']);
    if(s.chance(.5)) yield* turnItOver(s,seconds*.7);
    else {
      yield* siftSand(s);
      yield* s.act(['rest',4],['sleep',1.6,'yawn']);
      yield* asleepFor(s,seconds*.6);
      yield* s.act(['rest',2,'huh'],['gaze',2.5]);
    }
    yield* standUp(s);
    yield* outOfTheHut(s);
  },
});

// Drawing in the sand ----------------------------------------------------------------

const sandSpot=[408,377], sandSize=[58,15];
const circle=(cx,cy,r,from=0,turn=1,points=28)=>Array.from({length:points+1},(_,i)=>{
  const a=(from+turn*i/points)*Math.PI*2;
  return [cx+Math.cos(a)*r,cy+Math.sin(a)*r];
});
const oval=(cx,cy,rx,ry)=>plot(18,t=>[cx+Math.cos(t*Math.PI*2)*rx,cy+Math.sin(t*Math.PI*2)*ry]);
const plot=(count,at)=>Array.from({length:count},(_,i)=>at(i/(count-1)));
// Every picture is a list of lines, drawn in this order. Both directions run from -1 to 1.
const sandArt={
  spiral:{lines:[plot(150,t=>{const a=t*Math.PI*7;return [Math.cos(a)*(.04+t*.86),Math.sin(a)*(.04+t*.86)];})],
    extras:[['shell',0,.02,.42]]},
  sun:{lines:[circle(0,0,.45),circle(-.16,-.14,.055,0,1,9),circle(.16,-.14,.055,0,1,9),
    plot(9,t=>{const a=Math.PI*(.15+.7*t);return [Math.cos(a)*.27,Math.sin(a)*.27+.02];}),
    ...Array.from({length:12},(_,i)=>plot(7,t=>{
      const r=.56+t*.38, b=i/12*Math.PI*2+Math.sin(t*6.6)*.05;return [Math.cos(b)*r,Math.sin(b)*r];}))],extras:[]},
  fish:{lines:[plot(22,t=>[-.82+t*1.22,-Math.sin(Math.PI*t)*.62]),plot(22,t=>[-.82+t*1.22,Math.sin(Math.PI*t)*.62]),
    [[.4,0],[.62,-.3],[.9,-.56],[.78,0],[.9,.56],[.62,.3],[.4,0]],
    plot(9,t=>[-.34+Math.sin(Math.PI*t)*.09,-.46+t*.92]),
    ...[-.1,.1,.28].map(px=>plot(7,t=>[px+Math.sin(Math.PI*t)*.07,-.24+t*.48]))],
    extras:[['pebble',-.54,-.1,.17]]},
  garden:{lines:[circle(0,0,.2),circle(0,0,.31),...[-.84,-.6,-.36,-.12,.12,.36,.6,.84].flatMap(py=>{
    // Raked lines that part around the stone in the middle.
    const row=plot(41,t=>{const px=-1+t*2,reach=Math.max(0,1-Math.abs(px)/.55);
      return [px,py+Math.sign(py)*(1-Math.abs(py))*.36*ease(reach)+Math.sin(px*9)*.02];});
    return Math.abs(py)<.3 ? [row.filter(([px])=>px<-.4),row.filter(([px])=>px>.4)] : [row];
  })],extras:[['pebble',0,.04,.72],['shell',.72,.5,.3]]},
  // The island, with somebody on it.
  home:{lines:[[[-.95,.62],[-.5,.5],[0,.46],[.5,.5],[.95,.62]],[[-.42,.5],[-.4,.1],[-.33,-.3],[-.24,-.56]],
    ...[0,1,2,3].map(i=>plot(8,t=>[-.24+(i<2 ? -1 : 1)*t*(.36-(i%2)*.08),-.56-Math.sin(t*2.5)*(i%2 ? .34 : .14)+t*.16])),
    oval(.24,-.52,.05,.2),[[.24,-.32],[.24,.12],[.17,.48]],[[.24,.12],[.31,.48]],[[.11,-.28],[.24,-.08],[.38,-.4]],
    oval(.76,-.55,.085,.32)],extras:[]},
};
// Cut into short reaches, each small enough to draw from one spot.
function sandStrokes(kind) {
  const strokes=[];
  for(const line of sandArt[kind].lines) {
    let part=[];
    for(const point of line) {
      part.push(point);
      const across=part.map(([px])=>px*sandSize[0]);
      if(Math.max(...across)-Math.min(...across)>34) {strokes.push(part);part=[point];}
    }
    if(part.length>1) strokes.push(part);
  }
  return strokes;
}
const strokeBook=new Map();
function strokesOf(kind) {
  if(!strokeBook.has(kind)) strokeBook.set(kind,sandStrokes(kind));
  return strokeBook.get(kind);
}
const onSand=([px,py])=>[sandSpot[0]+px*sandSize[0],sandSpot[1]+py*sandSize[1]];

// A groove, with the sand it threw up catching the light along one side.
function groove(ctx,points) {
  if(points.length<2) return;
  ctx.lineCap=ctx.lineJoin='round';
  for(const [shift,color,wide] of [[-1.15,'rgba(255,240,198,.75)',1.3],[.55,'rgba(120,80,48,.35)',2.3],[0,'rgba(132,90,54,.85)',1.5]]) {
    ctx.beginPath();
    points.forEach(([px,py],i)=>i ? ctx.lineTo(px,py+shift) : ctx.moveTo(px,py+shift));
    ctx.strokeStyle=color;ctx.lineWidth=wide;ctx.stroke();
  }
}
function drawSandArt(ctx,{kind,grown=Infinity,extras=Infinity}) {
  const strokes=strokesOf(kind);
  for(let i=0;i<strokes.length && i<grown;i++) {
    const points=strokes[i].map(onSand), part=Math.min(1,grown-i)*(points.length-1), whole=Math.floor(part);
    const shown=points.slice(0,whole+1);
    if(part>whole) shown.push([mix(points[whole][0],points[whole+1][0],part-whole),mix(points[whole][1],points[whole+1][1],part-whole)]);
    groove(ctx,shown);
  }
  sandArt[kind].extras.forEach(([p,px,py,size],i)=>{
    if(i>=extras) return;
    const [sx,sy]=onSand([px,py]);
    castShadow(ctx,'sand '+p+size+i,pen=>drawStanding(pen,{p,x:0,y:0,s:size,a:i*.3}),sx,sy+2);
    drawStanding(ctx,{p,x:sx,y:sy+2,s:size,a:i*.3});
  });
}

// The last one he made. The wind takes it back, grain by grain, over most of a day.
const drawingLeft=(art,now=Date.now())=>1-ease(((now-art.at)/36e5-5)/13);
function drawDrawing(ctx,world) {
  const art=world.drawing;
  if(!art || !sandArt[art.kind]) return;
  const left=drawingLeft(art);
  if(left<.02) return;
  ctx.save();
  ctx.globalAlpha*=left;
  drawSandArt(ctx,{kind:art.kind});
  ctx.restore();
}

function drawDoodle(ctx,{x:px,y:py,grown,which}) {
  const shape=which===0 ? plot(40,t=>[Math.cos(t*13)*t*11,Math.sin(t*13)*t*3.6]) :
    which===1 ? [[-10,0],[-5,-3],[1,-3],[6,0],[10,-3],[10,3],[6,0],[1,3],[-5,3],[-10,0]] :
    plot(30,t=>{const a=t*Math.PI*2;return [Math.sin(a)**3*9,-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.27];});
  groove(ctx,shape.slice(0,Math.ceil(grown*shape.length)).map(([a,b])=>[px+a,py+b]));
}

// The mat in his lap, as far as it has got.
function drawWeaving(ctx,{x:px,y:py,grown}) {
  const wide=19, long=3+grown*17;
  ctx.save();
  ctx.translate(px,py);ctx.rotate(.14);
  for(let row=0;row*2.6<long;row++) for(let i=0;i<7;i++) {
    const high=Math.min(2.6,long-row*2.6), over=(row+i)%2;
    ctx.fillStyle=over ? '#d9b06a' : '#b98a48';
    ctx.fillRect(-wide/2+i*wide/7,row*2.6,wide/7-.15,high);
    ctx.fillStyle=over ? '#f0d296' : '#946a34';
    ctx.fillRect(-wide/2+i*wide/7,row*2.6+(over ? .2 : high-.7),wide/7-.15,.6);
  }
  ctx.strokeStyle='#4a2f1c';ctx.lineWidth=.8;ctx.strokeRect(-wide/2,0,wide,long);
  // Loose ends.
  ctx.lineWidth=.7;ctx.strokeStyle='#c39a56';
  for(let i=0;i<6;i++) {ctx.beginPath();ctx.moveTo(-8+i*3.2,long);ctx.lineTo(-8.5+i*3.4+Math.sin(i*3)*1.4,long+3+i%3);ctx.stroke();}
  ctx.restore();
}

// The stick runs from wherever the line has got to, up through his hand.
function drawStick(ctx,{who,pen}) {
  const [gx,gy]=grips.ground[0], [px,py]=pen(), dx=who.x+gx*who.face-px, dy=who.y+gy-py;
  const reach=Math.max(1,Math.hypot(dx,dy)), long=reach+13;
  pole(ctx,px,py,px+dx/reach*long,py+dy/reach*long,2.4);
}

// "budget" is about how long the stick is on the sand, whatever the picture.
function* drawInSand(s,kind,budget=150) {
  const strokes=strokesOf(kind);
  const lengthOf=points=>points.slice(1).reduce((sum,[px,py],k)=>sum+Math.hypot(px-points[k][0],(py-points[k][1])*1.6),0);
  const speed=Math.max(3.4,Math.min(14,strokes.reduce((sum,stroke)=>sum+lengthOf(stroke.map(onSand)),0)/budget));
  const art=s.add('sand-art',...sandSpot,{layer:'back',kind,grown:0,extras:0,draw:drawSandArt});
  const penAt=()=>{
    const i=Math.min(strokes.length-1,Math.floor(art.grown)), points=strokes[i], part=(art.grown-i)*(points.length-1);
    const k=Math.max(0,Math.min(points.length-2,Math.floor(part))), [a,b]=[onSand(points[k]),onSand(points[k+1])];
    return [mix(a[0],b[0],Math.min(1,part-k)),mix(a[1],b[1],Math.min(1,part-k))];
  };
  let sinceLook=0;
  for(let i=0;i<strokes.length;i++) {
    const points=strokes[i].map(onSand), left=Math.min(...points.map(([px])=>px)), top=Math.min(...points.map(([,py])=>py));
    // He keeps his feet off the part he has already done.
    const px=left-24, py=Math.max(356,Math.min(388,top-2));
    if(Math.hypot(px-s.x,py-s.y)>13) yield* s.go(px,py,1,.8);
    s.face=1;
    yield* s.act(['crouch',.5]);
    s.hold();
    const stick=s.add('stick',0,0,{who:s,pen:penAt,draw:drawStick});
    const seconds=Math.max(.7,lengthOf(points)/speed);
    s.play('sand-scratch');
    const rasp=s.run(function*() {while(true) {yield 1.5;s.play('sand-scratch');}}());
    // Just short of the next line, so the stick stays on this one.
    yield s.to(art,{grown:i+.999},seconds,{smooth:false});
    s.stop(rasp);
    yield .25;
    s.remove(stick);
    art.grown=i+1;
    s.hold(['stick',1,.35]);
    sinceLook+=seconds+2;
    // Every so often he has to see it from further away.
    if(sinceLook>s.between(30,50) && i<strokes.length-2) {
      sinceLook=0;
      yield* s.go(sandSpot[0]+92,386,-1,.8);
      yield* s.act(['ready',s.between(1.5,3)],['scan',2.2],['ready',1.6,s.choose(['huh','hum','mutter'])]);
      if(s.chance(.4)) yield* s.act(['offer',1.6,'mutter'],['ready',1]);
    }
  }
  const {extras}=sandArt[kind];
  if(extras.length) {
    // And something from his own collection to finish it.
    yield* s.stash(...extras.map(([p,,,size],i)=>[p,size,0,i ? [5,-7] : undefined]));
    for(let i=0;i<extras.length;i++) {
      const [px,py]=onSand(extras[i].slice(1,3));
      yield* s.go(px-22,Math.max(356,py-4),1,.75);
      yield* s.act(['crouch',1.5]);
      art.extras=i+1;
      s.hold(...extras.slice(i+1).map(([p,,,size])=>[p,size]));
      s.play('shell');
      yield* s.act(['crouch',1],['ready',1.2]);
    }
  }
  return art;
}

pastimes.set('Lines in the sand',{
  length:{relaxed:7,lively:5,wild:4},
  // He needs the light for it.
  sand:[360,540],
  when:(world,darkness=0)=>darkness<.55,
  *play(s) {
    const slow=Math.max(.5,s.pace), old=s.world.drawing, [cx,cy]=sandSpot;
    const kind=s.choose(Object.keys(sandArt).filter(name=>name!==old?.kind));
    yield* s.go(cx+88,384,-1,.7);
    yield* s.act(['ready',3*slow],['scan',3*slow],['ready',2,'hum']);
    yield* s.go(cx-70,386,1,.6);
    yield* s.act(['crouch',.8],['ponder',4*slow,'huh'],['rest',2.5],['gaze',4*slow],['rest',1,'gasp'],['ready',1]);
    // A clean sheet first. He sweeps it with a palm frond.
    yield* s.stash(['frond',1,-.3]);
    let before=null;
    if(old && sandArt[old.kind]) {
      before=s.add('sand-art',cx,cy,{layer:'back',kind:old.kind,o:drawingLeft(old,s.now()),draw:drawSandArt});
      s.world.drawing=null;
      yield* s.go(cx-58,374,1,.8);
      yield* s.act(['ready',2.5,'sigh'],['wave',1.5]);
    }
    for(let i=0;i<3;i++) {
      yield* s.go(i%2 ? cx-56 : cx+30,368+i*8,i%2 ? 1 : -1,.65);
      for(let k=0;k<3;k++) {
        s.strike(k%2 ? 'crouch' : 'reach');
        s.play('sand-scratch');
        s.to(s.held[0],{a:k%2 ? -1.45 : -.5},.5);
        s.run(puff(s,s.x+34*s.face,s.y,.9));
        if(before) s.to(before,{o:before.o*.72},.6);
        yield .75;
      }
    }
    if(before) {yield s.to(before,{o:0},1);s.remove(before);}
    yield* s.act(['ready',1.4,'sigh']);
    yield* s.stash(['stick',1,.35]);
    yield* s.go(cx-74,382,1,.8);
    yield* s.act(['ready',2.5*slow],['offer',1.8,'mutter'],['ready',1.2]);
    const art=yield* drawInSand(s,kind,170*slow);
    yield* s.go(cx+90,387,-1,.7);
    yield* s.act(['ready',4*slow],['wide',2,'sigh'],['ready',2*slow]);
    // Somebody small comes by to see it, and goes all the way round the edge.
    const crab=addCrab(s,-20,400,.8);
    yield* crabWalk(s,crab,cx-76,8,398);
    s.run(function*() {yield* crabWalk(s,crab,cx+40,9,399);yield 2;s.play('crab-castanet');yield 1.5;yield* crabWalk(s,crab,1010,22,440);s.remove(crab);}());
    yield* s.act(['ready',4],['point',1.6,'hey'],['ready',5],['wave',1.8,'laugh']);
    yield* s.act(['crouch',.8],['rest',5*slow],['ponder',5*slow,'hum'],['rest',5*slow],['gaze',4*slow],['ponder',5*slow,'sigh'],['crouch',.8],['ready',1]);
    s.world.drawing={kind,at:s.now()};
    s.remove(art);
    yield* s.stash();
    yield ()=>!s.things.includes(crab);
  },
});

pastimes.set('A clear head',{
  length:{relaxed:6,lively:4,wild:3},
  *play(s) {
    const slow=Math.max(.5,s.pace), seconds=minutesFor(s.title,s.pace)*60;
    // His mat, and the crab that sits down with him, need this much.
    s.mark=clearMark(s,80,110);
    yield* s.go(s.mark-60,384,1,.6);
    yield* s.act(['ready',4*slow],['scan',4*slow],['ready',2.5,'sigh']);
    // He makes himself a proper place for it.
    yield* s.stash(['mat-roll',.8]);
    const mat=yield* unrollMat(s,s.mark+4,381,.62,382);
    yield* s.go(s.mark,382,1,.75);
    yield* s.act(['ready',1.6],['high',2,'yawn'],['wide',2],['ready',1]);
    yield* meditation(s,seconds*.3,'gull');
    // The second sitting goes better.
    yield* s.act(['ready',3*slow],['listen',3],['ready',1.5,'hum']);
    yield* meditation(s,seconds*.34,'crab');
    yield* rollUpMat(s,mat,382);
    yield* s.act(['ready',1.5,'whistle']);
    yield* s.stash();
  },
});

// A roof of his own ----------------------------------------------------------------------

// The middle of the front edge. Parts are measured from there, and everything in "rear" stands behind
// him when he sits in the doorway. One job is one trip from the heap.
const hutAt=[604,346];
const bothWays=[-1,1];
const hutStages=[
  {name:'posts',from:'sea',bring:'drift-pole',jobs:[
    {at:[-42,-8],rear:[['pole',-42,-8,-39,-68]]},{at:[42,-8],rear:[['pole',42,-8,39,-68]]},
    {at:[-50,0],front:[['pole',-50,1,-49,-61]]},{at:[50,0],front:[['pole',50,1,49,-61]]}]},
  {name:'beams',from:'sea',bring:'drift-pole',jobs:[
    {at:[0,-64],rear:[['pole',-47,-65,47,-65]]},{at:[0,-58],front:[['pole',-58,-58,58,-58]]},
    {at:[-46,-72],front:[['pole',-57,-55,-36,-96]]},{at:[46,-72],front:[['pole',57,-55,36,-96]]},
    {at:[0,-80],front:[['pole',0,-57,0,-95]]},{at:[0,-92],front:[['pole',-45,-93,45,-93]]}]},
  {name:'low wall',from:'palm',bring:'dry-frond',jobs:[0,1,2].flatMap(row=>bothWays.map(side=>
    ({at:[side*20,-9-row*9],rear:[['weave',side<0 ? -42 : -1+row%2,-17-row*9.4,42,9]]})))},
  {name:'high wall',from:'palm',bring:'dry-frond',jobs:[3,4].flatMap(row=>bothWays.map(side=>
    ({at:[side*20,-9-row*9],rear:[['weave',side<0 ? -41 : 1-row%2*2,-17-row*9.4,41,9]]})))},
  {name:'low thatch',from:'palm',bring:'dry-frond',jobs:[0,1,2,3,4].map(i=>
    ({at:[-44+i*22,-62],front:[['thatch',-53+i*22,-76,32],['thatch',-42+i*22,-76,32]]}))},
  {name:'high thatch',from:'palm',bring:'dry-frond',jobs:[...[0,1,2,3].map(i=>
    ({at:[-36+i*24,-82],front:[['thatch',-43+i*24,-97,34],['thatch',-31+i*24,-97,34]]})),
    {at:[0,-95],front:[['ridge',0,-97,100]]}]},
  {name:'ropes',from:'chest',bring:'spool',jobs:[
    {at:[-49,-57],front:[['rope',-49,-57]]},{at:[49,-57],front:[['rope',49,-57]]},
    {at:[-40,-92],front:[['rope',-40,-95]]},{at:[40,-92],front:[['rope',40,-95]]},
    {at:[4,-4],bring:'mat-roll',rear:[['mat',2,1.5]]}]},
  {name:'side walls',from:'palm',bring:'dry-frond',jobs:bothWays.flatMap(side=>[0,1].map(i=>
    ({at:[side*49,-30],rear:[['side',side*(43+i*5),-62+i*2,60],['side',side*(46+i*5),-61+i*2,60]]})))},
  {name:'braces',from:'sea',bring:'drift-pole',jobs:[
    {at:[-56,-16],front:[['pole',-66,3,-49,-38]]},{at:[56,-16],front:[['pole',66,3,49,-38]]},
    {at:[-50,0],bring:'pebble',front:[['thing','pebble',-54,3,.6],['thing','pebble',-45,4,.6]]},
    {at:[50,0],bring:'pebble',front:[['thing','pebble',45,4,.6],['thing','pebble',54,3,.6]]}]},
  // The one further from where he stands goes up first, so that no shell has to pass through another.
  {name:'shells',from:'chest',bring:'shell',jobs:[[-31,12],[-39,7],[21,7],[30,12],[39,7]].map(([px,down])=>
    ({at:[px,-52],front:[['charm',px,-57,down]]}))},
];
// While the sea chest stands where he comes ashore with the wood, he leaves the building for another day.
const hutIsDue=world=>Date.now()>=(world.nextHut ?? 0) && !(world.chest?.x>640);

function drawHutPart(ctx,[kind,...v]) {
  if(kind==='pole') pole(ctx,...v);
  else if(kind==='board') board(ctx,...v);
  else if(kind==='weave') {
    const [px,py,wide,high]=v,mat=paintedObjects.get('palm-mat'),frond=paintedObjects.get('dry-frond');
    ctx.fillStyle='#766b43';ctx.fillRect(px,py,wide,high+1);
    if(mat)ctx.drawImage(mat.image,mat.left+mat.width*.04,mat.top+mat.height*.16,mat.width*.92,mat.height*.68,px,py,wide,high);
    if(frond)for(let i=0;i<7;i++)ctx.drawImage(frond.image,0,frond.height*.2,frond.width,frond.height*.8,
      px-2+i*(wide-3)/6,py+high-4,9,12+(i%3)*.8);
  } else if(kind==='ridge') {
    const [px,py,wide]=v,frond=paintedObjects.get('dry-frond');if(!frond)return;
    for(const side of [-1,1])for(const offset of [-2,2]) {
      // One half mirrors the other, so the ridge is as thick on the left as on the right. They overlap in the middle.
      ctx.save();ctx.translate(px,py+offset);ctx.scale(side,1);ctx.rotate(-Math.PI/2);
      ctx.drawImage(frond.image,0,0,frond.width,frond.height,-6,-8,12,wide*.52+8);ctx.restore();
    }
  }
  else if(kind==='thatch' || kind==='side') {
    const [px,py,long]=v, p=paintedObjects.get('dry-frond');
    if(!p) return;
    // Three fronds to a bundle, spread a little, with the outer bundles leaning out.
    const lean=kind==='side' ? 0 : -px/54*.2;
    for(const [dx,turn,wide,flip] of [[-3,.12,15,-1],[3.4,-.1,15,1],[0,0,17,Math.round(px)%2 ? 1 : -1]]) {
      ctx.save();
      ctx.translate(px*(kind==='side' ? 1 : .9)+dx,py);
      ctx.rotate(lean+turn);
      ctx.scale(flip,1);
      ctx.drawImage(p.image,0,0,p.width,p.height,-wide*.55,0,wide,long);
      ctx.restore();
    }
  } else if(kind==='rope') {
    const [px,py]=v;
    ctx.lineCap='round';
    for(const [color,wide] of [['#4b3220',2.6],['#dcc08a',1.5]]) {
      ctx.strokeStyle=color;ctx.lineWidth=wide;
      ctx.beginPath();
      for(const shift of [-1.6,1.6]) {ctx.moveTo(px-4,py-3.4+shift);ctx.lineTo(px+4,py+3.4+shift);ctx.moveTo(px+4,py-3.4+shift);ctx.lineTo(px-4,py+3.4+shift);}
      ctx.moveTo(px+2,py+4);ctx.lineTo(px+3.4,py+9);
      ctx.stroke();
    }
  } else if(kind==='mat') drawProp(ctx,'palm-mat',...v,.56);
  else if(kind==='thing') {const [p,px,py,size]=v;drawStanding(ctx,{p,x:px,y:py,s:size});}
  else if(kind==='charm') {
    const [px,py,long]=v, swing=Math.sin(performance.now()*.0011+px)*.09;
    ctx.save();
    ctx.translate(px,py);ctx.rotate(swing);
    ctx.strokeStyle='#8a6a44';ctx.lineWidth=.8;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,long);ctx.stroke();
    drawProp(ctx,'shell',0,long+3,hungShell);
    ctx.restore();
  }
}

const hungShell=.34;
const slides=({front})=>front?.[0][0]==='thing';
// "site" is the work going on right now: how many jobs of the next stage are up, and the one in his hands.
function drawHut(ctx,world,layer,site) {
  const level=world.hut ?? 0;
  if(!level && !site?.placed && !site?.fit || !paintedObjects.has('dry-frond')) return;
  ctx.save();
  ctx.translate(...hutAt);
  // Each pole throws its own line. The back ones stand a little further up the sand than the front ones.
  const slid=site?.loose && slides(hutStages[site.loose[0]].jobs[site.loose[1]]) ? {loose:site.loose,sag:Math.round(site.sag*10)/10} : {};
  castShadow(ctx,['hut',level,site?.placed ?? '',layer,slid.sag ?? ''].join('|'),pen=>{
    pen.translate(-hutAt[0],-hutAt[1]);
    drawHut(pen,world,layer,site && {placed:site.placed,fit:0,from:[0,0],...slid});
  },...hutAt,{level:hutAt[1]+(layer==='rear' ? -7 : 2),opacity:1});
  // A finished hut holds still apart from the shells that hang from the eaves. It is painted once and copied,
  // which saves hundreds of small pictures in every frame, and the shells swing on top as before.
  if(!site) {
    drawStill(ctx,['hut',level,layer].join('|'),pen=>paintHut(pen,level,layer,null,false),[-100,-135,200,160]);
    paintHut(ctx,level,layer,null,true);
  } else paintHut(ctx,level,layer,site);
  ctx.restore();
}

// "charms" picks out the hanging shells, true for only them and false for everything else.
function paintHut(ctx,level,layer,site,charms) {
  const wanted=([kind])=>charms===undefined || (kind==='charm')===charms;
  if(charms) {
    // The ropes before them leave the pen with round ends.
    if(level>6) ctx.lineCap='round';
    hutStages.forEach(({jobs},stage)=>jobs.forEach(job=>{
      if(stage<level) for(const part of job[layer] ?? []) if(wanted(part)) drawHutPart(ctx,part);
    }));
    return;
  }
  // Only a roof makes the floor dark.
  if(layer==='rear' && level>=5) {
    ctx.fillStyle=`rgba(49,46,75,${level>=6 ? .26 : .15})`;
    ctx.beginPath();polygon(ctx,[[-42,-9],[42,-9],[50,0],[-50,0]]);ctx.fill();
  }
  // Older, darker straw underneath, so the sea never shows between the fronds.
  const under=stage=>layer!=='front' ? 0 : stage<level ? 1 : stage===level && site ? Math.min(1,site.placed/hutStages[stage].jobs.filter(({front})=>front[0][0]==='thatch').length) : 0;
  // A bundle that comes loose takes its own piece of it along.
  const sag=job=>{
    const [px,py]=job.at;
    // What stands on the sand slides a little. Only what hangs or leans can sag.
    if(slides(job)) ctx.translate(Math.sign(px)*site.sag*7,0);
    else {ctx.translate(px,py-14+site.sag*9);ctx.rotate(site.sag*.75);ctx.translate(-px,-py+14);}
  };
  ctx.fillStyle='#8a6737';
  for(const [stage,top,foot,high,low] of [[4,48,55,-76,-53],[5,40,48,-95,-70]]) {
    const done=under(stage), {jobs}=hutStages[stage], bundles=jobs.filter(({front})=>front[0][0]==='thatch').length;
    const piece=(from,to)=>{
      if(to>from) {ctx.beginPath();polygon(ctx,[[-top+2*top*from,high],[-top+2*top*to,high],[-foot+2*foot*to,low],[-foot+2*foot*from,low]]);ctx.fill();}
    };
    const i=site?.loose?.[0]===stage && site.loose[1]<bundles ? site.loose[1] : -1;
    if(i<0) {piece(0,done);continue;}
    piece(0,i/bundles);
    piece((i+1)/bundles,done);
    ctx.save();sag(jobs[i]);piece(i/bundles,(i+1)/bundles);ctx.restore();
  }
  hutStages.forEach(({jobs},stage)=>jobs.forEach((job,i)=>{
    const parts=job[layer], building=stage===level && site;
    if(parts && (stage<level || building && (i<site.placed || i===site.placed && site.fit>0))) {
      ctx.save();
      if(building && i===site.placed) {
        const out=1-site.fit, [px,py]=job.at;
        ctx.translate((site.from[0]-px)*out+px,(site.from[1]-py)*out+py);
        if(parts[0][0]!=='charm') ctx.rotate(.5*out);
        // A shell is as large as it was in his hand, and hangs smaller there against the wall.
        if(parts[0][0]==='charm') {const size=mix(1,buildSize.shell/hungShell,out);ctx.scale(size,size);}
        ctx.translate(-px,-py);
      } else if(site?.loose?.[0]===stage && site.loose[1]===i) sag(job);
      for(const part of parts) if(wanted(part)) drawHutPart(ctx,part);
      ctx.restore();
    }
    // It is dim in there once it has a roof.
    if(layer==='rear' && stage===3 && i===jobs.length-1 && level>=5) {
      ctx.fillStyle=`rgba(44,24,30,${level>=6 ? .34 : .18})`;
      ctx.fillRect(-42,-66,84,60);
    }
  }));
}
// He is in the doorway, so the eaves and the front posts belong in front of him.
const underHisRoof=(px,py)=>Math.abs(px-hutAt[0])<30 && py<hutAt[1]+10;

const buildSize={shell:.55,pebble:.6,'mat-roll':.8,'drift-pole':.95,board:.95,'dry-frond':.95,spool:.9};
// Dry leaves wait out of sight behind the crown, slip out from under it when he pushes, fall in view, and
// are picked up in front of the palm. The painted tree stays intact; he gathers its old fronds.
function* gatherPalmFrond(s,count=1) {
  const crown=typeof palmPoint==='function' ? palmPoint(275,157) : [300,98];
  const leaves=Array.from({length:count},(_,i)=>s.add('dry-frond',crown[0]+i*6,crown[1]+i*2,
    {s:.95,a:-.08-i*.13,layer:'back',behind:'palm'}));
  const lower=(x,y,a,seconds)=>leaves.map((leaf,i)=>s.to(leaf,{x:x+i*6,y,a:a-i*.08},seconds,{smooth:false}))[0];
  yield* s.go(255,385,-1,.75);
  yield* s.act(['scan',1.8,'huh'],['reach',.8]);
  leaves.forEach((leaf,i)=>s.to(leaf,{a:.12-i*.13},.8));
  yield* s.act(['offer',.8,'palm-rustle','pull'],['reach',.6]);
  leaves.forEach((leaf,i)=>s.to(leaf,{a:-.1-i*.13},.6));
  yield* s.act(['offer',.6,'palm-rustle','pull'],['scan',.5]);
  leaves.forEach(leaf=>{leaf.shadow=379;});
  yield lower(303,190,.4,.9);
  yield lower(322,270,.9,.8);
  // Clear of the tree, so from here they come down on this side of it.
  leaves.forEach(leaf=>{leaf.behind=null;});
  yield lower(324,379,Math.PI/2,.7);
  s.play('paper');
  yield* s.go(260,390,1,.65);
  yield* s.act(['crouch',1,'paper']);
  leaves.forEach(leaf=>s.remove(leaf));
  s.hold(...leaves.map((leaf,i)=>['dry-frond',leaf.s,-Math.PI+.4-i*.1,[-2*i,-4*i]]));
  yield* s.act(['offer',1.1],['ready',.8]);
}
// Two loads from wherever the next part comes from, put down in a heap beside the hut.
// Where the parts lie until he fits them, out of his way while he works at the near post.
const heapAt=[hutAt[0]-102,378];
function* fetchMaterials(s,{from,bring,jobs},heap) {
  const [hx,hy]=heapAt, loads=from==='chest' ? 1 : from==='sea' ? Math.min(3,Math.ceil(jobs.length/2)) : 2, leafy=bring==='dry-frond';
  let stacked=0;
  for(let load=0;load<loads;load++) {
    const count=load===loads-1 ? jobs.length-stacked : Math.ceil(jobs.length/loads);
    if(from==='sea') {
      if(stacked) {yield* s.go(hx-24,hy-12,1,.75);yield* s.go(hx+80,hy-12,1,.75);}
      yield* s.go(690,388,1,.75);
      yield* s.act(['ready',1.6],['scan',2.6,load ? 'hum' : 'huh']);
      // As many come in as he carries away.
      const wood=[[0,0,0],[5,-5,.15]].slice(0,count).map(([dx,dy,a],i)=>({dx,dy,a,thing:s.add(bring,1010+dx,452+dy,{s:1,a:.2+a,ripple:!i,bob:1.8})}));
      const washed=(x,y,a,...how)=>wood.map(one=>s.to(one.thing,{x:x+one.dx,y:y+one.dy,a:a+one.a},...how))[0];
      const drift=washed(800,424,-.1,s.between(20,28)*Math.max(.5,s.pace),{smooth:false});
      yield* s.act(['ready',drift*.2],['scan',drift*.2,'whistle'],['ready',drift*.2,'hum'],['listen',drift*.15],['ready',drift*.25]);
      yield* s.act(['point',1.2,'hey'],['ready',.6]);
      yield* s.go(738,ground,1,.9);
      yield* s.act(['crouch',.8],['reach',1.2,'strain']);
      for(const {thing} of wood) thing.bob=0;
      s.play('boot-water');
      yield washed(768,398,-.05,1.6);
      yield* s.act(['crouch',1,'wood-drag']);
      for(const {thing} of wood) s.remove(thing);
    } else if(from==='palm' && leafy) yield* gatherPalmFrond(s,count);
    else yield* s.stash([bring,buildSize[bring],leafy ? .4 : 0]);
    s.hold([bring,buildSize[bring],leafy ? -Math.PI+.5 : -.1],
      ...(count>1 && from!=='chest' ? [[bring,buildSize[bring],leafy ? -Math.PI+.15 : .05,[-2,-4]]] : []),
      ...(leafy && count>2 ? [[bring,buildSize[bring],-Math.PI+.1,[-2.6,-5.4]]] : []));
    yield* s.act(['ready',.8,from==='sea' ? 'boot-drip' : 'hum']);
    // From the sea he comes round behind the heap, not over it.
    if(stacked && s.x>hx+60) {yield* s.go(hx+80,hy-14,-1,.75);yield* s.go(hx-46,hy-12,-1,.75);}
    yield* s.go(hx-29,hy+2,1,.75);
    yield* s.act(['crouch',1.2]);
    s.hold();
    for(let i=0;i<count;i++) {
      const tilt=s.between(-.14,.14), p=jobs[jobs.length-1-stacked].bring ?? bring, frond=p==='dry-frond';
      // Spools and shells are in a row, the next one nearest to him, the spools behind the roll of matting. All else is a heap.
      const row=['spool','shell'].includes(bring), small=['spool','shell'].includes(p), dx=small ? 10+(p==='shell' ? 15 : 13)*(jobs.length-1-stacked) : row ? 40 : (['drift-pole','board'].includes(p) ? 24+s.between(-1.5,1.5) : 18+s.between(-4,4))+(frond ? 32 : 0);
      // A stone for the poles lies in front of them, not under them.
      const before=p==='pebble' && bring!=='pebble' ? 10 : 0;
      heap.push(s.add(p,hx+dx,hy+(small ? 11 : row ? 23 : stacked*-2.6+(['drift-pole','board'].includes(p) ? 13 : 11))+before,
        {s:buildSize[p],a:frond ? Math.PI/2+tilt : tilt,shadow:row || !heap.some(one=>one.p===p)}));
      stacked++;
    }
    s.play(leafy ? 'paper' : 'wood-thump');
    yield* s.act(['crouch',.7],['ready',1.2]);
  }
}

// He stands with his feet clear of a post, at the length of his arm and the hammer. What is up in the roof he takes from below.
const hutReach=(stage,job)=>job.at[1]>=-50 && (job.bring ?? stage.bring)==='drift-pole' ? 50 : 27;

// One part from the heap to its place.
function* fitPart(s,stage,i,heap) {
  const job=stage.jobs[i], [jx,jy]=job.at, side=jx>0 ? -1 : 1, bring=job.bring ?? stage.bring, leafy=bring==='dry-frond';
  const next=heap.pop(), turn=leafy ? -Math.PI+.4 : -.05, grip=placeHeld(bring,'ground',0,buildSize[bring],turn);
  // Spools stand in a row, so he goes to the next one. And he goes so near that his hand is at what he takes.
  const beside=bring==='spool' && next ? next.x-(next.p==='spool' ? 36 : 45) : heapAt[0]-(['drift-pole','board'].includes(bring) ? 22 : 26);
  // A long pole would lie across his feet then: he takes that by its end and draws it to him.
  const long=['drift-pole','board'].includes(bring);
  yield* s.go(next && !leafy && !long ? Math.max(beside,next.x-grip.x-3) : beside,next && !leafy && !long ? 382 : long ? 379 : 380,1,.85);
  yield* s.act(['crouch',next ? .65 : 1.1]);
  if(next) {
    // He draws it to him over the sand. It does not hop into his hand.
    yield s.to(next,{x:s.x+grip.x*s.face,y:s.y+grip.y,a:grip.angle+(leafy ? 2*Math.PI : 0)},.45);
    s.remove(next);
  }
  s.hold([bring,buildSize[bring],turn]);
  s.play(leafy ? 'paper' : 'wood-thump');
  yield* s.go(hutAt[0]+jx-side*hutReach(stage,job),hutAt[1]+(jy<-40 ? 14 : 18),side,.6);
  yield* s.act(['offer',s.between(.8,1.6)]);
  const high=jy<-50, post=hutReach(stage,job)>40, pose=high ? 'high' : jy<-24 || post ? 'reach' : 'crouch';
  s.strike(pose);
  // It sets off from his hands, not from his face.
  s.hut.from=[s.x-hutAt[0]+(pose==='reach' ? 42 : 24)*side,s.y-hutAt[1]-(high ? 74 : jy<-24 || post ? 50 : 8)];
  s.hold();
  s.hut.fit=.001;
  yield s.to(s.hut,{fit:1},high ? 1.5 : 1.1);
  s.play(leafy ? 'cloth' : bring==='spool' ? 'rope-creak' : bring==='shell' ? 'shell' : 'wood-thump');
  s.hut.placed++;
  s.hut.fit=0;
  if(['drift-pole','board'].includes(bring)) {
    // Every post and board gets a few good knocks.
    s.hold(['hammer',.95,.2]);
    for(let k=0,knocks=3+Math.floor(s.random()*4);k<knocks;k++) {
      yield* s.act([high ? 'reach' : 'windup',k%3===2 ? 1.1 : .55]);
      s.strike(high ? 'high' : 'reach');
      s.play('hammer');
      yield .45;
    }
    s.hold();
  } else if(leafy || bring==='spool') {
    for(let k=0;k<4;k++) yield* s.act(['reach',.9,k%2 ? 'rope-creak' : 'cloth'],[pose,.8]);
  }
  // A step back to see whether it is straight.
  yield* s.act(['ready',s.between(1.4,2.6)],['scan',s.between(1.2,2.4),s.choose(['','hum','huh','mutter'])],['ready',.8]);
}

pastimes.set('A roof of his own',{
  length:{relaxed:9,lively:7,wild:6},
  sand:[470,660],
  when:hutIsDue,
  *play(s) {
    const slow=Math.max(.5,s.pace), [hx,hy]=hutAt;
    if(s.world.hut>=hutStages.length) {yield* mendTheRoof(s);return;}
    const stage=hutStages[s.world.hut], heap=[];
    s.hut={placed:0,fit:0,from:[0,0],loose:null,sag:0};
    yield* s.go(hx-60,384,1,.65);
    if(!s.world.hut) {
      // Sun on his nose, rain down his neck. There has to be a better way.
      yield* s.act(['ready',3*slow],['scan',4*slow,'sigh'],['ready',2*slow],['crouch',.8],['ponder',5*slow],['gaze',5*slow,'huh'],['rest',2,'gasp'],['ready',1]);
      yield* s.go(hx,372,1,.8);
      yield* s.act(['high',2],['wide',2.4,'mutter'],['ready',1.4,'laugh']);
      // He paces it out and marks the corners.
      yield* s.go(hx-52,hy+14,1,.7);
      yield* s.act(['crouch',1.2,'sand-scratch']);
      yield* s.go(hx+52,hy+14,1,.5);
      yield* s.act(['crouch',1.2,'sand-scratch'],['ready',1.5,'hum']);
    } else yield* s.act(['ready',4*slow],['scan',3*slow],['offer',1.6,'mutter'],['ready',2,'huh'],['wide',1.6],['ready',1.4]);
    yield* fetchMaterials(s,stage,heap);
    const slip=stage.jobs.length>3 ? 1+Math.floor(s.random()*(stage.jobs.length-2)) : -1;
    for(let i=0;i<stage.jobs.length;i++) {
      yield* fitPart(s,stage,i,heap);
      if(i===slip) {
        // It looked fine from close up.
        s.hut.loose=[s.world.hut,i];
        s.play('rope-creak');
        s.to(s.hut,{sag:1},.7);
        yield* s.act(['ready',.7],['scan',1.2,'gasp'],['wide',1.3,'grumble'],['ready',1]);
        const job=stage.jobs[i], side=job.at[0]>0 ? -1 : 1;
        yield* s.go(hx+job.at[0]-side*hutReach(stage,job),hy+14,side,.9);
        s.strike(job.at[1]<-50 ? 'high' : 'reach');
        s.play('strain');
        yield s.to(s.hut,{sag:0},1.6);
        s.hut.loose=null;
        s.play(stage.bring==='dry-frond' ? 'rope-creak' : 'wood-thump');
        yield* s.act(['reach',1],['ready',1.4,'sigh']);
      } else if(i%3===2 && i<stage.jobs.length-1) {
        // From here he walks behind the heap, not through it.
        yield* s.go(hx-20,380,1,.8);
        yield* s.act(['ready',3*slow],['scan',2],['ready',1.4,s.choose(['hum','whistle','mutter'])]);
      }
    }
    // The stage is finished, so it belongs to the island now.
    s.world.hut++;
    s.hut.placed=0;
    s.world.nextHut=s.now()+hutGap(s.random);
    yield* s.go(hx-70,388,1,.7);
    yield* s.act(['ready',3*slow],['wide',2,'sigh'],['ready',1.5]);
    // A drink, and a long look at it.
    yield* s.stash(['coconut',1]);
    yield* s.go(hx-74,386,1,.75);
    yield* s.act(['ready',1],['crouch',.8],['sit',2]);
    for(let i=0;i<4;i++) {s.to(s.held[0],{a:-.7},.5);s.play('slurp');yield 1.4;s.to(s.held[0],{a:0},.5);yield s.between(3,6)*slow;}
    yield* s.act(['sit',2,'laugh'],['crouch',.8],['ready',1]);
    yield* s.stash();
    if(s.world.hut>=6) yield* tryTheRoof(s);
    if(s.world.hut===hutStages.length) yield* s.act(['high',2,'laugh'],['wide',2],['ready',1]);
  },
});

// In and out between the front posts, never through one of them.
function* intoTheHut(s) {
  yield* s.go(hutAt[0]-4,hutAt[1]+30,1,.75);
  yield* s.go(hutAt[0]-4,hutAt[1]+4,1,.6);
}
function* outOfTheHut(s) {
  yield* s.go(hutAt[0]-4,hutAt[1]+30,1,.6);
}

function* tryTheRoof(s) {
  const slow=Math.max(.5,s.pace);
  yield* intoTheHut(s);
  yield* s.act(['ready',2],['crouch',.8],['rest',3],['gaze',5*slow,'huh'],['rest',4*slow],['gaze',3,'laugh']);
  yield* siftSand(s);
  yield* s.act(['ponder',4],['rest',4*slow,'sigh'],['crouch',.8],['ready',1]);
  yield* outOfTheHut(s);
  yield* s.go(hutAt[0]-40,386,1,.75);
}

// Once it is built, the wind finds something to do with it every couple of days.
function* mendTheRoof(s) {
  const slow=Math.max(.5,s.pace), stage=s.chance(.5) ? 4 : 5, i=Math.floor(s.random()*4), job=hutStages[stage].jobs[i];
  const [hx,hy]=hutAt, side=job.at[0]>0 ? -1 : 1;
  s.hut={placed:0,fit:0,from:[0,0],loose:[stage,i],sag:0};
  // He goes over the whole frame first, knocking in whatever has worked loose.
  yield* s.stash(['hammer',.95,.2]);
  for(const px of [-50,0,50]) {
    const way=px>0 ? -1 : 1;
    yield* s.go(hx+px-way*27,hy+16,way,.6);
    yield* s.act(['ready',1.5],['scan',2.5*slow,s.choose(['huh','hum','mutter'])]);
    for(let k=0;k<4;k++) yield* s.act(['windup',.6],['reach',.5,'hammer']);
    yield* s.act(['ready',2*slow],['listen',1.6,'wood-thump'],['ready',1]);
  }
  yield* s.stash();
  yield* s.go(hx-90,386,1,.7);
  yield* takeASeat(s);
  yield* s.act(['rest',5*slow],['rest',1,'wind-gust']);
  s.play('rope-creak');
  yield s.to(s.hut,{sag:.55},1.6);
  const flap=s.run(function*() {while(true) {yield s.to(s.hut,{sag:.8},1.3);yield s.to(s.hut,{sag:.5},1.3);}}());
  yield* s.act(['rest',1.4,'huh'],['point',1.6,'grumble'],['crouch',.8],['ready',2]);
  yield* s.go(hx+job.at[0]-side*30,hy+16,side,.8);
  yield* s.act(['scan',2.4],['reach',1.8,'rope-creak'],['ready',1.5,'sigh']);
  yield* gatherPalmFrond(s);
  yield* s.stash(['dry-frond',.95,-Math.PI+.4],['spool',.9,0,[4,3]]);
  yield* s.go(hx+job.at[0]-side*27,hy+14,side,.8);
  yield* s.act(['offer',1.6],['ready',.8]);
  s.hold(['spool',.9]);
  s.stop(flap);
  s.strike('high');
  s.play('strain');
  yield s.to(s.hut,{sag:0},2);
  for(let k=0;k<4;k++) yield* s.act(['reach',1.1,k%2 ? 'rope-creak' : 'cloth'],['high',1.2]);
  s.hut.loose=null;
  s.hold();
  // He gives it a shake, to be sure.
  yield* s.act(['reach',.6,'rope-creak'],['ready',.5],['reach',.6,'wood-thump'],['ready',2],['wide',1.6,'laugh']);
  s.world.nextHut=s.now()+hours(170+s.random()*160);
  // And once round the rest of it while he is there.
  for(const px of [-44,44]) {
    yield* s.go(hx+px,hy+16,px<0 ? 1 : -1,.7);
    yield* s.act(['scan',2.5*slow],['reach',1.2,'wood-thump'],['ready',1.5,'hum']);
  }
  yield* tryTheRoof(s);
}
