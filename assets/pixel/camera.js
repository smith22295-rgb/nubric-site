// The live page, studio and optical cutaway share a lens, including on the CSS path.
window.createPixelCamera = function(stage) {
  const film = stage.querySelector("#film");
  const world = stage.querySelector(".world");
  const plate = stage.querySelector(".plate");
  const glass = stage.querySelector(".glass");
  const room = stage.querySelector(".photograph");
  const bounds = { x:788.5, y:256, w:561, h:335 };
  const pitchX = bounds.w / 260, pitchY = bounds.h / 208;
  const patchX = bounds.x + 130*pitchX, patchY = bounds.y + 104*pitchY;
  const clamp = v => Math.max(0,Math.min(1,v));
  function smooth(a,b,t) {
    const u=clamp((t-a)/(b-a));return u*u*(3-2*u);
  }
  const mix = (a,b,t) => a+(b-a)*t;
  const bands=[];
  const sheets=[];
  const textures=[];
  let vignette,charge,mark,chip,mosaic,readyPromise,loaded=false,viewport,display,graphicsLost=false,projected=false;
  film.addEventListener("displaylost",()=>{
    graphicsLost=true;display=null;loaded=false;readyPromise=null;projected=false;
    film.replaceChildren();
  });
  function plane(name,w,h) {
    const element = document.createElement("div");
    element.className = "optic-plane "+name;
    element.style.width=w+"px";element.style.height=h+"px";
    film.append(element);
    return element;
  }
  // Without WebGL, punch square apertures in a single projected surface.
  // The real project stays behind it. No image readback or per-tile DOM.
  function makeMosaic(){
    const surface=document.createElement("canvas");
    const size=10,cols=65,rows=39;
    surface.width=cols*size;surface.height=rows*size;
    const ctx=surface.getContext("2d");
    if(!ctx)return null;
    const sockets=[];
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const x=col+.5,y=row+.5;
      const u=Math.abs(2*x/cols-1),v=Math.abs(2*y/rows-1);
      const r=mix(Math.hypot(u,v)*.7071,Math.max(u,v),.52);
      const hash=Math.sin(73*x+89*y)*43758.5453;
      const seed=hash-Math.floor(hash);
      const arrival=.433+.148*r+(.016+.041*smooth(0,.48,r))*(seed-.5);
      sockets.push({x:x*size,y:y*size,arrival,seed});
    }
    surface.style.cssText="display:block;width:100%;height:100%";
    mark.style.background="none";
    mark.append(surface);
    const shade=ctx.createRadialGradient(325,195,0,325,195,350);
    shade.addColorStop(0,"#131620");shade.addColorStop(1,"#030508");
    let last;
    return t=>{
      const pose=Math.max(.382,t);
      if(pose===last)return;
      last=pose;
      ctx.fillStyle=shade;ctx.fillRect(0,0,surface.width,surface.height);
      for(const {x,y,arrival,seed} of sockets){
        const age=pose-arrival;
        if(age<-.049)continue;
        if(age<.021){
          const r=(.6+seed)*smooth(-.049,-.008,age)+3.4*smooth(-.007,.016,age);
          ctx.fillStyle=seed>.8?"#d6ecfb":seed>.45?"#ffcd8d":"#ef9139";
          ctx.fillRect(x-r,y-r,2*r,2*r);
        }
        if(age>0){
          const r=Math.ceil(5*smooth(0,.031,age));
          ctx.clearRect(x-r,y-r,2*r,2*r);
        }
      }
    };
  }
  function assets() {
    if(loaded)return;
    loaded=true;
    if(!graphicsLost)display=window.createOpticalDisplay?.(film);
    if(display)return;
    // These share a sampling origin. Low-pass filtering removes cell detail
    // below display resolution without a hard grid switch or a moiré pulse.
    for(const [size,width,height,nx,ny,originX,originY] of [
      ["field",1872,988,260,208,bounds.x,bounds.y],
      ["wide",2304,1224,90,72,patchX-45*pitchX,patchY-36*pitchY],
      ["mid",2400,1278,30,24,patchX-15*pitchX,patchY-12*pitchY],
      ["close",2200,1172,10,8,patchX-5*pitchX,patchY-4*pitchY]
    ]){
      const element=plane("emitter "+size,width,height);
      const img=new Image();
      const url="/assets/pixel/emitter-"+size+".webp";
      img.src=url;textures.push(img);
      element.style.backgroundImage="url("+url+")";
      element.style.backgroundSize=width/(nx/5)+"px "+height/(ny/4)+"px";
      bands.push({element,width,height,x:originX,y:originY,sx:nx*pitchX/width,sy:ny*pitchY/height});
      if(size==="close"){
        charge=document.createElement("i");charge.className="ignition";element.append(charge);
      }
    }
    mark=plane("boot-mark",1122,670);
    mosaic=makeMosaic();
    chip=plane("boot-chip",512,512);
    for(const [type,depth,thickness] of [["filter",34,2],["polarizer",103,3],["cover",193,5]]){
      const face=plane("sheet "+type,1122,670);
      const glint=document.createElement("i");glint.className="specular";face.append(glint);
      const bottom=plane("edge bottom "+type,1122,8);
      const left=plane("edge left "+type,8,670);
      sheets.push({face,bottom,left,glint,depth,thickness});
    }
    vignette=document.createElement("div");vignette.className="lens-falloff";film.append(vignette);
  }
  function measure(){
    const {width:w,height:h}=room.getBoundingClientRect();
    const cover=Math.max(w/1672,h/941);
    const portraitFrame=Boolean(stage.closest(".opening-dialog[open]")) && cover*bounds.w*1.28>w;
    const fit=portraitFrame ? w/(bounds.w*1.28) : cover;
    stage.classList.toggle("portrait-frame",portraitFrame);
    if (!portraitFrame) room.style.removeProperty("--room-light");
    const xBias=matchMedia("(max-width:700px)").matches?.74:.5;
    const lens=Math.max(w*.92,h*1.17);
    display?.resize(w,h);
    viewport={w,h,fit,lens,
      finalX:portraitFrame ? bounds.x+bounds.w/2 : ((1672*fit-w)*xBias+w*.5)/fit,finalY:470.5};
  }
  // Cubic Hermite in log distance. Match the speeds on either side of the
  // cutaway beat so the camera doesn't stop, reverse or jump to a second lens.
  function travel(a,b,speedA,speedB,start,end,t){
    const u=clamp((t-start)/(end-start));
    const tangent=mix(speedA,-speedB,u)*u*(1-u)*(end-start);
    return Math.exp(mix(Math.log(a),Math.log(b),u*u*(3-2*u))+tangent);
  }
  function project(t){
    const {w,h,lens,fit,finalX,finalY}=viewport;
    const start=display?1.48:2.15, end=lens/fit;
    const cutaway=Math.min(.93*end,lens*Math.max(705/w,638/h));
    // Stay close while the individual squares resolve, then open the lens
    // on the edges of all three sheets before they meet the bezel.
    const mid=10*Math.pow(cutaway/10,.655);
    const path=t<.26 ? travel(start,10,.32,14,0,.26,t)
      : t<.458 ? travel(10,mid,14,18,.26,.458,t)
      : t<.59 ? travel(mid,cutaway,18,.56,.458,.59,t)
      : travel(cutaway,end,.56,0,.59,.97,t);
    const turn=1-smooth(.553,.718,t);
    const yaw=(-.38-.29*smooth(.02,.235,t)+.44*smooth(.21,.393,t)-.72*smooth(.427,.575,t))*turn;
    const pitch=(-.29+.46*smooth(.075,.55,t))*turn;
    const roll=(-.31+.364*smooth(.015,.40,t)-.11*smooth(.37,.62,t))*turn;
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
    const nx=sy*cp,ny=sp,nz=cy*cp;
    const cs=Math.cos(roll),sn=Math.sin(roll);
    // R and D are orthonormal screen-right and screen-down, including lens roll.
    const rx=cy*cs-sy*sp*sn, ry=cp*sn, rz=-sy*cs-cy*sp*sn;
    const dx=-cy*sn-sy*sp*cs, dy=cp*cs, dz=sy*sn-cy*sp*cs;
    const settle=smooth(.608,.877,t);
    const tx=mix(patchX+.18*pitchX,finalX,settle);
    const ty=mix(patchY+.49*pitchY,finalY,settle)-28*smooth(.46,.56,t)*turn;
    // At the start of the room reveal the lens still favors the laptop.
    // Constrain the field of view until the desk reaches the right edge.
    const over=tx+w*path/(2*lens)-1672;
    const feather=48*(1-smooth(.786,.942,t));
    const gap=Math.abs(over)<feather ? (over+feather)**2/(4*feather) : Math.max(0,over);
    const distance=path-2*lens/w*gap*smooth(.586,.718,t);
    const depth=(1-smooth(.595,.786,t))*(.13+.87*smooth(.405,.57,t));
    const tz=40*depth*smooth(.39,.56,t);
    // Use target-relative coordinates to preserve subpixel precision at maximum magnification.
    const middleX=w/2,middleY=h/2;
    function transform(element,x,y,z,ux,uy,uz,vx,vy,vz,opacity){
      if(opacity<=.001){if(!element.hidden)element.hidden=true;return;}
      if(element.hidden)element.hidden=false;
      const ox=x-tx,oy=y-ty;
      const row=(a,b,c)=>[
        lens*(rx*a+ry*b+rz*c),
        lens*(dx*a+dy*b+dz*c),
        -(nx*a+ny*b+nz*c)
      ];
      const u=row(ux,uy,uz),v=row(vx,vy,vz),o=row(ox,oy,z-tz);
      const denom=distance;
      o[2]+=distance;
      const run=(axis)=>[(axis[0]+middleX*axis[2])/denom,(axis[1]+middleY*axis[2])/denom,0,axis[2]/denom];
      const matrix=[...run(u),...run(v),0,0,1,0,...run(o)];
      element.style.transform="matrix3d("+matrix.join(",")+")";
      element.style.opacity=String(opacity);
    }
    return {distance,eyeZ:distance*nz+tz,depth,transform,
      axes:[rx,ry,rz,dx,dy,dz,nx,ny,nz],target:[tx-patchX,ty-patchY,tz]};
  }
  function render(t,playing=false){
    assets();
    if(!viewport)measure();
    const camera=project(t),draw=camera.transform;
    const d=camera.distance;
    // The dim room is exposed gradually, the lettering assembles on the same
    // display plane and the optical coatings settle against its actual bezel.
    const roomLight=smooth(.71,.815,t);
    const screenLight=projected?smooth(.722,.769,t):
      display || mosaic ? smooth(.377,.42,t) : smooth(.447,.531,t);
    if(stage.classList.contains("portrait-frame")) room.style.setProperty("--room-light",String(roomLight));
    // The shader owns the steep viewing angles. Defer the expensive CSS
    // composite until the lens is approaching the desk.
    draw(plate,0,0,0,1,0,0,0,1,0,roomLight);
    draw(glass,bounds.x,bounds.y,0,.4,0,0,0,.4,0,screenLight);
    if(display){
      display.draw(t,viewport,camera,playing);
      return;
    }
    const farMask=1-smooth(.31,.429,t);
    const wide=1-smooth(40,67,d),medium=1-smooth(11,21,d),near=1-smooth(4.5,9.4,d);
    // Fade each wider texture in below the closer one before the closer edge enters view.
    const layers=[smooth(32,43,d),smooth(7.5,11,d)*wide,smooth(3,4.5,d)*medium,near];
    const weights=layers.map(alpha=>alpha*farMask);
    bands.forEach((b,i)=>draw(b.element,b.x,b.y,.012,b.sx,0,0,0,b.sy,0,weights[i]));
    charge.style.opacity=String(1-smooth(.015,.22,t));
    const markLight=smooth(.282,.37,t)*(1-smooth(.45,.552,t));
    const backdrop=mosaic?smooth(.282,.37,t)*(1-smooth(.644,.65,t)):markLight;
    if(mosaic && backdrop>.001)mosaic(t);
    const symbol=mosaic?smooth(.282,.37,t)*(1-smooth(.428,.463,t)):markLight;
    const span=Math.min(viewport.w,viewport.h)/viewport.lens*d;
    const logoSize=Math.hypot(18,.49*span);
    const size=84*logoSize/Math.hypot(logoSize,84);
    draw(mark,bounds.x,bounds.y,.018,.5,0,0,0,.5,0,backdrop);
    draw(chip,patchX-size/2,patchY-size/2,.02,size/512,0,0,0,size/512,0,symbol);
    for(const s of sheets){
      const z=s.depth*camera.depth+.025;
      const thickness=s.thickness*camera.depth;
      const outside=smooth(.025,Math.max(.9,z*.17),camera.eyeZ-z);
      const alpha=outside*(1-smooth(.69,.82,t))*(.35+.65*smooth(.43,.55,t));
      draw(s.face,bounds.x,bounds.y,z,.5,0,0,0,.5,0,alpha);
      draw(s.left,bounds.x,bounds.y,z-thickness,0,0,thickness/8,0,.5,0,alpha);
      draw(s.bottom,bounds.x,bounds.y+bounds.h,z-thickness,.5,0,0,0,0,thickness/8,alpha);
      if(alpha>.001)s.glint.style.transform="translateX("+mix(-24,32,smooth(.35,.79,t))+"%)";
    }
    vignette.style.opacity=String(1-smooth(.37,.73,t));
  }
  function reset(){
    // Restore the still composition without replacing its live project or restarting its gold sweep.
    world.hidden=plate.hidden=glass.hidden=false;
    stage.classList.remove("portrait-frame");
    room.style.removeProperty("--room-light");
    for(const element of [world,plate,glass]){
      element.style.removeProperty("transform");element.style.removeProperty("opacity");
    }
  }
  function ready() {
    assets();
    if(!readyPromise) {
      // Upload the first frame under the preparation veil, before starting playback.
      readyPromise=Promise.all([...textures,plate].map(img=>img.decode()))
        .then(()=>{
          if(!stage.classList.contains("preparing"))return;
          measure();render(0);
          return display?.warm();
        })
        .then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        .catch(error=>{readyPromise=null;throw error;});
    }
    const image=stage.querySelector("#screen-image");
    return Promise.all([readyPromise,image.decode()]).then(()=>{projected=display?.select(image)??false;});
  }
  return {measure,render,reset,ready};
};
