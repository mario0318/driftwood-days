'use strict';

// The sea is the painting seen through moving waves. Waves live on a flat sea in
// perspective, so they bunch up toward the horizon. They bend the painting only where
// there is room to, which keeps the rocks, palm and sand perfectly still.
const seaTop=253, seaHeight=287;
const seaSolids=[
  [[117,326],[125,319],[138,315],[139,302],[152,309],[155,298],[162,299],[166,307],[173,303],[173,313],[180,312],
    [212,313],[218,309],[222,313],[232,310],
    [235,314],[229,319],[241,318],[249,327],[243,332],[255,331],[263,338],[272,343],[260,348],[100,362],[88,362],
    [100,349],[108,340],[120,337],[126,331]],
  [[671,345],[676,338],[685,335.5],[693,338.5],[700,335],[709,330],[719,328.5],[728,330.5],[735,335],[738,345],[746,343],
    [751,349],[754,358],[700,352]],
];
// Wavelength, heading away from straight at the viewer, and steepness.
const seaWaves=[[430,.12,.62],[310,-.34,.60],[225,.46,.56],[160,-.16,.56],[112,.62,.50],[78,-.55,.46],[54,.25,.42],[37,-.8,.36]]
  .map(([length,angle,steep])=>{
    const k=Math.PI*2/length;
    return {x:Math.sin(angle)*k,z:Math.cos(angle)*k,steep,pace:.79*Math.sqrt(430/length)};
  });

