// The cutaway and the light travelling between its layers share one camera.
// The final view hands off to the live HTML project under the canvas.
window.createOpticalDisplay = function(film) {
  const canvas=document.createElement("canvas");
  canvas.className="cutaway";
  const gl=canvas.getContext("webgl2",{
    alpha:true,antialias:false,depth:false,stencil:false,
    failIfMajorPerformanceCaveat:true,powerPreference:"low-power"
  });
  if(!gl)return null;
  const columns=65,rows=39;
  const common=`#version 300 es
precision highp float;
precision highp int;
uniform vec2 resolution, span;
uniform float t, lens, travel, stack;
uniform mat3 basis;
uniform vec3 aim;
const vec2 panel = vec2(280.5,167.5);
const ivec2 grid = ivec2(${columns},${rows});
const vec2 tile = 2.*panel/vec2(grid);
const vec3 amber = vec3(1.,.57,.235);
const vec3 sky = vec3(.48,.80,1.);
const vec3 pearl = vec3(1.,.92,.77);
float sat(float x){return clamp(x,0.,1.);}
float bell(float x){return exp2(-x*x);}
// A stable address in the panel, shared by the travelling light and its socket.
// This makes reverse seeks, resized viewports and slow frames deterministic.
float seedAt(vec2 id){
  uvec2 k=uvec2(id+vec2(grid));
  uint h=(k.x*1597334677u)^(k.y*3812015801u);
  h=(h^(h>>16u))*2246822519u;
  return float(h>>8u)/16777216.;
}
float arrival(vec2 id,float seed){
  vec2 a=abs(id*tile/panel);
  float r=mix(length(a)*.7071,max(a.x,a.y),.52);
  return .433+.148*r+(.016+.041*smoothstep(0.,.48,r))*(seed-.5);
}
`;
  const vertex=common+`
  uniform bool flying;
  out vec2 offset;
  flat out vec4 glow;
  void main(){
    if(!flying){
      vec2 xy=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(xy*2.-1.,0.,1.);
      glow=vec4(0.);offset=vec2(0.);
      return;
    }
    vec2 id=vec2(ivec2(gl_InstanceID%grid.x,gl_InstanceID/grid.x)-grid/2);
    float seed=seedAt(id);
    float age=t-arrival(id,seed);
    float flight=.045+.045*seedAt(-id);
    if(age < -flight || age>.009 || seed<.36 || length(id)<3.){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    // The N launches points of light in a shallow arc through the optical stack.
    // Each one falls back onto the exact LCD square it brings to life.
    float u=sat(1.+age/flight);
    float arc=4.*u*(1.-u);
    vec2 dest=id*tile;
    vec2 source=dest*(min(22.,.48*length(dest))/length(dest));
    vec2 drift=vec2(-dest.y,dest.x)*(.12+.09*seed)*arc;
    vec3 point=vec3(mix(source,dest,u*(2.-u))+drift,(.12+.24*seed)*length(dest)*arc);
    vec3 view=transpose(basis)*(point-aim);
    float depth=travel-view.z;
    float power=smoothstep(.401,.449,t)*smoothstep(0.,.43,u)*(1.-smoothstep(-.009,.009,age));
    glow=vec4(mix(amber,seed>.89?sky:pearl,u*u),power);
    offset=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
    float radius=max(1.9*depth/lens, (1.6+seed*2.9)*(.45+.55*u));
    gl_Position=vec4((view.xy+radius*offset)*vec2(2.,-2.)*lens/span,0.,depth);
  }`;
  const fragment=common+`
uniform sampler2D project;
uniform float aspect;
uniform bool flying;
in vec2 offset;
flat in vec4 glow;
out vec4 fragment;
const vec2 pitch = vec2(561./780.,335./208.);
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float rounded(vec2 p,vec2 halfSize,float radius){
  vec2 q=abs(p)-halfSize+radius;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
}
float line(float d,float width,float blur){
  float b=max(width,blur);
  return bell(d/b)*width/b;
}
// An anodized well, recessed conductors and a curved clear coat on each subpixel.
// Broaden the fine grooves away from the focal plane to avoid a shimmering grid.
vec3 emitters(vec2 p,vec2 v,float coc,float footprint){
  vec2 cell=floor(p/pitch);
  vec2 local=p-(cell+.5)*pitch;
  vec2 q=local+v*.054;
  float seed=hash(cell);
  float channel=mod(cell.x,3.);
  vec3 dye=channel<.5?vec3(1.,.194,.055):channel<1.5?vec3(.025,.92,.665):vec3(.105,.355,1.);
  float hero=1.-step(.5,dot(cell,cell));
  float blur=max(.0006,coc*(1.-.78*hero)+footprint*.72);
  float edge=rounded(local,pitch*.458,.115);
  float floorEdge=rounded(q,pitch*.445,.114);
  float inner=1.-smoothstep(-blur,blur,max(edge,floorEdge));
  float openWell=1.-smoothstep(-blur,blur,edge);
  float polished=dot(normalize(local+vec2(.0001)),vec2(-.6,-.8));
  float seam=min(.5*pitch.x-abs(local.x),.5*pitch.y-abs(local.y));
  float gloss=bell((p.x-.38*p.y+.7-7.*t)/.43);
  vec3 metal=vec3(.023,.032,.047)+vec3(.032,.043,.055)*polished*polished;
  metal+=sky*(.10+.34*gloss)*line(seam-.009,.002,blur);
  metal+=(.25+.75*abs(polished))*mix(sky,pearl,gloss)*(.43+.40*gloss)*line(edge-.009,.004,blur);
  metal+=dye*.22*line(edge+.012,.009,blur);

  float velocity=exp2(18.8*max(t-.096,0.))-1.;
  float reach=length(cell*vec2(.78,1.45))+.64*seed+.17*cell.x;
  float wave=(velocity-reach)/(.54+.11*velocity);
  float ignite=smoothstep(.06,.11,t);
  float energy=mix(.025,.86+.12*seed,ignite*smoothstep(-.25,1.,wave));
  energy=mix(energy,.36+.64*smoothstep(.0,.083,t),hero);
  float surge=bell((wave-.64)*1.16)*ignite*(1.-hero);
  float glimmer=bell((q.y+.18*abs(q.x)+.44-5.9*t)/.18);
  float glow=bell((length(local*vec2(1.,.39)))/.38);
  float trace=(q.y-.83*abs(q.x))/.058;
  float wire=abs(fract(trace)-.5);
  float lines=mix(.32,bell(wire*5.),1.-smoothstep(.002,.023,blur));
  float spine=line(q.x,.0045,blur);
  float trench=1.-.72*line(abs(q.x)-.015,.0028,blur);
  float power=(.27+.57*glow+.21*glimmer*hero+.42*surge)*energy;
  vec3 light=mix(dye,vec3(1.,.395,.059),hero*(1.-smoothstep(.10,.24,t)));
  vec3 well=light*(.59+.8*lines+spine*.65)*power*trench;
  well+=light*light*.30*energy*line(floorEdge+.013,.009,blur);
  well+=pearl*hero*(.78*spine+.36*lines)*glimmer*glow*energy;
  vec3 base=mix(metal,light*.15*power,openWell*.88);
  base=mix(base,well,inner);
  base+=sky*line(edge,.003,blur)*(.25+.6*gloss)*abs(polished);
  base+=glow*light*(.22+.35*surge)*energy;
  base+=pearl*gloss*(.09+.13*abs(polished))*openWell;
  vec3 mean=mix(vec3(.015,.019,.025),mix(light*.55,vec3(.28,.37,.45),smoothstep(.10,.51,blur)),energy);
  base=mix(base,mean,smoothstep(.024,.27,blur));
  // Blend into a diffused backlight before the pitch becomes subpixel.
  return mix(base,vec3(.12,.235,.29),smoothstep(.23,.93,footprint));
}

// The studio mark lights up on the same matrix as the original orange cell.
// Align each sample with a diode, then let its glow spill over the gaps.
vec3 boot(vec2 p,float footprint){
  float side=min(span.x,span.y)/lens;
  float spanAtPose=side*travel;
  float scale=length(vec2(18.,.49*spanAtPose));
  scale=scale*84./length(vec2(scale,84.));
  vec2 diodes=p/(pitch*vec2(.5,.22));
  vec2 q=mix(floor(diodes)+.5,diodes,.33)*(pitch*vec2(.5,.22))/scale;
  float aa=max(.005,footprint/scale);
  float icon=rounded(q,vec2(.5),.258);
  vec2 n=abs(q);
  float rails=rounded(vec2(n.x-.18,n.y),vec2(.064,.268),.018);
  float slash=max(abs(q.x-.736*q.y)-.086,max(n.x-.216,n.y-.266));
  float symbol=max(icon,-min(rails,slash));
  float lamp=1.-smoothstep(-aa,aa,symbol);
  float amount=1.-smoothstep(.048,.34,footprint);
  float cell=bell(2.14*length(fract(diodes)-.5));
  float scatter=.11*bell(max(0.,symbol)/.146)+.069*bell(length(q)/.83);
  vec3 pigment=mix(vec3(1.,.215,.0),vec3(1.,.72,.035),sat(.45-.43*q.x-.62*q.y));
  float front=bell((q.y-.25*q.x+1.13-(t-.302)*11.)*4.);
  float strength=mix(.96,.56+.95*cell,amount);
  return vec3(.008,.014,.022)+vec3(.05,.10,.139)*cell*amount+
    (pigment*strength+front*pearl*.22)*lamp+amber*scatter;
}

// Premultiplied light allows the selected HTML project to show through the glass.
void coat(inout vec4 color,vec3 tint,float alpha){
  color=mix(color,vec4(tint,1.),sat(alpha));
}
void pane(inout vec4 color,vec3 eye,vec3 slope,float depth,float thickness,float pass,float index,float pixel){
  float z=depth*stack;
  if(eye.z<z || t> .822)return;
  float present=smoothstep(.04,.22,(eye.z-z)/max(.001,z))*(1.-smoothstep(.70,.822,t));
  vec2 p=eye.xy+(z-eye.z)*slope.xy;
  vec2 uv=p/panel;
  float sd=rounded(p,panel,5.);
  float aa=max(.018,pixel*(eye.z-z)*1.45);
  float inside=1.-smoothstep(-aa,aa,sd);
  float field=uv.x+.32*uv.y;
  float shift=(t-pass)*5.6;
  float light=bell((field+.71-shift)*3.55);
  float fleck=bell((uv.x-.48*uv.y+.42-shift)*8.);
  vec3 rim=mix(sky,pearl,.18+.8*light);
  vec3 tint=mix(vec3(.126,.43,.53),vec3(.38,.215,.123),.5+.5*sin(2.*field+2.*index));
  float incidence=1.-sat(1./length(slope));
  float coating=(.135+.23*incidence)*present*smoothstep(.435,.544,t);
  coat(color,tint,coating*inside);
  // Individual optical fingerprints: dichroic film, fine polarizer, reflected blinds.
  float shine=.065*light+.026*fleck;
  if(index<.5){
    float bars=smoothstep(.55,.96,cos(p.x*2.9));
    shine+=.075*bars*(1.-smoothstep(.15,.85,aa))*(.3+light);
  } else if(index<1.5){
    float polar=.5+.5*cos((p.x+.56*p.y)*1.2);
    shine+=.057*polar*(1.-smoothstep(.5,2.7,aa))*(.4+light);
  } else {
    float blinds=uv.y+.59*uv.x-.8*shift;
    shine+=.25*smoothstep(.12,.95,cos(15.*blinds))*bell((blinds+.53)*2.35)*(.36+.64*light);
    shine+=.08*bell((field+.8-shift)*19.);
  }
  color.rgb+=shine*inside*present*mix(sky,pearl,.38+.62*light)*smoothstep(.428,.547,t);
  // Surface and rear bevels project to different positions at oblique angles.
  float rear=rounded(p-slope.xy*thickness*stack,panel,5.);
  float side=sat(smoothstep(-aa,aa,sd)-smoothstep(-aa,aa,rear));
  coat(color,rim*(.48+.38*light+.38*fleck),side*.87*present);
  float groove=line(sd+1.72,.32,aa);
  float lip=line(sd,.82,aa)+.55*line(rear,.61,aa);
  color.rgb+=present*(rim*(lip*(.65+.75*light+.66*fleck)+.26*groove)+amber*.26*light*bell(sd/7.));
}

// One pulse activates each socket, then its sampled colour resolves into
// the actual project detail. The screen stays continuous behind closed seams.
vec4 assemble(vec2 p,float footprint,vec3 backing,vec4 page){
  vec2 id=floor(p/tile+.5);
  float seed=seedAt(id);
  float age=t-arrival(id,seed);
  if(age>.051)return page;
  vec2 q=p/tile-id;
  float aa=clamp(footprint/tile.x,.006,.4);
  float d=max(abs(q.x),abs(q.y));
  float grow=smoothstep(-.006,.019,age);
  float seal=smoothstep(.014,.036,age);
  float side=grow*.439+seal*(.062+aa);
  float mask=(1.-smoothstep(side-aa,side+aa,d))*smoothstep(-.006,.003,age);
  float charge=bell((age-.004)*70.);
  vec3 light=mix(amber,seed>.89?sky:pearl,grow*.82);
  float pulse=bell(length(q)*3.1)*charge;
  backing+=light*(.72*pulse+.08*bell(age*47.))*smoothstep(.428,.455,t);
  vec3 sampleColor=pearl;
  if(aspect>0.){
    vec2 uv=id*tile/panel*vec2(1.,aspect)*.5+.5;
    sampleColor=textureLod(project,uv,4.).rgb;
  }
  vec3 block=mix(light*1.23,sampleColor*.93,smoothstep(.002,.023,age));
  vec4 lit=mix(vec4(block,1.),page,smoothstep(.012,.042,age));
  return mix(vec4(backing,1.),lit,mask);
}
void main(){
  if(flying){
    float d=max(abs(offset.x),abs(offset.y));
    float core=1.-smoothstep(.22,.36,d);
    fragment=vec4(glow.rgb*glow.a*(core+.39*bell(2.85*length(offset))),0.);
    return;
  }
  vec2 uv=gl_FragCoord.xy/resolution;
  vec2 st=vec2(uv.x,1.-uv.y)-.5;
  vec3 ray=basis*vec3(st*span/lens,-1.);
  vec3 eye=aim+basis[2]*travel;
  vec3 slope=ray/min(-.01,ray.z);
  vec2 p=eye.xy-eye.z*slope.xy;
  float pixel=span.x/(resolution.x*lens*max(.18,-ray.z));
  float footprint=pixel*eye.z;
  float sd=rounded(p,panel,4.);
  float vignette=smoothstep(.12,.79,length(st*vec2(1.08,1.)));
  float stage=smoothstep(.40,.56,t)*(1.-smoothstep(.66,.806,t));
  vec3 voidLight=mix(vec3(.012,.02,.035),vec3(.044,.078,.105),uv.y);
  voidLight+=stage*(sky*.113*bell(length((st-vec2(-.36,-.21))*vec2(2.,3.)))+
                   amber*.24*bell(length((st-vec2(.38,.27))*vec2(2.4,3.3))));
  vec4 color=vec4(voidLight,1.)*(1.-smoothstep(.665,.806,t));
  float onScreen=(1.-smoothstep(-footprint,footprint,sd))*step(ray.z,-.01);
  if(onScreen>.0001){
    float defocus=abs(dot(p-aim.xy,basis[2].xy))/travel;
    float coc=pow(min(defocus,1.),1.55)*(.255+.06*travel)*(1.-smoothstep(.28,.52,t));
    vec2 coords=p/panel;
    vec3 pixels=vec3(.02);
    if(t<.66){
      vec2 diode=floor(p/(pitch*vec2(1.,.44)));
      float pulse=t-.295-.00137*length(diode)-.016*hash(diode);
      float power=max(smoothstep(-.012,.012,pulse),smoothstep(.335,.362,t));
      if(power<1.) pixels=emitters(p,slope.xy,coc,footprint)*(1.-.94*smoothstep(.261,.331,t));
      if(power>0.) pixels=mix(pixels,boot(p,footprint),power)*(1.-.92*smoothstep(.439,.471,t));
      pixels+=amber*.28*bell(pulse*117.)*(1.-smoothstep(.328,.355,t));
    }
    // Render the tilted screen and the glass with the same ray. Some browser
    // compositors flatten the perspective of nested images on CSS planes.
    vec4 page=vec4(0.);
    if(aspect>0. && t>.41){
      vec2 uvPage=coords*vec2(1.,aspect)*.5+.5;
      vec3 photo=textureGrad(project,uvPage,dFdx(uvPage),dFdy(uvPage)).rgb;
      if(uvPage.y<0. || uvPage.y>1.)photo=vec3(.98,.969,.94);
      photo=mix(vec3(dot(photo,vec3(.213,.715,.072))),photo,.95)*.90;
      page=vec4(photo,1.)*(1.-smoothstep(.769,.812,t));
    }
    vec4 screen=t<.40 ? vec4(pixels,1.) : t>.66 ? page : assemble(p,footprint,pixels,page);
    color=mix(color,screen,onScreen);
  }
  float warm=bell((t-.073)*19.);
  color.rgb+=amber*warm*.11*bell(length(st*vec2(3.7,4.)));
  color.rgb+=(sky*.24+amber*.16)*stage*line(sd,.85,footprint);
  pane(color,eye,slope,34.,2.,.32,0.,pixel);
  pane(color,eye,slope,103.,3.,.427,1.,pixel);
  pane(color,eye,slope,193.,5.,.532,2.,pixel);
  color.rgb*=1.-vignette*.75*(1.-smoothstep(.33,.735,t));
  color.rgb+=(hash(gl_FragCoord.xy)-.5)*.029*color.a;
  fragment=color;
}`;
  const program=gl.createProgram();
  function attach(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
    return shader;
  }
  const vert=attach(gl.VERTEX_SHADER,vertex),frag=attach(gl.FRAGMENT_SHADER,fragment);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    console.warn("Using photographic intro",gl.getProgramInfoLog(program),gl.getShaderInfoLog(vert),gl.getShaderInfoLog(frag));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const uniform=name=>gl.getUniformLocation(program,name);
  const u=Object.fromEntries(["resolution","span","t","lens","travel","stack","basis","aim","flying"].map(k=>[k,uniform(k)]));
  const aspect=uniform("aspect");
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  let source="";
  function select(img){
    // Direct file previews use the CSS image plane (file URLs are opaque origins).
    if(location.protocol==="file:" || !img.naturalWidth)return false;
    if(source===img.currentSrc)return true;
    try{
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1f(aspect,img.naturalWidth*335/(img.naturalHeight*561));
      source=img.currentSrc;
      return true;
    }catch{
      source="";
      gl.uniform1f(aspect,0);
      return false;
    }
  }
  film.append(canvas);
  canvas.addEventListener("webglcontextlost",()=>{
    canvas.hidden=true;
    film.dispatchEvent(new Event("displaylost"));
  });
  let budget=1944000;
  function resize(w,h){
    // Bound fragment cost on ultra-wide monitors and high-density phones.
    const scale=Math.min(devicePixelRatio,2,Math.sqrt(budget/(w*h)),3072/Math.max(w,h));
    const width=Math.round(w*scale),height=Math.round(h*scale);
    if(canvas.width!==width || canvas.height!==height){
      canvas.width=width;canvas.height=height;
      gl.viewport(0,0,width,height);
    }
    gl.uniform2f(u.resolution,width,height);
    gl.uniform2f(u.span,w,h);
  }
  let previous=0, slowFrames=0;
  function draw(time,view,cam,playing){
    canvas.hidden=time>=.822;
    if(canvas.hidden)return;
    // Reduce only the effects buffer on sustained slow playback. Ignore a
    // single hitch, a manual seek and the initial upload. HTML stays sharp.
    const now=performance.now();
    const delta=playing?now-previous:0;
    previous=now;
    if(time<.30 && budget>600000){
      slowFrames=delta>25 && delta<130 ? slowFrames+1 : 0;
      if(slowFrames>=6){
        budget=Math.min(600000,canvas.width*canvas.height*.61);
        resize(view.w,view.h);
      }
    }
    gl.uniform1f(u.t,time);
    gl.uniform1f(u.lens,view.lens);
    gl.uniform1f(u.travel,cam.distance);
    gl.uniform1f(u.stack,cam.depth);
    gl.uniformMatrix3fv(u.basis,false,cam.axes);
    gl.uniform3fv(u.aim,cam.target);
    gl.drawArrays(gl.TRIANGLES,0,3);
    // Warm the instanced draw behind the preparation veil. At zero all
    // lights are outside their flight window, so nothing is painted.
    if(time===0 || (time>.401 && time<.618)){
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.uniform1i(u.flying,1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,columns*rows);
      gl.uniform1i(u.flying,0);
      gl.disable(gl.BLEND);
    }
  }
  // A completed draw call may still have shader compilation and texture
  // uploads pending. Let the GPU finish that work before starting the clock.
  function warm(){
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(!fence)return;
    gl.flush();
    const until=performance.now()+450;
    return new Promise(resolve=>{
      function poll(){
        if(!gl.isContextLost() && performance.now()<until &&
           gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
          requestAnimationFrame(poll);return;
        }
        gl.deleteSync(fence);resolve();
      }
      requestAnimationFrame(poll);
    });
  }
  return {draw,resize,select,warm};
};
