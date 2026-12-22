'use strict';

// How something new gets onto the island. Everything new is declared in added.js with the functions below, and each
// one fills in every table that thing needs: its art, how he holds it, its shadow, its sounds, what he does with it.
// A declaration with a mistake in it is left out and noted in additionProblems.

const added={objects:new Map(),sounds:new Map(),actions:new Map(),moves:new Map(),poses:new Map(),outfits:new Map(),
  activities:new Map(),scenes:new Map()};
const additionProblems=[], addedSheets=[];

function declare(kind,name,build,taken=()=>false) {
  try {
    // The saved record only keeps names like these.
    if(typeof name!=='string' || !name.trim() || name!==name.trim()) throw Error('it needs a name without surrounding spaces');
    if(kind!=='scenes' && !/^[a-z-]{1,24}$/.test(name)) throw Error('names are small letters and dashes, 24 at most');
    if(added[kind].has(name) || taken()) throw Error('that name is already in use');
    added[kind].set(name,build());
  } catch(error) {
    additionProblems.push(`${kind.slice(0,-1)} "${name}": ${error.message}`);
  }
}
const need=(ok,message)=>{if(!ok) throw Error(message);};
const point=value=>Array.isArray(value) && value.length===2 && value.every(Number.isFinite);

// Objects ------------------------------------------------------------------------------

// What it sounds like when he picks it up and when he puts it down.
const madeOf={wood:['chess-wood','wood-thump'],shell:['shell','shell'],metal:['coin','bucket'],glass:['bottle','bottle'],
  cloth:['cloth','cloth'],paper:['paper','paper'],stone:['chess-shell','chess-shell'],soft:['boot','boot'],food:['cake-sand','cake-sand']};

// art    {sheet,cell,columns,rows,width,anchor} for a painted one, {like,width} for another size of one he has, or draw(ctx,phase)
// made   what it is made of, from the list above
// size   how big he holds it and it stands, 1 being its own size
// hold   {at} for the spot his hand closes around, or {base,top} for its underside and upper edge if it rests on his
//        palm. "ear" lets him listen to it, "hangs" lets it swing from his hand. Leave it out if he never carries it.
// wear   {depth:[standing,sitting]} for a hat, {hood:true} for something painted to fit round his head
// lies   true if it lies flat on the sand. light: true if it is made of light. foot: how far its underside is below
//        its middle, for something drawn in code that he never holds
// small  true if it disappears into his fist when he reaches down for it. long: true if it has to be tipped to get
//        behind the palm. behind: [x,lowest,foot,tilt] if he pushes it there, measured like behindBushes in camp.js
// glow   {color:'255,196,112',size,flicker} if it gives light after dark
// uses   {name:[[pose,seconds,sound,{a,s,o,p,empty,move}],...]} or {name:function*(s,thing)}: what he does with it
function addObject(name,definition) {
  const {art,draw,made,size=1,hold,wear,lies,light,foot,small,long,behind,glow,uses={}}=definition ?? {};
  declare('objects',name,()=>{
    need(Boolean(art)!==Boolean(draw),'it needs either art or draw');
    need(!draw || typeof draw==='function','draw must be a function');
    need(!art || Boolean(art.like)!==Boolean(art.sheet),'art must choose one sheet or one existing painting');
    need(!art || typeof art.like==='string' && art.like.length>0 || typeof art.sheet==='string' && art.sheet.length>0 &&
      Number.isFinite(art.width) && art.width>0 && Number.isFinite(art.anchor) && art.anchor>=0 && art.anchor<=1,
      'art needs {sheet,width,anchor} or {like}');
    if(art?.like && art.width!==undefined) need(Number.isFinite(art.width) && art.width>0,'art width must be positive and finite');
    if(art?.sheet) {
      const {columns=1,rows=1,cell=0,across=.5}=art;
      need(Number.isSafeInteger(columns) && columns>0 && Number.isSafeInteger(rows) && rows>0 &&
        Number.isSafeInteger(cell) && cell>=0 && cell<columns*rows && Number.isFinite(across) && across>=0 && across<=1,
        'art needs a valid cell, rows, columns and horizontal anchor');
    }
    need(madeOf[made] || light,'made has to be one of '+Object.keys(madeOf).join(', '));
    need(Number.isFinite(size) && size>0,'size must be a positive finite number');
    need(!hold || point(hold.at) || Number.isFinite(hold.base) && Number.isFinite(hold.top) && hold.top<hold.base,
      'hold needs "at", or "base" with a "top" above it');
    need(!draw || light || Number.isFinite(foot ?? hold?.base),'a drawn object needs foot, so it stands on the sand and not in it');
    need(!wear || wear.hood || point(wear.depth),'wear needs {depth:[standing,sitting]} or {hood:true}');
    need(!behind || Array.isArray(behind) && behind.length===4 && behind.every(Number.isFinite),'behind needs four finite coordinates');
    need(uses && typeof uses==='object' && !Array.isArray(uses),'uses must be a collection of named uses');
    need(hold || !Object.keys(uses).length,'he cannot use what he cannot hold');
    if(draw) keepsakeArt[name]=draw;
    if(hold) propGrips[name]=hold;
    if(wear?.depth) hatDepth[name]=wear.depth;
    if(wear?.hood) hatMisfits[name]=hatMisfits.hood;
    if(lies) flatThings.add(name);
    if(light) unshaded.add(name);
    if(small) fittedPickups.add(name);
    if(long) tippedThings.add(name);
    if(behind) behindBushes[name]=behind;
    return {name,art,draw,made,size,foot,hold,wear,lies,light,small,long,behind,glow,uses:{...uses}};
  },()=>Boolean(keepsakeArt[name] || propGrips[name] || paintedObjects.has(name) || hatDepth[name] || hatMisfits[name] ||
    flatThings.has(name) || unshaded.has(name) || fittedPickups.has(name) || tippedThings.has(name) || behindBushes[name]));
}

