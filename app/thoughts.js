'use strict';

const thoughtPictures=['shore','supper','self','crab-king','sailing-boot','question','winged-fish','sky-whale','bottle-planet'];
const thoughtGroups=[thoughtPictures.slice(0,3),thoughtPictures.slice(3,6),thoughtPictures.slice(6)];

// Keep the painted cloud and its two dots, rather than detached paint flecks
// elsewhere in an atlas cell. The clouds are not centered in their cells and
// some reach over the line, so each is cut from a little beyond its own cell.
function prepareThoughtArtwork() {
  if(typeof document==='undefined' || !document.createElement) return;
  for(const [cell,name] of thoughtPictures.entries()) {
    const art=paintedObjects.get('thought-'+name);
    if(!art || art.thoughtReady) continue;
    const cellWide=art.image.width/3,cellHigh=art.image.height/3,beyond=Math.round(cellWide*.07);
    const x0=Math.max(0,Math.round(cell%3*cellWide)-beyond),x1=Math.min(art.image.width,Math.round((cell%3+1)*cellWide)+beyond);
    const y0=Math.max(0,Math.round(Math.floor(cell/3)*cellHigh)-beyond),y1=Math.min(art.image.height,Math.round((Math.floor(cell/3)+1)*cellHigh)+beyond);
    const wide=x1-x0,high=y1-y0;
    const sheet=document.createElement('canvas');sheet.width=wide;sheet.height=high;
    const pen=sheet.getContext('2d',{willReadFrequently:true});
    pen.drawImage(art.image,x0,y0,wide,high,0,0,wide,high);
    const pixels=pen.getImageData(0,0,wide,high),data=pixels.data,n=wide*high;
    const labels=new Int32Array(n),queue=new Int32Array(n),parts=[];
    for(let start=0;start<n;start++) if(!labels[start] && data[start*4+3]>32) {
      const id=parts.length+1;let head=0,tail=1,left=wide,right=0,top=high,bottom=0;
      queue[0]=start;labels[start]=id;
      while(head<tail) {
        const at=queue[head++],x=at%wide,y=Math.floor(at/wide);
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
        for(const next of [x>0?at-1:-1,x<wide-1?at+1:-1,y>0?at-wide:-1,y<high-1?at+wide:-1])
          if(next>=0 && !labels[next] && data[next*4+3]>32) {labels[next]=id;queue[tail++]=next;}
      }
      parts.push({id,area:tail,left,right,top,bottom});
    }
    parts.sort((a,b)=>b.area-a.area);
    const body=parts[0];if(!body) continue;
    // A sliver of the cloud next door ends at the edge of the cut. Dots never do.
    const whole=p=>p.left>0 && p.top>0 && p.right<wide-1 && p.bottom<high-1;
    const dots=parts.slice(1).filter(p=>whole(p) && (p.left+p.right)/2<wide*.4 && (p.top+p.bottom)/2>high*.65 && p.area>n*.001).slice(0,2);
    const keep=new Set([body.id,...dots.map(p=>p.id)]),mask=new Uint8Array(n);
    for(let at=0;at<n;at++) if(keep.has(labels[at])) {
      mask[at]=1;const x=at%wide,y=Math.floor(at/wide);
      // Retain the antialiased edge immediately beside a kept component.
      for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++)
        if(x+dx>=0&&x+dx<wide&&y+dy>=0&&y+dy<high)mask[at+dy*wide+dx]=1;
    }
    for(let at=0;at<n;at++) if(!mask[at])data[at*4+3]=0;
    pen.putImageData(pixels,0,0);
    const kept=[body,...dots],left=Math.max(0,Math.min(...kept.map(p=>p.left))-1),top=Math.max(0,Math.min(...kept.map(p=>p.top))-1);
    const width=Math.min(wide,Math.max(...kept.map(p=>p.right))+2)-left,height=Math.min(high,Math.max(...kept.map(p=>p.bottom))+2)-top;
    paintedObjects.set('thought-'+name,{...art,image:sheet,left,top,width,height,displayHeight:height*art.displayWidth/width,
      dots:dots.length,uncut:whole(body),thoughtReady:true});
  }
}

