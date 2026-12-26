'use strict';

// Clothes are cut from his own painted frames, so they move and fold exactly as
// he does. Shirt, trousers and sash keep their painted light and shade and take a
// new color, and a skirt is sewn on between the waist and the hem.
const outfits = {
  tuxedo:   {shirt:[50,50,62],trousers:[42,42,54],sash:[128,28,44],bib:[244,240,230],bow:[26,24,32]},
  sundress: {shirt:[250,196,74],trousers:[250,196,74],sash:[240,240,226],
    skirt:{flare:9,drop:2,folds:7,flowers:['#fff6e2','#e65f58','#4f9a66']},hat:{p:'straw-hat',s:1.02,a:.04}},
  captain:  {shirt:[240,240,236],trousers:[232,234,236],sash:[34,52,98],bib:[92,130,184],trim:[222,176,68]},
  gown:     {shirt:[176,22,52],trousers:[176,22,52],sash:[226,184,84],
    skirt:{flare:13,drop:9,folds:9,sparkle:'#ffd9d0'}},
  disco:    {shirt:[126,196,232],trousers:[126,196,232],sash:[250,250,244],bib:[255,236,196],trim:[250,250,244]},
};
let wearing = null;
const cutCloth = new Map(), sewing = [], patterns = [];

// The sheets he is drawn from, registered once they have loaded.
function measureForClothes(...books) {patterns.push(...books);}

function wearOutfit(name, prepareOnly) {
  if(name && !outfits[name]) return;
  if(!prepareOnly) {
    wearing=name;
    for(const key of cutCloth.keys()) if(key!==name) cutCloth.delete(key);
  }
  if(!name) return;
  if(!cutCloth.has(name)) cutCloth.set(name,new Map());
  sewing.length=0;
  for(const {sheet,frames} of patterns) for(const frame of frames) sewing.push([name,sheet,frame]);
}

// A few stitches per picture, so a change of clothes never makes the island stutter.
let onTheNeedle=null;
function sewAhead() {
  const started=performance.now();
  while(performance.now()-started<4) {
    if(onTheNeedle) {
      if(onTheNeedle.next().done) onTheNeedle=null;
      continue;
    }
    if(!sewing.length) return;
    const [name,sheet,frame]=sewing.shift();
    if(cutCloth.has(name) && !cutCloth.get(name).has(frameKey(sheet,frame))) onTheNeedle=stitch(name,sheet,frame);
  }
}

const sheetNames = new WeakMap();
function frameKey(sheet,frame) {
  if(!sheetNames.has(sheet)) sheetNames.set(sheet,Math.random());
  return sheetNames.get(sheet)+':'+frame.sx+':'+frame.sy;
}

function dressedFrame(sheet, frame) {
  if(!wearing) return null;
  return cutCloth.get(wearing)?.get(frameKey(sheet,frame)) ?? tailor(wearing,sheet,frame);
}

function tailor(name, sheet, frame) {
  const work=stitch(name,sheet,frame);
  let step;
  do step=work.next(); while(!step.done);
  return step.value;
}