// New uses for something he already has.
function addUses(name,definition) {
  const {made,size=1,uses}=definition ?? {};
  if(added.objects.has(name)) {Object.assign(added.objects.get(name).uses,uses);return;}
  declare('objects',name,()=>{
    need(propGrips[name],'he has nothing called that, or never holds it');
    need(madeOf[made],'made has to be one of '+Object.keys(madeOf).join(', '));
    return {name,made,size,hold:propGrips[name],lies:flatThings.has(name),uses:{...uses},known:true};
  });
}

function discardAddedObject(name,reason,removePainting=false) {
  const object=added.objects.get(name);
  if(!object || object.known) return;
  if(removePainting) paintedObjects.delete(name);
  if(object.draw) delete keepsakeArt[name];
  if(object.hold) delete propGrips[name];
  if(object.wear?.depth) delete hatDepth[name];
  if(object.wear?.hood) delete hatMisfits[name];
  if(object.lies) flatThings.delete(name);
  if(object.light) unshaded.delete(name);
  if(object.small) fittedPickups.delete(name);
  if(object.long) tippedThings.delete(name);
  if(object.behind) delete behindBushes[name];
  added.objects.delete(name);
  additionProblems.push(`object "${name}": ${reason}`);
}

// Run once the paintings he already has are loaded.
async function addedArtwork() {
  // Declarations run before the original atlases finish loading. Reject a name
  // that turns out to belong to one of those pictures before it can replace it.
  for(const [name,object] of added.objects) if(!object.known && paintedObjects.has(name))
    discardAddedObject(name,'a painting already has that name');
  const sheets=new Map();
  for(const {name,art} of added.objects.values()) if(art?.sheet) {
    const {sheet,cell=0,columns=1,rows=1,width,anchor,across=.5,mirrored=false}=art, key=[sheet,columns,rows].join('|');
    if(!sheets.has(key)) sheets.set(key,[sheet,[],columns,rows]);
    const cells=sheets.get(key)[1];
    if(cells[cell]) {discardAddedObject(name,`cell ${cell} of ${sheet} is already used`);continue;}
    cells[cell]=[name,width,anchor,across,mirrored];
  }
  // One missing picture costs that one thing and not the island.
  await Promise.all([...sheets.values()].map(async ([sheet,cells,columns,rows])=>{
    try {await loadObjectAtlas(sheet,Array.from(cells,cell=>cell ?? null),columns,rows);}
    catch(error) {for(const cell of cells) if(cell) discardAddedObject(cell[0],`${sheet}: ${error.message}`,true);}
  }));
  for(const {name,art} of added.objects.values()) if(art?.like) {
    const like=paintedObjects.get(art.like);
    if(!like) {discardAddedObject(name,`there is no painting called ${art.like}`);continue;}
    const width=art.width ?? like.displayWidth;
    paintedObjects.set(name,{...like,displayWidth:width,displayHeight:like.displayHeight*width/like.displayWidth});
  }
}

