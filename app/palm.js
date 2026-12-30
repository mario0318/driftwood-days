'use strict';

// The palm in the wind. The painted tree is bent in one small drawing on the graphics card: the trunk leans from its foot,
// and the leaves flutter from where they grow. How far, lighting.js decides (posePalm and palmSway), and the sum here has
// to stay the same as the one there, because everything that hangs on the tree uses that one. Without WebGL2, or with
// reduced graphics, the tree stands still and is the painting itself.
const palmFrame=[20,0,460,376];
// The painting lies on a net of small squares, and the wind moves the corners of the squares.
const palmNet=[36,32];
const palmVertex=`#version 300 es
precision highp float;
in vec2 corner;
uniform vec4 frame;
uniform vec4 place;          // where the painting stands
uniform vec4 pose;           // lean, flutter, and the clock of the leaves
uniform vec3 crown;          // its middle and how far the leaves reach
out vec2 uv;
float ease(float x) {x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
vec2 sway(vec2 p) {
  float up=max(0.,342.-p.y)/214., bow=pose.x*pow(up,1.7);
  vec2 r=p-crown.xy;
  float away=max(length(r),.001), reach=min(1.3,away/crown.z);
  vec2 u=r/away;
  float beside=abs(p.x-293.+1.05*(p.y-162.))*.69, trunk=ease((p.y-140.)/25.);
  float free=ease((away-18.)/52.)*(1.-trunk+trunk*ease((beside-12.)/20.))*ease((285.-p.y)/45.)*pow(reach,1.4);
  float wave=pose.y*free*(.7*sin(pose.z+2.7*u.x+3.8*u.x*u.y)+.3*sin(pose.z*2.3-reach*3.+4.*u.y));
  return vec2(bow+.3*pose.x*free-u.y*wave,.22*bow+u.x*wave);
}
void main() {
  uv=corner;
  vec2 p=place.xy+corner*place.zw;
  vec2 q=(p+sway(p)-frame.xy)/frame.zw;
  gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);
}`;
const palmFragment=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D tree;
uniform vec4 place;
uniform vec2 toward;         // the way to the sun or the moon
uniform vec3 color;
uniform int part;            // 0 the tree, 1 its rim under the sun or the moon
out vec4 result;
void main() {
  vec4 here=texture(tree,uv);
  float shape=here.a;
  vec2 way=toward/place.zw;
  float rim=shape*(1.-.45*texture(tree,uv+way*.9).a)*(1.-.6*texture(tree,uv+way*1.9).a)*(1.-texture(tree,uv+way*3.4).a);
  result=part==0 ? here : vec4(color,1.)*rim;
}`;

function createPalm(painting,box) {
  if(typeof OffscreenCanvas==='undefined') return null;
  const sheet=new OffscreenCanvas(1,1);
  const gl=sheet.getContext('webgl2',{antialias:false,depth:false,failIfMajorPerformanceCaveat:true});
  if(!gl) return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,palmVertex],[gl.FRAGMENT_SHADER,palmFragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader) ?? 'Palm shader failed');
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) ?? 'Palm program failed');
  gl.useProgram(program);
  // Squares share their corners, so the wind is worked out once for each corner.
  const [columns,rows]=palmNet, net=[], squares=[];
  for(let i=0;i<=columns;i++) for(let j=0;j<=rows;j++) {
    net.push(i/columns,j/rows);
    const a=i*(rows+1)+j, b=a+rows+1;
    if(i<columns && j<rows) squares.push(a,b,a+1,b,b+1,a+1);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(squares),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(net),gl.STATIC_DRAW);
  const corner=gl.getAttribLocation(program,'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE);
  for(const size of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,size,gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,painting);
  const at=Object.fromEntries(['frame','place','pose','crown','toward','color','part'].map(name=>[name,gl.getUniformLocation(program,name)]));
  gl.uniform4f(at.frame,...palmFrame);
  gl.uniform4f(at.place,...box);
  gl.uniform3f(at.crown,palmCrown.x,palmCrown.y,palmCrown.reach);
  const [left,top,wide,high]=palmFrame;
  // Above lies the tree and under it, a little smaller, its rim. Taking a picture over from the graphics card is what costs
  // the time, so both are taken over at once, and once for every picture.
  const rimSize=.75;
  let kept=null, keptKey='', light=null, w=0, h=0, rimW=0, rimH=0;
  const part=(which,x,y,partW,partH)=>{
    gl.uniform1i(at.part,which);
    gl.viewport(x,y,partW,partH);
    gl.drawElements(gl.TRIANGLES,squares.length,gl.UNSIGNED_SHORT,0);
  };
  return {
    get works() {return !gl.isContextLost();},
    // The sun or the moon as lightNow gives it, before anything of the tree is drawn.
    shine(key) {light=key?.rim>.01 ? key : null;},
    // The tree, the same one for every time it is needed in a picture.
    draw(ctx,scale) {
      scale=Math.max(.5,Math.min(2.5,scale));
      const key=[scale,palmPose.lean,palmPose.flutter,palmPose.beat,light?.toward,light?.color].join('|');
      if(key!==keptKey) {
        w=Math.round(wide*scale);h=Math.round(high*scale);rimW=Math.round(w*rimSize);rimH=Math.round(h*rimSize);
        const tall=h+(light ? rimH : 0);
        if(sheet.width!==w || sheet.height!==tall) {sheet.width=w;sheet.height=tall;}
        gl.clear(gl.COLOR_BUFFER_BIT);
        // The clock is far too large for the graphics card. Both waves come round together after ten turns.
        gl.uniform4f(at.pose,palmPose.lean,palmPose.flutter,palmPose.beat%(Math.PI*20),0);
        part(0,0,tall-h,w,h);
        if(light) {
          gl.uniform2f(at.toward,...light.toward);
          gl.uniform3f(at.color,...light.color.map(value=>Math.min(1,value/255)));
          part(1,0,0,rimW,rimH);
        }
        // Handed over whole and not copied.
        kept?.close();
        kept=sheet.transferToImageBitmap();
        keptKey=key;
      }
      ctx.drawImage(kept,0,0,w,h,left,top,wide,high);
    },
    rim(ctx) {if(light && kept?.height>h) ctx.drawImage(kept,0,h,rimW,rimH,left,top,wide,high);},
  };
}

// The file comes from the saver, like that of the sea (loadSea in water.js).
async function loadPalm(picture,box) {
  try {
    const file=await window.dd?.painting?.('palm');
    return createPalm(file ? await createImageBitmap(new Blob([file],{type:'image/png'}),{premultiplyAlpha:'premultiply'}) : picture,box);
  } catch(error) {
    console.warn('The palm stands still:',error.message);
    return null;
  }
}