// One picture, with pauses so the island can be drawn in between.
function* stitch(name, sheet, source) {
  // His sheets are painted far larger than he ever appears, so cut to screen size.
  const q=Math.min(1,Math.max(.45,ctx.canvas.width/width*source.drawScale*1.2));
  const frame={sw:Math.round(source.sw*q),sh:Math.round(source.sh*q),drawScale:source.drawScale/q,footY:source.anchors.foot.y*q};
  const outfit=outfits[name], unit=1/frame.drawScale;
  const pad=Math.ceil(unit*(outfit.skirt ? outfit.skirt.flare+4 : 1));
  const w=frame.sw, h=frame.sh, W=w+pad*2, H=h+pad;
  const cloth=document.createElement('canvas');
  cloth.width=W;cloth.height=H;
  const paint=cloth.getContext('2d',{willReadFrequently:true});
  paint.imageSmoothingQuality='high';
  paint.drawImage(sheet,source.sx,source.sy,source.sw,source.sh,pad,0,w,h);
  const pixels=paint.getImageData(0,0,W,H), d=pixels.data;
  const kind=new Int8Array(W*H).fill(-1);
  for(let i=0;i<W*H;i++) if(d[i*4+3]>=110) {
    const r=d[i*4], g=d[i*4+1], b=d[i*4+2];
    let k=material(r,g,b);
    // Hair, beard and the shaded side of his skin are browns that could pass for
    // the sash, which is a purer red.
    const red=r>64 && r>g*2.7 && g<b*1.75;
    if(red) k=1;
    else if(k===1) k=r>118 ? 3 : -1;
    kind[i]=k;
  }
  yield;
  for(const k of [1,2]) dropSpecks(kind,k,W,H,unit*unit*2.2);
  yield;
  const {arms,waist,torn}=fitCloth(kind,W,H,unit);
  yield;
  const label=yield* spread(kind,d,W,H);
  yield;
  deepFolds(label,d,W,H);
  sashRest(label,d,W,H,waist);
  const mean=[[0,0],[0,0],[0,0]];
  for(let i=0;i<W*H;i++) if(kind[i]>=0 && kind[i]<3) {mean[kind[i]][0]+=light(d,i);mean[kind[i]][1]++;}
  const colors=[outfit.trousers,outfit.sash,outfit.shirt];
  const hips=source.hips && [pad+source.anchors.foot.x*q+(source.hips[0]+5)*unit,frame.footY+source.hips[1]*unit];
  const trunks=i=>hips ? Math.hypot(i%W-hips[0],i/W-hips[1])<unit*11 : i/W<waist+unit*9;
  const chest=outfit.bib && !source.chestHidden ? findChest(kind,W,H,unit,torn) : null;
  for(let i=0;i<W*H;i++) {
    const k=label[i];
    if(k<0 || k>2) {
      if(chest?.has(i)) tint(d,i,outfit.bib,light(d,i)/128);
      continue;
    }
    const shade=light(d,i)/(mean[k][0]/Math.max(1,mean[k][1]));
    tint(d,i,outfit.briefs && k===0 && trunks(i) ? outfit.briefs : colors[k],shade);
  }
  if(outfit.stone) for(let i=0;i<W*H;i++) if(d[i*4+3]) {
    const grey=light(d,i);
    d[i*4]=d[i*4+1]=34+grey*.8;d[i*4+2]=32+grey*.78;
  }
  yield;
  paint.putImageData(pixels,0,0);
  if(outfit.skirt) sewSkirt(paint,d,kind,arms,W,H,unit,outfit,frame.footY);
  if(chest?.size && outfit.bow) tieBow(paint,chest,W,unit,outfit.bow);
  const made={image:cloth,pad:pad/q,w:W/q,h:H/q};
  cutCloth.get(name)?.set(frameKey(sheet,source),made);
  return made;
}

const light=(d,i)=>d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;
function tint(d,i,[r,g,b],shade) {
  const s=Math.min(1.5,Math.max(.22,shade));
  const gloss=Math.max(0,s-1)*70;
  d[i*4]=Math.min(255,r*s+gloss);d[i*4+1]=Math.min(255,g*s+gloss);d[i*4+2]=Math.min(255,b*s+gloss);
}

function dropSpecks(kind,k,W,H,least) {
  const seen=new Uint8Array(W*H);
  for(let start=0;start<W*H;start++) {
    if(kind[start]!==k || seen[start]) continue;
    const patch=[start];
    seen[start]=1;
    for(let q=0;q<patch.length;q++) for(const n of [patch[q]-1,patch[q]+1,patch[q]-W,patch[q]+W]) {
      if(n>=0 && n<W*H && kind[n]===k && !seen[n]) {seen[n]=1;patch.push(n);}
    }
    if(patch.length<least) for(const i of patch) kind[i]=-1;
  }
}