// How far its underside is below its middle.
function footOf(name,size=1) {
  const art=paintedObjects.get(name), object=added.objects.get(name);
  return Math.abs(size)*(art ? art.displayHeight*(1-art.anchorY) : object?.foot ?? propGrips[name]?.base ?? 0);
}

// Stands it on the sand, with its foot at py, its own shadow, and its light after dark.
function standThing(s,name,px,py,{size=added.objects.get(name)?.size ?? 1,a=0,...more}={}) {
  const object=added.objects.get(name), thing=s.add(name,px,py-footOf(name,size),{s:size,a,shadow:!object?.light,...more});
  if(object?.glow && s.darkness>.35) {
    const {color='255,196,112',size:reach=60,flicker}=object.glow;
    thing.shine=s.add('glow',px,py-9,{layer:'glow',draw(ctx,{x:gx,y:gy},beat) {
      glow(gx,gy,reach+(flicker ? Math.sin(beat*9.1)*3+Math.sin(beat*23)*2 : 0),'rgba('+color+',.5)');
    }});
  }
  return thing;
}
function clearThing(s,thing) {
  if(thing.shine) s.remove(thing.shine);
  s.remove(thing);
}

const holdIt=(s,name,{a=0,s:size=1,o}={})=>s.hold([name,(added.objects.get(name)?.size ?? 1)*size,a,...(o ? [o] : [])]);
const soundOf=(name,which)=>madeOf[added.objects.get(name)?.made]?.[which] ?? 'boot';

// He walks over, reaches down and comes up with it.
function* pickUpThing(s,thing) {
  const side=s.x<=thing.x ? 1 : -1;
  yield* s.go(Math.max(100,Math.min(785,thing.x-25*side)),Math.max(345,Math.min(ground,thing.y+footOf(thing.p,thing.s))),side,.8);
  yield* s.act(['crouch',.9,soundOf(thing.p,0)]);
  clearThing(s,thing);
  holdIt(s,thing.p,{s:thing.s/(added.objects.get(thing.p)?.size ?? 1)});
  yield* s.act(['offer',1.1]);
}

// He bends and sets it on the sand in front of him, and lets go once it is standing.
function* putDownThing(s,{a=0,...more}={}) {
  const [{p,s:size}]=s.held;
  yield* s.act(['crouch',.9]);
  s.hold();
  const thing=standThing(s,p,s.x+25*s.face,s.y,{size,a,...more});
  s.play(soundOf(p,1));
  yield* s.act(['crouch',.4],['ready',1]);
  return thing;
}

// What he does with the thing in his hands.
function* useThing(s,name,use) {
  const object=added.objects.get(name), steps=object?.uses[use];
  if(!steps) return;
  if(typeof steps==='function') yield* steps(s,object);
  else yield* playSteps(s,steps,name);
}

function* wearThing(s,name,more={}) {
  holdIt(s,name);
  yield* s.act(['offer',.9],['high',.55]);
  s.hold();
  s.hat={p:name,s:added.objects.get(name)?.size ?? 1,...more};
  yield* s.act(['ready',.8,soundOf(name,0)]);
}
function* takeOffHat(s) {
  const {p}=s.hat;
  yield* s.act(['high',.5]);
  s.hat=null;
  holdIt(s,p);
  yield* s.act(['offer',.9]);
}

// Sounds -------------------------------------------------------------------------------

// make(kit) builds it from the pieces in soundscape.js: contact, texture, grain, droplet, tone, splash, voice, breath...
// loudness raises or lowers the whole of it.
function addSound(name,make,options) {
  const {loudness=1}=options ?? {};
  declare('sounds',name,()=>{
    need(typeof make==='function','it needs a function that makes the sound');
    need(Number.isFinite(loudness) && loudness>=0 && loudness<=4,'loudness must be a number from 0 to 4');
    return {make,loudness};
  });
}

