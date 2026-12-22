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
  // A separate, unfiltered source supplies the fine grain of a contact. The softer
  // loop above remains the bed of the sea, rain and wind.
  const contactNoise=audio.createBuffer(1,Math.ceil(audio.sampleRate*2),audio.sampleRate);
  const contactSamples=contactNoise.getChannelData(0);
  for(let i=0;i<contactSamples.length;i++) contactSamples[i]=Math.random()*2-1;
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

  // A small bed of crackle follows an actual lit campfire, and is governed by
  // the same ambience control as the weather and sea.
  const fireLoop=audio.createBufferSource(), fireFilter=audio.createBiquadFilter(), fireLevel=audio.createGain();
  fireLoop.buffer=noise;fireLoop.loop=true;fireLoop.playbackRate.value=1.21;
  fireFilter.type='bandpass';fireFilter.frequency.value=1550;fireFilter.Q.value=.7;
  fireLevel.gain.value=0;
  fireLoop.connect(fireFilter).connect(fireLevel).connect(environment);fireLoop.start(0,2.1);

  // How loud each cue plays next to what its layers add up to. Set by measuring each cue,
  // so that a small dry click is still heard over the surf and nothing jumps out of it.
  const cueLoudness={crab:3.5, hum:.65, mutter:.74, bonk:1.70, 'bonk-far':1.67, 'splash-big':1.67, 'piano-jangle':1.33, coin:1.36,
    'crab-castanet':2.58, 'page-turn':.66, bottle:1.74, coconut:1.78, boot:1.95, 'chess-shell':1.27,
    'cast-line':1.82, 'boot-water':1.29, 'rod-sand':1.25, 'coconut-lift':1.60, 'bucket-sand':1.82, 'bucket-tip':1.51,
    'reel-line':2.29, 'pin-click':2.96, 'cake-sand':1.29, 'crab-walk':2.86, 'crab-pinch':3.81, 'antenna-click':4.00,
    'pole-plant':1.48, 'line-twang':2.00, 'tablet-tap':2.22, 'wood-drag':1.48, 'sand-crumble':1.74, cloth:1.29};
  let loudness=1;
  // Each cue is transposed a little as a whole, so a repeat is never identical.
  let register=1;
  function tone(from,to,duration,level,delay=0,shape='sine',destination=master) {
    level*=loudness;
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
    level*=loudness;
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
  // Small contacts have a short noisy attack and several independently decaying
  // resonances. Inharmonic modes give metal and glass their own character while
  // the shorter, lower modes keep wood and hollow shells from sounding like bells.
  const contactModes={
    wood:[[210,.11,1],[510,.075,.45],[940,.035,.18]],
    shell:[[310,.12,1],[720,.07,.42],[1280,.04,.18]],
    metal:[[720,.32,.65],[1330,.23,.4],[2310,.13,.22],[3260,.08,.1]],
    glass:[[870,.30,.55],[1460,.22,.31],[2440,.13,.16]],
    soft:[[105,.10,1],[260,.055,.25]],
  };
  // The gain starts low as well: a source can sound one sample before the first automation point, as a click.
  function grain(duration,level,frequency=1800,delay=0,q=.8,destination=master) {
    level*=loudness;
    const t=audio.currentTime+delay, source=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain();
    source.buffer=contactNoise;
    filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q;
    gain.gain.value=.0001;gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime(level,t+Math.min(.008,duration*.22));
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    source.connect(filter).connect(gain).connect(destination);
    source.start(t,Math.random()*Math.max(.01,contactNoise.duration-duration-.02));
    source.stop(t+duration+.01);
  }
  function contact(material,level,delay=0) {
    level*=1.55;
    const t=audio.currentTime+delay, variation=.96+Math.random()*.08;
    grain(.034,level*.46,material==='metal' ? 3100 : material==='glass' ? 2600 : 1100,delay);
    for(const [frequency,decay,weight] of contactModes[material]) {
      const oscillator=audio.createOscillator(), gain=audio.createGain();
      oscillator.type='sine';oscillator.frequency.value=frequency*variation;
      gain.gain.value=.0001;gain.gain.setValueAtTime(.0001,t);
      gain.gain.linearRampToValueAtTime(level*weight*loudness,t+.004);
      gain.gain.exponentialRampToValueAtTime(.0001,t+decay);
      oscillator.connect(gain).connect(master);oscillator.start(t);oscillator.stop(t+decay+.01);
    }
  }
  function texture(duration,level,frequency,delay=0) {
    grain(duration,level,frequency,delay,.65);
    grain(duration*.55,level*.32,frequency*1.7,delay+duration*.13,1.1);
  }
  function droplet(delay=0,level=.035,pitch=720) {
    const start=pitch*(.9+Math.random()*.2);
    tone(start,start*.63,.075,level,delay,'sine');
    grain(.025,level*.3,2600,delay,.8);
  }
  function pianoNote(frequency,level,delay=0,duration=.7) {
    const t=audio.currentTime+delay, detune=.998+Math.random()*.004;
    grain(.018,level*.22,2600,delay,1.4);
    for(const [partial,weight,decay] of [[1,.7,1],[2,.24,.55],[3,.11,.3],[4,.06,.2]]) {
      const oscillator=audio.createOscillator(), gain=audio.createGain(), length=Math.max(.04,duration*decay);
      oscillator.type='sine';oscillator.frequency.value=frequency*partial*detune;
      gain.gain.value=.0001;gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(level*weight*loudness,t+.004);
      gain.gain.exponentialRampToValueAtTime(.0001,t+length);
      oscillator.connect(gain).connect(master);oscillator.start(t);oscillator.stop(t+length+.01);
    }
  }
  function smallClick(level,delay=0) {
    grain(.022,level,2800,delay,1.4);
    tone(900,760,.035,level*.25,delay,'sine');
  }
  // The castaway never says a word, but he mutters. Two formants over a buzzy pitch.
  const vowels={a:[730,1100],o:[460,820],u:[320,760],e:[520,1750],i:[310,2150],m:[240,950]};
  // A rounded glottal source retains vocal harmonics without the hard edge of a sawtooth.
  const voiceHarmonics=new Float32Array([0,1,.46,.24,.14,.085,.05,.03,.018]);
  const voiceWave=audio.createPeriodicWave(new Float32Array(voiceHarmonics.length),voiceHarmonics);
  function voice(syllables,level=.13) {
    level*=loudness;
    const speaker=.95+Math.random()*.12;
    let t=audio.currentTime+.01;
    for(const [from,to,duration,vowel,gap=.03] of syllables) {
      const buzz=audio.createOscillator(), wobble=audio.createOscillator(), depth=audio.createGain(), gain=audio.createGain();
      buzz.setPeriodicWave(voiceWave);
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
    level*=loudness;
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
  let nextFireCrackle=0,lastFireUpdate=-1;
  function fire(active) {
    const now=audio.currentTime;
    if(now-lastFireUpdate<.25) return;
    lastFireUpdate=now;
    fireLevel.gain.setTargetAtTime(active ? .035 : 0,now,.65);
    if(active && now>=nextFireCrackle) {
      nextFireCrackle=now+1.2+Math.random()*3.2;
      const count=1+Math.floor(Math.random()*3);
      for(let i=0;i<count;i++) grain(.025,.025,2300+Math.random()*1400,i*.075,.8,environment);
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
    contact('soft',.022*pressure*(left?1:.94));
    texture(.095+wetness*.04,.028*pressure,950+wetness*500+Math.random()*220,.018);
    if(wetness>.4) grain(.085,.018*wetness,1900,.04);
  }
  function gull(level, mode='call', destination=master) {
    const patterns=mode==='alarm' ? [[1210,2350,.16],[2060,1270,.13],[1810,1060,.24]] :
      Math.random()<.5 ? [[1190,1850,.19],[1630,1020,.16]] : [[1520,2150,.12],[1920,1560,.12],[1690,990,.24]];
    const register=.9+Math.random()*.22;
    patterns.forEach(([from,to,duration],i)=>{
      const delay=i*.18, strength=level/(1+i*.25);
      tone(register*from,register*to,duration,strength,delay,'sine',destination);
      tone(register*from*2,register*to*2,duration*.8,strength*.16,delay+.012,'sine',destination);
      grain(duration*.75,strength*.11,2500,delay+.008,1.2,destination);
    });
  }
  function play(cue) {
    register=.93+Math.random()*.14;
    lifting=true;const extra=typeof added==='undefined' ? undefined : added.sounds.get(cue);
    loudness=cueLoudness[cue] ?? 1;
    let builtIn=true;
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
      case 'mutter': voice(Array.from({length:3+Math.floor(Math.random()*3)},()=>[110+Math.random()*35,95+Math.random()*35,.09+Math.random()*.08,choose(['m','u','o']),.025]),.075); break;
      case 'whistle': tone(1180,1760,.17,.06); tone(1720,1150,.32,.055,.21); break;
      case 'run': for(let i=0;i<5;i++) {contact('soft',.018,i*.12);texture(.075,.022,1200,i*.12+.01);} break;
      // Things happening to him
      case 'whoosh': breath(480,1900,.30,.24); break;
      case 'bonk': contact('soft',.083); contact('wood',.025,.006); break;
      case 'bonk-far': contact('soft',.022); grain(.035,.009,900); break;
      case 'splash-big': texture(.65,.11,850); texture(.42,.055,2200,.08); [0,.13,.28,.47].forEach((d,i)=>droplet(d,.022,560+i*110)); break;
      case 'drip': droplet(0,.035,850); break;
      case 'pour': texture(.55,.064,1500); for(let i=0;i<7;i++) droplet(i*.078,.012,620+i*70); break;
      case 'fizz': breath(4200,2600,.75,.10); for(let i=0;i<4;i++) splash(.03,.05,3600,master,i*.13); break;
      case 'boom': splash(.5,.24,300); tone(120,38,.42,.20); for(let i=0;i<7;i++) splash(.035,.055,2600+Math.random()*1500,master,.35+Math.random()*.6); break;
      case 'falling': breath(650,1700,1.1,.48); breath(1700,950,.55,.2,.65); break;
      case 'crash': splash(.6,.22,260); tone(96,34,.5,.18); for(let i=0;i<5;i++) tone(700+i*310,430+i*190,.09,.03,.07+i*.06,'triangle'); break;
      case 'magic': [880,1175,1568,2093,2637].forEach((pitch,i)=>tone(pitch,pitch*1.01,.34,.035,i*.055)); break;
      case 'piano-jangle': [98,139,208,311,466,698].forEach((pitch,i)=>pianoNote(pitch,.045,i*.012,1.2-i*.1)); break;
      case 'piano-key': pianoNote(392,.085,0,.7); break;
      case 'piano-run': [262,330,392,523,440,392,330,392].forEach((pitch,i)=>{pianoNote(pitch,.06,i*.13,.45);if(i%4===0)pianoNote(pitch/2,.045,i*.13,.55);}); break;
      case 'cork-pop': contact('soft',.055); grain(.04,.035,1900); break;
      case 'rain-patter': for(let i=0;i<11;i++) splash(.035,.035+Math.random()*.03,2100+Math.random()*1700,master,i*.07+Math.random()*.05); break;
      case 'wind-gust': breath(260,900,1.5,.36); breath(900,380,1.1,.16,.7); break;
      case 'ufo-beam': for(let i=0;i<9;i++) tone(440+i%3*110,470+i%3*120,.13,.045,i*.11); tone(155,310,1.1,.05); break;
      case 'ghost': voice([[165,300,.55,'u',0],[300,150,.7,'u']],.12); break;
      case 'bell': [1046,2093,2794].forEach((pitch,i)=>tone(pitch,pitch*.998,.9-i*.2,.05/(i+1))); break;
      case 'applause': for(let i=0;i<14;i++) splash(.035,.05+Math.random()*.03,1300+Math.random()*900,master,i*.085+Math.random()*.06); break;
      case 'page-turn': texture(.19,.065,2700); grain(.045,.025,4300,.13); break;
      case 'coin': contact('metal',.035); contact('glass',.014,.06); break;
      // The neighbours
      case 'crab-castanet': [0,.09,.18,.36].forEach(delay=>smallClick(.045,delay)); break;
      case 'shell-whistle': tone(880,1320,.28,.05); breath(1100,1600,.45,.06); tone(1320,990,.4,.045,.28); break;
      case 'shell-honk': tone(174,166,.48,.10,0,'sawtooth'); tone(261,249,.45,.045,.02,'triangle'); break;
      case 'jelly-low': tone(196,294,.40,.08); tone(392,440,.3,.025,.1); break;
      case 'jelly-high': tone(494,740,.36,.06); tone(988,1110,.25,.018,.1); break;
      case 'jelly-chord': [262,392,494,659].forEach((pitch,i)=>tone(pitch,pitch*1.004,1.1,.045,i*.07)); break;
      case 'whale-song': tone(150,260,.9,.09); tone(255,175,1.1,.08,.75); tone(310,470,.6,.02,.5); break;
      case 'whale-low': tone(74,58,1.3,.17); tone(148,114,1.2,.06,.04,'triangle'); break;
      case 'whale-spout': breath(900,2700,.85,.30); splash(.6,.08,1900,master,.55); break;
      case 'fish': texture(.22,.09,1800); grain(.09,.045,2700,.13); droplet(.17,.018,900); break;
      case 'fin': texture(.52,.075,1100); droplet(.21,.018,700); break;
      case 'bottle': texture(.16,.052,1450); contact('glass',.025,.045); break;
      case 'whale': splash(1.1,.22,690); tone(88,52,.9,.055,.1); break;
      case 'hammer': contact('wood',.083); contact('metal',.022,.004); break;
      case 'coconut': contact('shell',.086); texture(.07,.025,900,.015); break;
      case 'boot': contact('soft',.085); texture(.12,.038,700,.015); break;
      case 'shell': contact('shell',.032); contact('glass',.012,.012); break;
      case 'chess-wood': contact('wood',.053); break;
      case 'chess-shell': contact('shell',.032); contact('glass',.012,.025); break;
      case 'bucket': contact('metal',.045); break;
      case 'radio-static': splash(.36,.095,3200); splash(.18,.07,2450,master,.44); break;
      case 'skip': grain(.075,.06,2300); droplet(.015,.022,900); break;
      case 'cast-line': texture(.13,.032,3300); grain(.055,.018,4200,.06); break;
      case 'bobber': grain(.08,.034,2100); droplet(.015,.022,760); break;
      case 'reel-line':
        for(let i=0;i<5;i++) smallClick(.027,i*.045);
        break;
      case 'boot-water': texture(.25,.068,950); contact('soft',.028); droplet(.13,.018,650); break;
      case 'boot-drip': [0,.16,.43].forEach((delay,i)=>droplet(delay,.025,920-i*85)); break;
      case 'rod-sand': texture(.15,.035,950); contact('wood',.018); break;
      case 'fish-wriggle': texture(.09,.05,1800); grain(.08,.035,2400,.14); break;
      case 'hat-flutter': texture(.16,.038,1500); texture(.13,.026,2100,.12); break;
      case 'hat-sand': contact('soft',.025); texture(.12,.042,800); break;
      case 'palm-rustle': texture(.18,.036,2500); texture(.22,.027,3400,.12); break;
      case 'coconut-roll': texture(.20,.044,950); contact('shell',.025,.03); break;
      case 'coconut-lift': texture(.09,.025,1200); break;
      case 'cloth-snap': grain(.055,.061,2100); texture(.16,.033,1250,.035); break;
      case 'pin-click': smallClick(.045); break;
      case 'cloth-catch': texture(.19,.033,1500); break;
      case 'bucket-sand': contact('metal',.024); texture(.16,.037,850,.018); break;
      case 'bucket-tip': contact('metal',.031); texture(.16,.034,1150,.025); break;
      case 'shell-rattle': contact('shell',.035); contact('shell',.024,.085); break;
      case 'book-open': texture(.16,.04,2400); contact('soft',.014,.04); break;
      case 'book-close': contact('soft',.05); texture(.09,.033,1800,.015); break;
      case 'gull-land': texture(.09,.035,1300); texture(.13,.023,2100,.07); break;
      case 'gull-alarm': gull(.093,'alarm'); break;
      case 'bottle-cap': contact('metal',.027); grain(.06,.018,1700,.04); break;
      case 'pan-sizzle': texture(.42,.045,3400); grain(.045,.027,4800,.16); grain(.035,.022,4000,.31); break;
      case 'pan-flip': contact('metal',.028); texture(.12,.032,2200,.04); break;
      case 'cake-sand': contact('soft',.038); texture(.13,.034,850,.015); break;
      case 'crab-walk':
        for(let i=0;i<3;i++) smallClick(.022,i*.074);
        break;
      case 'crab-pinch': smallClick(.05); break;
      case 'radio-tune': splash(.12,.065,3680); tone(695,882,.2,.041,.08); break;
      case 'antenna-click': smallClick(.038); break;
      case 'radio-melody': phrase(5+Math.floor(Math.random()*3),.052,.15); break;
      case 'radio-chirp': tone(702,890,.16,.044,0,'triangle'); break;
      case 'pole-plant': contact('wood',.042); texture(.10,.026,900,.015); break;
      case 'wood-water': texture(.18,.05,1450); contact('wood',.018); droplet(.1,.012,650); break;
      case 'wood-drag': texture(.27,.037,900); grain(.12,.02,1450,.12); break;
      case 'wood-thump': contact('wood',.048); break;
      case 'sand-scratch': texture(.24,.037,1300+Math.random()*300); break;
      case 'line-twang': pianoNote(470,.045,0,.25); break;
      case 'rope-creak': texture(.23,.03,850); tone(142,185,.20,.025,.02,'sine'); break;
      case 'sand-crumble': texture(.16,.045,1200); grain(.10,.022,850,.13); break;
      case 'radio-announce':
        [240,190,270,166].forEach((pitch,i)=>tone(pitch,pitch*.78,.11,.043,i*.125,'triangle'));
        splash(.10,.036,2710); break;
      case 'baton-tap': contact('wood',.035); break;
      case 'turtle': splash(.26,.085,780); break;
      case 'crab':
        for(let i=0,at=0;i<3+Math.floor(Math.random()*4);i++,at+=.08+Math.random()*.08) smallClick(.034,at);
        break;
      case 'ufo': tone(570,300,.9,.13); tone(282,465,1.1,.08,.15); break;
      case 'ship': tone(128,117,1.15,.16,0,'triangle'); tone(169,162,1,.06); break;
      case 'fire':
        texture(.34,.025,2400);
        for(let i=0;i<4;i++) grain(.025,.03-i*.004,2600+450*i,[0,.09,.20,.31][i]);
        break;
      case 'paper': texture(.15,.053,2600); grain(.08,.022,3800,.12); break;
      case 'cloth': texture(.28,.043,1250); break;
      case 'jelly': tone(310,570,.55,.075); tone(570,460,.43,.045,.14); break;
      case 'notes': phrase(3+Math.floor(Math.random()*3),.065,.14,choose(['sine','triangle']),choose([1,2])); break;
      case 'tablet-tap': smallClick(.027); break;
      case 'tablet-on': [523,784,1047].forEach((pitch,i)=>tone(pitch,pitch,.5,.05,i*.13)); break;
      case 'tablet-error': tone(330,322,.16,.055,0,'triangle'); tone(247,240,.24,.055,.19,'triangle'); break;
      case 'plane': tone(84,112,4.2,.12,0,'sawtooth'); tone(126,96,4.2,.05,.1,'triangle'); splash(4,.07,420); break;
      case 'star': tone(1580,1040,.48,.068); tone(2340,1590,.23,.03,.07); break;
      case 'bird': gull(.082); break;
      case 'kite': splash(.55,.19,1800); break;
      default:
        builtIn=false;
        loudness=extra?.loudness ?? 1;
        if(extra && !extra.failed && loudness!==0) try {
          extra.make({audio,master,tone,splash,grain,contact,texture,droplet,smallClick,pianoNote,voice,breath,gull,phrase,choose});
        } catch(error) {
          extra.failed=true;
          if(typeof additionProblems!=='undefined') additionProblems.push(`sound "${cue}": ${error.message}`);
        }
        break;
    }
    if(builtIn && extra && !extra.failed) {
      extra.failed=true;
      if(typeof additionProblems!=='undefined') additionProblems.push(`sound "${cue}": that name is already in use`);
    }
    lifting=false;loudness=1;
  }
  if(audio.state!=='running') await audio.resume();
  return { audio, stream: recorder.stream, meter, play, weather, fire, breaker, step, distantGull:()=>gull(.041,'call',environment) };
}