// Finds the collar and the waist, so his eyes and lips stay as they are, and
// mends the specks. Returns the patches of skin that are arms rather than legs.
function fitCloth(kind,W,H,unit) {
  const firstRow=(k,least)=>{
    for(let y=0;y<H;y++) {
      let n=0;
      for(let x=0;x<W;x++) if(kind[y*W+x]===k) n++;
      if(n>=least) return y;
    }
    return H;
  };
  const collar=firstRow(2,unit*4), waist=firstRow(0,unit*3.5);
  for(let i=0;i<W*H;i++) {
    const y=i/W;
    if(kind[i]===2 && y<collar || kind[i]===0 && y<waist || kind[i]===1 && y<waist-unit*13) kind[i]=-1;
  }
  const far=Math.max(2,Math.round(unit*.9));
  // The white of his eye is no shirt either. When he kneels his back is higher than his eyes, but no cloth is near them.
  const looked=new Uint8Array(W*H), reach=Math.round(unit*2.4);
  for(let start=0;start<W*H;start++) {
    if(kind[start]!==2 || looked[start]) continue;
    const patch=[start], own=new Set(patch);
    looked[start]=1;
    for(let q=0;q<patch.length;q++) for(const n of [patch[q]-1,patch[q]+1,patch[q]-W,patch[q]+W])
      if(n>=0 && n<W*H && kind[n]===2 && !looked[n]) {looked[n]=1;patch.push(n);own.add(n);}
    if(patch.length>unit*unit*7) continue;
    let cloth=false;
    for(const i of patch) for(let y=-reach;y<=reach && !cloth;y+=2) for(let x=-reach;x<=reach;x+=2) {
      const n=i+y*W+x;
      if((kind[n]===2 || kind[n]===0) && !own.has(n)) {cloth=true;break;}
    }
    if(!cloth) for(const i of patch) kind[i]=-1;
  }
  // The red in his beard and on his chest is no sash. The sash is large, and its loose ends are close to it.
  const scraps=[], sash=[], tied=new Uint8Array(W*H);
  for(let start=0;start<W*H;start++) {
    if(kind[start]!==1 || tied[start]) continue;
    const patch=[start];
    tied[start]=1;
    for(let q=0;q<patch.length;q++) for(const n of [patch[q]-1,patch[q]+1,patch[q]-W,patch[q]+W])
      if(n>=0 && n<W*H && kind[n]===1 && !tied[n]) {tied[n]=1;patch.push(n);}
    if(patch.length>unit*unit*9) sash.push(...patch);else scraps.push(patch);
  }
  const near=new Set(sash.map(i=>Math.floor(i/W/unit/2)*1000+Math.floor(i%W/unit/2)));
  for(const patch of scraps) {
    const y=Math.floor(patch[0]/W/unit/2), x=Math.floor(patch[0]%W/unit/2);
    // When he crouches a bit of it shows between his arm and his thigh, right above his trousers.
    const belt=patch.some(i=>{for(let r=1;r<=unit*4;r++) if(kind[i+r*W]===0) return true;return false;});
    if(!belt && ![-1,0,1].some(b=>[-1,0,1].some(a=>near.has((y+b)*1000+x+a)))) for(const i of patch) kind[i]=-1;
  }
  const seen=new Uint8Array(W*H), arms=new Uint8Array(W*H), torn=new Uint8Array(W*H);
  for(let start=0;start<W*H;start++) {
    if(kind[start]!==3 || seen[start]) continue;
    const patch=[start];
    seen[start]=1;
    let top=H, border=[0,0,0], open=0;
    for(let q=0;q<patch.length;q++) {
      const i=patch[q], y=Math.floor(i/W);
      top=Math.min(top,y);
      for(const n of [i-1,i+1,i-W,i+W]) if(n>=0 && n<W*H && kind[n]===3 && !seen[n]) {seen[n]=1;patch.push(n);}
      // Look past the ink line to see what surrounds it.
      for(const n of [i-far,i+far,i-far*W,i+far*W]) if(n>=0 && n<W*H) {
        if(kind[n]===0 || kind[n]===2) border[kind[n]]++;
        else if(kind[n]!==3) open++;
      }
    }
    if(top>collar && patch.length<unit*unit*46 && border[0]+border[2]>open*.8) {
      const cloth=border[0]>border[2] ? 0 : 2;
      // The collar is open on purpose.
      if(cloth===0 || patch.length<unit*unit*3 || !facesForward(patch,kind,W,collar,unit)) for(const i of patch) {
        // A real tear shows his skin, in every picture alike. Only specks are mended.
        if(patch.length<unit*unit*3) kind[i]=cloth;else torn[i]=1;
      }
    } else if(top<waist+unit*2) for(const i of patch) arms[i]=1;
  }
  return {waist,arms,torn};
}