// What he does, and how he takes things -------------------------------------------------

function* playSteps(s,steps,name) {
  for(const [pose,seconds,sound,{move,empty,p,...how}={}] of steps) {
    if(empty) s.hold();
    else if(name) {
      const current=s.held[0], target=p ?? name;
      // A reaction can happen with more than one thing in hand. Leave those things
      // alone unless this step explicitly changes the first one.
      if(!current) holdIt(s,target,how);
      else if(p!==undefined || Object.keys(how).length) {
        const base=added.objects.get(target)?.size ?? 1;
        const size=how.s!==undefined ? base*how.s : target===current.p ? current.s : base;
        const angle=how.a ?? current.a ?? 0, offset=how.o ?? current.o;
        const items=[[target,size,angle,...(offset ? [offset] : [])],
          ...s.held.slice(1).map(({p,s:size,a,o})=>[p,size,a,...(o ? [o] : [])])];
        s.hold(...items);
      }
    }
    yield* s.act([pose,seconds,sound,move]);
  }
}

// Something he does with his body, or his answer to something: startled, pleased, shooing a gull. Steps as in "uses",
// or a generator. perform(s,name) plays it.
function addAction(name,steps) {
  declare('actions',name,()=>{
    need(typeof steps==='function' || Array.isArray(steps) && steps.length,'it needs steps or a generator');
    return steps;
  });
}
function* perform(s,name,...rest) {
  const steps=added.actions.get(name);
  if(typeof steps==='function') yield* steps(s,...rest);
  else if(steps) yield* playSteps(s,steps,s.held[0]?.p);
}

// Pictures in between ---------------------------------------------------------------------

// frames:[[pose,seconds],...] shown at the start of the pose he goes to. from and to say when it happens by itself,
// with empty hands. Without them a script asks for it by name, as the fourth item of an s.act step.
function addMove(name,definition) {
  const {frames,heldFrames,loop=false,from,to}=definition ?? {};
  declare('moves',name,()=>{
    need(Array.isArray(frames) && frames.length && [...frames,...(heldFrames ?? [])].every(([pose,time])=>storyPoses[pose] && time>0),'frames need known poses and times');
    need(Boolean(from)===Boolean(to),'from and to go together');
    need(!to || [...from,to].every(pose=>storyPoses[pose]),'from and to have to be poses');
    standardMoves[name]={frames,...(heldFrames && {heldFrames}),loop,moment:null};
    return {from,to};
  },()=>Boolean(standardMoves[name]));
}

// New paintings of him. One sheet, cells of equal size, each pose with the middle of his feet (footX, in sheet pixels),
// the top of his hair (head), how far his head tips (turn), where his hand closes (hand) and what rests on it (palm),
// the fingers that belong in front (cover), and where a tail would start (tail). All but footX in stage units from his feet.
function addPoses(sheet,definition) {
  const {file,columns=3,rows=2,width,height=.45,poses}=definition ?? {};
  declare('poses',sheet,()=>{
    need(file && width>0,'it needs the file and its width in pixels');
    const cells=Object.entries(poses);
    need(cells.length===columns*rows,'every cell of the sheet needs a pose');
    for(const [name,{footX,head,hand,palm,cover,tail}] of cells) {
      need(!storyPoses[name] && footX>0 && point(head) && point(hand),name+' needs a new name, footX, head and hand');
      need((palm===undefined || point(palm)) && (tail===undefined || point(tail)),name+' needs valid palm and tail points');
      need(cover===undefined || (Array.isArray(cover) && cover.length>=3 && cover.every(point)),name+' needs a finger outline of at least three points');
    }
    grips[sheet]=[];
    cells.forEach(([name,{head,turn,hand,palm=[hand[0]+2,hand[1]+4],cover,tail,floor,lap}],frame)=>{
      storyPoses[name]=[sheet,frame];
      storyHeads[name]=head;
      grips[sheet][frame]=hand;
      poseGrips[sheet+frame]={fist:hand,palm,...(cover && {cover}),...(floor && {floor}),...(lap && {lap})};
      if(turn) headTurnAt.set(sheet+frame,turn);
      if(tail) tailAt[name]=tail;
    });
    addedSheets.push({sheet,file,columns,rows,width,height,cells});
    return cells.map(([name])=>name);
  },()=>Boolean(grips[sheet]));
}
const loadAddedPoses=()=>Promise.all(addedSheets.map(async ({sheet,file,columns,rows,width,height,cells})=>{
  const even=count=>Array.from({length:count+1},(_,i)=>i/count);
  try {
    const book=await loadFlipbook(file,even(columns),cells.map(([,{footX}])=>footX/width),height,even(rows));
    cells.forEach(([,{scale=1,chestHidden}],frame)=>{book.frames[frame].drawScale*=scale;book.frames[frame].chestHidden=chestHidden;});
    return [sheet,book];
  } catch(error) {
    // Keep scripts playable even when an added painting is missing or unreadable.
    for(const [name] of cells) {storyPoses[name]=storyPoses.ready;storyHeads[name]=storyHeads.ready;delete tailAt[name];}
    additionProblems.push(`pose sheet "${sheet}": ${error.message}`);
    return null;
  }
})).then(books=>books.filter(Boolean));