const seaVertex=`#version 300 es
in vec2 corner; out vec2 at;
void main(){at=vec2(corner.x*960.,253.+corner.y*287.);gl_Position=vec4(corner.x*2.-1.,1.-corner.y*2.,0.,1.);}`;
const seaFragment=`#version 300 es
precision highp float;
in vec2 at; out vec4 color;
uniform sampler2D painting, shore;
uniform vec4 waves[8];
uniform float phase[8];
uniform float wind, clear, drift, surf;
uniform vec4 hue, gleam, path; uniform vec3 shine;
float hash(vec2 p){p=mod(p,256.);p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
// One layer of noise shows its square cells where it is spread wide. Turned, bent and with a finer layer in it it looks like foam.
float froth(vec2 p){p=mat2(.82,.57,-.57,.82)*p;p+=1.3*(vec2(noise(p*1.3+5.),noise(p*1.3+37.))-.5);return noise(p)*.62+noise(mat2(.6,.8,-.8,.6)*p*2.3+11.)*.38;}
void main(){
  float depth=(at.y-253.)/287.;
  vec4 map=texture(shore,vec2(at.x/960.,depth));
  float room=map.r*60., solid=map.g*60., beach=(map.b-.5)*100., reach=map.a;
  float far=1364./(depth+.09);
  vec2 scale=vec2(far/1251.,far/((depth+.09)*287.));
  vec2 sea=vec2((at.x-480.)*scale.x,far);
  vec2 slope=vec2(0.), lean=vec2(0.); float crest=0.;
  for(int i=0;i<8;i++){
    float angle=dot(waves[i].xy,sea)+phase[i];
    float tight=length(waves[i].xy*scale), seen=1.-smoothstep(.55,1.7,tight);
    vec2 tip=normalize(waves[i].xy)*cos(angle)*waves[i].z*seen;
    slope+=tip;
    // Short waves bend the picture less, or they would smear it into bars.
    lean+=tip/(1.+14.*tight*tight);
    crest+=sin(angle)*waves[i].z*seen;
  }
  float calm=smoothstep(0.,15.,room);
  float force=(.55+.75*wind)*calm;
  vec2 bend=lean*vec2(1.5,.8)*(.5+6.2*depth)*force;
  bend*=min(1.,room*.55/max(length(bend),.001));
  vec2 from=at+bend; from.y=max(from.y,253.6);
  vec3 water=texture(painting,from/vec2(960.,540.)).rgb;
  // Still water right beside something solid is picked out by its blue, so it changes color too.
  float blue=smoothstep(44.,80.,(water.b-water.r)*255.);
  // The painted palm shadow is blue as well, but it lies on the sand.
  if(at.x>205. && at.x<412. && at.y>333. && at.y<375.) blue=0.;
  // An overcast sky takes the blue out of the sea.
  float gray=dot(water,vec3(.3,.59,.11));
  water=mix(water,vec3(gray)*vec3(.66,.90,1.),(1.-clear)*.52);
  // Slopes facing the viewer show deeper water. Those facing away catch the sky.
  float tilt=slope.y*force;
  water*=1.-.11*max(tilt,0.);
  water=mix(water,vec3(.62,.88,.94),.12*max(-tilt,0.));
  // Sun on small facets, stretched flat by distance.
  vec2 grain=vec2(sea.x/15.,sea.y/11.)+slope*1.6;
  float facets=noise(grain+vec2(drift,0.))*noise(grain*vec2(.7,1.6)+vec2(7.-drift,0.));
  float fine=1.-smoothstep(.5,1.5,scale.y/11.);
  float lit=smoothstep(.15,1.5,-slope.y+slope.x*.5);
  water+=vec3(.80,.92,.86)*smoothstep(.50,.80,facets)*fine*lit*(.10+.38*clear)*calm*path.w;
  // By a low sun and by night the sea has no turquoise of its own: it is the color of the sky over it, dark
  // where it is looked down into and lighter far out, where it mirrors the horizon.
  float bright=dot(water,vec3(.3,.59,.11));
  water=mix(water,bright*hue.rgb*mix(1.12,.92,depth),hue.a);
  water=mix(water,gleam.rgb*(.55+.75*bright),gleam.a*pow(1.-depth,3.)*(.55+.45*smoothstep(-.6,.6,-slope.y)));
  // The light itself, broken up on the slopes that face it, in a path toward the viewer.
  float off=(at.x-path.x)/(16.+path.z*depth);
  float broken=smoothstep(-.15,1.05,-slope.y+(facets-.25)*1.9);
  water+=shine*path.y*exp(-off*off)*(.10+.95*broken)*(1.-.62*depth)*calm;
  // Wind tears the tops off the steepest waves.
  float torn=noise(vec2(sea.x/17.,sea.y/46.)+vec2(drift*.5,0.))*.7+noise(vec2(sea.x/5.,sea.y/13.))*.3;
  float cap=smoothstep(1.05,1.75,crest+(torn-.5)*1.8)*smoothstep(.45,.95,wind)*calm;
  water=mix(water,vec3(.93,.99,.97),cap*.62*smoothstep(.42,.62,torn));
  float open=smoothstep(.2,1.6,solid);
  float wet=max(smoothstep(0.,2.2,room)*open,blue);
  // Surf runs in, climbs the sand and drains back.
  float ragged=(mix(noise(vec2(at.x*.021,surf*2.)),noise(vec2(at.x*.021,surf*2.-2.)),surf)-.5)*9.+(noise(vec2(at.x*.085,3.))-.5)*4.+(noise(at*vec2(.33,.5))-.5)*1.8;
  float foam=0., film=0.;
  for(int k=0;k<2;k++){
    float p=fract(surf+float(k)*.5+(noise(vec2(at.x*.006,9.))-.5)*.16);
    float run=smoothstep(0.,.62,p), drain=smoothstep(.62,1.,p);
    float front=mix(mix(34.+10.*wind,-5.-4.*wind,1.-pow(1.-run,1.6)),7.,drain);
    float behind=beach+ragged-front;
    float strength=smoothstep(0.,.22,p)*(1.-smoothstep(.80,1.,p));
    float inside=smoothstep(-.5,.6,behind);
    float edge=inside*(1.-smoothstep(1.2,2.6+2.2*run,behind));
    float lace=inside*exp(-max(behind,0.)/(5.+6.*run))*smoothstep(.42,.62,froth(at*vec2(.15,.34)+vec2(0.,-front*.12)));
    foam=max(foam,strength*max(edge*(.45+.4*run)*(1.-.55*drain),lace*.6*run));
    film=max(film,strength*inside*run*(1.-smoothstep(5.,14.,beach)));
    water*=1.-.10*strength*(1.-run)*smoothstep(-9.,-1.,behind)*(1.-inside);
  }
  foam*=reach*(.8+.3*wind)*open; film*=reach*.34*open;
  vec3 shade=water*wet; float cover=wet;
  shade=mix(shade,vec3(.50,.80,.78),film*(1.-wet)); cover=max(cover,mix(cover,1.,film*(1.-wet)));
  foam=clamp(foam,0.,.92);
  shade=shade*(1.-foam)+vec3(.97,1.,.97)*foam; cover=cover*(1.-foam)+foam;
  color=vec4(min(shade,vec3(cover)),cover);
}`;