function facesForward(patch,kind,W,collar,unit,torn) {
  let sum=0, count=0, mine=0, high=Infinity;
  for(let i=Math.floor(collar)*W;i<(collar+unit*12)*W;i++) if(kind[i]===2 || torn?.[i]) {sum+=i%W;count++;}
  for(const i of patch) {mine+=i%W;high=Math.min(high,i/W);}
  // A small opening, or one at the back of him, is the tear in his sleeve or his ear.
  const size=patch.length/unit/unit, ahead=(mine/patch.length-sum/Math.max(1,count))/unit;
  // Bent over, the opening hangs further down and further forward. His forearm is further forward still.
  return size>18 && ahead<18 && (ahead>(size<30 ? 2 : -1) && high<collar+unit*7 || ahead>5 && high<collar+unit*11.5);
}

// Shadows and seams take the color of the cloth around them. Ink lines stay ink.
function* spread(kind,d,W,H) {
  const label=Int8Array.from(kind);
  // How much of each material is in the five rows around a pixel, kept as running
  // column totals so every pixel only costs a few sums.
  const columns=[0,1,2,3].map(()=>new Uint8Array(W)), votes=[0,0,0,0];
  for(let y=0;y<5;y++) for(let x=0;x<W;x++) if(kind[y*W+x]>=0) columns[kind[y*W+x]][x]++;
  for(let y=2;y<H-2;y++) {
    if(y>2) for(let x=0;x<W;x++) {
      const gone=kind[(y-3)*W+x], come=kind[(y+2)*W+x];
      if(gone>=0) columns[gone][x]--;
      if(come>=0) columns[come][x]++;
    }
    for(let k=0;k<4;k++) votes[k]=columns[k][0]+columns[k][1]+columns[k][2]+columns[k][3];
    for(let x=2;x<W-2;x++) {
      for(let k=0;k<4;k++) votes[k]+=columns[k][x+2]-(x>2 ? columns[k][x-3] : 0);
      const i=y*W+x, own=kind[i];
      if(own>=0 && own<3 || d[i*4+3]<110 || light(d,i)<34) continue;
      const best=votes[1]>votes[0] ? (votes[2]>votes[1] ? 2 : 1) : votes[2]>votes[0] ? 2 : 0;
      if(votes[best]>=(own===3 ? 15 : 6) && votes[best]>votes[3]*(own===3 ? 1.6 : 1)) label[i]=best;
    }
    if(y%24===0) yield;
  }
  return label;
}

// The folds under his arms are too dark to pass for shirt by themselves. They are greyer than his hair and hang together with the shirt.
function deepFolds(label,d,W,H) {
  const next=[];
  for(let i=0;i<W*H;i++) if(label[i]===2) next.push(i);
  for(let q=0;q<next.length;q++) {
    const i=next[q];
    for(const n of [i-1,i+1,i-W,i+W,i-2,i+2,i-2*W,i+2*W]) {
      if(n<0 || n>=W*H || label[n]!==-1 && label[n]!==3 || d[n*4+3]<110) continue;
      const r=d[n*4], g=d[n*4+1], b=d[n*4+2];
      if(r>72 && g>r*.7 && g<r*.95 && b>g*.55 && b<g*.95 || r>60 && r<175 && g>r*.575 && g<=r*.7 && b>g*.6) {label[n]=2;next.push(n);}
    }
  }
}

// The last bits of red between his fingers and at the torn ends belong to the sash they touch, and below his waist nothing else is red.
function sashRest(label,d,W,H,waist) {
  const next=[];
  for(let i=Math.floor(waist)*W;i<W*H;i++) if((label[i]===-1 || label[i]===3) && d[i*4+3]>=110 && d[i*4]>66 && d[i*4]>d[i*4+1]*3.6 && d[i*4]>d[i*4+2]*2.2) label[i]=1;
  for(let i=0;i<W*H;i++) if(label[i]===0 || label[i]===1) next.push(i);
  for(let q=0;q<next.length;q++) {
    const i=next[q];
    for(const n of [i-1,i+1,i-W,i+W,i-2,i+2,i-2*W,i+2*W]) {
      if(n<0 || n>=W*H || label[n]!==-1 && label[n]!==3 || d[n*4+3]<110) continue;
      const r=d[n*4], g=d[n*4+1], b=d[n*4+2];
      if(r>58 && r>g*3.2 && r>b*2) {label[n]=1;next.push(n);}
    }
  }
}