// The painted cloud with the question mark, wiped clean with its own paint: every line across the mark is filled from the
// cloud on either side of it.
function emptyThought() {
  if(paintedObjects.has('thought-empty')) return 'thought-empty';
  const art=paintedObjects.get('thought-question');
  if(!art?.thoughtReady) return 'thought-question';
  const {image,left,top,width,height}=art, sheet=document.createElement('canvas');
  sheet.width=image.width;sheet.height=image.height;
  const pen=sheet.getContext('2d');
  pen.drawImage(image,0,0);
  const x0=Math.round(left+width*.26), x1=Math.round(left+width*.76), y0=Math.round(top+height*.09), y1=Math.round(top+height*.86);
  const pixels=pen.getImageData(x0-1,y0,x1-x0+2,y1-y0), {data,width:w,height:h}=pixels;
  for(let y=0;y<h;y++) {
    // Only the dot is this far down, and the cloud gets narrow here.
    const low=y>h*.74, from=low ? Math.round(w*.3) : 0, to=low ? Math.round(w*.68) : w-1;
    for(let x=from+1;x<to;x++) for(let c=0;c<3;c++) {
      const a=data[(y*w+from)*4+c], b=data[(y*w+to)*4+c];
      data[(y*w+x)*4+c]=a+(b-a)*(x-from)/(to-from);
    }
  }
  pen.putImageData(pixels,x0-1,y0);
  paintedObjects.set('thought-empty',{...art,image:sheet});
  return 'thought-empty';
}

// A decoration gets its own choice from the saved date and tick. It never uses
// the story's dice, so an extra thought cannot change the next catch or visitor.
function chooseThought(s) {
  let ticket=Math.abs(Math.trunc(s.now()/137));
  for(const letter of s.title) ticket=(ticket*31+letter.charCodeAt(0))%2147483647;
  const roll=ticket%100, group=thoughtGroups[roll<60 ? 0 : roll<85 ? 1 : 2];
  const choices=group.filter(p=>p!==s.lastThought);
  return choices[Math.floor(ticket/100)%choices.length];
}

function showThought(s,picture,seconds=6.2) {
  if(s.t<(s.nextThoughtAt ?? 0) || s.walking || s.hidden || s.lying || s.breathAt!=null || s.held.length) return false;
  picture??=chooseThought(s);
  if(!Number.isFinite(seconds) || seconds<2) return false;
  // A scene can have him think of anything that is painted or drawn on the island: {p,s,a,y} or {draw,y}.
  if(typeof picture==='object') s.thought={p:'thought-question',of:picture,at:s.t,until:s.t+seconds};
  else if(thoughtPictures.includes(picture)) {s.thought={p:'thought-'+picture,at:s.t,until:s.t+seconds};s.lastThought=picture;}
  else return false;
  s.nextThoughtAt=s.t+90;
  return true;
}

// The raft he would like to have, put together from a plank and the sail.
function thoughtRaft() {
  if(!paintedObjects.has('thought-raft') && paintedObjects.has('plank') && paintedObjects.has('sail')) {
    const by=5, wide=80, high=70, sheet=document.createElement('canvas');
    sheet.width=wide*by;sheet.height=high*by;
    const pen=sheet.getContext('2d');
    pen.scale(by,by);pen.translate(wide/2,high/2);
    drawProp(pen,'plank',0,13,1.15,.42);drawProp(pen,'sail',2,-1,.68,0);
    paintedObjects.set('thought-raft',{image:sheet,left:0,top:0,width:wide*by,height:high*by,displayWidth:wide,displayHeight:high,anchorX:.5,anchorY:.5});
  }
  return 'thought-raft';
}

// A short scene says in its options what he thinks of and when: thoughts:[[from,to,picture]], a picture as in showThought.
function thoughtOf(story,x) {
  const thought=!story.walking && beatOptions.get(story.kind)?.thoughts?.find(([from,to])=>story.time>=from && story.time<to);
  if(!thought) return null;
  const [at,until,of]=thought;
  return {t:story.time,x,held:[],pose:story.wanted,thought:{p:'thought-question',of,at,until}};
}