// How far each spot is from sand and from anything solid, and where it lies along the surf.
function seaMap() {
  const w=480, h=144, data=new Uint8Array(w*h*4);
  const distance=(shape,x,y)=>{
    let nearest=1e9, inside=false;
    for(let i=0,j=shape.length-1;i<shape.length;j=i++) {
      const [ax,ay]=shape[j], [bx,by]=shape[i], dx=bx-ax, dy=by-ay;
      const along=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
      nearest=Math.min(nearest,(x-ax-dx*along)**2+(y-ay-dy*along)**2);
      if(ay>y!==by>y && x<(y-ay)*dx/dy+ax) inside=!inside;
    }
    return inside ? 0 : Math.sqrt(nearest);
  };
  const byte=value=>Math.max(0,Math.min(255,Math.round(value)));
  const first=tideline[0], last=tideline.at(-1);
  for(let column=0;column<w;column++) {
    const x=(column+.5)*2;
    let i=1;
    while(i<tideline.length-1 && tideline[i][0]<x) i++;
    const [ax,ay]=tideline[i-1], [bx,by]=tideline[i];
    const tide=mix(ay,by,ease((x-ax)/(bx-ax)));
    const reach=ease((x-first[0]+8)/60)*ease((last[0]-x+10)/90);
    for(let row=0;row<h;row++) {
      const y=seaTop+(row+.5)*seaHeight/h, at=(row*w+column)*4;
      const solid=Math.min(...seaSolids.map(shape=>distance(shape,x,y)));
      data[at]=byte(Math.min(solid,distance(sand,x,y))*4.25);
      data[at+1]=byte(solid*4.25);
      data[at+2]=byte(127.5+(y-tide)*2.55);
      data[at+3]=byte(reach*255);
    }
  }
  return {w,h,data};
}

// Returns nothing where WebGL is missing or slow, and the caller keeps the simpler sea.
function createSea(painting) {
  if(typeof document==='undefined' || !document.createElement) return null;
  const layer=document.createElement('canvas');
  const gl=layer.getContext('webgl2',{antialias:false,depth:false,failIfMajorPerformanceCaveat:true});
  if(!gl) return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,seaVertex],[gl.FRAGMENT_SHADER,seaFragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader) ?? 'Water shader failed');
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) ?? 'Water program failed');
  gl.useProgram(program);
  const at=name=>gl.getUniformLocation(program,name);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
  const corner=gl.getAttribLocation(program,'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
  const texture=(unit,fill)=>{
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE);
    for(const size of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,size,gl.LINEAR);
    fill();
  };
  const map=seaMap();
  texture(0,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,painting));
  texture(1,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,map.w,map.h,0,gl.RGBA,gl.UNSIGNED_BYTE,map.data));
  gl.uniform1i(at('painting'),0);
  gl.uniform1i(at('shore'),1);
  gl.uniform4fv(at('waves'),seaWaves.flatMap(({x,z,steep})=>[x,z,steep,0]));
  const places=Object.fromEntries(['phase','wind','clear','drift','surf','hue','gleam','path','shine'].map(name=>[name,at(name)]));
  const turn=Math.PI*2;
  return (ctx,weather,phases,light)=>{
    if(gl.isContextLost()) return false;
    const scale=Math.max(.5,Math.min(2,ctx.getTransform().a));
    const w=Math.round(960*scale), h=Math.round(seaHeight*scale);
    if(layer.width!==w || layer.height!==h) {layer.width=w;layer.height=h;}
    gl.viewport(0,0,w,h);
    // Wrapped here, because the clock is far too large a number for the graphics card. Every wrap has to land where the
    // noise repeats: it does so every 256, and one use of the drift runs at half speed.
    gl.uniform1fv(places.phase,seaWaves.map(({pace})=>phases.oceanWave*pace%turn));
    gl.uniform1f(places.wind,weather.wind);
    gl.uniform1f(places.clear,(1-weather.rain)*(1-.6*weather.passing));
    gl.uniform1f(places.drift,phases.oceanWave*.42%512);
    gl.uniform1f(places.surf,phases.breaker/9.5%1);
    const {night=0,seaHue=[1,1,1],seaMix=0,glow=0,glitter,sky}=light ?? {};
    gl.uniform4f(places.hue,...seaHue.map(value=>value*(1-.22*night)),seaMix);
    gl.uniform4f(places.gleam,...(sky?.[2] ?? [255,255,255]).slice(0,3).map(value=>value/255),.62*glow);
    // The path widens toward the viewer, more for the large low sun than for the moon. Last: how much the small waves sparkle.
    gl.uniform4f(places.path,glitter?.x ?? 480,(glitter?.strength ?? 0)*.8,120,1-.8*night);
    gl.uniform3f(places.shine,...(glitter?.color ?? [1,1,1]));
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    ctx.drawImage(layer,0,seaTop,960,seaHeight);
    return true;
  };
}

// A page opened from disk may not hand its own pictures to WebGL, so the saver passes the file over.
async function loadSea(picture) {
  try {
    const file=await window.dd?.painting?.();
    return createSea(file ? await createImageBitmap(new Blob([file],{type:'image/png'})) : picture);
  } catch(error) {
    console.warn('Using the simpler sea:',error.message);
    return null;
  }
}
