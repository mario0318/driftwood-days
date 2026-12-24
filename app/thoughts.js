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
  if(!thoughtPictures.includes(picture) || !Number.isFinite(seconds) || seconds<2) return false;
  s.thought={p:'thought-'+picture,at:s.t,until:s.t+seconds};
  s.lastThought=picture;s.nextThoughtAt=s.t+90;
  return true;
}

function drawThoughtBubble(ctx,s,story) {
  const thought=s?.thought,head=story?.headAt;
  if(!thought || !head || s.done || s.hidden || s.walking || s.lying || s.breathAt!=null || s.held.length ||
    s.x<=320 || ['sleep','meditate'].includes(s.pose) || s.t<thought.at || s.t>=thought.until || !paintedObjects.has(thought.p)) return;
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  const opacity=smooth((s.t-thought.at)/.6)*smooth((thought.until-s.t)/.9);
  // The two painted dots sit beside his head. The picture is never mirrored.
  const px=Math.max(60,Math.min(900,head.x+45)),py=head.y-10-2*opacity;
  drawProp(ctx,thought.p,px,py,.98+.02*opacity,0,opacity);
}
