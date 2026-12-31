'use strict';

// Everything he hears is made here, out of the way real things sound: a struck body rings in modes that die sooner
// the higher they are, sand and paper are thousands of tiny ticks, water sings with bubbles, a rope sticks and slips.
//
// A sound is written once into a buffer, a "take", and then only played. Each cue has a few takes, no two alike, and
// one is chosen at random and played at a slightly different speed. So a cue costs one small copy however rich it is.

// The bench on which takes are made. All times and lengths are in seconds, "t" is where in the take a piece begins.
function soundWorkshop(rate) {
  let data=new Float32Array(rate), end=0, seed=1;
  const top=rate*.45;
  // Quick dice of its own: a take needs tens of thousands of throws.
  const white=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed*4.656612873e-10;};
  const rnd=(from=0,to=1)=>from+(to-from)*(white()*.5+.5);
  const pitch=(from,to)=>from*(to/from)**rnd();
  function open() {
    data.fill(0,0,end);end=0;
    seed=Math.floor(Math.random()*4294967295)|0 || 1;
  }
  function room(t,seconds) {
    const from=Math.max(0,Math.round(t*rate)), to=from+Math.max(1,Math.ceil(seconds*rate));
    if(to>data.length) {const more=new Float32Array(Math.ceil(to*1.5));more.set(data);data=more;}
    end=Math.max(end,to);
    return [from,to];
  }

  // Noise through a band that may move. "level" is about its loudness, whatever the band. It swells for "attack" and
  // then dies away; "flutter" makes it uneven, the way cloth, fire and foam are.
  function noise(t,seconds,level,from,to=from,q=.8,{attack=.012,curve=4,flutter=0,pace=28,deep=false}={}) {
    const [a,b]=room(t,seconds), n=b-a, rise=Math.max(8,Math.min(n*.6,attack*rate)), k=1/q, step=32;
    let one=0, two=0, a1=0, a2=0, a3=0, gain=0, wave=1, aim=1, next=0;
    for(let i=0;i<n;i++) {
      if(i%step===0) {
        const f=Math.min(top,from*(to/from)**(i/n)), g=Math.tan(Math.PI*f/rate);
        a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2;
        gain=level*.35*k/Math.sqrt(Math.PI*f*k/(3*rate));
        if(flutter) {
          if(i>=next) {aim=1-flutter*rnd();next=i+rate/pace*rnd(.4,1.6);}
          wave+=(aim-wave)*Math.min(1,step*pace*2.4/rate);
        }
      }
      const v=white()-two, band=a1*one+a2*v, low=two+a2*one+a3*v;
      one=2*band-one;two=2*low-two;
      const x=(i-rise)/(n-rise), shape=x<0 ? .5-.5*Math.cos(Math.PI*i/rise) : Math.exp(-curve*x)*(1-x);
      data[a+i]+=(deep ? low : band)*gain*wave*shape;
    }
  }

  // One way in which a body rings: [pitch, how long it takes to fade to a third, strength].
  function ring(t,f,fade,level) {
    if(f>top) return;
    const [a,b]=room(t,fade*6.5), w=2*Math.PI*f/rate, r=Math.exp(-1/(fade*rate)), turn=2*r*Math.cos(w), lose=r*r;
    let before=0, now=Math.sin(w)*level;
    for(let i=a+1;i<b;i++) {data[i]+=now;const next=turn*now-lose*before;before=now;now=next;}
  }

  // "ratios" are how the higher ways of ringing lie above the lowest one, "damp" the pitch from which they die sooner,
  // "hard" how much of the high ones a blow brings out, "tick" the pitch of the touch itself.
  const bodies={
    wood:{base:235,ratios:[1,1.62,2.57,3.74,5.35,7.1,9.4],fade:.052,damp:800,hard:1500,tick:1500,touch:.5},
    shell:{base:345,ratios:[1,1.47,2.09,2.93,4.12,5.6,7.7],fade:.045,damp:1300,hard:1900,tick:2100,touch:.4},
    metal:{base:395,ratios:[1,1.51,2.23,2.87,3.72,4.61,5.93,7.35,9.1],fade:.30,damp:1500,hard:2600,tick:3200,touch:.22,beats:true},
    glass:{base:1240,ratios:[1,1.94,2.71,3.86,5.2],fade:.15,damp:3400,hard:4200,tick:4200,touch:.24,beats:true},
    claw:{base:1350,ratios:[1,1.71,2.66,3.9],fade:.009,damp:5200,hard:4600,tick:3600,touch:.45},
  };
  // "size" above 1 is a larger thing, so a lower one. "damped" is a hand or sand on it.
  function strike(material,level,t=0,{size=1,damped=1,soft=1}={}) {
    if(material==='soft') {thud(t,level,110/size);return;}
    const {base,ratios,fade,damp,hard,tick,touch,beats}=bodies[material];
    // It is never hit twice on the same spot, so each time other parts of it answer.
    const spot=rnd(.17,.45), whole=base/size*rnd(.965,1.035);
    noise(t,.007,level*touch,tick*rnd(.85,1.2),tick*.7,.7,{attack:.0008,curve:3});
    ratios.forEach((ratio,i)=>{
      const f=whole*ratio*rnd(.988,1.012), answers=.25+.75*Math.abs(Math.sin(Math.PI*(i+1)*spot));
      const strength=level*answers/(1+(f/(hard*soft))**2)*.8, lasts=fade*damped*size**.5/(1+f/damp);
      ring(t,f,lasts,strength);
      if(beats) ring(t,f*rnd(1.002,1.006),lasts*.8,strength*.55);
    });
  }
  // A dull weight on sand or cloth: a push of air that falls in pitch, and no ring at all.
  function thud(t,level,f=110) {
    sweep(t,.13,level*.9,f*1.5*rnd(.93,1.07),f*.62,{attack:.004,curve:4.5});
    noise(t,.05,level*.5,f*3.2,f*2,.7,{attack:.002});
  }

  // Many tiny ticks: the grains of sand, the fibers of paper, dry leaves. Most are faint and a few are not.
  function grains(t,seconds,perSecond,level,low,high,{fade=.0008,heavy=3,shape=x=>(1-x)*Math.min(1,x*9)}={}) {
    const [a]=room(t,seconds+fade*6), count=Math.round(perSecond*seconds), most=Math.ceil(fade*5*rate);
    for(let n=0;n<count;n++) {
      const x=rnd(), power=level*shape(x)*rnd()**heavy;
      if(Math.abs(power)<level*.004) continue;
      const w=2*Math.PI*Math.min(top,pitch(low,high))/rate, own=fade*rnd(.5,1.4), r=Math.exp(-1/(own*rate)), turn=2*r*Math.cos(w), lose=r*r;
      let before=0, now=Math.sin(w)*power*(white()<0 ? -1 : 1), at=a+Math.floor(x*seconds*rate);
      for(let i=0;i<most;i++) {data[at+i]+=now;const next=turn*now-lose*before;before=now;now=next;}
    }
  }

  // What is heard of a drop is the bubble it leaves, which rings and rises as it closes.
  function bubble(t,f,level,fade=15/f,rise=.16) {
    const [a,b]=room(t,fade*6);
    let turn=0;
    for(let i=0;i<b-a;i++) {
      const x=i/(fade*rate);
      turn+=2*Math.PI*f*(1+rise*x*.5)/rate;
      data[a+i]+=Math.sin(turn)*level*Math.exp(-x)*Math.min(1,x*9);
    }
  }
  function drop(t,level,f=800) {
    noise(t,.012,level*.32,3400,2300,.8,{attack:.001});
    bubble(t+rnd(.006,.014),f*rnd(.93,1.08),level);
    if(rnd()<.45) bubble(t+rnd(.03,.05),f*rnd(1.3,1.8),level*.3);
  }
  function bubbles(t,seconds,count,level,low,high,shape=x=>1-x) {
    for(let i=0;i<count;i++) {
      const x=rnd(), f=pitch(low,high);
      bubble(t+x*seconds,f,level*shape(x)*rnd(.15,1)*Math.min(1.3,(900/f)**.35));
    }
  }
  // Something of a certain size going into the sea: the slap, the hole it makes, and what falls back.
  function plunge(t,level,size=1) {
    noise(t,.10*size,level*.8,1500,600,.6,{attack:.003,curve:3.5});
    sweep(t+.03,.16*size,level*.55,150/size,240/size,{attack:.02,curve:4});
    noise(t+.03,.55*size,level*.42,2600,1300,.5,{attack:.05,curve:4,flutter:.6});
    bubbles(t+.05,.5*size,Math.round(16*size),level*.32,300/size,1500);
    bubbles(t+.2,.75*size,Math.round(9*size),level*.16,800,2300);
  }

  // Sand under something. The coarse part is felt more than heard, the ticks are what makes it sand.
  function sand(t,seconds,level,wet=0) {
    noise(t,seconds,level*.42,900-300*wet,560,.6,{attack:seconds*.16,curve:3.4,flutter:.5,pace:55});
    grains(t,seconds,2600,level*(1.2-.6*wet),1500,6800,{heavy:3.4});
    grains(t,seconds,420,level*.9,650,1700,{fade:.0018,heavy:3});
    if(wet>.1) bubbles(t+seconds*.3,seconds,Math.round(7*wet),level*.28*wet,420,1300);
  }
  // Cloth is soft air pushed about in folds. "snap" is the edge cracking.
  function cloth(t,seconds,level,f=900,snap=0) {
    noise(t,seconds,level*.8,f*1.15,f*.7,.6,{attack:seconds*.28,curve:2.2,flutter:.85,pace:26});
    noise(t,seconds,level*.3,f*3.2,f*2.6,.7,{attack:seconds*.3,curve:2.4,flutter:.95,pace:40});
    if(snap) {noise(t,.028,level*snap*1.6,1500,700,.7,{attack:.0015});grains(t,.03,2400,level*snap,1600,5000);}
  }
  // Paper crackles as it bends: sharp ticks in little crowds over a thin rustle.
  function paper(t,seconds,level) {
    noise(t,seconds,level*.34,3000,2300,.7,{attack:seconds*.3,curve:2,flutter:.9,pace:34});
    noise(t,seconds,level*.2,720,520,1.2,{attack:seconds*.3,curve:2,flutter:.9,pace:22});
    for(let at=0;at<seconds;at+=rnd(.02,.07)) grains(t+at,.018,1500,level*rnd(.5,2),1900,7200,{fade:.0006,heavy:2.4});
  }
  // Fronds: long dry blades sliding along each other.
  function leaves(t,seconds,level) {
    noise(t,seconds,level*.5,2700,3500,.6,{attack:seconds*.35,curve:2,flutter:.9,pace:17});
    grains(t,seconds,1300,level*1.5,2100,7600,{fade:.0011,heavy:3.6,shape:x=>Math.sin(Math.PI*x)});
    noise(t,seconds,level*.2,620,460,.8,{attack:seconds*.4,curve:2,flutter:.8,pace:12});
  }
  // One frond bent aside and let go: a dry slap, its blades clicking by, and a short scrape.
  function frond(t,level) {
    noise(t,.030,level*.8,1050,620,.7,{attack:.003});
    noise(t+.006,.075,level*.30,1900,1300,.8,{attack:.01,curve:4.5});
    const blades=5+Math.floor(rnd(0,5));
    for(let i=0,at=t+.008;i<blades;i++,at+=rnd(.006,.017)) grains(at,.005,1400,level*rnd(.4,1.2)*(1-i*.08),1100,3900,{fade:.0012,heavy:1.6,shape:()=>1});
  }
  // Rope and wood under load stick and slip, over and over, and what they are tied to answers.
  function creak(t,seconds,from,to,level,body=[[310,.02],[540,.016],[910,.012],[1480,.008],[2300,.005]]) {
    const [a,b]=room(t,seconds+.06), n=b-a, live=Math.round(seconds*rate);
    const parts=body.map(([f,fade],i)=>{const r=Math.exp(-1/(fade*rate));f*=rnd(.94,1.06);
      return {turn:2*r*Math.cos(2*Math.PI*f/rate),lose:r*r,push:Math.sin(2*Math.PI*f/rate)/(1+i*.45),before:0,now:0};});
    let next=0;
    for(let i=0;i<n;i++) {
      let push=0;
      if(i>=next && i<live) {
        const x=i/live, speed=from*(to/from)**x*(1+.10*white());
        push=level*(.55+.45*rnd())*Math.sin(Math.PI*Math.min(1,x*1.02+.03))**.6;
        next=i+rate/speed;
      }
      let sum=0;
      for(const part of parts) {
        const value=part.turn*part.now-part.lose*part.before+push*part.push;
        part.before=part.now;part.now=value;sum+=value;
      }
      data[a+i]+=sum;
    }
  }

  // A held note that may glide. The colors are how strong its overtones are.
  const colors={sine:[1,.05,.02],soft:[1,.22,.10,.04,.02],triangle:[1,.03,.16,.02,.06,.01,.03],
    sawtooth:[1,.52,.36,.25,.17,.12,.08,.055,.035,.02],horn:[1,.7,.55,.34,.2,.12,.07,.04],bird:[.5,1,.62,.34,.2,.1,.05]};
  const waves={};
  function waveOf(color) {
    return waves[color]??=Float32Array.from({length:2049},(_,i)=>colors[color].reduce((sum,power,n)=>sum+power*Math.sin(2*Math.PI*(n+1)*i/2048),0));
  }
  // "to" may be a function of 0..1 giving the pitch at each moment.
  function sweep(t,seconds,level,from,to=from,{color='sine',attack=.02,curve=4,shiver=0,shiverPace=5.4,rough=0,air=0}={}) {
    const [a,b]=room(t,seconds), n=b-a, wave=waveOf(color), rise=Math.max(4,Math.min(n*.5,attack*rate)), late=rnd(0,6);
    const goes=typeof to==='function' ? to : x=>from*(to/from)**x;
    let turn=0, step=0, uneven=1, one=0, two=0, g=0, a1=0;
    for(let i=0;i<n;i++) {
      if(i%32===0) {
        const f=Math.min(top,goes(i/n)*(1+shiver*Math.sin(2*Math.PI*shiverPace*i/rate+late)*Math.min(1,i/(rate*.15))));
        step=f/rate*2048;
        if(rough) uneven+=(1-rough*rnd()-uneven)*.5;
        if(air) {g=Math.tan(Math.PI*Math.min(top,f)/rate);a1=1/(1+g*(g+.16));}
      }
      turn=(turn+step)%2048;
      const whole=turn|0, x=(i-rise)/(n-rise);
      let value=(wave[whole]+(wave[whole+1]-wave[whole])*(turn-whole))*uneven;
      if(air) {const v=white()-two, band=a1*(one+g*v), low=two+g*band;one=2*band-one;two=2*low-two;value+=band*air;}
      data[a+i]+=value*level*(x<0 ? .5-.5*Math.cos(Math.PI*i/rise) : Math.exp(-curve*x)*Math.min(1,(1-x)*6));
    }
  }
  // Someone whistling: nearly a pure note, with the breath that makes it around it.
  const whistled=(t,seconds,level,from,to)=>sweep(t,seconds,level,from,to,{shiver:.012,air:.5,attack:.045,curve:1.4});

  // Strings and tongues. Every overtone is a little sharp and dies sooner than the one below it.
  function piano(t,f,level,seconds) {
    noise(t,.016,level*.3,1700,900,.8,{attack:.001});
    thud(t,level*.10,90);
    for(let n=1;n<=9;n++) {
      const own=n*f*Math.sqrt(1+.0004*n*n), strength=level*.62/n**1.35*(n===7 ? .3 : 1), fade=seconds*.52/(1+.42*(n-1));
      if(own>top) break;
      // Two strings to a note, not quite in tune, and one of them sings on.
      ring(t,own,fade*.5,strength*.6);ring(t,own*1.0011,fade,strength*.45);
    }
  }
  function pluck(t,f,level,seconds=.6) {
    noise(t,.010,level*.35,2100,1300,.8,{attack:.001});
    for(let n=1;n<=7;n++) if(n*f<top) ring(t,n*f*(1+.0003*n*n),seconds*.34/(1+.7*(n-1)),level*.7/n**1.5*Math.abs(Math.sin(n*.62))*1.7);
    ring(t,205,.03,level*.16);
  }
  function chime(t,f,level,seconds=.8) {
    noise(t,.006,level*.2,3800,3000,.8,{attack:.001});
    for(const [ratio,power,fade] of [[1,.62,1],[2.76,.22,.42],[5.4,.09,.18]]) ring(t,f*ratio,seconds*.3*fade,level*power);
  }

  // He never says a word, but he mutters. The folds in his throat never open and close quite alike, breath runs past
  // them all the time, the pitch wanders, and his mouth and his voice both slide from one syllable into the next.
  // A vowel with an h before it begins as breath alone. The last two numbers are the mouth's own ring, the same for all.
  const vowels={a:[690,1180,2480,1],o:[480,860,2380,.9],u:[350,800,2250,.85],e:[520,1620,2480,.9],i:[330,1980,2750,.8],m:[240,980,2150,.55]};
  function voice(t,syllables,level,breathy=.16) {
    // It is always the same man, a little hoarser on some days.
    const speaker=rnd(.985,1.015), worn=rnd(.8,1.25), bands=[0,1,2,3,4].map(()=>({one:0,two:0,a1:0,a2:0,a3:0,k:0}));
    let total=0;
    for(const [,,seconds,,gap=.03] of syllables) total+=seconds+gap;
    const first=syllables[0][3].at(-1), [a]=room(t,total+.09), mouth=[...vowels[first],0].slice(0,4), slow=1-Math.exp(-32/(.042*rate));
    let at=a, phase=0, step=0, jitter=1, strength=1, dull=0, duller=0, nose=first==='m' ? 1 : 0, loud=0, air=0, f0=syllables[0][0], wander=0, drift=0, aimed=0, still=0;
    syllables.forEach(([from,to,seconds,sound,gap=.03],index)=>{
      const vowel=sound.at(-1), blown=sound.length>1 ? Math.min(.07,seconds*.45) : .012;
      const live=Math.round(seconds*rate), last=index===syllables.length-1, n=live+Math.round((last ? .08 : gap)*rate);
      // Between syllables that run together the voice only dips.
      const rest=!last && gap<=.055 ? .22 : 0, aim=vowels[vowel], press=rnd(.82,1.12);
      for(let i=0;i<n;i++,at++) {
        if(i%32===0) {
          const x=Math.min(1,i/live), age=i/rate;
          for(let f=0;f<4;f++) mouth[f]+=(aim[f]-mouth[f])*slow;
          nose+=((vowel==='m' ? 1 : 0)-nose)*slow;
          bands.forEach((band,f)=>{
            const g=Math.tan(Math.PI*Math.min(top,f>2 ? [3350,4150][f-3] : mouth[f]*speaker*(1+.04*(f===0 ? Math.sin(Math.PI*x) : 0)))/rate);
            band.k=[.20,.13,.12,.11,.13][f]*(1+nose);
            band.a1=1/(1+g*(g+band.k));band.a2=g*band.a1;band.a3=g*band.a2;
          });
          // No one holds a pitch. It bows on its way, it drifts, and it is late for the next syllable.
          if(at>=still) {aimed=white()*.035;still=at+rate*rnd(.05,.16);}
          drift+=(aimed-drift)*.03;wander=drift;
          const wanted=from*(to/from)**(x*x*(3-2*x))*(1+.035*Math.sin(Math.PI*x));
          f0+=(wanted-f0)*(index || i ? .05 : 1);
          step=f0*(1+wander)/rate;
          const rise=Math.min(.09,seconds*.42), begun=Math.max(0,Math.min(1,(age-blown*.6)/rise)), falls=1-(1-rest)*Math.max(0,(x-.38)/.62)**1.4;
          const shape=x<1 ? begun*begun*(3-2*begun)*falls : rest*(1-(i-live)/Math.max(1,n-live)*(last ? 1 : 0));
          loud+=(shape*mouth[3]*press-loud)*.16;
          // The breath is there before the voice and goes on after it.
          const breathing=x<1 ? Math.min(1,age/.03)*(age<blown ? 1 : .34+.4*x)*(sound.length>1 || age>.03 ? 1 : 0) : .55*Math.max(0,1-(i-live)/Math.max(1,n-live));
          air+=(breathing*press-air)*.12;
        }
        phase+=step*jitter;
        if(phase>=1) {
          phase-=1;
          // Low and at the end of its breath the voice creaks: every other beat comes late and weak.
          const creaks=f0<92 ? .5 : f0<104 ? .22 : 0;
          jitter=1+(.022+creaks*.10)*white();strength=Math.max(.3,1+(.11+creaks*.5)*white());
        }
        // Spoken softly the folds hardly shut, and little is left but the lowest tone and the air.
        const x=phase/(.74-.14*loud), open=x<1 ? x*x*(1-x)*6.75 : 0;
        dull+=((x<1 ? (2*x-3*x*x)*2.2*strength : 0)-dull)*.34;
        duller+=(dull-duller)*(.30+.45*loud);
        const hiss=white(), source=duller*loud+hiss*(breathy*worn*.62+.03)*air*(.35+open);
        let sum=duller*loud*.10*(1+nose*2);
        for(let f=0;f<5;f++) {
          const band=bands[f], v=source-band.two, mid=band.a1*band.one+band.a2*v, low=band.two+band.a2*band.one+band.a3*v;
          band.one=2*mid-band.one;band.two=2*low-band.two;
          sum+=mid*band.k*[1.25,.8*(1-.7*nose),.42*(1-.8*nose),.24*(1-.9*nose),.13*(1-.9*nose)][f];
        }
        data[at]+=sum*level;
      }
    });
  }
  function breath(t,from,to,seconds,level) {
    noise(t,seconds,level,from,to,1.5,{attack:seconds*.4,curve:2.4,flutter:.18,pace:14});
    noise(t,seconds,level*.32,from*2.7,to*2.4,1.2,{attack:seconds*.42,curve:2.6});
  }

  // A gull's cry breaks upward and falls, hoarse, with most of its strength above its own note.
  function cry(t,seconds,level,low,high,fall) {
    sweep(t,seconds,level*.55,low,x=>x<.22 ? mixed(low,high,Math.sin(x/.22*Math.PI/2)) : mixed(high,fall,((x-.22)/.78)**1.35),
      {color:'bird',attack:.022,curve:1.1,rough:.42,shiver:.012,shiverPace:27});
    noise(t,seconds*.85,level*.16,high*2,fall*2,2.2,{attack:.03,curve:2,flutter:.5,pace:60});
  }
  const mixed=(a,b,k)=>a+(b-a)*k;

  function gullCall(t,level,mode) {
    const own=rnd(.88,1.1), cries=mode==='alarm' ? [[0,.15,1,820,1330,900],[.19,.14,.9,840,1290,880],[.36,.24,.8,800,1260,700]] :
      rnd()<.45 ? [[0,.42,1,640,1210,690],[.50,.30,.7,680,1130,720],[.86,.24,.45,660,1050,700]] :
        [[0,.55,1,610,1180,640]];
    for(const [late,seconds,power,low,high,fall] of cries) cry(t+late*rnd(.95,1.08),seconds*rnd(.9,1.1),level*power*2,low*own,high*own,fall*own);
  }

  // Short phrases on a five-note scale, never the same order twice running.
  const scale=[262,294,330,392,440,523,587,659,784];
  function tune(count,spacing,octave,play) {
    let degree=2+Math.floor(rnd(0,3.99));
    for(let i=0,t=0;i<count;i++) {
      play(t,scale[degree]*octave,.82+.3*rnd()-(i%2)*.12);
      t+=spacing*(i%3===2 ? 1.5 : 1)*rnd(.97,1.05);
      degree=Math.max(0,Math.min(scale.length-1,degree+[-2,-1,1,1,2,3][Math.floor(rnd(0,5.99))]));
    }
  }
  // How loud it is where it is loudest, as the ear takes it: little is made of the lowest notes.
  function loudness() {
    const span=Math.round(.05*rate), hop=span>>1, least=Math.exp(-2*Math.PI*260/rate);
    let slow=0, most=0, sum=0, last=0, peak=0;
    for(let i=0;i<end;i++) {
      const x=data[i];slow=x+(slow-x)*least;
      sum+=(x-slow)**2;
      if(x>peak) peak=x;else if(-x>peak) peak=-x;
      if(i%hop===hop-1) {most=Math.max(most,sum+last);last=sum;sum=0;}
    }
    return {loud:Math.sqrt(Math.max(most,sum+last)/span),peak};
  }
  // Out in the open there is no room to answer, only the sand, the palm and the water a few steps away, faint, dull and
  // different on each side. It is written into the take, so it costs nothing later.
  const answers=[[[.0113,.13],[.0190,.10],[.0307,.075],[.0470,.05],[.0731,.03]],[[.0137,.13],[.0229,.095],[.0353,.07],[.0547,.045],[.0831,.028]]];
  function finish(gain=1,space=1) {
    while(end>1 && Math.abs(data[end-1]*gain)<.00003) end--;
    const tail=space ? Math.ceil(.09*rate) : 0, dull=new Float32Array(space ? end : 0);
    for(let i=0,x=0;i<dull.length;i++) {x+=(data[i]*gain*space-x)*.28;dull[i]=x;}
    return answers.map(taps=>{
      const out=new Float32Array(end+tail);
      for(let i=0;i<end;i++) out[i]=data[i]*gain;
      if(space) for(const [late,power] of taps) {
        const shift=Math.round(late*rate);
        for(let i=0;i<end;i++) out[i+shift]+=dull[i]*power;
      }
      // Nothing may begin or stop with a step.
      const edge=Math.min(24,out.length>>1);
      for(let i=0;i<edge;i++) {out[i]*=i/edge;out[out.length-1-i]*=i/edge;}
      return out;
    });
  }
  // The same without a beginning or an end: what runs past the end is laid over the beginning.
  function loop(seconds,paint) {
    const n=Math.round(seconds*rate), over=Math.round(.5*rate);
    return [0,1].map(side=>{
      open();paint(side);room(0,seconds+.5);
      const out=new Float32Array(n);
      for(let i=0;i<n;i++) out[i]=i<over ? data[i]*Math.sqrt(i/over)+data[n+i]*Math.sqrt(1-i/over) : data[i];
      return out;
    });
  }
  // Two sides made apart, for what is wide.
  function wide(paint) {
    const sides=[0,1].map(side=>{open();paint(side);const cut=Math.min(end,Math.round(.02*rate));
      for(let i=0;i<cut;i++) data[end-1-i]*=i/cut;return data.slice(0,end);});
    const longest=Math.max(...sides.map(side=>side.length));
    return sides.map(side=>{const out=new Float32Array(longest);out.set(side);return out;});
  }
  return {open,finish,loop,wide,loudness,rnd,pitch,noise,ring,strike,thud,grains,bubble,drop,bubbles,plunge,sand,cloth,paper,leaves,frond,
    creak,sweep,whistled,piano,pluck,chime,voice,breath,gullCall,tune};
}

