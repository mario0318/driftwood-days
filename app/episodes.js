'use strict';

// Each episode specifies its blocking, acting cue and visible payoff.
// Coordinates are in the fixed 960 × 540 stage.
const episodes = [
  ['Something on the line', 720, 'cast', 'rod', 'fish', 'leap'],
  ['The boot of the sea', 706, 'cast', 'rod', 'boot', 'land'],
  ['Beach library', 315, 'sit', 'book', 'bird', 'perch'],
  ['The page that got away', 398, 'sit', 'book', 'paper', 'fly'],
  ['Raft repairs', 640, 'work', 'hammer', 'plank', 'flip'],
  ['The crooked mast', 648, 'push', 'plank', 'sail', 'fly'],
  ['Coconut delivery', 291, 'reach', '', 'coconut', 'fall'],
  ['One more coconut', 390, 'juggle', 'coconut', 'coconut', 'drop'],
  ['Dear mainland', 658, 'throw', 'bottle', 'bottle', 'drift'],
  ['Return to sender', 690, 'reach', 'paper', 'bottle', 'wash'],
  ['The shell that whistles', 548, 'listen', 'shell', 'notes', 'rise'],
  ['A kite with opinions', 469, 'kite', 'spool', 'kite', 'fly'],
  ['Drying day', 350, 'reach', 'cloth', 'cloth', 'fly'],
  ['Supper for one', 425, 'sit', 'pan', 'fire', 'spark'],
  ['Supper for two', 435, 'work', 'pan', 'crab', 'approach'],
  ['Shade break', 309, 'nap', '', 'bird', 'perch'],
  ['Crab inspection', 574, 'crouch', 'shell', 'crab', 'retreat'],
  ['Sandcastle inspector', 502, 'work', 'bucket', 'castle', 'build'],
  ['A brief reign', 530, 'reach', 'flag', 'castle', 'collapse'],
  ['Hold that pose', 465, 'balance', '', 'crab', 'approach'],
  ['The evening broadcast', 408, 'speak', 'radio', 'notes', 'rise'],
  ['Crab marching band', 535, 'conduct', 'baton', 'crab', 'parade'],
  ['There goes the neighborhood', 619, 'wave', 'flag', 'ship', 'pass', 'rare'],
  ['Wrong island', 591, 'look', 'scope', 'ship', 'reverse', 'rare'],
  ['First contact', 623, 'offer', 'coconut', 'ufo', 'hover', 'rare'],
  ['Coconut lift-off', 625, 'look', '', 'coconut', 'beam', 'rare'],
  ['Shark chess', 712, 'sit', 'chess', 'fin', 'approach', 'rare'],
  ['A large hello', 665, 'wave', '', 'whale', 'breach', 'rare'],
  ['The island orchestra', 480, 'conduct', 'baton', 'jelly', 'rise', 'rare'],
  ['The belt of Orion', 465, 'look', 'scope', 'star', 'shoot', 'rare'],
  ['The pumpkin watch', 425, 'sit', 'lamp', 'pumpkin', 'spark', '10-31'],
  ['The holiday lantern', 404, 'reach', 'lamp', 'star', 'ornament', '12-25'],
  ['Midnight on the sandbar', 506, 'wave', 'lamp', 'star', 'fireworks', '01-01'],
  ['Reef taxi', 664, 'offer', 'shell', 'turtle', 'approach', 'rare'],
  ['A very small toll', 510, 'offer', 'shell', 'crab', 'approach'],
  ['Where the wind went', 528, 'reach', 'flag', 'cloth', 'fly'],
  ['Midnight tea', 409, 'sit', 'lamp', 'jelly', 'rise', 'rare'],
  ['Weather report', 436, 'listen', 'radio', 'ship', 'pass'],
  ['Falling star, falling coconut', 306, 'look', 'scope', 'star', 'shoot', 'rare'],
  ['The missing sail', 728, 'reach', 'sail', 'sail', 'fly'],
  ['Keep off the castle', 557, 'crouch', 'castle', 'crab', 'approach'],
  // 0.9.3 appended beats. Titles are the stable story IDs.
  ['Tide-line inventory', 536, 'crouch', 'shell', 'crab', 'approach'], // jc093.shore.tally
  ['A book with a bookmark', 347, 'sit', 'book', 'bird', 'perch'], // jc093.read.bookmark
  ['The raft shim', 672, 'work', 'hammer', 'plank', 'flip'], // jc093.repair.shim
  ['Coconut shade', 322, 'nap', 'coconut', 'coconut', 'fall'], // jc093.rest.shade
  ['Radio static', 446, 'listen', 'radio', 'crab', 'approach'], // jc093.radio.static
  ['Gull convention', 612, 'look', 'scope', 'bird', 'perch'], // jc093.wildlife.gulls
  ['The patient hermit', 563, 'crouch', 'shell', 'crab', 'retreat'], // jc093.visitor.swap
  ['Bioluminescent tide', 505, 'crouch', 'shell', 'jelly', 'rise', 'rare'], // jc093.rare.glowtide
  ['Coconut post', 676, 'throw', 'coconut', 'bottle', 'drift'], // jc093.shore.post
  ['Flag wrap', 488, 'reach', 'flag', 'cloth', 'fly'], // jc093.wind.wrap
  ['Crab gambit', 466, 'sit', 'chess', 'crab', 'approach'], // jc093.visitor.gambit
  ['Tangled line', 560, 'cast', 'rod', 'cloth', 'drop'],
  ['Driftwood prize', 548, 'crouch', 'shell', 'plank', 'wash'],
  ['Antenna adjustment', 408, 'work', 'radio', 'baton', 'flip'],
  ['Bucket spill', 502, 'reach', 'bucket', 'shell', 'fall'],
  ['Lost kite', 469, 'kite', 'spool', 'kite', 'loose-kite'],
  ['Coconut roll', 291, 'reach', 'coconut', 'coconut', 'roll'],
  ['Sand writing', 530, 'crouch', 'baton', 'notes', 'trace'],
  ['Shark shadow', 712, 'look', 'scope', 'fin', 'approach', 'rare'],
  ['Moonlit sail', 712, 'push', 'sail', 'sail', 'fly', 'rare'],
  ['Star chart', 465, 'sit', 'book', 'star', 'shoot', 'rare'],
  ['The heavy tug', 718, 'reach', 'rod', 'shell', 'land'],
  ['Tide lamp', 648, 'look', '', 'bottle', 'wash'],
  ['Three skips', 672, 'throw', 'shell', 'shell', 'drift'],
  ['Sun visor', 332, 'nap', 'book', 'bird', 'perch'],
  ['Leak test', 515, 'work', 'bucket', 'bucket', 'flip'],
  ['Crosswind supper', 438, 'sit', 'pan', 'fire', 'spark'],
  ['The bookmark thief', 365, 'sit', 'book', 'bird', 'perch'],
  ['Slow courier', 656, 'crouch', 'bottle', 'turtle', 'approach'],
  ['Paper tide', 560, 'crouch', 'paper', 'jelly', 'rise', 'rare'],
  ['Low brass', 640, 'conduct', 'baton', 'whale', 'breach', 'rare'],
  ['Tide takes the shell',470,'crouch','shell','shell','wash'],
  ['Gull on the bucket',405,'sit','bucket','bird','perch'],
  ['Crab on the line',640,'cast','rod','crab','approach'],
  ['Chapter nine',330,'sit','book','book','drop'],
  ['Coconut alarm clock',360,'nap','','coconut','fall'],
  ['Static between songs',560,'listen','radio','notes','rise'],
  ['Nothing on the horizon',600,'look','scope','bird','fly'],
  ['Stranded jelly',520,'crouch','bucket','jelly','rise'],
  ['Return to valentine',560,'offer','heart','whale','breach','02-14'],
  ['Finders keepers',500,'crouch','shamrock','crab','approach','03-17'],
  ['The egg with legs',430,'crouch','bucket','crab','approach','easter'],
  ['Rockets red glare',500,'wave','flag','ship','pass','07-04'],
  ['Table for three',470,'sit','pan','crab','approach','thanksgiving'],
  ['Secret Santa',430,'offer','gift','crab','approach','12-25'],
  // He never sees these coming.
  ['Engine trouble',440,'sit','pan','fire','spark'],
  ['Signal lost',430,'sit','book','notes','rise'],
  ['Grand delivery',450,'crouch','bucket','castle','collapse'],
  ['Up periscope',520,'look','scope','fin','approach'],
  // These only happen while he is asleep.
  ['The wrong island, says the wizard',450,'nap','','star','rise','sleep'],
  ['The night shift',400,'nap','','crab','parade','sleep'],
  ['Sorry we missed you',440,'nap','flag','ship','pass','sleep'],
  ['Routine checkup',460,'nap','','ufo','hover','sleep'],
  ['Tucked in',480,'nap','','cloth','rise','sleep'],
  // Long ones, played by the scripts in pastimes.js. He takes his time.
  ['The long cast',706,'cast','rod','fish','leap','long'],
  ['Chapter after chapter',345,'sit','book','paper','fly','long'],
  ['Dead to the world',500,'nap','','bird','perch','long'],
  ['Catch of the day',470,'work','pan','fire','spark','long'],
  ['No service',430,'reach','','notes','rise','long'],
  ['Special delivery',480,'look','','gift','fall','long'],
  ['The raft has plans',610,'sit','rod','bird','perch','long'],
  // The quiet time between stories, and the things that only come round every day or so.
  // The director never picks these. shore.js does, from the clock.
  ['A quiet while',560,'sit','','bird','perch','camp'],
  ['Something for the collection',520,'offer','shell','shell','rise','camp'],
  ['Housewarming',470,'sit','','fire','spark','camp'],
  ['Something to wear',500,'offer','cloth','bird','perch','camp'],
  // Slow work with his own two hands, in quiet-time.js. The hut goes by the clock as well.
  ['Lines in the sand',408,'crouch','','crab','approach','long'],
  ['A clear head',520,'sit','','bird','perch','long'],
  ['A roof of his own',604,'work','plank','plank','wash','camp'],
  // The chest the sea lends him, in sea-chest.js. It comes at random, stands about for a while and is taken away.
  ['A chest in the water',540,'reach','','plank','wash','camp'],
  ['Somebody wants the chest',520,'look','','ufo','hover','camp'],
];