// The open collar, which a jacket fills with a shirt front.
function findChest(kind,W,H,unit,torn) {
  const found=new Set(), reach=Math.round(unit*9);
  let top=H, seen=0;
  for(let y=0;y<H && top===H;y++) {
    seen=0;
    for(let x=0;x<W;x++) if(kind[y*W+x]===2) seen++;
    if(seen>unit*5) top=y;
  }
  const rows=Math.min(H,Math.round(top+unit*19));
  for(let y=top;y<rows;y++) for(let x=reach;x<W-reach;x++) {
    const i=y*W+x;
    if(kind[i]!==3 || torn[i]) continue;
    let left=false, right=false;
    for(let k=1;k<reach;k++) {left||=kind[i-k]===2;right||=kind[i+k]===2;}
    if(left && right) found.add(i);
  }
  // Only the biggest patch. The others are holes in his sleeves.
  let best=new Set();
  while(found.size) {
    const [seed]=found, patch=new Set([seed]), queue=[seed];
    found.delete(seed);
    while(queue.length) {
      const i=queue.pop();
      for(const n of [i-1,i+1,i-W,i+W,i-2,i+2,i-2*W,i+2*W]) if(found.delete(n)) {patch.add(n);queue.push(n);}
    }
    if(patch.size>best.size && facesForward([...patch],kind,W,top,unit,torn)) best=patch;
  }
  return best;
}

function tieBow(paint,chest,W,unit,[r,g,b]) {
  let top=Infinity, sum=0, count=0;
  for(const i of chest) top=Math.min(top,Math.floor(i/W));
  for(const i of chest) if(Math.floor(i/W)<top+unit*3) {sum+=i%W;count++;}
  const cx=sum/count, cy=top+unit*1.6, s=unit*3.1;
  paint.fillStyle='rgb('+[r,g,b]+')';
  paint.strokeStyle='#0c0b12';
  paint.lineWidth=unit*.35;
  for(const side of [-1,1]) {
    paint.beginPath();
    paint.moveTo(cx,cy);
    paint.lineTo(cx+side*s,cy-s*.58);
    paint.quadraticCurveTo(cx+side*s*1.15,cy,cx+side*s,cy+s*.58);
    paint.closePath();paint.fill();paint.stroke();
  }
  paint.beginPath();paint.arc(cx,cy,s*.24,0,Math.PI*2);paint.fill();paint.stroke();
}