// Clothes -----------------------------------------------------------------------------------

// colors as in wardrobe.js. hat: {p,s,a,o}. behind(ctx,s,body): a tail, a cape or a pack, as in costumeBacks. play(s): the
// story he has in it, which puts it in his costume trunk. Without play it is only an outfit that a script can put on him.
function addOutfit(name,definition) {
  const {hat,behind,play,...colors}=definition ?? {};
  declare('outfits',name,()=>{
    need(['shirt','trousers','sash'].every(part=>colors[part]?.length===3),'it needs colors for shirt, trousers and sash');
    need(!hat || hatDepth[hat.p] || hatMisfits[hat.p],'its hat needs an object with "wear"');
    outfits[name]={...colors,...(hat && {hat})};
    if(hat) headwear[name]=hat;
    if(behind) costumeBacks[name]=behind;
    if(play) costumes[name]=play;
    return {play:Boolean(play)};
  },()=>Boolean(outfits[name]));
}

// Scenes and quiet time -----------------------------------------------------------------------

// Something he does between stories. play(s,seconds) should take about that long and leave his hands empty. often: 1 is
// as often as skipping stones. when: 'day', 'night' or a function of the island.
function addActivity(name,definition) {
  const {often=1,when,play}=definition ?? {};
  declare('activities',name,()=>{
    need(typeof play==='function','it needs play');
    need(Number.isSafeInteger(often) && often>=0 && often<=100,'often must be a whole number from 0 to 100');
    need(when==null || when==='day' || when==='night' || typeof when==='function','when must be day, night or a function');
    idling[name]=play;
    return {often,when};
  },()=>Boolean(idling[name]));
}
const addedWays=s=>[...added.activities].flatMap(([name,{often,when}])=>
  (when==='day' ? s.darkness<=.55 : when==='night' ? s.darkness>.55 : when?.(s.world) ?? true) ? Array(often).fill(name) : []);

// A scene of its own. kind 'calm' is a way to pass the day, 'happening' is something that happens to him and 'errand' is
// something for the island, which needs "when". hours is the least time before it comes round again.
function addScene(title,definition) {
  const {mark=480,kind='calm',hours=12,minutes,when,play}=definition ?? {};
  declare('scenes',title,()=>{
    need(['calm','happening','errand'].includes(kind),'kind is calm, happening or errand');
    need(Number.isFinite(mark) && mark>=300 && mark<=740,'mark is where he starts, from 300 to 740');
    need(Number.isFinite(hours) && hours>0,'hours must be a positive finite number');
    need(['relaxed','lively','wild'].every(pace=>Number.isFinite(minutes?.[pace]) && minutes[pace]>0),'minutes needs relaxed, lively and wild');
    need(typeof play==='function','it needs play');
    need(when==null || typeof when==='function','when must be a function');
    need(kind!=='errand' || typeof when==='function','an errand needs "when", or it would come round all the time');
    episodes.push([title,mark,'look','','bird','perch',kind==='errand' ? 'camp' : 'long']);
    if(kind==='calm') calmGaps[title]=hours*36e5;
    if(kind==='happening') happenings[title]=hours*36e5;
    pastimes.set(title,{length:minutes,...(when && {when}),play});
    return {kind,hours};
  },()=>episodes.some(([known])=>known===title));
}