function drawThoughtBubble(ctx,s,story) {
  const thought=s?.thought,head=story?.headAt;
  if(!thought || !head || s.done || s.hidden || s.walking || s.lying || s.breathAt!=null || s.held.length ||
    s.x<=320 || ['sleep','meditate'].includes(s.pose) || s.t<thought.at || s.t>=thought.until || !paintedObjects.has(thought.p)) return;
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  const opacity=smooth((s.t-thought.at)/.6)*smooth((thought.until-s.t)/.9);
  // The two painted dots sit beside his head. The picture is never mirrored.
  const px=Math.max(60,Math.min(900,head.x+45)),py=head.y-10-2*opacity;
  const {of}=thought;
  if(!of) {drawProp(ctx,thought.p,px,py,.98+.02*opacity,0,opacity);return;}
  drawProp(ctx,emptyThought(),px,py,.98+.02*opacity,0,opacity);
  ctx.save();
  ctx.globalAlpha*=opacity;
  ctx.translate(px,py-32+(of.y ?? 0));
  if(of.draw) of.draw(ctx);
  else drawProp(ctx,of.p,0,0,of.s ?? 1,of.a ?? 0,1,0);
  ctx.restore();
}

// His dreams (dreamOf in pastimes.js): a picture show in a big cloud over his head while he sleeps. Each one is a function of
// its own clock and nothing else. They are painted with what is on the island, himself included, from the middle of the cloud.
const dreamFloor=36, dreamSize=.55;
const wave=(t,speed,from=0)=>Math.sin(t*speed+from);
const part=(t,from,to)=>{const p=Math.max(0,Math.min(1,(t-from)/(to-from)));return p*p*(3-2*p);};

// Himself in a dream, by his feet.
function dreamer(pen,pose,x,y,{s=dreamSize,a=0,face=1,hat,held,heldSize=.9}={}) {
  const [book,frame]=storyPoses[pose], [hx,hy]=storyHeads[pose] ?? storyHeads.ready;
  pen.save();
  pen.translate(x,y);pen.rotate(a);pen.scale(s*face,s);
  actingBooks[book](pen,frame);
  if(hat) drawProp(pen,hat,hx,hy+(hatFits[hat]?.at?.[1] ?? 3),hatFits[hat]?.size ?? .9);
  if(held) {const [gx,gy]=grips[book][frame];drawProp(pen,held,gx,gy+3,heldSize);}
  pen.restore();
}
// Flying is flat out with one fist ahead and a cape behind, or nobody would know it for flying. (x,y) is the middle of him.
function dreamFlight(pen,x,y,a,t,s=.8,pose='wave-out') {
  pen.save();
  pen.translate(x,y);pen.rotate(a+1);pen.scale(s,s);
  const flap=i=>3.5*Math.sin(t*9-i*1.3);
  pen.fillStyle='#b3262e';pen.strokeStyle='#34090d';pen.lineWidth=1.2;
  pen.beginPath();pen.moveTo(2,-24);pen.lineTo(-7,-21);
  pen.quadraticCurveTo(-20+flap(1),2,-25+flap(2),34);pen.lineTo(-15+flap(2.6),30+flap(3));pen.lineTo(-7+flap(3),36);
  pen.quadraticCurveTo(-4,8,4,-16);pen.closePath();pen.fill();pen.stroke();
  dreamer(pen,pose,0,40,{s:1});
  pen.restore();
}
function dreamSky(pen,top,low) {
  const color=pen.createLinearGradient(0,-80,0,70);
  color.addColorStop(0,top);color.addColorStop(1,low);
  pen.fillStyle=color;pen.fillRect(-100,-90,200,180);
}
function dreamBeach(pen,shore=18) {
  dreamSky(pen,'#8fd0e8','#d9eee2');
  pen.fillStyle='#3f9fb8';pen.fillRect(-100,4,200,90);
  pen.fillStyle='#ecca8b';
  pen.beginPath();pen.moveTo(-100,shore+4);pen.quadraticCurveTo(0,shore-8,100,shore+4);pen.lineTo(100,90);pen.lineTo(-100,90);pen.fill();
}
const dreamClouds=(pen,t,speed)=>{for(let i=0;i<5;i++) drawProp(pen,'puff',110-((t*speed+i*53)%230),-46+(i*37)%84,1.1+i%2*.5,0,.8);};