const ease = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x));
const mix = (a, b, k) => a + (b - a) * k;

function easterSunday(year) {
  const a=year%19, b=Math.floor(year/100), c=year%100;
  const d=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30;
  const e=(32+2*(b%4)+2*Math.floor(c/4)-d-c%4)%7;
  const f=d+e-7*Math.floor((a+11*d+22*e)/451)+114;
  return new Date(year,Math.floor(f/31)-1,f%31+1);
}

// The holiday a date belongs to. Each one starts a little early, and "peak" marks the day itself.
function holidayAt(date) {
  const year=date.getFullYear();
  const day=when=>Math.round(Date.UTC(when.getFullYear(),when.getMonth(),when.getDate())/864e5);
  const november=new Date(year,10,1).getDay();
  const turkeyDay=new Date(year,10,1+(11-november)%7+21);
  const calendar=[
    ['01-01',new Date(year,0,1),0,1], ['02-14',new Date(year,1,14),2,0], ['03-17',new Date(year,2,17),2,0],
    ['easter',easterSunday(year),3,1], ['07-04',new Date(year,6,4),2,0], ['10-31',new Date(year,9,31),9,0],
    ['thanksgiving',turkeyDay,2,1], ['12-25',new Date(year,11,25),14,1], ['01-01',new Date(year+1,0,1),1,0],
  ];
  for(const [tag,when,before,after] of calendar) {
    const away=day(date)-day(when);
    if(away>=-before && away<=after) return {tag,peak:away===0 || tag==='01-01'};
  }
  return null;
}