function sewSkirt(paint,d,kind,arms,W,H,unit,outfit,floor) {
  const {flare,drop,folds,flowers,sparkle}=outfit.skirt;
  const left=new Float32Array(H).fill(W), right=new Float32Array(H).fill(-1);
  let waist=-1, hem=0;
  for(let y=0;y<H;y++) {
    let a=W, b=-1, n=0;
    for(let x=0;x<W;x++) if(kind[y*W+x]===0) {a=Math.min(a,x);b=x;n++;}
    if(n<unit*1.5) continue;
    if(waist<0) waist=y;
    hem=y;left[y]=a;right[y]=b;
  }
  if(waist<0) return;
  const end=Math.round(Math.min(H-unit*2,floor-unit*.6,hem+drop*unit)), length=Math.max(1,end-waist);
  // Cloth hangs from the hips, so it never narrows on the way down.
  let a=W, b=-1;
  const edge=[];
  for(let y=waist;y<=end;y++) {
    if(left[y]<W) {a=Math.min(a,left[y]);b=Math.max(b,right[y]);}
    const p=(y-waist)/length;
    edge.push([a,b,p]);
  }
  const spreadOut=p=>flare*unit*p**1.25*.5;
  const outline=[...edge.map(([l,,p],k)=>[l-spreadOut(p),waist+k]),
    ...Array.from({length:folds*2+1},(_,k)=>{
      const u=k/(folds*2), [l,r]=edge.at(-1), s=spreadOut(1);
      return [mix(l-s,r+s,u),end+Math.sin(k*Math.PI+.6)*unit*.8+Math.sin(u*Math.PI)*unit*1.3];
    }),
    ...edge.map(([,r,p],k)=>[r+spreadOut(p),waist+k]).reverse()];
  // Hands, arms and sash stay in front of it.
  const front=document.createElement('canvas');
  front.width=W;front.height=H;
  const keep=front.getContext('2d'), save=keep.createImageData(W,H);
  const armY=Math.round(unit*.8);
  for(let y=Math.max(armY,waist-armY*2);y<H-armY;y++) for(let x=1;x<W-1;x++) {
    const i=y*W+x;
    if(d[i*4+3]<60) continue;
    if(kind[i]===0 || kind[i]===3 && !arms[i]) continue;
    let near=false;
    for(let dy=-armY;dy<=armY && !near;dy+=armY) for(let dx=-armY;dx<=armY;dx+=armY) {
      const n=i+dy*W+dx;
      if(arms[n] || kind[n]===1 || kind[n]===2) {near=true;break;}
    }
    if(!near) continue;
    save.data.set(d.subarray(i*4,i*4+4),i*4);
  }
  keep.putImageData(save,0,0);
  const [r,g,bl]=outfit.trousers;
  const tone=(s,o=1)=>'rgba('+[r*s,g*s,bl*s].map(v=>Math.round(Math.min(255,v)))+','+o+')';
  paint.save();
  paint.beginPath();
  outline.forEach(([px,py],k)=>k ? paint.lineTo(px,py) : paint.moveTo(px,py));
  paint.closePath();
  const fall=paint.createLinearGradient(0,waist,0,end);
  fall.addColorStop(0,tone(.82));fall.addColorStop(.35,tone(1.02));fall.addColorStop(1,tone(.9));
  paint.fillStyle=fall;
  paint.fill();
  paint.save();
  paint.clip();
  const [l1,r1]=edge.at(-1), s1=spreadOut(1), [l0,r0]=edge[0];
  for(let k=0;k<folds;k++) {
    const u=(k+.5)/folds, from=mix(l0,r0,u), to=mix(l1-s1,r1+s1,u), wide=(r1-l1+2*s1)/folds*.52;
    paint.beginPath();
    paint.moveTo(from,waist);
    paint.quadraticCurveTo(mix(from,to,.4)+unit,waist+length*.5,to+wide,end+unit*3);
    paint.lineTo(to-wide*.15,end+unit*3);
    paint.closePath();
    paint.fillStyle=tone(.55,.34);
    paint.fill();
    paint.beginPath();
    paint.moveTo(from-unit*.6,waist+length*.2);
    paint.quadraticCurveTo(mix(from,to,.5)-unit*1.2,waist+length*.6,to-wide*.55,end+unit*3);
    paint.strokeStyle=tone(1.32,.42);
    paint.lineWidth=unit*.9;
    paint.stroke();
  }
  if(flowers) for(let k=0;k<26;k++) {
    const u=(k*.618)%1, v=.1+((k*.414)%1)*.86;
    const px=mix(mix(l0,l1-s1,v),mix(r0,r1+s1,v),u), py=waist+length*v;
    paint.fillStyle=flowers[k%flowers.length];
    for(let petal=0;petal<5;petal++) {
      paint.beginPath();
      paint.arc(px+Math.cos(petal*1.257)*unit*.75,py+Math.sin(petal*1.257)*unit*.75,unit*.55,0,Math.PI*2);
      paint.fill();
    }
  }
  if(sparkle) for(let k=0;k<44;k++) {
    const u=(k*.618)%1, v=((k*.732)%1)**.7;
    paint.fillStyle=sparkle;
    paint.globalAlpha=.35+.5*((k*.37)%1);
    paint.beginPath();
    paint.arc(mix(mix(l0,l1-s1,v),mix(r0,r1+s1,v),u),waist+length*v,unit*.34,0,Math.PI*2);
    paint.fill();
  }
  paint.restore();
  paint.beginPath();
  outline.forEach(([px,py],k)=>k ? paint.lineTo(px,py) : paint.moveTo(px,py));
  paint.closePath();
  paint.strokeStyle='rgba(44,24,26,.82)';
  paint.lineWidth=unit*.75;
  paint.lineJoin='round';
  paint.stroke();
  paint.restore();
  paint.drawImage(front,0,0);
}