const dreamShows={
  flying(pen,t) {
    dreamSky(pen,'#5fb4e4','#f6e3c2');
    dreamClouds(pen,t,46);
    drawProp(pen,'star',66-20*part(t,2,20),-44,.8,t*.4);
    for(let i=0;i<3;i++) drawProp(pen,'bird',-58-12*i-60*part(t,13,16),-16+i*17+3*wave(t,3,i),.5,0,1,t*9+i);
    const step=(poses,speed)=>poses[Math.floor(t*speed)%poses.length];
    if(t<2.2) {
      // On the edge of a cloud. It looks deep.
      drawProp(pen,'puff',-30,40,3.4);
      dreamer(pen,t<.9 ? 'ready' : t<1.6 ? 'scan' : 'bend',-30,34,{s:.8});
    } else if(t<5.4) {
      // Off it, down, and flapping for his life until it works.
      const falls=part(t,2.2,3.2), climbs=part(t,3.3,5.4);
      drawProp(pen,'puff',-30-140*part(t,2.2,4.4),40,3.4);
      dreamer(pen,t<2.6 ? 'high' : step(['high','wide'],7),-30+14*part(t,2.2,3.4),34+26*falls-38*climbs,{s:.8,a:.12*wave(t,17)});
    } else if(t<9) {
      // And then he has it: fist first, flat out, his own small island going by down there. He has a look at it.
      const away=60-150*part(t,5.6,9);
      pen.fillStyle='#ecca8b';pen.beginPath();pen.ellipse(away,60,20,4,0,0,7);pen.fill();
      drawProp(pen,'castle',away+4,58,.45);
      dreamFlight(pen,-8+14*part(t,5.4,8)+3*wave(t,2),-4+6*wave(t,2.2),.14*wave(t,2.2,1.4),t,.8,t>6.9 && t<8.4 ? 'scan' : 'wave-out');
    } else if(t<11.4) {
      // Once right round, because he can.
      const loop=part(t,9,11.4)*Math.PI*2;
      dreamFlight(pen,6+22*Math.sin(loop),-22+18*Math.cos(loop),-loop,t,.7);
    } else if(t<15) {
      // Nothing to it. He sits down in the air and waves at the gulls he has left behind.
      dreamer(pen,t<12.6 ? 'rest' : t<13.8 ? 'wave' : 'wide',-10,(t<12.6 ? 24 : 34)+4*wave(t,2),{s:.8,face:t<13.8 ? -1 : 1});
    }
    if(t>13.4) {
      // Somebody stops for him.
      const x=8+96*(1-part(t,13.4,15.4)), y=26+4*wave(t,2), rock=.1*wave(t,2.4);
      if(t>=15) dreamer(pen,step(['high','wide','wave','wide'],2.2),x-2,y-12-(16*Math.max(0,1-(t-15)*2)),{s:.8,a:rock,face:Math.floor(t/2)%2 ? -1 : 1});
      drawProp(pen,'ufo',x,y,1.5,rock);
    }
  },
  feast(pen,t) {
    dreamBeach(pen);
    const taken=part(t,14.6,15.2), gone=part(t,13.6,14.2);
    // Three storeys of it.
    if(taken<1) {
      const y=dreamFloor+taken*70, grow=part(t,.8,2.4)*(1+.03*wave(t,7)*part(t,2,3));
      // He works his way down from the top.
      for(const [up,size,eaten] of [[0,3.1,99],[27,2.2,11],[46,1.4,7]]) if(t<eaten) drawProp(pen,'cake',34,y-10-up*grow,size*Math.max(.05,grow),0);
    }
    if(gone>0 && taken<1) drawProp(pen,'crab',50,dreamFloor+58-38*gone+taken*70,1.2,0,1,t*11);
    if(t<3) dreamer(pen,t<1.4 ? 'ready' : 'wide',-34+12*part(t,2,3),dreamFloor,{s:.8});
    else if(t<13.6) dreamer(pen,['offer','call','call','half-reach','call','call','high'][Math.floor(t*2.2)%7],-22+6*part(t,3,4),dreamFloor,{hat:'crown',held:[1,2,4,5].includes(Math.floor(t*2.2)%7) ? 'cake' : undefined,heldSize:.45,s:.8});
    else if(t<16.4) dreamer(pen,t<15 ? 'half-reach' : 'shrug-rise',-16,dreamFloor,{s:.8,hat:'crown'});
    else {
      dreamer(pen,Math.floor(t/1.7)%2 ? 'head-down' : 'rest',-16,dreamFloor,{s:.8,hat:'crown'});
      drawProp(pen,'raincloud',-10,-34,.95*part(t,16.6,17.6));
      if(t>18) for(let i=0;i<7;i++) drawProp(pen,'drop',-32+i*7,-20+((t*46+i*17)%50),.5);
    }
  },
  king(pen,t) {
    dreamBeach(pen,8);
    drawProp(pen,'castle',30,16,1.5);
    const lifted=part(t,9,10), way=lifted*22*wave(t-10,.55), hop=lifted*2*Math.abs(wave(t,5));
    // The whole court, bowing in turns.
    for(let i=0;i<4;i++) for(const side of [-1,1]) drawProp(pen,'crab',side*(46+i%2*18),6+i*13-4*Math.max(0,wave(t,4,i*1.3+side)),.62,side*.1,1,t*9+i);
    for(let i=0;i<4;i++) drawProp(pen,'crab',way-24+i*16,dreamFloor+8-hop,.8,0,1,t*12+i);
    drawProp(pen,'plank',way,dreamFloor-4-lifted*3-hop,1.6,0);
    dreamer(pen,t<9 ? ['gaze','point','gaze','point'][Math.floor(t*.8)%4] : Math.floor(t*1.1)%3 ? 'high' : 'wave',way,dreamFloor-6-lifted*3-hop,{s:.6,hat:'crown'});
    if(t>10) for(let i=0;i<8;i++) drawProp(pen,i%2 ? 'heart' : 'star',-72+i*21,-60+((t*22+i*31)%84),.45,t+i,.95);
  },
  rescue(pen,t) {
    dreamBeach(pen,t>16 ? 60 : 18);
    if(t<16) {
      const x=120-92*part(t,2,10);
      drawProp(pen,'ship',x,-6+wave(t,1.6),1.05,0);
      dreamer(pen,t<1.4 ? 'ponder' : t<3.4 ? 'scan' : t<4 ? 'wide' : t<13 ? Math.floor(t*3)%2 ? 'high' : 'wide' : 'wave',-34+60*part(t,12.5,15.5),dreamFloor-(t>4 && t<13 ? 9*Math.abs(wave(t,6)) : 0));
    } else {
      // On deck with cake and a party, and the island gets smaller behind him.
      const far=part(t,16,36), away=1-.75*far;
      pen.save();pen.translate(-62,8);pen.scale(away,away);
      pen.fillStyle='#ecca8b';pen.beginPath();pen.ellipse(0,4,30,6,0,0,7);pen.fill();
      drawProp(pen,'castle',8,-4,.7);
      drawProp(pen,'crab',-12,0,.7,.2*wave(t,6),1,t*9);
      pen.restore();
      const rock=.03*wave(t,1.3);
      drawProp(pen,'ship',18,16+wave(t,1.3),1.6,rock);
      dreamer(pen,['wave','high','wave-out','wide'][Math.floor(t*1.3)%4],4,11+wave(t,1.3),{s:.45,face:t<24 || t>32 ? -1 : 1,hat:'santa-hat'});
      for(let i=0;i<9;i++) drawProp(pen,['star','heart','notes'][i%3],-74+i*19,-62+((t*26+i*29)%100),.5,t*2+i,.95);
    }
  },
  whale(pen,t) {
    dreamSky(pen,'#2c3f7c','#c98bb0');
    for(let i=0;i<12;i++) drawProp(pen,'star',100-((t*(9+i%3*5)+i*47)%210),-58+(i*29)%92,.22+.1*(i%3),t*.3+i,.6+.35*wave(t,3,i));
    const y=22+7*wave(t,1.2), lean=.1*wave(t,1.2,1.2), x=2+10*wave(t,.5);
    pen.save();
    pen.translate(x,y);pen.rotate(lean);
    pen.save();pen.beginPath();pen.rect(-120,-120,240,142);pen.clip();
    drawProp(pen,'whale',0,0,1.5,0);
    pen.restore();
    // He crawls, he stands, he rides it like a bull, and then it blows and he goes up with the water.
    const step=(poses,speed)=>poses[Math.floor(t*speed)%poses.length], up=part(t,11.6,12.5)*(1-part(t,13.1,14)), turns=part(t,11.8,13.8);
    if(t<2.4) dreamer(pen,step(['grip-close','crouch'],1.6),-14+8*part(t,0,2.4),-12,{s:.6});
    else if(t<4) dreamer(pen,t<3 ? 'bend' : 'wide',-6,-12,{s:.6,a:.16*wave(t,7)});
    else if(t<11.6) dreamer(pen,step(['wave','wide'],2.2),-4+5*wave(t,2.4),-12-7*Math.abs(wave(t,3.6)),{s:.6,a:.2*wave(t,3.6,1),hat:'straw-hat'});
    else if(t<14) dreamer(pen,step(['high','wide'],6),-4+22*up,-12-34*up,{s:.6,a:turns*Math.PI*4});
    else if(t<17) dreamer(pen,t<14.6 ? 'crouch' : step(['scratch-head','ready','high'],1.4),-4,-12,{s:.6,hat:'crown'});
    else dreamer(pen,step(['wave','high','wave-out','wide'],1.8),-4,-12-4*Math.abs(wave(t,4)),{s:.6,face:Math.floor(t/2)%2 ? -1 : 1,hat:'crown'});
    if(t%7>4.6 || up>0) for(let i=0;i<10;i++) {
      const p=((t*1.3+i*.1)%1);
      drawProp(pen,'drop',22+(i-4.5)*5*p,-26-58*Math.sin(p*Math.PI),.55,0,1-p*.4);
    }
    pen.restore();
  },
};