// Nights on which the coquí sings, the little tree frog of Puerto Rico. The hours after midnight belong to the evening
// before. 2 on the island's own days: Three Kings, the end of slavery, the eve of San Juan, the constitution, and the
// day it was put on the maps of Europe. 1 on about one other night in thirty, and otherwise 0.
const boricuaDays = new Set(['1-5','1-6','3-22','6-23','7-25','11-19']);
function coquiAt(date) {
  const evening=new Date(date.getTime()-6*36e5);
  if(boricuaDays.has((evening.getMonth()+1)+'-'+evening.getDate())) return 2;
  const night=Math.round(Date.UTC(evening.getFullYear(),evening.getMonth(),evening.getDate())/864e5);
  const mixed=Math.imul(night^night>>>7,0x9E3779B1);
  return ((mixed^mixed>>>15)>>>0)%30===0 ? 1 : 0;
}

const surpriseScenes = new Set(['Engine trouble','Signal lost','Grand delivery','Up periscope']);

function episodeFamily(event) {
  const [, , cue, prop, guest, , tag] = event;
  if (tag === 'rare') return 'rare';
  if (tag === 'sleep') return 'rest';
  if (tag === 'long') return 'long';
  if (surpriseScenes.has(event[0])) return 'surprise';
  if (tag) return 'seasonal';
  if (cue === 'cast') return 'fishing';
  if (cue === 'sit' && prop === 'book') return 'reading';
  if (cue === 'work' || cue === 'push') return 'repair';
  if (cue === 'nap') return 'rest';
  if (cue === 'listen' || cue === 'speak') return 'radio';
  if (guest === 'crab') return 'crab';
  if (['ship', 'ufo', 'whale', 'fin', 'turtle'].includes(guest)) return 'visitor';
  if (['kite', 'throw', 'wave', 'balance'].includes(cue)) return 'wind';
  return 'beachcombing';
}

