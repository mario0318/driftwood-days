'use strict';

function drawProp(ctx, kind, x, y, scale = 1, angle = 0, opacity = 1, phase = 0, eaten = 0, right = false) {
  if (!kind || opacity <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const fire=kind==='fire' || kind==='flames';
  if(!fire) ctx.rotate(angle);
  ctx.scale(scale, Math.abs(scale));
  ctx.globalAlpha *= opacity;
  // `eaten` tells how much of a pumpkin's face is still to be cut, how far a fire has burned down, and in the wind only its flames lean.
  if (fire && drawFire(ctx,phase,1-eaten,angle*Math.sign(scale),kind==='fire')) {
    ctx.restore();
    return;
  }
  if (renderPaintedObject(ctx,eaten ? kind==='pumpkin' ? carvedPumpkin(pumpkinFace.length-eaten) : bitten(kind,eaten,right) : kind,phase)) {
    ctx.restore();
    return;
  }
  ctx.lineCap = ctx.lineJoin = 'round';
  if (keepsakeArt[kind]) {
    keepsakeArt[kind](ctx,phase);
    ctx.restore();
    return;
  }
  const ink = '#26303a';
  function shape(points, color, stroke = ink) {
    ctx.beginPath();
    points.forEach(([a,b], i) => i ? ctx.lineTo(a,b) : ctx.moveTo(a,b));
    if (color) { ctx.closePath(); ctx.fillStyle = color; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.4; ctx.stroke(); }
  }
  function shade([ax,ay,bx,by],...colors) {
    const tone=ctx.createLinearGradient(ax,ay,bx,by);
    colors.forEach((color,i)=>tone.addColorStop(i/(colors.length-1),color));
    return tone;
  }
  function oval(x, y, w, h, color, stroke = ink) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    if (stroke) { ctx.lineWidth = 1.25; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  // Loose sand or smoke: billows that thin out toward their edges, never flat discs.
  function cloud(billows,rgb,strength) {
    for(const [x,y,w,h] of billows) {
      ctx.save();ctx.translate(x,y);ctx.scale(w,h);
      const soft=ctx.createRadialGradient(0,0,0,0,0,1);
      soft.addColorStop(0,`rgba(${rgb},${strength})`);soft.addColorStop(.45,`rgba(${rgb},${strength*.62})`);soft.addColorStop(1,`rgba(${rgb},0)`);
      ctx.beginPath();ctx.ellipse(0,0,1,1,0,0,Math.PI*2);ctx.fillStyle=soft;ctx.fill();ctx.restore();
    }
  }
  const rect = (x,y,w,h,color) => shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]], color);
  switch (kind) {
    // These objects are painted only, with no flat-color substitute.
    case 'fire-ring': case 'fuel-can': case 'flashlight': case 'batteries':
    case 'disco-ball': case 'light-jar': case 'fire-drill': case 'matchbox': case 'kindling': break;
    case 'bobber':
      oval(0,0,3.4,4.3,'#e98b5a'); break;
    case 'splash':
      // A low crown of foam with loose drops above it.
      for(let i=0;i<15;i++) {
        const fan=(i-7)/7, high=1-fan*fan*.72, loose=i%3;
        const reach=(9+loose*5+(i*7%4)*1.6)*high;
        oval(fan*(13+loose*2.4),-reach,2.1-loose*.45,2.7-loose*.5,loose===2?'#f4fffbc8':'#e2f7f2b0',null);
      }
      for(let i=0;i<9;i++) {
        const fan=(i-4)/4;
        oval(fan*14,1-(1-fan*fan)*(3.6+i%2*1.6),4.4,3.4-Math.abs(fan)*1.2,'#f1fffab8',null);
      }
      oval(0,2.4,19,2.6,'#dcf7ef88',null); break;
    case 'gull-rest':
      ctx.beginPath();ctx.moveTo(-1,4);ctx.lineTo(-1,10);ctx.moveTo(3,4);ctx.lineTo(3,10);
      ctx.strokeStyle='#d98a3c';ctx.lineWidth=1.3;ctx.stroke();
      shape([[-9,-1],[-17,-4],[-15,1],[-8,4]],'#59636d');
      oval(0,-1,10,5.8,'#fbf6ea');
      shape([[6,-4],[-3,-6],[-13,-2],[-4,2.5],[4,1]],'#aab4bd');
      oval(8,-9,4.7,4.4,'#fbf6ea');
      shape([[12,-10],[17.5,-8],[12,-7]],'#efae53');
      oval(9.4,-10,.8,.9,ink,null); break;
    case 'drop':
      // A drop is round below and drawn out above, with the light in it.
      ctx.beginPath();ctx.moveTo(0,-5);ctx.bezierCurveTo(.5,-2.8,2.1,-1.6,2.1,.6);ctx.arc(0,.6,2.1,0,Math.PI);ctx.bezierCurveTo(-2.1,-1.6,-.5,-2.8,0,-5);
      ctx.fillStyle='#a9dcec';ctx.fill();ctx.strokeStyle='#4f93ad';ctx.lineWidth=.6;ctx.stroke();
      oval(-.7,.5,.6,1,'#f4fdff',null); break;
    case 'dust':
      cloud([[-14,0,8,4],[-7,-4,9,5.5],[0,-2,11,6],[7,-6,9,5.5],[14,-1,8,4],[2,-8,7,4.5]],'244,218,164',.62);
      break;
    case 'puff':
      cloud([[-5,1,9,6.5],[4,-3,10.5,8],[9,3,7,5.5],[-1,-3,7,5]],'226,228,222',.72); break;
    case 'zzz':
      // One small letter, as if brushed on. The soft edge keeps it readable over sand and foam.
      ctx.lineCap=ctx.lineJoin='round';
      for(const [color,weight] of [['#2b3b50b0',3.5],['#fff6df',1.7]]) {
        ctx.beginPath();
        ctx.moveTo(-3.6,-3.7);ctx.quadraticCurveTo(0,-4.5,3.7,-4);ctx.lineTo(-3.8,3.9);ctx.quadraticCurveTo(0,3.2,4.2,3.6);
        ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
      }
      break;
    case 'bang':
      shape([[-2.5,-17],[2.5,-17],[1.4,-5],[-1.4,-5]],'#ffd75e'); oval(0,-.5,2,2,'#ffd75e'); break;
    case 'card-heart':
    case 'heart':
      shape([[0,7],[-8,-1],[-7,-6],[-3,-7],[0,-3],[3,-7],[7,-6],[8,-1]],'#e5564f'); break;
    case 'sign':
      rect(-2,-12,4,26,'#8a6040');
      shape([[-19,-29],[18,-31],[20,-13],[-18,-11]],'#c79a62');
      shape([[-10,-25],[10,-16]],null,'#b23f35');shape([[10,-25],[-10,-16]],null,'#b23f35'); break;
    case 'boat':
      shape([[-7,-3],[0,-16],[7,-3]],'#f4e2bb'); shape([[-15,-5],[15,-5],[9,6],[-9,6]],'#fff5dc'); break;
    case 'egg':
      oval(0,-1,5,6.5,'#f6ead2'); oval(-1.5,-3,1.2,1.5,'#ffffff',null); break;
    case 'crown':
      shape([[-10,3],[-12,-8],[-5,-2],[0,-11],[5,-2],[12,-8],[10,3]],'#f2c94f');
      oval(0,0,1.8,1.8,'#d2573f',null); break;
    case 'cup':
      shape([[-7,-5],[7,-5],[5,6],[-5,6]],'#8d5c3b'); oval(0,-5,7,2.2,'#f5e8cd'); break;
    case 'raincloud': {
      const base=ctx.globalAlpha;
      ctx.strokeStyle='#bfe2ec'; ctx.lineWidth=1.3;
      for(let i=0;i<9;i++) {
        const fall=(phase*.16+i*.37)%1;
        ctx.globalAlpha=base*.75*(1-fall*.5);
        ctx.beginPath();ctx.moveTo(-19+i*4.7,8+fall*88);ctx.lineTo(-20+i*4.7,15+fall*88);ctx.stroke();
      }
      ctx.globalAlpha=base;
      oval(-15,2,13,9,'#7d8b98');oval(14,3,14,8,'#7d8b98');oval(0,-5,17,12,'#8e9ca8');
      oval(0,4,24,6,'#8391a0',null); break;
    }
    case 'spray':
      for(let i=0;i<13;i++) {
        const rise=(phase*.11+i/13)%1, side=(i%5-2)*(3+rise*11);
        oval(side*rise,-70*Math.sin(rise*2.1)-2,2.6-rise,3.6-rise*1.4,'#e6fbf7d0',null);
      }
      break;
    case 'beam': {
      const light=ctx.createLinearGradient(0,0,0,150);
      light.addColorStop(0,'rgba(200,255,200,.62)');light.addColorStop(1,'rgba(170,255,190,.10)');
      shape([[-7,0],[7,0],[31,150],[-31,150]],light,null); break;
    }
    case 'burst':
      for(let i=0;i<22;i++) {
        const turn=i*Math.PI/11, reach=i%2?30:20;
        const tint=['#ffe08a','#ff8f74','#9fe6ff','#d6a6ff'][(i+Math.round(phase/80))%4];
        const [cos,sin]=[Math.cos(turn)*reach,Math.sin(turn)*reach];
        shape([[cos*.55,sin*.55],[cos,sin]],null,tint);
        oval(cos,sin,1.6,1.6,tint,null);
      }
      break;
    case 'spark': {
      const halo=ctx.createRadialGradient(0,0,0,0,0,11);
      halo.addColorStop(0,'rgba(255,240,150,.95)');halo.addColorStop(.25,'rgba(220,255,140,.5)');halo.addColorStop(1,'rgba(200,255,140,0)');
      ctx.globalAlpha*=.75+.25*Math.sin(phase*.5);
      oval(0,0,11,11,halo,null); break;
    }
    case 'flame': {
      const halo=ctx.createRadialGradient(0,0,0,0,0,40);
      halo.addColorStop(0,'rgba(255,190,96,.55)');halo.addColorStop(1,'rgba(255,170,80,0)');
      ctx.globalAlpha*=.85+.15*Math.sin(phase*1.3);
      oval(0,0,40,36,halo,null); break;
    }
    case 'shine': {
      const halo=ctx.createRadialGradient(0,0,0,0,0,40);
      halo.addColorStop(0,'rgba(150,255,224,.5)');halo.addColorStop(.45,'rgba(130,255,222,.2)');
      halo.addColorStop(1,'rgba(120,255,220,0)');
      ctx.scale(1,.4);
      oval(0,0,40,40,halo,null); break;
    }
    case 'egg-red': case 'egg-blue': case 'egg-gold': {
      const [shell,band]={'egg-red':['#e8776d','#ffe6b8'],'egg-blue':['#6fb3d9','#fff3d2'],'egg-gold':['#f0c350','#c65d7b']}[kind];
      oval(0,-1,6,7.8,shell);
      shape([[-5.3,-2],[-2.6,.6],[0,-2],[2.6,.6],[5.3,-2]],null,band);
      oval(-2,-5,1.2,1.5,'#ffffffb0',null); break;
    }
    case 'shamrock':
      shape([[0,0],[1.5,9]],null,'#2f6b3a');
      for(const turn of [-2.2,-.95,-1.57-1.57,-1.57+1.57]) {
        const leafX=Math.cos(turn)*5, leafY=Math.sin(turn)*5-1;
        oval(leafX,leafY,3.7,3.5,'#4fa04d','#2c5f36');
      }
      break;
    case 'green-hat':
      // A felt top hat for St Patrick's, shaded like the painted props around it.
      oval(0,0,12.4,2.9,shade([-12,0,12,0],'#2c6a38','#5fae63','#1f4d2b'),null);
      oval(0,-.5,11.6,2.2,shade([-11,0,11,0],'#3c8047','#78c279','#2a6337'),null);
      shape([[-7.4,-13.2],[7.4,-13.2],[6.5,-1],[3,.2],[-3,.2],[-6.5,-1]],
        shade([-7,0,7,0],'#2b6a37','#62b166','#1c4827'),null);
      oval(0,-13.2,7.4,1.7,shade([-7,0,7,0],'#3f8549','#7fc97f','#2d6a39'),null);
      shape([[-6.9,-5.4],[6.9,-5.4],[6.5,-1.4],[3,-.3],[-3,-.3],[-6.5,-1.4]],
        shade([-7,0,7,0],'#1d1a17','#4a4038','#141210'),null);
      shape([[-2.6,-5.5],[2.6,-5.5],[2.6,-.6],[-2.6,-.6]],shade([-2,-5,2,0],'#ffe89a','#e0aa36','#8f6116'),null);
      shape([[-1.4,-4.3],[1.4,-4.3],[1.4,-1.8],[-1.4,-1.8]],'#2a241e',null); break;
    case 'pancake':
      oval(0,1.5,10.4,4.5,shade([-10,0,10,0],'#8a4c1f','#b8732f','#6d3a17'),null);
      oval(0,0,10.3,4.1,shade([-8,-3,8,3],'#f0c377','#d08f43','#a5622a'),null);
      oval(-.4,-.3,8,2.9,shade([-7,-2,7,2],'#d99a4c','#b9702f','#9a5826'),null);
      for(const [a,b,r] of [[-5,-.6,.8],[-2.4,.9,.6],[1.2,-1.2,.7],[3.8,.5,.9],[5.6,-.8,.5],[-.6,.1,.5]])
        oval(a,b,r,r*.45,'#84461d99',null);
      shape([[-1.9,-1.4],[1.2,-2.1],[2.6,-1],[-.4,-.2]],'#fff0a8',null); break;
    case 'santa-hat':
      shape([[-10,0],[-6,-12],[4,-17],[14,-9],[9,-8],[10,0]],'#cf3f3c');
      oval(14.5,-7.5,3.4,3.4,'#fffaf0'); rect(-12,-3,24,5.5,'#fffaf0'); break;
    case 'coin':
      oval(0,0,5,5,'#f2c94f'); oval(0,0,2.8,2.8,'#f9e08a','#b98a2c'); break;
    case 'gift':
      rect(-10,-14,20,15,'#c8403e'); rect(-11.5,-17,23,5,'#d9534d');
      rect(-2,-17,4,18,'#f4d675');
      oval(-4.5,-19.5,4.4,2.7,'#f4d675'); oval(4.5,-19.5,4.4,2.7,'#f4d675'); break;
    case 'pie':
      oval(0,0,13,4.6,'#b9763b'); oval(0,-2,11.5,3.6,'#d98a3f'); oval(0,-3.4,3,1.5,'#fff6e3',null); break;
    case 'jet-engine':
      // Lies on its side with the hot end toward him.
      shape([[-6,-36],[4,-50],[22,-47],[20,-35]],'#8b97a1');
      shape([[-46,-25],[-28,-31],[-28,-7],[-46,-12]],'#6b5a52');
      oval(-46,-18.5,3.6,7,'#ff9a4a');
      shape([[-30,-35],[-8,-40],[26,-41],[38,-38],[38,0],[26,3],[-8,2],[-30,-3]],'#dfe5e8');
      shape([[-8,-40],[2,-40.5],[2,2.4],[-8,2]],'#c94d42');
      shape([[14,-30],[24,-28]],null,'#8b97a1');shape([[12,-12],[26,-14]],null,'#8b97a1');
      oval(38,-19,8.5,20,'#aeb9c1'); oval(39,-19,6.2,16,'#3b4650');
      for(let i=0;i<10;i++) {
        const turn=i*Math.PI/5;
        shape([[39,-19],[39+Math.cos(turn)*5.4,-19+Math.sin(turn)*14.5]],null,'#93a1ab');
      }
      oval(39,-19,2.3,4.2,'#e6ebed'); break;
    case 'satellite':
      for(const side of [-1,1]) {
        shape([[side*12,-20],[side*18,-21]],null);
        shape([[side*18,-31],[side*48,-35],[side*48,-15],[side*18,-11]],'#3d68a8');
        for(const k of [.33,.66]) shape([[side*(18+30*k),-31-4*k],[side*(18+30*k),-11-4*k]],null,'#9cc0e8');
        shape([[side*18,-21],[side*48,-25]],null,'#9cc0e8');
      }
      rect(-12,-34,24,32,'#d9a945'); shape([[-12,-23],[12,-26]],null,'#9c742b'); shape([[-12,-12],[12,-10]],null,'#9c742b');
      oval(0,-18,4.2,4.2,'#26303a'); oval(-1,-19,1.4,1.4,'#9fe6ff',null);
      shape([[0,-34],[0,-42]],null); shape([[-12,-48],[12,-48],[6,-41],[-6,-41]],'#eef1ee');
      shape([[0,-46],[0,-58]],null); oval(0,-59,2.2,2.2,Math.sin(phase*.6)>0?'#ff5b4d':'#8a3733'); break;
    case 'piano':
      shape([[-27,-19],[-24,0]],null);shape([[30,-19],[28,0]],null);shape([[4,-19],[4,2]],null);
      for(const foot of [-24,28,4]) oval(foot,foot===4?2:0,2.4,1.8,'#d7a544');
      shape([[-12,-35],[12,-68],[40,-60],[35,-35]],'#3a2a2c'); shape([[22,-36],[24,-61]],null,'#d7a544');
      shape([[-34,-34],[34,-36],[38,-30],[36,-18],[-30,-18],[-34,-22]],'#4d3336');
      shape([[-30,-31],[30,-33]],null,'#8d5f5c');
      shape([[-43,-31],[-24,-31],[-24,-24],[-43,-24]],'#fffaf0');
      for(let i=0;i<4;i++) rect(-40.5+i*4.4,-31,1.5,3.6,'#26303a');
      shape([[-44,-24],[-24,-24],[-24,-19],[-41,-19]],'#4d3336'); break;
    case 'stool':
      shape([[-7,-13],[-9,0]],null);shape([[7,-13],[9,0]],null);shape([[0,-13],[0,2]],null);
      oval(0,-14,11,4,'#b23f45'); break;
    case 'periscope':
      rect(-4.5,-58,9,60,'#6f8a80'); shape([[-4.5,-38],[4.5,-38]],null);shape([[-4.5,-20],[4.5,-20]],null);
      shape([[-18,-70],[2,-71],[7,-64],[5,-54],[-18,-56]],'#7f9c90');
      oval(-18,-63,3.4,7,'#26303a'); oval(-18.6,-64,1.8,4.2,'#9fe6ff',null); oval(-18.8,-66,.8,1.3,'#ffffff',null);
      for(const [a,b,w] of [[0,1,10],[-6,2.4,6],[7,2.8,6]]) oval(a,b,w,2.4,'#f1fffad0',null);
      break;
    case 'tentacle': {
      // Grows out of the water from its base and curls over to the left.
      const spine=Array.from({length:17},(_,i)=>{
        const k=i/16, sway=Math.sin(phase*.16+k*3)*4*k;
        return [Math.sin(k*2.3)*13-k**3*46+sway,-104*Math.sin(k*1.95)/.98,9.5*(1-k)+2.2];
      });
      const edge=side=>spine.map(([a,b,half],i)=>{
        const [c,d]=spine[Math.min(16,i+1)],[e,f]=spine[Math.max(0,i-1)], long=Math.hypot(c-e,d-f) || 1;
        return [a-side*(d-f)/long*half,b+side*(c-e)/long*half];
      });
      shape([...edge(1),...edge(-1).reverse()],'#a8517d');
      edge(-1).forEach(([a,b],i)=>{
        if(i%2 && i<15) oval(mix(a,spine[i][0],.35),mix(b,spine[i][1],.35),spine[i][2]*.27,spine[i][2]*.27,'#f1bfd0','#7b3358');
      });
      for(const [a,b,w] of [[0,0,15],[-9,2,8],[10,2.4,8]]) oval(a,b,w,3.2,'#f1fffad0',null);
      break;
    }
    case 'wizard':
      shape([[18,-52],[24,0]],null,'#6a4435');
      shape([[-8,-50],[9,-50],[19,-2],[13,2],[-15,2],[-19,-2]],'#5a4a9c');
      shape([[-15,-9],[15,-9]],null,'#f2c94f');
      for(const [a,b] of [[7,-32],[10,-18],[-9,-16],[2,-24]]) oval(a,b,1.5,1.5,'#f2c94f',null);
      shape([[-4,-46],[-24,-41],[-23,-33],[-2,-35]],'#6b5ab0'); oval(-24,-37,3.2,3.2,'#f0b98e');
      shape([[-25,-14],[-23,-62]],null,'#8a6040'); oval(-23,-65,4.4,4.4,'#9fe6ff');
      oval(-1,-57,8.5,8.5,'#f0b98e'); oval(-10,-57,3.4,2.6,'#e59a78');
      oval(-5,-60,1.2,1.5,ink,null); shape([[-8,-63.5],[-2,-64.5]],null,'#f3f1ea');
      shape([[-9,-54],[6,-51],[5,-40],[-5,-25],[-11,-40]],'#f3f1ea'); shape([[-6,-47],[-5,-33]],null,'#c6c9c6');
      shape([[-13,-64],[13,-66],[6,-80],[12,-97],[-2,-84]],'#5a4a9c'); oval(0,-65,16,3.2,'#6b5ab0');
      oval(2,-75,1.7,1.7,'#f2c94f',null); break;
    case 'wizard-hat':
      shape([[-11,0],[-4,-19],[9,-33],[6,-16],[12,-1]],'#5a4a9c'); oval(0,0,16,3.4,'#6b5ab0');
      oval(0,-9,1.8,1.8,'#f2c94f',null); oval(3,-19,1.4,1.4,'#f2c94f',null); break;
    case 'nightcap':
      shape([[-10,0],[-7,-10],[2,-15],[15,-10],[19,1],[12,-4],[10,0]],'#7fb2dc');
      shape([[-4,-12],[-2,-2]],null,'#f4f0e2');shape([[4,-14],[6,-3]],null,'#f4f0e2');
      oval(19,3,3.2,3.2,'#f4f0e2'); rect(-11,-3,22,4.6,'#f4f0e2'); break;
    case 'antennae':
      shape([[-10,2],[0,-2],[10,2]],null,'#c65d7b');
      for(const side of [-1,1]) {
        const bob=Math.sin(phase*.7+side)*1.6;
        shape([[side*5,0],[side*8,-4],[side*5.5,-7],[side*8+bob,-13]],null,'#2f5a38');
        oval(side*8+bob,-15,3.4,3.4,'#8fe08a');
      }
      break;
    case 'straw-hat':
      oval(0,1,14,3.5,'#bd904d');
      shape([[-9,0],[-7,-7],[-3,-10],[5,-10],[8,-5],[9,0]],'#d4a55c');
      shape([[-8,-2],[-3,-1],[6,-2],[8,-4]],null,'#8b4738');
      shape([[-9,2],[0,3],[10,1]],null,'#edbf78');
      break;
    case 'fish':
      shape([[-8,0],[-17,-7],[-17,7]], '#eaa95d');
      oval(1,0,11,6,'#76c8b7'); oval(7,-2,1.5,1.5,ink,null); break;
    case 'boot':
      shape([[-11,-14],[1,-14],[2,-3],[12,0],[14,7],[-11,7]], '#735146'); break;
    case 'book':
      shape([[-15,-8],[0,-4],[15,-8],[15,6],[0,11],[-15,6]], '#f5dfab');
      shape([[0,-3],[0,10]], null, '#996954'); break;
    case 'cake':
      oval(0,2,10,4.5,'#ae6837'); oval(0,0,10,4,'#daa15a','#754335');
      oval(-3,-1,1.1,.7,'#8f5032',null); oval(4,1,1,.6,'#8f5032',null); break;
    case 'bird':
      shape([[-15,2],[-26,-7+Math.sin(phase)*12],[-4,-4],[4,-4],[23,-7+Math.sin(phase+.4)*12],[13,2],[0,6]], '#fff2db');
      shape([[12,-1],[20,0],[13,3]], '#efae53'); break;
    case 'paper':
    case 'cloth':
    case 'sail':
      shape([[-13,-10],[14,-8],[10,10],[-14,7]], kind === 'cloth' ? '#c75b46' : '#fff0cc');
      shape([[-7,-5],[5,-4],[4,3]], null, '#b89069'); break;
    case 'rod':
      shape([[-9,5],[10,-16],[29,-23]], null, '#5d4136'); break;
    case 'hammer':
    case 'baton':
      shape([[-8,10],[8,-12]], null, '#6a4435');
      if (kind === 'hammer') rect(1,-16,18,7,'#8fa1a1');
      break;
    case 'plank':
      rect(-19,-4,38,8,'#be8752'); shape([[-15,1],[14,-1]],null,'#79503e'); break;
    case 'coconut':
      oval(0,0,8,7,'#915d3b'); oval(2,-3,3,1.8,'#d49a60',null); break;
    case 'pebble':
      shape([[-8,3],[-5,-4],[1,-6],[7,-3],[10,3],[3,5],[-5,5]],'#a6886b'); break;
    case 'bottle':
      shape([[-6,9],[-7,-3],[-3,-8],[-3,-14],[3,-14],[3,-8],[7,-3],[6,9]], '#71ad89');
      rect(-3,-16,6,4,'#e2b27a'); rect(-5,-1,10,5,'#efe1ad'); break;
    case 'shell':
      shape([[-10,-2],[0,-8],[9,-5],[12,1],[4,7],[-8,5]], '#efad87');
      shape([[-3,-5],[0,4],[5,-4]],null,'#b87268'); break;
    case 'notes':
      oval(-4,6,4,2.8,'#ffe8a2'); oval(7,3,4,2.8,'#ffe8a2');
      shape([[0,6],[0,-7],[11,-10],[11,3]],null,'#ffe8a2'); break;
    case 'spool':
      oval(0,0,7,5,'#da8452'); break;
    case 'kite':
      shape([[0,-20],[18,-4],[0,19],[-18,-4]], '#da644b');
      shape([[0,-20],[0,19],[-18,-4]], '#f4c969');
      shape([[0,19],[-5,27],[3,34],[-4,42]],null,'#f5d28a'); break;
    case 'pan':
      oval(0,0,14,5,'#414b50'); shape([[11,1],[23,4]],null,'#593a2f'); break;
    case 'flames': case 'fire':
      shape([[-13,7],[-7,-6],[-3,-2],[3,-18],[10,-5],[12,7]], '#ec7049');
      shape([[-6,7],[2,-6],[6,7]], '#ffcf68',null); break;
    case 'crab':
      for(let i=0;i<3;i++) {
        const step=Math.sin(phase+i*2.1)*3;
        shape([[-5-i*2,2],[-10-i*2+step,4],[-12-i*2+step,8-Math.max(0,step)]],null,'#963d36');
        shape([[5+i*2,2],[10+i*2+step,4],[12+i*2+step,8+Math.min(0,step)]],null,'#963d36');
      }
      oval(0,0,11,6,'#d96343'); oval(-12,-5-Math.sin(phase*.6)*3,5,4,'#e77952');
      oval(12,-5+Math.sin(phase*.6)*3,5,4,'#e77952');
      oval(-3,-4,1.8,2,'#fff1cb'); oval(3,-4,1.8,2,'#fff1cb'); break;
    case 'bucket':
      shape([[-10,-8],[10,-8],[7,9],[-7,9]], '#bd7154'); oval(0,-8,10,3,'#f6cf89'); break;
    case 'castle':
      shape([[-26,11],[-24,-7],[-17,-7],[-17,-2],[-12,-2],[-12,-17],
        [-5,-17],[-5,-12],[4,-12],[4,-17],[12,-17],[12,-2],[18,-2],[18,-7],[24,-7],[26,11]], '#deb578');
      oval(0,10,5,7,'#9e7652',null); break;
    case 'flag':
      shape([[-5,16],[-5,-15],[18,-11],[12,-4],[-5,-4]], '#ce5c4a'); break;
    case 'flagpole':
      shape([[-5,16],[-5,-16]],null,'#795335'); break;
    case 'radio-body':
    case 'radio':
      rect(-14,-9,28,17,'#916050'); rect(-10,-5,13,7,'#eab67a'); oval(8,1,2,2,'#ffda88');
      if(kind==='radio') shape([[10,-9],[17,-21]],null);
      break;
    case 'scope':
      shape([[-12,-2],[12,-6],[12,6],[-12,2]], '#cf9c58'); break;
    case 'ship':
      shape([[-30,4],[29,4],[17,13],[-21,13]], '#526578');
      rect(-16,-4,30,8,'#efdec0'); rect(-3,-10,5,6,'#c27358'); break;
    case 'ufo':
      oval(0,-6,12,9,'#b9dec6'); oval(0,1,24,7,'#658a8b'); oval(0,4,12,3,'#aff7bb'); break;
    case 'fin':
      shape([[-17,6],[4,-19],[11,5]], '#507987'); break;
    case 'whale':
      oval(0,0,25,11,'#5b8897'); shape([[-20,1],[-36,-11],[-35,3],[-24,8]], '#5b8897');
      oval(17,-3,1.4,1.4,ink,null); break;
    case 'turtle':
      oval(-10,4,5,2.5,'#6b9267'); oval(10,4,5,2.5,'#6b9267');
      oval(14,-1,5,3.5,'#78a173'); oval(16,-2,1.2,1.2,ink,null);
      oval(0,0,13,8,'#5b7f58');
      shape([[-7,-3],[0,-6],[7,-3],[5,3],[-5,3]], '#849c66');
      break;
    case 'chess':
      rect(-13,-4,26,8,'#c89260');
      for(let i=0;i<4;i++) rect(-13+i*6.5,-4+(i%2)*4,6.5,4,'#735147');
      break;
    case 'jelly':
      for(let i=-1;i<=1;i++) shape([[i*5,4],[i*6-2,10],[i*7,16]],null,'#e2a2bf');
      oval(0,0,13,7,'#f6bdba'); break;
    case 'lamp':
      rect(-7,-9,14,17,'#8f5943'); rect(-4,-6,8,11,'#ffd484'); break;
    // What he stakes a rope down with.
    case 'peg':
      shape([[-1.9,-6.6],[1.7,-7.2],[1.5,2.5],[.1,6],[-1.5,2.7]],'#a87947','#4b3220');
      break;
    case 'pumpkin':
      oval(0,0,13,9,'#ee9349'); shape([[0,-9],[2,-14]],null,'#606b47');
      shape([[-8,-2],[-5,-5],[-2,-1]],ink,null); shape([[2,-1],[5,-5],[8,-2]],ink,null);
      break;
    case 'star':
      shape([[0,-11],[3,-3],[10,0],[3,3],[0,11],[-3,3],[-10,0],[-3,-3]], '#ffe3a3'); break;
  }
  ctx.restore();
}

// A pawn stands on y.
function drawPawn(ctx,x,y,color) {
  ctx.save();ctx.translate(x,y);
  ctx.beginPath();
  ctx.moveTo(-2.7,.6);ctx.quadraticCurveTo(-2.7,-1,-1.5,-1.3);ctx.lineTo(-.9,-3.6);ctx.arc(0,-5,1.75,2.2,.95);
  ctx.lineTo(1.5,-1.3);ctx.quadraticCurveTo(2.7,-1,2.7,.6);ctx.closePath();
  ctx.fillStyle=color;ctx.strokeStyle='#26222c';ctx.lineWidth=.8;ctx.lineJoin='round';ctx.stroke();ctx.fill();
  ctx.restore();
}
