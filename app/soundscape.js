'use strict';

async function startSoundscape(volume, ambience) {
  const audio = new AudioContext();
  const master = audio.createGain();
  master.gain.value = Math.max(0,Math.min(1,volume))*.55;
  const limiter = audio.createDynamicsCompressor();
  limiter.threshold.value = -13;
  limiter.knee.value = 4;
  limiter.ratio.value = 8;
  limiter.attack.value = .005;
  limiter.release.value = .16;
  master.connect(limiter);
  limiter.connect(audio.destination);
  const environment=audio.createGain();
  environment.gain.value=Math.max(0,Math.min(1,ambience));
  environment.connect(master);
  const recorder = audio.createMediaStreamDestination();
  limiter.connect(recorder);
  const meter = audio.createAnalyser();
  limiter.connect(meter);

  const noise = audio.createBuffer(2,audio.sampleRate*8,audio.sampleRate);
  for(let channel=0;channel<noise.numberOfChannels;channel++) {
    const data=noise.getChannelData(channel);
    let previous=0;
    for(let i=0;i<data.length;i++) {
      previous=.89*previous+(Math.random()*2-1)*.11;
      data[i]=previous;
    }
    for(let i=0;i<2000;i++) {
      const fraction=i/2000;
      data[i]*=fraction;
      data[data.length-i-1]*=fraction;
    }
  }
  const surf=audio.createBufferSource();
  surf.buffer=noise;
  surf.loop=true;
  const low=audio.createBiquadFilter();
  low.type='lowpass';
  low.frequency.value=880;
  const surfLevel=audio.createGain();
  surfLevel.gain.value=.14;
  surf.connect(low).connect(surfLevel).connect(environment);
  const tide=audio.createOscillator(), swell=audio.createGain();
  tide.frequency.value=.136+Math.random()*.03;
  swell.gain.value=.039;
  tide.connect(swell).connect(surfLevel.gain);
  surf.start();
  tide.start();
  const rainLoop=audio.createBufferSource(), rainFilter=audio.createBiquadFilter(), rainLevel=audio.createGain();
  rainLoop.buffer=noise;
  rainLoop.loop=true;
  rainFilter.type='highpass';
  rainFilter.frequency.value=2200;
  rainLevel.gain.value=0;
  rainLoop.connect(rainFilter).connect(rainLevel).connect(environment);
  rainLoop.start(0,3.77);

  // A light breeze over the trees, separate from the surf, that rises with a front.
  const breeze=audio.createBufferSource(), breezeFilter=audio.createBiquadFilter(), breezeLevel=audio.createGain();
  breeze.buffer=noise;
  breeze.loop=true;
  breeze.playbackRate.value=.63;
  breezeFilter.type='bandpass';
  breezeFilter.frequency.value=420;
  breezeFilter.Q.value=1.6;
  breezeLevel.gain.value=0;
  breeze.connect(breezeFilter).connect(breezeLevel).connect(environment);
  breeze.start(0,1.9);

  // Each cue is transposed a little as a whole, so a repeat is never identical.
  let register=1;
  function tone(from,to,duration,level,delay=0,shape='sine',destination=master) {
    const pitch=register*(.985+Math.random()*.03);
    const t=audio.currentTime+delay;
    const oscillator=audio.createOscillator(), gain=audio.createGain();
    oscillator.type=shape;
    oscillator.frequency.setValueAtTime(from*pitch,t);
    oscillator.frequency.exponentialRampToValueAtTime(to*pitch,t+duration);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.linearRampToValueAtTime(level,t+Math.min(.025,duration*.25));
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    oscillator.connect(gain).connect(destination);
    oscillator.start(t);
    oscillator.stop(t+duration+.03);
  }
  // Filtered noise loses most of its energy, so the small sounds (paper, cloth,
  // sand) need a lift or the surf covers them. Loud ones are hardly changed.
  let lifting=false;
  function splash(duration,level,frequency=900,destination=master,delay=0) {
    if(lifting) level=1.55*level**.65;
    const t=audio.currentTime+delay;
    const source=audio.createBufferSource(), gain=audio.createGain(), filter=audio.createBiquadFilter();
    source.buffer=noise;
    filter.type='bandpass';
    filter.frequency.setValueAtTime(frequency,t);
    filter.frequency.exponentialRampToValueAtTime(frequency*.41,t+duration);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.linearRampToValueAtTime(level,t+Math.min(.016,duration*.25));
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    source.connect(filter).connect(gain).connect(destination);
    source.start(t,.5+Math.random()*5);
    source.stop(t+duration);
  }
  // The castaway never says a word, but he mutters. Two formants over a buzzy pitch.
  const vowels={a:[730,1100],o:[460,820],u:[320,760],e:[520,1750],i:[310,2150],m:[240,950]};
  function voice(syllables,level=.13) {
    const speaker=.95+Math.random()*.12;
    let t=audio.currentTime+.01;
    for(const [from,to,duration,vowel,gap=.03] of syllables) {
      const buzz=audio.createOscillator(), wobble=audio.createOscillator(), depth=audio.createGain(), gain=audio.createGain();
      buzz.type='sawtooth';
      buzz.frequency.setValueAtTime(from*speaker,t);
      buzz.frequency.exponentialRampToValueAtTime(to*speaker,t+duration);
      wobble.frequency.value=5.5+Math.random()*2;
      depth.gain.value=3;
      wobble.connect(depth).connect(buzz.frequency);
      gain.gain.setValueAtTime(.001,t);
      gain.gain.linearRampToValueAtTime(level,t+Math.min(.04,duration*.3));
      gain.gain.setValueAtTime(level,t+duration*.55);
      gain.gain.exponentialRampToValueAtTime(.001,t+duration);
      vowels[vowel].forEach((formant,i)=>{
        const mouth=audio.createBiquadFilter(), share=audio.createGain();
        mouth.type='bandpass';
        mouth.frequency.value=formant*speaker;
        mouth.Q.value=i?9:6;
        share.gain.value=i?.65:1.5;
        buzz.connect(mouth).connect(share).connect(gain);
      });
      gain.connect(master);
      buzz.start(t); wobble.start(t);
      buzz.stop(t+duration+.03); wobble.stop(t+duration+.03);
      t+=duration+gap;
    }
  }
  function breath(from,to,duration,level,delay=0) {
    const t=audio.currentTime+delay;
    const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain();
    source.buffer=noise;
    filter.type='bandpass';
    filter.Q.value=2.2;
    filter.frequency.setValueAtTime(from,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.linearRampToValueAtTime(level,t+duration*.45);
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(t,Math.random()*5);
    source.stop(t+duration+.02);
  }
  const choose=list=>list[Math.floor(Math.random()*list.length)];
  // Short phrases on a five-note scale, never the same order twice running.
  const scale=[262,294,330,392,440,523,587,659,784];
  function phrase(count,level,spacing,shape='triangle',octave=1) {
    let degree=2+Math.floor(Math.random()*4);
    for(let i=0;i<count;i++) {
      tone(scale[degree]*octave,scale[degree]*octave*.997,spacing*1.5,level,i*spacing*(i%3===2?1.25:1),shape);
      degree=Math.max(0,Math.min(scale.length-1,degree+choose([-2,-1,1,1,2,3])));
    }
  }
  function crickets() {
    const pitch=3900+Math.random()*900, level=.006+Math.random()*.008;
    const chirps=2+Math.floor(Math.random()*4);
    for(let i=0;i<chirps;i++) for(let n=0;n<3;n++) tone(pitch,pitch*.985,.03,level,i*.31+n*.045,'sine',environment);
  }
  function thunder() {
    const far=Math.random();
    splash(1.8+far,.20-far*.08,190,environment);
    splash(1.1,.10,120,environment,.35+far*.4);
    tone(62,34,1.5,.10-far*.04,.05,'sine',environment);
  }
  let nextNight=3, nextThunder=6;
  let lastWeather=-1;
  function weather({wind,rain,gust=0,darkness=0}) {
    const now=audio.currentTime;
    if(now-lastWeather<.25) return;
    lastWeather=now;
    low.frequency.setTargetAtTime(660+wind*500+rain*430,now,.55);
    surfLevel.gain.setTargetAtTime(.125+wind*.034+rain*.022,now,.55);
    rainLevel.gain.setTargetAtTime(rain*.16,now,.8);
    breezeLevel.gain.setTargetAtTime(gust*.42,now,1.2);
    breezeFilter.frequency.setTargetAtTime(330+gust*260+Math.sin(now*.7)*90,now,.9);
    if(now>nextNight) {
      nextNight=now+1.6+Math.random()*4.5;
      if(darkness>.6 && rain<.1) crickets();
    }
    if(now>nextThunder) {
      nextThunder=now+9+Math.random()*16;
      if(rain>.55) thunder();
    }
  }
  function breaker(wind) {
    if(Math.random()<.21 && wind<.4) return;
    const crest=Math.random();
    splash(.48+wind*.54+crest*.45,.053+wind*.057+crest*.031,550+wind*380+crest*470,environment);
    if(crest>.76) splash(.38,.045,910+wind*240,environment,.32);
  }
  function step(y,rain,left) {
    const wetness=Math.min(1,Math.max(rain*.65,(y-377)/75));
    const pressure=.75+Math.random()*.43;
    splash(.068+wetness*.044,.057*pressure,460+wetness*540+Math.random()*310);
    tone(left?91:79,42,.069,.026*pressure);
    if(wetness>.4) splash(.11,.031*wetness,1720,master,.031);
  }
  function gull(level, mode='call') {
    const patterns=mode==='alarm' ? [[1210,2350,.16],[2060,1270,.13],[1810,1060,.24]] :
      Math.random()<.5 ? [[1190,1850,.19],[1630,1020,.16]] : [[1520,2150,.12],[1920,1560,.12],[1690,990,.24]];
    const register=.9+Math.random()*.22;
    patterns.forEach(([from,to,duration],i)=>tone(register*from,register*to,duration,level/(1+i*.25),i*.18));
  }
  function play(cue) {
    register=.93+Math.random()*.14;
    lifting=true;
    switch(cue) {
      // The castaway
      case 'hey': voice(choose([[[150,235,.20,'e'],[225,150,.28,'i']],[[170,240,.16,'o'],[240,165,.34,'a']],[[140,220,.30,'a']]]),.17); break;
      case 'huh': voice(choose([[[125,205,.28,'u']],[[118,112,.12,'m'],[125,215,.24,'a']],[[160,130,.12,'o'],[130,190,.2,'m']]])); break;
      case 'gasp': breath(600,2100,.24,.19); voice([[210,320,.13,'a']],.10); break;
      case 'ouch': voice(choose([[[290,170,.26,'a'],[165,130,.16,'u']],[[310,210,.13,'a'],[280,190,.13,'a'],[250,140,.22,'a']]]),.17); break;
      case 'laugh': {
        const base=150+Math.random()*40, vowel=choose(['a','e','o']);
        voice(Array.from({length:3+Math.floor(Math.random()*3)},(_,i)=>[base*(1.2-i*.05),base*(.95-i*.05),.11,vowel,.05])); break;
      }
      case 'grumble': voice(Array.from({length:4+Math.floor(Math.random()*3)},()=>[95+Math.random()*35,85+Math.random()*30,.09+Math.random()*.09,choose(['m','u','o']),.02]),.12); break;
      case 'sigh': breath(1200,420,.75,.13); voice([[150,92,.5,'a']],.06); break;
      case 'strain': voice([[130,185,.42,'m'],[180,150,.20,'e']],.14); splash(.2,.02,700); break;
      case 'hum': voice(Array.from({length:4+Math.floor(Math.random()*3)},()=>{const note=choose([131,147,165,196,220]);return [note,note,.19,'m',.04];}),.10); break;
      case 'om': voice([[98,98,1.7,'o',0],[98,93,2.1,'m']],.075); break;
      case 'yawn': voice([[130,225,.45,'a',0],[225,105,.65,'o']],.10); breath(900,400,.6,.06,.7); break;
      case 'snore': breath(260,520,.62,.24); voice([[62,74,.5,'m']],.10); breath(1500,700,.5,.08,.85); break;
      case 'cough': splash(.09,.16,900); splash(.11,.14,760,master,.19); voice([[180,120,.08,'a',.11],[170,105,.10,'a']],.12); break;
      case 'blow': breath(700,1500,.6,.22); break;
      case 'slurp': breath(700,2600,.42,.15); splash(.06,.08,1800,master,.42); break;
      case 'mutter': gull(.028,choose(['call','alarm'])); tone(820,560,.10,.028,.3,'triangle'); tone(760,610,.09,.022,.46,'triangle'); break;
      case 'whistle': tone(1180,1760,.17,.06); tone(1720,1150,.32,.055,.21); break;
      case 'run': for(let i=0;i<5;i++) { splash(.06,.07,560,master,i*.12); tone(88,44,.06,.025,i*.12); } break;
      // Things happening to him
      case 'whoosh': breath(480,1900,.30,.24); break;
      case 'bonk': tone(330,120,.11,.17,0,'triangle'); tone(660,240,.07,.06); splash(.04,.06,900); break;
      case 'bonk-far': tone(290,110,.10,.045,0,'triangle'); splash(.05,.015,700); break;
      case 'splash-big': splash(.75,.26,620); splash(.55,.13,1500,master,.06); splash(.8,.07,900,master,.4); tone(98,44,.3,.10); break;
      case 'drip': tone(720,1380,.05,.045); tone(1380,900,.04,.018,.05); break;
      case 'pour': for(let i=0;i<6;i++) tone(420+i*45+Math.random()*80,620+i*50,.06,.028,i*.07); splash(.5,.05,1400); break;
      case 'fizz': breath(4200,2600,.75,.10); for(let i=0;i<4;i++) splash(.03,.05,3600,master,i*.13); break;
      case 'boom': splash(.5,.24,300); tone(120,38,.42,.20); for(let i=0;i<7;i++) splash(.035,.055,2600+Math.random()*1500,master,.35+Math.random()*.6); break;
      case 'falling': tone(1650,240,1.35,.055); tone(1240,180,1.35,.02,.02,'triangle'); break;
      case 'crash': splash(.6,.22,260); tone(96,34,.5,.18); for(let i=0;i<5;i++) tone(700+i*310,430+i*190,.09,.03,.07+i*.06,'triangle'); break;
      case 'magic': [880,1175,1568,2093,2637].forEach((pitch,i)=>tone(pitch,pitch*1.01,.34,.035,i*.055)); break;
      case 'piano-jangle': [98,139,208,311,466,698].forEach((pitch,i)=>tone(pitch,pitch*.99,1.2-i*.1,.05,i*.012,'triangle')); break;
      case 'piano-key': tone(392,391,.6,.085,0,'triangle'); tone(784,782,.3,.02); break;
      case 'piano-run': [262,330,392,523,440,392,330,392].forEach((pitch,i)=>{tone(pitch,pitch*.998,.34,.06,i*.13,'triangle'); if(i%4===0) tone(pitch/2,pitch/2,.5,.05,i*.13,'triangle');}); break;
      case 'cork-pop': tone(260,900,.045,.13); splash(.04,.06,1800); break;
      case 'rain-patter': for(let i=0;i<11;i++) splash(.035,.035+Math.random()*.03,2100+Math.random()*1700,master,i*.07+Math.random()*.05); break;
      case 'wind-gust': breath(260,900,1.5,.36); breath(900,380,1.1,.16,.7); break;
      case 'ufo-beam': for(let i=0;i<9;i++) tone(440+i%3*110,470+i%3*120,.13,.045,i*.11); tone(155,310,1.1,.05); break;
      case 'ghost': voice([[165,300,.55,'u',0],[300,150,.7,'u']],.12); break;
      case 'bell': [1046,2093,2794].forEach((pitch,i)=>tone(pitch,pitch*.998,.9-i*.2,.05/(i+1))); break;
      case 'applause': for(let i=0;i<14;i++) splash(.035,.05+Math.random()*.03,1300+Math.random()*900,master,i*.085+Math.random()*.06); break;
      case 'page-turn': breath(1800,4200,.17,.13); splash(.05,.04,2600,master,.15); break;
      case 'coin': tone(2350,2330,.16,.045); tone(3140,3110,.22,.032,.06); tone(1210,800,.03,.05); break;
      // The neighbours
      case 'crab-castanet': [0,.09,.18,.36].forEach(delay=>{tone(1280,900,.035,.07,delay,'triangle'); splash(.02,.03,2400,master,delay);}); break;
      case 'shell-whistle': tone(880,1320,.28,.05); breath(1100,1600,.45,.06); tone(1320,990,.4,.045,.28); break;
      case 'shell-honk': tone(174,166,.48,.10,0,'sawtooth'); tone(261,249,.45,.045,.02,'triangle'); break;
      case 'jelly-low': tone(196,294,.40,.08); tone(392,440,.3,.025,.1); break;
      case 'jelly-high': tone(494,740,.36,.06); tone(988,1110,.25,.018,.1); break;
      case 'jelly-chord': [262,392,494,659].forEach((pitch,i)=>tone(pitch,pitch*1.004,1.1,.045,i*.07)); break;
      case 'whale-song': tone(150,260,.9,.09); tone(255,175,1.1,.08,.75); tone(310,470,.6,.02,.5); break;
      case 'whale-low': tone(74,58,1.3,.17); tone(148,114,1.2,.06,.04,'triangle'); break;
      case 'whale-spout': breath(900,2700,.85,.30); splash(.6,.08,1900,master,.55); break;
      case 'fish': splash(.30,.19,1900); splash(.22,.06,1500,master,.16); break;
      case 'fin': splash(.68,.13,730); break;
      case 'bottle': splash(.22,.09,1100); tone(560,395,.17,.055,.045); break;
      case 'whale': splash(1.1,.22,690); tone(88,52,.9,.055,.1); break;
      case 'hammer': tone(510,225,.084,.13,0,'triangle'); splash(.055,.11,2200); break;
      case 'coconut': tone(185,72,.17,.16,0,'triangle'); splash(.085,.055,580); break;
      case 'boot': tone(108,49,.14,.13); splash(.12,.10,480); break;
      case 'shell': tone(1650,940,.09,.055); break;
      case 'chess-wood': tone(430,215,.072,.085,0,'triangle'); splash(.055,.035,970); break;
      case 'chess-shell': tone(940,660,.07,.055); tone(1240,875,.06,.034,.06); break;
      case 'bucket': tone(910,640,.22,.06,0,'triangle'); tone(1450,870,.13,.025); break;
      case 'radio-static': splash(.36,.095,3200); splash(.18,.07,2450,master,.44); break;
      case 'skip': splash(.065,.10,1900); tone(980,520,.075,.026); break;
      case 'cast-line': splash(.13,.055,3300); tone(1150,1510,.12,.025); break;
      case 'bobber': splash(.095,.055,1990); tone(740,450,.08,.03); break;
      case 'reel-line':
        for(let i=0;i<5;i++) tone(700+i*38,340,.04,.035,i*.045,'triangle');
        break;
      case 'boot-water': splash(.30,.11,720); tone(170,85,.15,.05); break;
      case 'boot-drip': [0,.16,.43].forEach((delay,i)=>tone(1030-i*69,485,.055,.033,delay)); break;
      case 'rod-sand': splash(.15,.053,830); tone(220,103,.11,.029,0,'triangle'); break;
      case 'fish-wriggle': splash(.101,.078,1490); splash(.09,.061,2010,master,.14); break;
      case 'hat-flutter': splash(.16,.065,1250); splash(.18,.045,1980,master,.115); break;
      case 'hat-sand': splash(.12,.07,540); tone(220,121,.08,.032); break;
      case 'palm-rustle': splash(.16,.05,3600); splash(.24,.045,2400,master,.12); break;
      case 'coconut-roll': splash(.22,.07,680); tone(122,66,.15,.032); break;
      case 'coconut-lift': splash(.08,.043,910); break;
      case 'cloth-snap': splash(.062,.096,1790); splash(.19,.046,1100,master,.045); break;
      case 'pin-click': tone(1380,640,.045,.07,0,'triangle'); break;
      case 'cloth-catch': splash(.21,.043,1280); break;
      case 'bucket-sand': tone(116,53,.12,.11,0,'triangle'); splash(.14,.055,540); break;
      case 'bucket-tip': tone(235,118,.13,.105,0,'triangle'); splash(.17,.063,880); break;
      case 'shell-rattle': tone(2010,1260,.069,.059); tone(1460,710,.05,.047,.084); break;
      case 'book-open': splash(.16,.046,2800); tone(207,118,.07,.025); break;
      case 'book-close': splash(.052,.067,1400); tone(295,120,.084,.079,0,'triangle'); break;
      case 'gull-land': splash(.08,.054,1100); splash(.14,.035,1600,master,.062); break;
      case 'gull-alarm': gull(.093,'alarm'); break;
      case 'bottle-cap': tone(470,256,.095,.056,0,'triangle'); splash(.068,.03,1300); break;
      case 'pan-sizzle': splash(.42,.059,3100); splash(.30,.035,2100,master,.29); break;
      case 'pan-flip': tone(580,170,.14,.061,0,'triangle'); splash(.15,.052,2270,master,.045); break;
      case 'cake-sand': tone(105,52,.08,.06); splash(.15,.055,670); break;
      case 'crab-walk':
        for(let i=0;i<3;i++) tone(760+i*70,480,.039,.038,i*.074,'triangle');
        break;
      case 'crab-pinch': tone(1630,780,.055,.077,0,'triangle'); break;
      case 'radio-tune': splash(.12,.065,3680); tone(695,882,.2,.041,.08); break;
      case 'antenna-click': tone(1160,485,.074,.057,0,'triangle'); break;
      case 'radio-melody': phrase(5+Math.floor(Math.random()*3),.052,.15); break;
      case 'radio-chirp': tone(702,890,.16,.044,0,'triangle'); break;
      case 'pole-plant': tone(197,86,.14,.07,0,'triangle'); splash(.10,.043,710); break;
      case 'wood-water': splash(.21,.074,920); tone(218,131,.16,.025,0,'triangle'); break;
      case 'wood-drag': splash(.27,.052,740); splash(.16,.033,1140,master,.14); break;
      case 'wood-thump': tone(206,86,.12,.064,0,'triangle'); splash(.058,.038,620); break;
      case 'sand-scratch': splash(.24,.05,1020+Math.random()*390); break;
      case 'line-twang': tone(990,360,.095,.058,0,'triangle'); tone(470,224,.16,.04,.032); break;
      case 'rope-creak': tone(142,215,.23,.054,0,'triangle'); splash(.20,.03,760); break;
      case 'sand-crumble': splash(.16,.068,810); splash(.12,.04,650,master,.13); break;
      case 'radio-announce':
        [240,190,270,166].forEach((pitch,i)=>tone(pitch,pitch*.78,.11,.043,i*.125,'triangle'));
        splash(.10,.036,2710); break;
      case 'baton-tap': tone(591,280,.053,.064,0,'triangle'); break;
      case 'turtle': splash(.26,.085,780); break;
      case 'crab':
        for(let i=0,at=0;i<3+Math.floor(Math.random()*4);i++,at+=.08+Math.random()*.08) tone(280+Math.random()*150,165,.07,.09,at,'triangle');
        break;
      case 'ufo': tone(570,300,.9,.13); tone(282,465,1.1,.08,.15); break;
      case 'ship': tone(128,117,1.15,.16,0,'triangle'); tone(169,162,1,.06); break;
      case 'fire':
        for(let i=0;i<3;i++) splash(.055,.065,1900+450*i,master,[0,.09,.27][i]);
        break;
      case 'paper': splash(.15,.085,2500); splash(.105,.055,3150,master,.13); break;
      case 'cloth': splash(.34,.075,850); break;
      case 'jelly': tone(310,570,.55,.075); tone(570,460,.43,.045,.14); break;
      case 'notes': phrase(3+Math.floor(Math.random()*3),.065,.14,choose(['sine','triangle']),choose([1,2])); break;
      case 'tablet-tap': tone(1500,980,.03,.045,0,'triangle'); break;
      case 'tablet-on': [523,784,1047].forEach((pitch,i)=>tone(pitch,pitch,.5,.05,i*.13)); break;
      case 'tablet-error': tone(330,322,.16,.055,0,'triangle'); tone(247,240,.24,.055,.19,'triangle'); break;
      case 'plane': tone(84,112,4.2,.12,0,'sawtooth'); tone(126,96,4.2,.05,.1,'triangle'); splash(4,.07,420); break;
      case 'star': tone(1580,1040,.48,.068); tone(2340,1590,.23,.03,.07); break;
      case 'bird': gull(.082); break;
      case 'kite': splash(.55,.19,1800); break;
      default: break;
    }
    lifting=false;
  }
  if(audio.state!=='running') await audio.resume();
  return { audio, stream: recorder.stream, meter, play, weather, breaker, step, distantGull:()=>gull(.041) };
}