const historyLimit = 64;

// How often things happen, counted on the real clock and never in scenes. People leave this on all
// day, so what matters is how long ago he last saw something, also across restarts.
// Something new comes round every quarter of an hour or so.
const minute = 6e4, hour = 60*minute, day = 24*hour;
const quietScene = 'A quiet while';
const nightScenes = new Set(['Midnight on the sandbar','Rockets red glare','Moonlit sail','Star chart','The belt of Orion','Midnight tea','Bioluminescent tide']);
// Long scenes in which something happens to him. Each has to wait its own turn. The other long
// ones are just how he passes the day.
const happenings = {'Special delivery':3*day,'The raft has plans':2*day,'No service':1.5*day};
const calmGaps = {'Lines in the sand':10*hour,'A clear head':5*hour,'Dead to the world':6*hour};

function makeDirector(random = Math.random, date = () => new Date(), frequency = 'easy', catalog = episodes,
  history = {}, onHistory, possible = () => true, now = Date.now) {
  const scale = {relaxed: 1, easy: .765, lively: .5, wild: .2}[frequency] ?? .765;
  const byTitle = new Map(catalog.map(event=>[event[0],event]));
  const tagged = tag => catalog.filter(event => event[6] === tag);
  const spectacle = event => event[6] === 'rare' || surpriseScenes.has(event[0]);
  const everyday = catalog.filter(event => !event[6] && !spectacle(event));
  const spectacles = catalog.filter(spectacle), sleeps = tagged('sleep'), longs = tagged('long');
  const errands = tagged('camp').filter(event => event[0] !== quietScene);
  if (!everyday.length && !spectacles.length) throw new Error('The director needs at least one non-seasonal episode');
  const quiet = byTitle.get(quietScene);

  const recent = Array.isArray(history.recent) ? history.recent.slice(-historyLimit).filter(title=>byTitle.has(title)) : [];
  let rounds = Number.isSafeInteger(history.rounds) && history.rounds>=recent.length &&
    history.rounds<Number.MAX_SAFE_INTEGER-100000 ? history.rounds : recent.length;
  const opened = now(), seen = new Map();
  for (const [title,at] of Object.entries(history.seen ?? {})) if (byTitle.has(title) && Number.isFinite(at)) seen.set(title,Math.min(at,opened));
  // Older records only have the order. Those scenes came round about every twenty five minutes.
  // Written down at once, or every start would guess them again.
  if (!seen.size && recent.length) {
    recent.forEach((title,i)=>seen.set(title,Math.round(opened-(recent.length-i)*25*minute)));
    onHistory?.({rounds,recent:[...recent],seen:Object.fromEntries(seen)},rounds);
  }
  const since = seen.size ? Math.min(...seen.values()) : opened;
  const newest = events => events.reduce((latest,[title]) => Math.max(latest,seen.get(title) ?? -Infinity),-Infinity);
  const age = event => now()-(seen.get(event[0]) ?? -Infinity);
  // The wait after something is drawn from the moment it happened, so a restart cannot roll it again.
  const wait = (from,low,high) => {
    const turn = Math.sin(Math.floor(from/1000)%1e6*12.9898)*43758.5453;
    return (low+(high-low)*(turn-Math.floor(turn)))*scale;
  };
  const due = (last,fallback,low,high) => {
    const from = last === -Infinity ? fallback : last;
    return now()-from >= wait(from,low,high);
  };
  const calm = longs.filter(event => !happenings[event[0]]);
  const big = longs.filter(event => happenings[event[0]]);
  const eventful = catalog.filter(event => event !== quiet && !calm.includes(event));
  // He is not in the middle of something every time the screen comes on.
  const settled = opened+random()*4*minute*scale;

  const anyOf = events => events[Math.floor(random()*events.length)];
  const oldestOf = events => {
    // By when it was seen, not by age: the clock can tick between two readings and leave nothing to pick.
    const last = event => seen.get(event[0]) ?? -Infinity, oldest = Math.min(...events.map(last));
    return anyOf(events.filter(event => last(event) === oldest));
  };

  function choose(darkness) {
    const night = darkness >= .55;
    // Not where his fire stands tonight either (lightInTheWay in nightfall.js).
    const suits = event => (night || !nightScenes.has(event[0])) && possible(event[0],darkness);
    const lastEvent = newest(eventful);
    if (now() >= settled && due(lastEvent,since-12*minute*scale,9*minute,20*minute)) {
      // Something for the island: a find, a costume, the chest, the next part of the hut. A few a day at most.
      const errand = errands.filter(event => {
        const hours=typeof added==='undefined' ? undefined : added.scenes.get(event[0])?.hours;
        return possible(event[0],darkness) && (hours===undefined || age(event)>hours*hour*scale);
      });
      if (errand.length && due(newest(errands),since-day,4*hour,7*hour)) return oldestOf(errand);
      // Three or four times a day before a holiday, and every couple of hours on the day itself.
      const holiday = holidayAt(typeof date === 'function' ? date() : date);
      const festive = holiday ? tagged(holiday.tag).filter(suits) : [];
      if (festive.length && due(newest(tagged(holiday.tag)),since-2*day,...(holiday.peak ? [1.4*hour,2*hour] : [5*hour,8*hour]))) return oldestOf(festive);
      // Engines, pianos, saucers and whales. Hours apart, and the same one not for a week.
      const grand = spectacles.filter(event => suits(event) && age(event) > 7*day*scale);
      if (grand.length && due(newest(spectacles),since-8*hour,5*hour,10*hour)) {
        const fresh = grand.filter(event => !seen.has(event[0]));
        return anyOf(fresh.length ? fresh : grand);
      }
      const turns = big.filter(event => age(event) > happenings[event[0]]*scale && possible(event[0],darkness));
      if (turns.length && due(newest(big),since-day,4*hour,8*hour) && random() < .5) return oldestOf(turns);
      const visits = night ? sleeps.filter(event => age(event) > 2*day*scale && possible(event[0],darkness)) : [];
      if (visits.length && due(newest(sleeps),since-day,3*hour,6*hour) && random() < .5) return oldestOf(visits);
      const stories = everyday.filter(event => suits(event) && age(event) > 18*hour*scale);
      const lately = new Set(recent.slice(-3).map(title => episodeFamily(byTitle.get(title))));
      const other = stories.filter(event => !lately.has(episodeFamily(event)));
      if (stories.length) return anyOf(other.length ? other : stories);
    }
    // How he passes the time. He sleeps at night, and the rest comes round when he last did it longest ago.
    const pastime = calm.filter(event => possible(event[0],darkness) &&
      age(event) > scale*(night && event[0] === 'Dead to the world' ? 2.5*hour : calmGaps[event[0]] ?? 5*hour));
    if (pastime.length && due(newest(calm),since-30*minute*scale,25*minute,50*minute)) {
      const bed = night && pastime.find(event => event[0] === 'Dead to the world');
      return bed || oldestOf(pastime);
    }
    return quiet ?? oldestOf(everyday.length ? everyday : spectacles);
  }

  return (darkness=1) => {
    const event = choose(darkness);
    if (event === quiet) return event;
    seen.set(event[0],Math.round(now()));
    recent.push(event[0]);
    if (recent.length > historyLimit) recent.shift();
    rounds++;
    onHistory?.({rounds,recent:[...recent],seen:Object.fromEntries(seen)},rounds);
    return event;
  };
}

if (typeof module !== 'undefined') module.exports = { episodes, makeDirector, holidayAt, coquiAt, episodeFamily, ease, mix, historyLimit };