let dreamSheet, dreamMask;
function drawDream(ctx,s) {
  const dream=s.dream;
  if(!dream || !s.lying && s.pose!=='sleep' || s.t<dream.at || s.t>=dream.until || !dreamShows[dream.name] || !paintedObjects.has('thought-question')) return;
  const t=s.t-dream.at, left=dream.until-s.t, size=2.2;
  const open=Math.min(1,t/.9), bounce=part(open,0,1)+.06*Math.sin(Math.PI*open)*open;
  const pop=dream.popped!==undefined ? 1-left/.22 : 0, fades=dream.popped===undefined ? part(left,0,1.1) : 1-pop;
  const grown=Math.max(.02,bounce)*(1+pop*.22);
  const wide=200, high=185, fine=Math.min(3,Math.abs(ctx.getTransform().a)), w=Math.ceil(wide*fine), h=Math.ceil(high*fine);
  dreamSheet??=document.createElement('canvas');dreamMask??=document.createElement('canvas');
  for(const sheet of [dreamSheet,dreamMask]) if(sheet.width!==w || sheet.height!==h) {sheet.width=w;sheet.height=h;}
  const place=sheet=>{
    const pen=sheet.getContext('2d');
    pen.setTransform(1,0,0,1,0,0);pen.globalAlpha=1;pen.globalCompositeOperation='source-over';
    return pen;
  };
  // The show, cut out along the edge of the cloud, a little inside it.
  const show=place(dreamMask);
  show.clearRect(0,0,w,h);
  show.setTransform(fine,0,0,fine,wide/2*fine,(high-100)*fine);
  show.save();
  dreamShows[dream.name](show,t);
  show.restore();
  show.globalAlpha=1;
  show.globalCompositeOperation='destination-in';
  const inside=dreamInside();
  show.drawImage(inside,-90,-76,180,152);
  const pen=place(dreamSheet);
  pen.clearRect(0,0,w,h);
  pen.setTransform(fine,0,0,fine,wide/2*fine,(high-100)*fine);
  drawProp(pen,emptyThought(),0,83,size,0);
  pen.drawImage(dreamMask,-wide/2,-(high-100),wide,high);
  // It grows out of his head, so that is what stays where it is.
  const lies=Boolean(s.lying), hx=s.x+(lies ? -42 : 8)*(s.face || 1)+(s.dx ?? 0), hy=s.y-(lies ? 30 : 62)+(s.dy ?? 0);
  ctx.save();
  ctx.globalAlpha*=fades;
  ctx.translate(hx+14,hy);
  ctx.scale(grown,grown);
  ctx.drawImage(dreamSheet,66-wide/2,-83-(high-100)+3,wide,high);
  ctx.restore();
}
// The body of the painted cloud without its two dots, a little smaller than it is, with a soft edge.
let insideCloud;
function dreamInside() {
  if(insideCloud) return insideCloud;
  insideCloud=document.createElement('canvas');insideCloud.width=720;insideCloud.height=608;
  const pen=insideCloud.getContext('2d');
  pen.scale(4,4);pen.translate(90,76);
  pen.beginPath();pen.rect(-90,-76,180,140);pen.clip();
  pen.filter='blur(3px)';
  pen.scale(.9,.9);
  drawProp(pen,emptyThought(),0,83,2.2,0);
  // Under the cloud, to the left, its dots.
  pen.setTransform(4,0,0,4,360,304);
  pen.filter='none';
  pen.globalCompositeOperation='destination-out';
  pen.beginPath();pen.ellipse(-46,57.5,13,11,0,0,7);pen.fill();
  return insideCloud;
}