// Everything that can be made on those benches, by name. This part and the one above know nothing of the page, because
// they are also sent to a worker, where making a sound cannot hold up a picture.
function soundStudio(rate) {
  // The sea and the weather are soft and need fewer samples than a click does.
  const fine=soundWorkshop(Math.min(32000,rate)), broad=soundWorkshop(Math.min(24000,rate));
  const choose=list=>list[Math.floor(Math.random()*list.length)];
  // How loud each cue is where it is loudest, so that a small dry click is heard over the surf and nothing jumps out.
  // Every take is brought to it, whatever it is made of.
  const cueLevel={
    hey:.0235, huh:.0135, gasp:.0125, ouch:.0320, laugh:.0150, grumble:.0150, sigh:.0057, strain:.0175, hum:.0080,
    om:.0094, yawn:.0165, snore:.0105, cough:.0140, mutter:.0092, run:.0052, bonk:.0316, 'bonk-far':.0077,
    'splash-big':.0280, drip:.0133, pour:.0133, falling:.0193, 'piano-jangle':.0458, 'piano-key':.0311,
    'piano-run':.0294, 'cork-pop':.0111, coin:.0125, cup:.0125, 'crab-castanet':.0106, 'page-turn':.0081, fish:.0155, fin:.0125,
    bottle:.0160, hammer:.0321, coconut:.0458, boot:.0317, shell:.0154, 'chess-wood':.0196, 'chess-shell':.0192,
    bucket:.0185, skip:.0104, 'cast-line':.0103, bobber:.0087, 'boot-water':.0137, 'boot-drip':.0097,
    'rod-sand':.0100, 'fish-wriggle':.0060, 'hat-flutter':.0056, 'hat-sand':.0068, 'palm-rustle':.0060,
    'coconut-roll':.0122, 'coconut-lift':.0052, 'cloth-snap':.0060, 'cloth-catch':.0053, 'bucket-sand':.0258,
    'bucket-tip':.0271, 'shell-rattle':.0159, 'book-open':.0069, 'book-close':.0106, 'gull-land':.0052,
    'bottle-cap':.0158, 'pan-sizzle':.0108, 'pan-flip':.0164, 'reel-line':.0069, 'pin-click':.0133, 'cake-sand':.0107,
    'crab-walk':.0057, 'crab-pinch':.0158, 'antenna-click':.0129, 'pole-plant':.0229, 'line-twang':.0150,
    'rope-creak':.0071, 'baton-tap':.0133, 'tablet-tap':.0056, crab:.0108, 'wood-water':.0101, 'wood-drag':.0066,
    'wood-thump':.0181, 'sand-scratch':.0062, 'sand-crumble':.0102, fire:.0058, paper:.0090, cloth:.0088, bird:.0406,
    'gull-alarm':.0431, blow:.0087, slurp:.0060, whistle:.0125, whoosh:.0084, fizz:.0052, boom:.0458, fuse:.0062, rocket:.0230, firework:.0458, 'firework-far':.0170, crash:.0385,
    magic:.0260, 'rain-patter':.0052, 'wind-gust':.0151, 'ufo-beam':.0252, ghost:.0458, bell:.0388, applause:.0068,
    'shell-whistle':.0277, 'shell-honk':.0342, 'jelly-low':.0304, 'jelly-high':.0325, 'jelly-chord':.0415,
    'whale-song':.0400, 'whale-low':.0352, 'whale-spout':.0115, whale:.0272, 'radio-static':.0093, 'radio-tune':.0210,
    'radio-melody':.0312, 'radio-chirp':.0167, 'radio-announce':.0111, turtle:.0127, ufo:.0458, ship:.0458,
    jelly:.0380, notes:.0269, 'tablet-on':.0328, 'tablet-error':.0175, plane:.0332, star:.0422, kite:.0197,
  };
  // What each cue is made of. Only the balance inside a cue counts here: cueLevel says how loud all of it is.
  function compose(cue) {
    const b=fine, r=b.rnd, say=(words,breathy)=>b.voice(0,words,1,breathy);
    const several=(from,to)=>from+Math.floor(Math.random()*(to-from+1));
    switch(cue) {
      // The castaway
      case 'hey': say(choose([[[140,205,.17,'he',.015],[204,132,.27,'i']],[[152,212,.15,'ho',.015],[214,138,.30,'a']],[[176,128,.34,'he']]]),.22); break;
      case 'huh': say(choose([[[112,164,.27,'hu']],[[108,104,.13,'m',.01],[112,170,.24,'hu']],[[118,102,.24,'hm']]]),.45); break;
      case 'gasp': b.breath(0,900,2100,.30,.8); b.breath(.02,1500,2900,.22,.3); say([[168,205,.10,'ha']],1.2); break;
      case 'ouch': say(choose([[[248,150,.26,'a',.012],[150,108,.22,'u']],[[238,168,.12,'a',.05],[196,118,.34,'ho']],[[210,122,.40,'ha']]]),.4); break;
      case 'laugh': {
        // Chuckled through the nose or the open mouth: mostly breath, slower and lower as it runs out.
        const base=r(118,146), vowel=choose(['ha','he','hu']), count=several(2,4);
        say(Array.from({length:count},(_,i)=>[base*(1.16-i*.07)*r(.97,1.04),base*(.92-i*.05),r(.085,.12)+i*.008,vowel,r(.055,.085)+i*.018]),.95);
      } break;
      case 'grumble': say(Array.from({length:several(2,4)},(_,i)=>{const f=r(98,122)-i*4;return [f,f*r(.8,.93),r(.12,.26),choose(['m','u','o','m']),r(.02,.07)];}),.5); break;
      case 'sigh': b.breath(0,620,1500,.34,.22); b.breath(.36,1250,460,.95,.75); b.voice(.42,[[122,84,.5,'ha']],.22,1.2); break;
      case 'strain': say([[112,138,.34,'m',.015],[136,102,.30,'he']],.75); b.cloth(.1,.35,.10,700); break;
      case 'hum': say(choose([[[122,98,.42,'m']],[[106,112,.15,'m',.05],[126,96,.36,'m']],[[104,128,.24,'m',.012],[126,94,.34,'m']]]),.4); break;
      case 'om': say([[98,98,1.7,'o',0],[98,94,2.1,'m']],.1); break;
      case 'yawn': b.breath(0,500,1300,.6,.4); say([[104,142,.42,'ha',0],[142,82,.85,'ho']],.95); b.breath(1.15,900,380,.7,.4); break;
      case 'snore': b.breath(0,300,560,.72,.45); b.creak(.05,.6,27,38,.24,[[210,.010],[430,.008],[760,.005],[1400,.003]]); b.breath(.98,1200,600,.6,.16); break;
      case 'cough': b.noise(0,.07,1,820,600,.7,{attack:.003}); b.voice(.012,[[150,104,.08,'ha',.13],[138,92,.10,'ha']],.55,1.3); b.noise(.21,.09,.75,740,520,.7,{attack:.003}); break;
      case 'blow': b.breath(0,800,1450,.65,.6); break;
      case 'slurp': b.breath(0,900,2600,.42,.3); b.bubbles(.05,.4,14,.35,500,1700,x=>.4+x); b.drop(.45,.35,620); break;
      case 'mutter': say(Array.from({length:several(2,4)},(_,i)=>{const f=r(104,128)-i*3;return [f,f*r(.86,1.02),r(.08,.21),choose(['m','u','o','hu','e']),r(.015,.09)];}),.65); break;
      case 'whistle': b.breath(0,1500,1900,.5,.34); b.sweep(.02,.22,.34,1040,1310,{shiver:.016,air:1.1,attack:.06,curve:1.8}); b.sweep(.25,.30,.30,1300,980,{shiver:.02,air:1.2,attack:.06,curve:2}); break;
      case 'run': for(let i=0;i<5;i++) {const t=i*.12+r(0,.012);b.thud(t,.5,96);b.sand(t+.008,.085,.42);} break;
      // Things happening to him
      case 'whoosh': b.noise(0,.36,.8,420,1500,1.1,{attack:.16,curve:3}); b.noise(.03,.3,.25,1500,3600,.8,{attack:.15,curve:3}); break;
      case 'bonk': b.thud(0,.55,125); b.strike('wood',1,.002,{size:1.25,damped:.75}); b.strike('shell',.3,.004,{size:1.2}); break;
      case 'bonk-far': b.strike('wood',.8,0,{size:1.4,soft:.5}); b.thud(0,.35,130); break;
      case 'splash-big': b.plunge(0,1,1.7); b.bubbles(.7,.7,8,.12,900,2300); break;
      case 'drip': b.drop(0,1,820); break;
      case 'pour': b.noise(0,.75,.22,1500,1900,.6,{attack:.12,curve:1.2,flutter:.6}); b.bubbles(0,.72,46,.45,420,1500,()=>1); b.bubbles(.1,.6,16,.4,250,480,()=>1); break;
      case 'fizz': b.noise(0,1.1,.6,4600,2600,.6,{attack:.03,curve:2.6,flutter:.5,pace:20}); b.grains(0,1.1,900,1.3,2600,9000,{heavy:4}); b.noise(0,.4,.3,700,350,.7,{attack:.03}); break;
      case 'boom': b.noise(0,.9,1,260,80,.6,{attack:.004,curve:4,deep:true}); b.sweep(0,.5,.9,105,38,{attack:.006,curve:4}); b.noise(.02,.35,.25,1400,500,.6);
        b.grains(.3,.9,240,1,1800,6500,{heavy:4,fade:.0016}); break;
      // Fireworks. A fuse spits: dry, uneven sparks and hardly any hiss.
      case 'fuse': for(let t=0;t<1.05;t+=r(.008,.05)) b.noise(t,.004,r(.15,1)**2,r(2600,6200),2200,.8,{attack:.0004}); b.noise(0,1.05,.05,5200,4600,1.2,{attack:.05,curve:1,flutter:.95,pace:45}); break;
      // It leaves with a thump and goes up with a scream that shakes and thins out.
      case 'rocket': b.thud(0,.8,90); b.noise(0,.10,.7,900,420,.7,{attack:.002}); b.noise(.03,.8,.22,1300,2600,1.1,{attack:.06,curve:2.6,flutter:.7,pace:38});
        b.sweep(.05,1.15,.55,820,x=>820+2050*x**.7,{color:'soft',attack:.08,curve:1.5,shiver:.022,shiverPace:19,rough:.25}); break;
      // The crack first, then the blow in the chest, then the echo from all round the sky, and at last a few dry snaps.
      case 'firework': b.noise(0,.018,1.6,3200,900,.6,{attack:.0004,curve:5}); b.noise(0,.10,1.3,1100,240,.6,{attack:.0006,curve:5});
        b.sweep(0,.42,1.5,132,40,{attack:.002,curve:4.5}); b.noise(.01,.9,1.2,210,60,.6,{attack:.004,curve:4.5,deep:true});
        b.noise(.20,1.5,.34,170,70,.6,{attack:.09,curve:3.2,flutter:.5,pace:8,deep:true}); b.noise(.24,.5,.10,620,240,.7,{attack:.03,curve:4});
        for(let i=0,t=.42;i<13;i++,t+=r(.03,.13)) {const power=r(.4,1.3)*(1-i*.055);b.noise(t,.005,power,r(2200,5200),1500,.7,{attack:.0004,curve:4});b.noise(t,.022,power*.5,r(500,900),300,.8,{attack:.0008,curve:5});} break;
      // Miles away only the low part of it is left, and it comes twice.
      case 'firework-far': b.sweep(0,.34,1,96,40,{attack:.006,curve:4}); b.noise(0,.6,1,240,75,.6,{attack:.005,curve:4.5,deep:true}); b.noise(0,.05,.35,700,260,.7,{attack:.002});
        b.noise(.26,.9,.36,150,65,.6,{attack:.05,curve:3.5,flutter:.4,pace:9,deep:true}); break;
      case 'falling': b.noise(0,1.2,.6,520,1500,1.4,{attack:.9,curve:3,flutter:.25,pace:12}); b.whistled(.05,1.1,.16,1350,640); break;
      case 'crash': b.noise(0,.35,.8,420,170,.6,{attack:.002}); b.strike('wood',1,0,{size:1.8}); b.thud(0,.7,80);
        for(let i=0;i<9;i++) {const t=.04+r(0,.7)*r(.3,1);b.strike(choose(['wood','wood','shell','metal']),r(.12,.5)*(1-t*.8),t,{size:r(.6,1.4),damped:.6});} break;
      case 'magic': [880,1175,1568,2093,2637].forEach((f,i)=>b.chime(i*.07,f*.5,.5-.05*i,1.6)); b.grains(0,.9,60,.25,3000,7000,{fade:.012,heavy:2}); break;
      case 'piano-jangle': [98,139,208,311,466,698].forEach((f,i)=>b.piano(i*.012+r(0,.008),f,.6,1.7-i*.15)); b.strike('wood',.4,0,{size:2.4}); break;
      case 'piano-key': b.piano(0,392,1,1.3); break;
      case 'piano-run': [262,330,392,523,440,392,330,392].forEach((f,i)=>{const t=i*.13+r(0,.012);b.piano(t,f,.62+r(0,.2),.75);if(i%4===0)b.piano(t,f/2,.5,1);}); break;
      case 'cork-pop': b.sweep(0,.045,1,330,760,{attack:.003,curve:2.5}); b.noise(0,.03,.5,1500,900,.8,{attack:.001}); b.bubbles(.05,.3,7,.12,900,2200); break;
      case 'rain-patter': for(let i=0;i<17;i++) {const t=r(0,.85);if(r()<.35)b.drop(t,r(.2,.6),r(700,1500));else b.noise(t,.022,r(.3,.9),b.pitch(1400,3600),1200,1,{attack:.001});} break;
      case 'wind-gust': b.noise(0,2,.6,230,520,.9,{attack:.9,curve:2.4,flutter:.35,pace:3}); b.noise(.1,1.8,.24,560,1050,2.4,{attack:.8,curve:2.4,flutter:.5,pace:4}); b.leaves(.35,1.5,.24); break;
      case 'ufo-beam': b.sweep(0,1.3,.4,150,300,{color:'soft',attack:.25,curve:1.2,shiver:.05,shiverPace:8}); b.sweep(.05,1.2,.22,452,610,{attack:.3,curve:1.4,shiver:.06,shiverPace:7});
        b.noise(0,1.3,.10,900,2300,3,{attack:.5,curve:1.5}); break;
      case 'ghost': say([[160,285,.65,'u',0],[285,145,.85,'u']],.7); b.noise(0,1.5,.10,420,760,4,{attack:.5,curve:2}); break;
      case 'bell': for(const [ratio,power,fade] of [[.5,.35,.75],[1,.9,.55],[1.19,.4,.42],[1.56,.3,.32],[2,.5,.32],[2.66,.22,.18],[3.76,.12,.1]]) b.ring(0,860*ratio,fade,power*.6); b.strike('metal',.2,0); break;
      case 'applause': for(let i=0;i<34;i++) {const t=r(0,1.25);b.noise(t,.03,r(.3,1)*(1-t*.5),b.pitch(850,2100),700,1.3,{attack:.0012});} break;
      case 'page-turn': b.paper(0,.26,.7); b.noise(.03,.2,.35,900,2100,.9,{attack:.1}); b.noise(.23,.04,.5,1300,700,.7,{attack:.002}); break;
      case 'coin': b.strike('claw',.5,0,{size:.75}); b.ring(0,2380*r(.96,1.04),.018,.28); b.ring(0,3710*r(.96,1.04),.012,.2); b.strike('claw',.22,r(.05,.08),{size:.8}); break;
      case 'cup': b.strike('glass',.7,0,{size:2.3,damped:.16,soft:.6}); b.strike('claw',.3,.002,{size:1.4}); b.thud(0,.2,190); break;
      // The neighbours
      case 'crab-castanet': [0,.09,.18,.36,.43].forEach(t=>{b.strike('claw',r(.7,1),t+r(0,.008),{size:1.5});b.strike('shell',.22,t,{size:.6,damped:.6});}); break;
      case 'shell-whistle': b.whistled(0,.32,.7,880,1310); b.whistled(.30,.46,.65,1310,985); b.breath(0,1100,1500,.6,.10); break;
      case 'shell-honk': b.sweep(0,.75,.8,x=>x,x=>158+16*Math.min(1,x*9)-6*x,{color:'horn',attack:.07,curve:.8,rough:.16,shiver:.006}); b.noise(0,.7,.2,640,520,1.3,{attack:.08,curve:1.4}); break;
      case 'jelly-low': b.sweep(0,.5,.9,190,290,{color:'soft',attack:.05,curve:2.6,shiver:.03,shiverPace:9}); b.bubbles(.02,.4,5,.3,260,620); break;
      case 'jelly-high': b.sweep(0,.42,.8,490,730,{color:'soft',attack:.04,curve:2.8,shiver:.03,shiverPace:10}); b.bubbles(.02,.35,4,.22,800,1700); break;
      case 'jelly-chord': [262,392,494,659].forEach((f,i)=>b.sweep(i*.09,1.3,.4,f*.985,f*1.004,{color:'soft',attack:.09,curve:2.2,shiver:.012,shiverPace:6})); break;
      case 'whale-song': b.sweep(0,1.0,.7,146,262,{color:'soft',attack:.2,curve:.9,shiver:.02,shiverPace:4}); b.sweep(.85,1.3,.8,258,168,{color:'soft',attack:.2,curve:1.4,shiver:.022,shiverPace:4.6}); b.sweep(.6,.75,.16,310,455,{attack:.2,curve:1.5}); break;
      case 'whale-low': b.sweep(0,1.6,1,76,57,{color:'soft',attack:.25,curve:1.4,shiver:.015,shiverPace:4}); b.creak(.1,1.2,19,26,.12,[[150,.03],[260,.02],[430,.012]]); break;
      case 'whale-spout': b.noise(0,1.1,.9,700,2400,.6,{attack:.09,curve:2.6,flutter:.3}); b.noise(0,.5,.4,260,420,.8,{attack:.05}); b.noise(.6,1.1,.3,2800,1700,.6,{attack:.3,curve:3,flutter:.7}); b.bubbles(.8,.9,14,.18,700,2200); break;
      case 'fish': [0,.075,.17].forEach((t,i)=>{b.noise(t,.035,.8-.2*i,900,500,.8,{attack:.002});b.thud(t,.22,170);}); b.bubbles(.05,.35,8,.35,600,1700); break;
      case 'fin': b.noise(0,.6,.6,700,1500,.6,{attack:.2,curve:3,flutter:.6}); b.bubbles(.1,.6,11,.28,480,1400); break;
      case 'bottle': b.sand(0,.17,.5); b.strike('glass',.8,.035,{size:1.25,damped:.3,soft:.7}); b.thud(.035,.2,150); break;
      case 'whale': b.plunge(0,.9,2.6); b.sweep(.05,1.0,.5,86,50,{color:'soft',attack:.12,curve:2}); break;
      case 'hammer': b.strike('wood',1,0,{size:1.1}); b.strike('metal',.24,.001,{size:.55,damped:.3}); b.thud(0,.35,100); break;
      case 'coconut': b.strike('shell',1,0,{size:1.25}); b.thud(.001,.35,130); b.sand(.012,.10,.22); b.bubble(.03,410,.07); break;
      case 'boot': b.thud(0,.8,98); b.cloth(.01,.12,.25,600); b.sand(.01,.15,.42); break;
      case 'shell': b.strike('shell',.8,0,{size:.62}); b.strike('claw',.45,.012); break;
      case 'chess-wood': b.strike('wood',1,0,{size:.62,damped:.7}); b.strike('wood',.35,.055,{size:.6,damped:.6}); break;
      case 'chess-shell': b.strike('shell',.8,0,{size:.55,damped:.8}); b.strike('claw',.5,.004); b.strike('claw',.2,.05); break;
      case 'bucket': b.strike('metal',1,0,{size:1.1,damped:.42}); b.strike('metal',.25,.09,{size:1.05,damped:.25}); b.thud(0,.2,120); break;
      case 'radio-static': b.noise(0,.42,.6,2300,2700,.5,{attack:.02,curve:1.2,flutter:.9,pace:60}); b.noise(.44,.26,.5,1700,2300,.6,{attack:.02,curve:2,flutter:.9,pace:60}); b.grains(0,.7,170,2,900,4200,{heavy:4}); b.sweep(.1,.5,.05,900,1700); break;
      case 'skip': b.noise(0,.035,.8,2200,1200,.7,{attack:.0015}); b.bubble(.012,980,.45); b.bubbles(.03,.2,5,.2,900,2200); break;
      case 'cast-line': b.noise(0,.24,.8,900,2900,1.4,{attack:.11,curve:3}); for(let i=0;i<14;i++) b.strike('claw',.09,.06+i*.014+i*i*.0007,{size:.8}); break;
      case 'bobber': b.drop(0,1,560); b.noise(0,.05,.25,1700,1000,.7,{attack:.002}); b.bubbles(.06,.2,3,.2,900,1600); break;
      case 'reel-line': for(let i=0,t=0;i<9;i++) {b.strike('claw',r(.7,1),t,{size:1.2});b.strike('wood',.12,t,{size:.5,damped:.4});t+=.05*r(.85,1.2);} break;
      case 'boot-water': b.thud(0,.4,120); b.plunge(0,.6,.7); break;
      case 'boot-drip': [0,.17,.45].forEach((t,i)=>b.drop(t+r(0,.03),.9-.2*i,900-i*110)); break;
      case 'rod-sand': b.sand(0,.17,.6); b.strike('wood',.5,.006,{size:.7,damped:.5}); break;
      case 'fish-wriggle': for(let i=0,t=0;i<4;i++) {b.noise(t,.03,r(.4,.9),1000,560,.8,{attack:.002});b.bubble(t+.01,r(500,1100),.3);t+=r(.05,.09);} break;
      case 'hat-flutter': b.cloth(0,.34,.7,1050); for(let i=0;i<4;i++) b.noise(i*.07+r(0,.02),.035,.4,800,520,.8,{attack:.006}); break;
      case 'hat-sand': b.thud(0,.28,150); b.grains(0,.05,1500,.6,1500,4200); b.sand(.008,.13,.45); break;
      case 'palm-rustle': for(let i=0,t=0,n=several(4,6);i<n;i++) {const p=r(.45,1)*(1-i*.09); b.frond(t,p); t+=r(.09,.21);} b.strike('wood',.05,.12,{soft:.4}); break;
      case 'coconut-roll': b.sand(0,.42,.7); [0,.12,.23,.32].forEach((t,i)=>b.strike('shell',.32-.06*i,t+r(0,.02),{size:1.3,soft:.4,damped:.7})); break;
      case 'coconut-lift': b.sand(0,.13,.5); b.grains(.06,.2,260,.5,1500,5200); break;
      case 'cloth-snap': b.cloth(0,.26,.6,820,1); b.cloth(.1,.2,.25,700); break;
      case 'pin-click': b.strike('claw',1,0,{size:.8}); b.ring(0,3300,.02,.16); break;
      case 'cloth-catch': b.cloth(0,.22,.7,850,.25); break;
      case 'bucket-sand': b.strike('metal',.7,0,{size:1.15,damped:.32}); b.thud(0,.4,95); b.sand(.006,.17,.5); break;
      case 'bucket-tip': b.strike('metal',.7,0,{size:1.1,damped:.6}); b.sand(.05,.36,.6); b.strike('metal',.2,.16,{damped:.35}); break;
      case 'shell-rattle': [0,.05,.11,.19].forEach((t,i)=>b.strike(i%2 ? 'claw' : 'shell',r(.45,.9),t+r(0,.012),{size:r(.5,.75),damped:.7})); break;
      case 'book-open': b.thud(0,.14,150); b.creak(0,.09,60,90,.05); b.paper(.04,.24,.6); break;
      case 'book-close': b.noise(0,.03,.4,900,400,.7,{attack:.01}); b.thud(.02,.8,125); b.strike('wood',.16,.02,{size:1.3,damped:.4}); b.paper(.03,.09,.25); break;
      case 'gull-land': for(let i=0;i<4;i++) b.noise(i*.075,.07,.6-.1*i,620,420,.8,{attack:.03}); b.grains(0,.3,500,.35,1600,4600); b.sand(.29,.08,.4); break;
      case 'gull-alarm': b.gullCall(0,.5,'alarm'); break;
      case 'bottle-cap': b.grains(0,.12,700,.5,2200,6200); b.strike('metal',.5,.11,{size:.32,damped:.25}); b.ring(.11,2700,.03,.2); break;
      case 'pan-sizzle': b.noise(0,.95,.42,4300,3700,.5,{attack:.08,curve:1.4,flutter:.45,pace:30}); b.grains(0,.95,620,2,2300,8500,{heavy:4.5,fade:.0013,shape:x=>1-x*.7}); b.bubbles(0,.9,10,.12,900,2100); break;
      case 'pan-flip': b.strike('metal',.55,0,{size:1.2,damped:.4}); b.noise(.03,.18,.35,700,1500,.9,{attack:.08}); b.thud(.33,.3,140); b.noise(.33,.3,.35,4200,3700,.6,{attack:.01,flutter:.4}); break;
      case 'cake-sand': b.thud(0,.7,92); b.sand(.005,.16,.6,.4); break;
      case 'crab-walk': for(let i=0,t=0;i<7;i++) {b.strike('claw',r(.4,1),t,{size:r(.9,1.3)});b.grains(t,.02,1200,.35,1700,5600);t+=r(.028,.055);} break;
      case 'crab-pinch': b.strike('claw',1,0,{size:1.3}); b.strike('shell',.3,.002,{size:.5,damped:.5}); b.strike('claw',.4,.045); break;
      case 'radio-tune': b.noise(0,.5,.3,2600,2100,.5,{attack:.03,curve:1.6,flutter:.8,pace:50}); b.sweep(.05,.36,.4,540,1080,{color:'soft',attack:.05,curve:1.6,shiver:.03}); b.noise(.3,.2,.16,900,1500,2,{attack:.05}); break;
      case 'antenna-click': b.strike('claw',.8,0); b.ring(0,1750,.05,.18); b.ring(0,2890,.035,.12); break;
      case 'radio-melody': b.tune(several(5,7),.2,1,(t,f,power)=>b.pluck(t,f,power*.7,.8)); b.noise(0,1.5,.035,2200,2200,.5,{attack:.1,curve:.8,flutter:.6}); break;
      case 'radio-chirp': b.sweep(0,.17,.5,690,880,{color:'soft',attack:.025,curve:2}); b.noise(0,.24,.12,2300,2300,.6,{flutter:.7,pace:50}); break;
      case 'pole-plant': b.thud(0,.6,100); b.sand(0,.15,.5); b.strike('wood',.8,.004,{size:1.25,damped:.6}); break;
      case 'wood-water': b.strike('wood',.6,0,{size:1.4,damped:.6}); b.plunge(.005,.5,.8); break;
      case 'wood-drag': b.sand(0,.42,.7); b.creak(.02,.36,48,85,.10,[[220,.022],[390,.018],[660,.012],[1090,.008]]); b.strike('wood',.2,.3,{size:1.3,damped:.5}); break;
      case 'wood-thump': b.strike('wood',1,0,{size:1.7}); b.thud(0,.6,88); break;
      case 'sand-scratch': b.grains(0,.30,3600,1.1,1300,5600,{shape:x=>Math.sin(Math.PI*x)}); b.noise(0,.3,.42,1200,1700,.8,{attack:.14,curve:2,flutter:.4,pace:60}); break;
      case 'line-twang': b.creak(0,.10,120,70,.35); b.noise(0,.05,.5,900,500,.8,{attack:.002}); b.ring(.004,141*r(.95,1.05),.07,.55); b.ring(.004,297*r(.95,1.05),.035,.3); b.ring(.004,466,.02,.16); b.noise(.02,.25,.10,700,380,1.2,{flutter:.8,pace:24}); break;
      case 'rope-creak': b.creak(0,.34,44,70,.5); b.creak(.36,.2,62,48,.32); b.noise(0,.5,.09,700,900,.8,{attack:.2,flutter:.8}); break;
      case 'sand-crumble': b.sand(0,.2,.7); b.grains(.1,.4,500,1,900,4200,{fade:.0014}); b.thud(.02,.15,120); break;
      case 'radio-announce': b.voice(0,Array.from({length:several(4,6)},()=>[r(150,205),r(125,170),r(.08,.15),choose(['a','e','o','i','u']),r(.015,.05)]),.9,.12); b.noise(0,.8,.07,2400,2400,.5,{curve:.8,flutter:.7,pace:50}); break;
      case 'baton-tap': b.strike('wood',1,0,{size:.6,damped:.75}); break;
      case 'turtle': b.sand(0,.36,.7,.3); b.sand(.3,.28,.5,.3); b.thud(.05,.22,100); break;
      case 'crab': for(let i=0,t=0;i<several(3,6);i++,t+=r(.07,.16)) {b.strike('claw',r(.55,1),t,{size:r(1,1.5)});b.grains(t,.02,900,.25,1700,5200);} break;
      case 'ufo': b.sweep(0,1.5,.6,430,x=>430-150*x+22*Math.sin(x*38),{color:'soft',attack:.2,curve:1.6}); b.sweep(.1,1.4,.35,215,x=>215+70*x+9*Math.sin(x*41),{color:'soft',attack:.25,curve:1.6}); b.noise(0,1.4,.08,600,1500,2,{attack:.4,curve:2}); break;
      case 'ship': [[116,.8],[146.5,.5],[174,.3]].forEach(([f,power])=>b.sweep(0,2.1,power*.6,f*.975,x=>f*(.975+.025*Math.min(1,x*8)-.012*x),{color:'horn',attack:.22,curve:.9,shiver:.003})); b.noise(0,2,.10,330,300,.8,{attack:.3,curve:1.2}); break;
      case 'fire': b.noise(0,.6,.3,420,300,.6,{attack:.12,curve:2,flutter:.8,pace:13}); for(let i=0,t=.01;i<several(4,7);i++,t+=r(.02,.17)) crackle(b,t,r(.35,1)); b.noise(0,.5,.12,2600,3300,.6,{attack:.1,flutter:.6}); break;
      case 'paper': b.paper(0,.30,.8); break;
      case 'cloth': b.cloth(0,.38,.8,820); break;
      case 'jelly': b.sweep(0,.5,.7,300,560,{color:'soft',attack:.06,curve:2,shiver:.035,shiverPace:8}); b.sweep(.36,.6,.6,560,430,{color:'soft',attack:.09,curve:2.6,shiver:.03,shiverPace:8}); b.bubbles(0,.7,7,.22,420,1200); break;
      case 'notes': {
        const octave=choose([1,1,2]), blown=Math.random()<.4;
        b.tune(several(3,5),.19,octave,(t,f,power)=>blown ? b.whistled(t,.27,power*.6,f*.985,f) : b.pluck(t,f,power*.8,.95)); break;
      }
      case 'tablet-tap': b.thud(0,.2,210); b.strike('glass',.35,0,{size:1.5,damped:.12,soft:.5}); break;
      case 'tablet-on': [523,784,1047].forEach((f,i)=>b.chime(i*.13,f,.7,1.3)); break;
      case 'tablet-error': b.chime(0,330,.8,.6); b.sweep(0,.16,.3,330,326,{color:'soft'}); b.chime(.19,247,.8,.7); b.sweep(.19,.22,.3,247,243,{color:'soft'}); break;
      case 'plane': for(const [f,power] of [[92,.6],[93.6,.5],[185,.2]]) b.sweep(0,5,power,f*.93,x=>f*(1.07-.17*x*x*(3-2*x)),{color:'sawtooth',attack:1.9,curve:1.6,rough:.35}); b.noise(0,5,.22,520,300,.7,{attack:2,curve:1.8,flutter:.3,pace:18}); break;
      case 'star': b.whistled(0,.8,.25,1900,820); [1568,2093,2637].forEach((f,i)=>b.chime(i*.09,f,.3,1.2)); break;
      case 'bird': b.gullCall(0,.5,'call'); break;
      case 'kite': b.cloth(0,.75,.7,760,.35); b.noise(0,.75,.3,520,1100,1,{attack:.3,curve:2.4}); for(let i=0;i<7;i++) b.noise(.04+i*.085+r(0,.02),.045,r(.3,.7),620,420,.8,{attack:.006}); break;
    }
  }
  // Sap bursting in the wood: a sharp crack, and now and then a dull knock from the log.
  function crackle(b,t,level) {
    b.noise(t,.006,level,b.pitch(1300,4200),1000,.7,{attack:.0005});
    b.grains(t,.03,900,level*.8,2200,7500,{heavy:3});
    if(b.rnd()<.35) b.strike('wood',level*.35,t,{size:b.rnd(.6,1),damped:.35});
  }


  // What is around him. A name here starts with @.
  const around={
    // The open sea far out: low, wide and never still, but without any one wave in it.
    sea:()=>broad.loop(9,()=>{
      broad.noise(0,9.5,.5,210,210,.5,{attack:.01,curve:0,flutter:.45,pace:.8,deep:true});
      broad.noise(0,9.5,.20,560,560,.5,{attack:.01,curve:0,flutter:.6,pace:1.1});
      broad.noise(0,9.5,.055,1900,1900,.5,{attack:.01,curve:0,flutter:.7,pace:1.6});
    }),
    wind:()=>broad.loop(11,()=>{
      broad.noise(0,11.5,.6,300,300,.7,{attack:.01,curve:0,flutter:.75,pace:.7});
      // Around the trunk and the ropes it finds a note, and loses it again.
      for(let t=0;t<11;t+=broad.rnd(1.4,2.6)) broad.noise(t,Math.min(11.5-t,3.4),broad.rnd(.1,.26),broad.rnd(380,520),broad.rnd(430,690),4,{attack:1.4,curve:2,flutter:.3,pace:3});
    }),
    crown:()=>broad.loop(8,()=>{
      broad.noise(0,8.5,.30,3100,3100,.5,{attack:.01,curve:0,flutter:.92,pace:2.2});
      broad.grains(0,8.5,520,1.1,2200,7600,{heavy:4,fade:.0012,shape:()=>1});
      for(let t=0;t<8;t+=broad.rnd(.5,1.4)) broad.grains(t,.45,900,1.1,2000,7000,{heavy:3.6,shape:x=>Math.sin(Math.PI*x)});
    }),
    rainfall:()=>broad.loop(7,()=>{
      broad.noise(0,7.5,.34,4200,4200,.45,{attack:.01,curve:0,flutter:.2,pace:3});
      // Single drops, on sand, on leaves and on the water.
      for(let i=0;i<1300;i++) {const t=broad.rnd(0,7.45);broad.grains(t,.004,250,broad.rnd(.3,1.7),1400,6800,{fade:.0011,heavy:1,shape:()=>1});}
      for(let i=0;i<170;i++) broad.noise(broad.rnd(0,7.45),.02,broad.rnd(.1,.5),broad.pitch(480,1400),500,1,{attack:.0015});
      for(let i=0;i<70;i++) broad.bubble(broad.rnd(0,7.4),broad.pitch(700,2300),broad.rnd(.05,.28));
    }),
    flames:()=>broad.loop(10,()=>{
      broad.noise(0,10.5,.5,260,260,.5,{attack:.01,curve:0,flutter:.85,pace:7,deep:true});
      broad.noise(0,10.5,.10,1500,1500,.5,{attack:.01,curve:0,flutter:.9,pace:9});
      // It crackles in fits and then only breathes for a while.
      for(let t=.2;t<10;t+=broad.rnd()<.6 ? broad.rnd(.03,.16) : broad.rnd(.6,2)) crackle(broad,t,broad.rnd(.2,1)**2*1.6);
    }),
    // One wave: it lifts with hardly a sound, falls over with a rumble, hisses up the sand and drains back through it.
    swell:()=>{
      const {rnd}=broad, tumble=rnd(.8,1.3), long=rnd(1.7,2.5), way=rnd(-.22,.22);
      return broad.wide(side=>{
        const t=1.5+(side ? way : -way);
        broad.noise(0,t+1.2,.42,150,330,.6,{attack:t,curve:3.5,flutter:.3,pace:3,deep:true});
        broad.noise(t-.12,tumble*1.6,.62,480,300,.5,{attack:.24,curve:3.4,flutter:.55,pace:13});
        broad.noise(t,tumble*1.9,.30,1500,900,.5,{attack:.3,curve:3.2,flutter:.5,pace:10});
        broad.noise(t+.25,long*1.5,.21,3300,2300,.5,{attack:.7,curve:2.6,flutter:.45,pace:7});
        broad.grains(t+.9,long*1.35,900,.30,1700,6500,{heavy:3.6,fade:.0012,shape:x=>Math.sin(Math.PI*Math.min(1,x*1.4+.1))**2*(1-x)});
        broad.bubbles(t+.3,long*1.4,34,.045,500,2100,x=>1-x*.7);
      });
    },
    cricket:()=>{
      fine.open();
      // A wing drawn over a comb: every chirp is three or four strokes, every stroke a row of teeth.
      const f=fine.rnd(3900,4700), strokes=3+Math.floor(fine.rnd(0,1.99));
      for(let i=0;i<strokes;i++) fine.sweep(i*.034,.026,.6+.4*i/strokes,f*.99,f*1.006,{attack:.008,curve:1.1,rough:.5});
      return fine.finish(.35);
    },
    // The little frog of Puerto Rico says its own name: a level "co" and then a "qui" that climbs by a third of an
    // octave. Each has its own size and so its own pitch. It is heard from the leaves, over the water and the sand.
    coqui:which=>{
      fine.open();
      const f=(which ? 1310 : 1210)*fine.rnd(.995,1.005), up=f*1.68;
      fine.sweep(0,.105,.62,f*.985,x=>f*(.985+.015*Math.min(1,x*6)),{attack:.014,curve:.5});
      fine.sweep(.148,.19,1,up,x=>up*2**(x/3),{attack:.022,curve:.5});
      fine.sweep(.150,.18,.05,up*2,x=>up*2*2**(x/3),{attack:.03,curve:.8});
      return fine.finish(.05/Math.max(.001,fine.loudness().loud),1.8);
    },
    gull:()=>{
      fine.open();fine.gullCall(0,.5,'call');
      // Far off over the water most of the edge is gone and the answer comes from everywhere.
      return fine.finish(.085/Math.max(.001,fine.loudness().loud),2.4);
    },
    thunder:()=>broad.wide(side=>{
      const {rnd}=broad;
      broad.noise(0,5.2,.7,150,62,.5,{attack:.35,curve:2.6,flutter:.7,pace:3,deep:true});
      for(let i=0,t=.05;i<6;i++,t+=rnd(.18,.75)) broad.noise(t,rnd(.7,1.6),rnd(.3,.8)*(1-i*.11),rnd(150,320),70,.6,{attack:rnd(.03,.16),curve:4,flutter:.5,pace:9});
      if(!side) broad.noise(.1,1.4,.10,900,260,.5,{attack:.12,curve:4,flutter:.6,pace:14});
    }),
    // Thunder from miles away. The crack and all that is sharp stay behind on the way, and the rest arrives stretched and rolling.
    'far-thunder':()=>broad.wide(()=>{
      const {rnd}=broad, long=rnd(7.5,9.5);
      broad.noise(0,long,.55,88,46,.55,{attack:1.3,curve:2.4,flutter:.6,pace:1.7,deep:true});
      for(let i=0,t=rnd(.5,1);i<5;i++,t+=rnd(.7,1.6)) broad.noise(t,rnd(1.6,2.8),rnd(.35,.7)*(1-i*.14),rnd(95,135),52,.55,{attack:rnd(.35,.7),curve:3,flutter:.5,pace:3,deep:true});
      // A little that a small loudspeaker can still give.
      broad.noise(.4,long*.8,.34,215,120,.7,{attack:1.1,curve:2.6,flutter:.65,pace:2.2});
    }),
    step:(wet,left)=>{
      fine.open();
      // The heel sinks in, the foot rolls over it and the toes push off.
      const {rnd}=fine, roll=rnd(.055,.085);
      fine.thud(0,.62,left ? 92 : 98);
      fine.sand(.002,.085,.55,wet);
      fine.sand(roll,.12,.42,wet);
      if(wet) {fine.noise(0,.06,.4,760,480,.8,{attack:.004});fine.bubbles(.02,.17,8,.26,420,1500);fine.noise(roll+.03,.13,.22,2000,1200,.6,{attack:.04,flutter:.6});}
      else fine.grains(roll+.03,.13,700,.5,1900,6500);
      const {loud,peak}=fine.loudness();
      return fine.finish(Math.min(.0055/loud,.3/peak));
    },
    pop() {
      fine.open();crackle(fine,0,1);
      if(fine.rnd()<.5) crackle(fine,fine.rnd(.04,.12),.5);
      return fine.finish(.05/Math.max(.001,fine.loudness().loud));
    },
  };
  const wideOnes=new Set(['sea','wind','crown','rainfall','flames','swell','thunder','far-thunder']);
  function make(name) {
    if(name[0]==='@') {
      const [kind,...more]=name.slice(1).split(' ');
      return {rate:Math.min(wideOnes.has(kind) ? 24000 : 32000,rate),sides:kind==='step' ? around.step(+more[0],more[1]==='left') : around[kind](+more[0])};
    }
    fine.open();
    compose(name);
    const {loud,peak}=fine.loudness(), wanted=cueLevel[name] ?? .02;
    return {rate:Math.min(32000,rate),sides:fine.finish(loud>0 ? Math.min(wanted/loud,.5/peak) : 0)};
  }
  return {make};
}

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
  environment.gain.value=Math.max(0,Math.min(1,ambience))*.38;
  environment.connect(master);
  const recorder = audio.createMediaStreamDestination();
  limiter.connect(recorder);
  const meter = audio.createAnalyser();
  limiter.connect(meter);

  const choose=list=>list[Math.floor(Math.random()*list.length)];
  const between=(from,to)=>from+(to-from)*Math.random();

  // Where he is on the island, 0 to 960. Things sound from there, though never from one side alone.
  let place=0;
  function at(x) {
    if(Number.isFinite(x)) place=Math.max(-.55,Math.min(.55,(x-480)/480*.6));
  }
  function start(take,destination,{gain=1,pan=0,speed=1,delay=0,from=0,fadeIn=0}={}) {
    const source=audio.createBufferSource(), level=audio.createGain(), t=audio.currentTime+delay;
    source.buffer=take;source.playbackRate.value=speed;
    level.gain.value=gain;
    if(fadeIn) {level.gain.value=0;level.gain.setValueAtTime(0,t);level.gain.linearRampToValueAtTime(gain,t+fadeIn);}
    source.connect(level);
    if(Math.abs(pan)>.02) {
      const side=audio.createStereoPanner();
      side.pan.value=pan;
      level.connect(side).connect(destination);
    } else level.connect(destination);
    source.start(t,from);
    return source;
  }

  // Takes are made in a worker, those most likely to be wanted ahead of time. A few are kept of each, and what has not
  // been heard for longest makes room for others. Where there is no worker they are made here, when first asked for.
  const takes=new Map(), most=45e6, asked=new Map(), urgent=[], wishes=[];
  let rest=[], busy=false, stored=0, studio=null, worker=null;
  if(!audio.startRendering && typeof Worker==='function') try {
    const link=URL.createObjectURL(new Blob([`${soundWorkshop}\n${soundStudio}\nconst studio=soundStudio(${audio.sampleRate});
      onmessage=({data})=>{const take=studio.make(data);postMessage({name:data,...take},take.sides.map(side=>side.buffer));};`],{type:'text/javascript'}));
    worker=new Worker(link);
    worker.onmessage=({data})=>{
      URL.revokeObjectURL(link);
      const waiting=asked.get(data.name);
      asked.delete(data.name);
      busy=false;
      const take=keep(data.name,data);
      for(const use of waiting) use(take);
      grant();
    };
    worker.onerror=()=>{
      const waiting=[...asked];
      worker=null;asked.clear();urgent.length=wishes.length=0;rest=[];
      for(const [name,uses] of waiting) for(const use of uses) withTake(name,1,use);
    };
  } catch {worker=null;}
  function keep(name,{rate,sides}) {
    const take=audio.createBuffer(2,sides[0].length,rate);
    sides.forEach((side,i)=>take.copyToChannel(side,i));
    const shelf=takes.get(name) || [];
    takes.delete(name);takes.set(name,shelf);
    shelf.push(take);stored+=take.length*8;
    for(const [old,list] of takes) {
      if(stored<=most || old===name) break;
      takes.delete(old);
      for(const {length} of list) stored-=length*8;
    }
    return take;
  }
  function order(name,use) {
    if(asked.has(name)) {if(use) asked.get(name).push(use);return;}
    asked.set(name,use ? [use] : []);
    // What he does goes before the sounds around him.
    if(name[0]==='@') urgent.push(name);else urgent.unshift(name);
    grant();
  }
  // The worker gets one at a time, so that a cue waits for no more than the one being made. Then come the wishes, and at
  // last one of every other cue, so that later on none has to be waited for.
  function grant() {
    if(!worker || busy) return;
    let name=urgent.shift() ?? wishes.shift();
    while(!name && rest.length) {name=rest.shift();if(takes.has(name)) name=undefined;}
    if(!name) return;
    if(!asked.has(name)) asked.set(name,[]);
    busy=true;
    worker.postMessage(name);
  }
  // The cues of the scene that begins now are made before anything else that nobody is waiting for.
  function prepare(names) {
    if(!worker || !(volume>0)) return;
    wishes.unshift(...new Set(names.filter(name=>cues.has(name) && !takes.has(name) && !asked.has(name))));
    grant();
  }
  function wish(name) {
    if(!worker) return;
    if(wishes.length<80) wishes.push(name);
    grant();
  }
  function withTake(name,count,use) {
    const shelf=takes.get(name);
    if(shelf) {
      takes.delete(name);takes.set(name,shelf);
      if(shelf.length<count && !wishes.includes(name)) wish(name);
      // Not the same one twice running.
      shelf.last=shelf.length>1 ? ((shelf.last ?? 0)+1+Math.floor(Math.random()*(shelf.length-1)))%shelf.length : 0;
      use(shelf[shelf.last]);
    } else if(worker) {
      const since=audio.currentTime;
      // What comes much too late is kept for the next time and not played.
      order(name,take=>{if(audio.currentTime-since<.4) use(take);});
    } else use(keep(name,(studio??=soundStudio(audio.sampleRate)).make(name)));
  }

  // The pieces an added sound is built from (additions.js). While one is being made they all go into one take. Asked for
  // later, or with a destination of its own, a piece is played by itself.
  let bench=null, making=false, loudness=1;
  const newBench=()=>soundWorkshop(Math.min(32000,audio.sampleRate));
  const finished=space=>{
    const sides=bench.finish(1,space), take=audio.createBuffer(2,sides[0].length,Math.min(32000,audio.sampleRate));
    sides.forEach((side,i)=>take.copyToChannel(side,i));
    return take;
  };
  function piece(delay,destination,paint) {
    if(making && destination===master) {paint(delay);return;}
    const kept=bench;
    bench=newBench();paint(0);
    start(finished(1),destination,{delay,pan:destination===master ? place : 0});
    bench=kept;
  }
  const tone=(from,to,duration,level,delay=0,shape='sine',destination=master)=>piece(delay,destination,
    t=>bench.sweep(t,duration,level*loudness*.8,from,to,{color:shape==='sine' || shape==='triangle' || shape==='sawtooth' ? shape : 'soft',attack:Math.min(.025,duration*.25),curve:4.2}));
  const splash=(duration,level,frequency=900,destination=master,delay=0)=>piece(delay,destination,
    t=>bench.noise(t,duration,level*loudness*.30,frequency,frequency*.41,.8,{attack:Math.min(.016,duration*.25),flutter:.35,curve:4.5}));
  const grain=(duration,level,frequency=1800,delay=0,q=.8,destination=master)=>piece(delay,destination,
    t=>bench.noise(t,duration,level*loudness*.5,frequency,frequency*.9,q,{attack:Math.min(.006,duration*.2),curve:4.5}));
  const contact=(material,level,delay=0)=>piece(delay,master,t=>bench.strike(material,level*loudness*1.5,t));
  const texture=(duration,level,frequency,delay=0)=>piece(delay,master,t=>{
    bench.noise(t,duration,level*loudness*.36,frequency,frequency*.8,.65,{attack:duration*.2,flutter:.6,pace:40});
    bench.grains(t,duration,1600,level*loudness*.8,frequency*.9,frequency*3);
  });
  const droplet=(delay=0,level=.035,pitch=720)=>piece(delay,master,t=>bench.drop(t,level*loudness,pitch));
  const smallClick=(level,delay=0)=>piece(delay,master,t=>bench.strike('claw',level*loudness*.8,t));
  const pianoNote=(frequency,level,delay=0,duration=.7)=>piece(delay,master,t=>bench.piano(t,frequency,level*loudness,duration));
  const voice=(syllables,level=.13)=>piece(.01,master,t=>bench.voice(t,syllables,level*loudness));
  const breath=(from,to,duration,level,delay=0)=>piece(delay,master,t=>bench.breath(t,from,to,duration,level*loudness*.3));
  const gull=(level,mode='call',destination=master)=>piece(0,destination,t=>bench.gullCall(t,level*loudness,mode));
  const phrase=(count,level,spacing,shape='triangle',octave=1)=>piece(0,master,start=>bench.tune(count,spacing,octave,(t,f,power)=>
    shape==='sine' ? bench.whistled(start+t,spacing*1.4,level*loudness*power,f,f*.998) : bench.pluck(start+t,f,level*loudness*power*1.3,spacing*5)));
  function play(cue) {
    const extra=typeof added==='undefined' ? undefined : added.sounds.get(cue);
    if(cues.has(cue)) {
      if(volume>0) withTake(cue,3,take=>start(take,master,{gain:between(.86,1.08),speed:between(.965,1.04),pan:place}));
      if(extra && !extra.failed) {
        extra.failed=true;
        if(typeof additionProblems!=='undefined') additionProblems.push(`sound "${cue}": that name is already in use`);
      }
      return;
    }
    if(!extra || extra.failed || extra.loudness===0) return;
    loudness=extra.loudness ?? 1;
    bench??=newBench();
    bench.open();making=true;
    try {
      extra.make({audio,master,tone,splash,grain,contact,texture,droplet,smallClick,pianoNote,voice,breath,gull,phrase,choose});
      making=false;
      start(finished(1),master,{pan:place});
    } catch(error) {
      extra.failed=true;
      if(typeof additionProblems!=='undefined') additionProblems.push(`sound "${cue}": ${error.message}`);
    }
    making=false;loudness=1;
  }
  const cues=new Set([...soundStudio.toString().matchAll(/\bcase .([a-z-]+).:/g)].map(match=>match[1]));

  // Around him ------------------------------------------------------------------------------------------
  // Loops run only while there is something of them to hear.
  function bed(name) {
    const level=audio.createGain();
    level.gain.value=0;
    let source=null, quietSince=0, now=0, coming=false;
    return {set(value,ease,speed=1) {
      const t=audio.currentTime;
      if(value>.0005) quietSince=t;
      if(value>.0005 && !source && !coming) {
        coming=true;
        const begin=take=>{
          coming=false;
          source=audio.createBufferSource();
          source.buffer=take;source.loop=true;
          source.connect(level).connect(environment);
          source.start(audio.currentTime,Math.random()*take.duration*.9);
        };
        const ready=takes.get(name)?.[0];
        if(ready) begin(ready);
        else if(worker) order(name,begin);
        else withTake(name,1,begin);
      }
      if(!source) return;
      if(value<=.0005 && t-quietSince>ease*8) {source.stop();source.disconnect();level.disconnect();source=null;now=0;level.gain.cancelScheduledValues(t);level.gain.value=0;return;}
      if(Math.abs(value-now)>.0008 || value===0 && now) {now=value;level.gain.setTargetAtTime(value,t,ease);}
      if(speed!==1) source.playbackRate.setTargetAtTime(speed,t,1.2);
    }};
  }
  const sea=bed('@sea'), wind=bed('@wind'), crown=bed('@crown'), rainfall=bed('@rainfall'), flames=bed('@flames');
  // A wave falls over this long after its take begins.
  const waveBreaks=1.5;
  // Two or three crickets, each with its own voice, place and pace.
  const singers=Array.from({length:3},(_,i)=>({name:'@cricket '+i,pan:between(-.8,.8),pace:between(.42,.75),level:between(.35,1),next:0,until:0}));
  // Two frogs at most, one nearer than the other. How often they start says how special the night is.
  const frogs=[0,1].map(i=>({name:'@coqui '+i,pan:i ? .5 : -.42,level:i ? .5 : 1,next:null,until:0,at:0}));
  let nextSwell=0, nextThunder=6, lastWeather=-1, nearSwell=-9;
  function weather({wind:blowing,rain,gust=0,darkness=0,coqui=0}) {
    const now=audio.currentTime;
    if(!(ambience>0) || now-lastWeather<.25) return;
    if(lastWeather<0) nextSwell=now+between(1,4);
    lastWeather=now;
    sea.set(.46+blowing*.16+rain*.08,.55);
    // The gusts themselves come and go within a front.
    const breathing=.72+.28*Math.sin(now*.41)+.18*Math.sin(now*.97+1);
    wind.set(Math.max(0,gust*.50+Math.max(0,blowing-.16)*.10)*breathing,1.1,.9+gust*.25);
    crown.set((Math.max(0,blowing-.1)*.05+gust*.16)*breathing,.9);
    rainfall.set(rain>.01 ? rain*.30 : 0,.8);
    if(now>nextSwell) {
      nextSwell=now+between(5,10)/(1+blowing*.5);
      // Waves farther along the beach, to one side or the other.
      if(now-nearSwell>1.2) withTake('@swell',4,take=>start(take,environment,{gain:between(.10,.24)*(1+blowing*.6),pan:choose([-1,1])*between(.35,.8),speed:between(.78,1),from:.3,fadeIn:.6}));
    }
    if(darkness>.6 && rain<.1) for(const one of singers) {
      if(now>one.until+one.next) {one.next=between(3,14);one.until=now+between(4,13);one.at=now;}
      // They keep time, so what is due before the next look is set down now.
      while(one.at<Math.min(one.until,now+.3)) {
        const at=one.at;
        if(at>=now) withTake(one.name,1,take=>start(take,environment,{gain:.10*one.level,pan:one.pan,delay:Math.max(0,at-audio.currentTime)}));
        one.at+=one.pace*between(.97,1.04);
      }
    }
    // "coqui" is 2 on a Puerto Rican night, 1 on the odd other night on which one is about, and otherwise 0.
    if(coqui && darkness>.6 && rain<.5) for(const [i,one] of frogs.entries()) {
      if(i>=coqui) continue;
      const pause=()=>coqui>1 ? between(50,150) : between(240,600);
      one.next??=now+between(8,25)+i*between(20,60);
      if(now>one.next) {one.at=now+.1;one.until=now+between(18,45);one.next=one.until+pause();}
      while(one.at && one.at<Math.min(one.until,now+.3)) {
        const at=one.at;
        if(at>=now) withTake(one.name,2,take=>start(take,environment,{gain:one.level*between(.85,1),pan:one.pan,delay:Math.max(0,at-audio.currentTime)}));
        one.at+=between(2.1,3.1);
      }
    }
    if(now>nextThunder) {
      nextThunder=now+between(11,28);
      if(rain>.55) withTake('@thunder',2,take=>start(take,environment,{gain:between(.45,.9),speed:between(.8,1.05),pan:between(-.5,.5)}));
    }
  }
  // The storm on the horizon (far-storm.js) says when.
  const expectFarThunder=()=>{if(ambience>0) for(let i=0;i<2;i++) wish('@far-thunder');};
  const farThunder=(strong,pan)=>{if(ambience>0) withTake('@far-thunder',2,take=>start(take,environment,{gain:1.05*strong,speed:between(.86,1.02),pan:pan*.6,fadeIn:.5}));};
  let lastFireUpdate=-1, nextPop=0;
  function fire(active) {
    const now=audio.currentTime;
    if(!(ambience>0) || now-lastFireUpdate<.25) return;
    lastFireUpdate=now;
    flames.set(active ? .17 : 0,.65);
    if(active && now>=nextPop) {
      nextPop=now+between(2.5,11);
      withTake('@pop',4,take=>start(take,environment,{gain:between(.5,1.2)}));
    }
  }
  function breaker(blowing) {
    if(!(ambience>0) || Math.random()<.12 && blowing<.4) return;
    const crest=Math.random();
    nearSwell=audio.currentTime;
    withTake('@swell',4,take=>start(take,environment,{gain:.30+blowing*.34+crest*.20,pan:between(-.25,.25),speed:between(.88,1.08)-blowing*.06,from:waveBreaks-.75,fadeIn:.55}));
  }
  function walk(y,rain,left) {
    const wetness=Math.min(1,Math.max(rain*.65,(y-377)/75)), pressure=between(.75,1.15);
    const press=(wet,gain)=>gain>.05 && volume>0 && withTake(`@step ${wet} ${left ? 'left' : 'right'}`,4,take=>start(take,master,{gain:gain*pressure,speed:between(.93,1.08),pan:place+(left ? -.03 : .03)}));
    const wet=Math.max(0,Math.min(1,(wetness-.2)/.35));
    press(0,1-wet);press(.8,wet);
  }

  // What is heard most, and what the weather may ask for, before it is needed.
  if(ambience>0) for(const name of ['@sea','@swell','@crown','@wind']) wish(name);
  if(volume>0) for(const name of ['@step 0 left','@step 0 right','@step 0 left','@step 0 right','boot','palm-rustle','cloth','hum','shell','wood-thump',
    'sand-scratch','coconut','laugh','sigh']) wish(name);
  if(ambience>0) for(const name of ['@rainfall','@flames','@pop','@swell','@gull']) wish(name);
  if(volume>0) {rest=[...cues];grant();}
  if(audio.state!=='running') await audio.resume();
  return { prepare, audio, stream: recorder.stream, meter, play, weather, fire, farThunder, expectFarThunder, breaker, step:walk, at,
    distantGull:()=>{if(ambience>0) withTake('@gull',3,take=>start(take,environment,{gain:between(.7,1.1),pan:between(-.7,.7),speed:between(.94,1.05)}));} };
}
