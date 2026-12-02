// Project every material, the project page and the desk through one pinhole lens.
// The browser composites a few image planes. There is no per-pixel drawing on playback.
window.createPixelCamera = function(stage) {
  const film = stage.querySelector("#film");
  const world = stage.querySelector(".world");
  const plate = stage.querySelector(".plate");
  const glass = stage.querySelector(".glass");
  const room = stage.querySelector(".photograph");
  const bounds = { x:788.5, y:256, w:561, h:335 };
  const pitchX = bounds.w / 260, pitchY = bounds.h / 208;
  const patchX = bounds.x + 8*pitchX, patchY = bounds.y + 190*pitchY;
  const clamp = v => Math.max(0,Math.min(1,v));
  function smooth(a,b,t) {
    const u=clamp((t-a)/(b-a));return u*u*(3-2*u);
  }
  const mix = (a,b,t) => a+(b-a)*t;
  const bands=[];
  const sheets=[];
  const textures=[];
  let vignette,charge,readyPromise,loaded=false,viewport;
  function plane(name,w,h) {
    const element = document.createElement("div");
    element.className = "optic-plane "+name;
    element.style.width=w+"px";element.style.height=h+"px";
    film.append(element);
    return element;
  }
  function assets() {
    if(loaded)return;
    loaded=true;
    // These share a sampling origin. Low-pass filtering removes cell detail
    // below display resolution without a hard grid switch or a moiré pulse.
    for(const [size,width,height,nx,ny,originX,originY] of [
      ["field",1872,988,260,208,bounds.x,bounds.y],
      ["wide",2304,1224,90,72,bounds.x,bounds.y+136*pitchY],
      ["mid",2400,1278,30,24,bounds.x,patchY-12*pitchY],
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
    for(const [type,depth,thickness] of [["filter",3.8,.9],["polarizer",23,1.1],["cover",78,1.8]]){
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
    // A tall phone should still see both edges of the laptop at the end of the pullback.
    const portraitFrame=stage.closest(".opening-dialog[open]") && cover*bounds.w*1.28>w;
    const fit=portraitFrame ? w/(bounds.w*1.28) : cover;
    stage.classList.toggle("portrait-frame", Boolean(portraitFrame));
    const xBias=matchMedia("(max-width:700px)").matches?.74:.5;
    viewport={w,h,fit,lens:Math.max(w*.82,h*1.12),
      finalX:portraitFrame ? bounds.x+bounds.w/2 : ((1672*fit-w)*xBias+w*.5)/fit,finalY:470.5};
  }
  function project(t){
    const {w,h,lens,fit,finalX,finalY}=viewport;
    // Ease optical magnification on a logarithmic scale. The same continuous
    // distance carries the lens from a fraction of one RGB group to the room.
    const velocity=t*t*(3-2*t);
    const q=velocity+.15*Math.sin(Math.PI*velocity);
    const start=2.15, end=lens/fit;
    const distance=start*Math.pow(end/start,q);
    const arc=Math.sin(Math.PI*smooth(.03,.89,t));
    const turn=1-smooth(.48,.79,t);
    const yaw=(-.53-.60*arc)*turn, pitch=(-.22+.75*arc)*turn;
    const roll=(-.14+.095*arc)*(1-smooth(.47,.88,t));
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
    const nx=sy*cp,ny=sp,nz=cy*cp;
    const cs=Math.cos(roll),sn=Math.sin(roll);
    // R and D are orthonormal screen-right and screen-down, including lens roll.
    const rx=cy*cs-sy*sp*sn, ry=cp*sn, rz=-sy*cs-cy*sp*sn;
    const dx=-cy*sn-sy*sp*cs, dy=cp*cs, dz=sy*sn-cy*sp*cs;
    const settle=smooth(.54,.99,t);
    const tx=mix(patchX+.18*pitchX,finalX,settle);
    const ty=mix(patchY+.49*pitchY,finalY,settle);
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
      const u=row(ux,uy,uz),v=row(vx,vy,vz),o=row(ox,oy,z);
      const denom=distance;
      o[2]+=distance;
      const run=(axis)=>[(axis[0]+middleX*axis[2])/denom,(axis[1]+middleY*axis[2])/denom,0,axis[2]/denom];
      const matrix=[...run(u),...run(v),0,0,1,0,...run(o)];
      element.style.transform="matrix3d("+matrix.join(",")+")";
      element.style.opacity=String(opacity);
    }
    return {distance,eyeZ:distance*nz,transform};
  }
  function render(t){
    assets();
    if(!viewport)measure();
    const camera=project(t),draw=camera.transform;
    const d=camera.distance;
    // The dim room is exposed gradually, the lettering assembles on the same
    // display plane and the optical coatings settle against its actual bezel.
    const roomLight=smooth(.55,.80,t), screenLight=smooth(.47,.72,t);
    if(stage.classList.contains("portrait-frame")) room.style.setProperty("--room-light",String(roomLight));
    draw(plate,0,0,0,1,0,0,0,1,0,roomLight);
    draw(glass,bounds.x,bounds.y,0,.4,0,0,0,.4,0,screenLight);
    const farMask=1-smooth(.39,.63,t);
    const wide=1-smooth(40,67,d),medium=1-smooth(11,21,d),near=1-smooth(4.5,9.4,d);
    // Draw the coarser exposure underneath each dissolving high-resolution patch.
    const weights=[d>35?farMask:0,d>9?wide*farMask:0,d>3?medium*farMask:0,near*farMask];
    bands.forEach((b,i)=>draw(b.element,b.x,b.y,.012,b.sx,0,0,0,b.sy,0,weights[i]));
    charge.style.opacity=String(1-smooth(.015,.22,t));
    const closed=smooth(.65,.86,t);
    for(const s of sheets){
      const z=s.depth*(1-closed)+.025;
      const thickness=s.thickness*(1-closed);
      const outside=smooth(.025,Math.max(.9,z*.17),camera.eyeZ-z);
      const alpha=outside*(1-smooth(.71,.89,t));
      draw(s.face,bounds.x,bounds.y,z,.5,0,0,0,.5,0,alpha);
      draw(s.left,bounds.x,bounds.y,z-thickness,0,0,thickness/8,0,.5,0,alpha);
      draw(s.bottom,bounds.x,bounds.y+bounds.h,z-thickness,.5,0,0,0,0,thickness/8,alpha);
      if(alpha>.001)s.glint.style.transform="translateX("+mix(-24,32,smooth(.30,.83,t))+"%)";
    }
    vignette.style.opacity=String(1-smooth(.38,.79,t));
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
      // Give the compositor an actual paint of the optical materials before
      // starting the clock. Decoding an image alone does not upload its tiles.
      readyPromise=Promise.all([...textures,plate].map(img=>img.decode()))
        .then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        .catch(error=>{readyPromise=null;throw error;});
    }
    return Promise.all([readyPromise,stage.querySelector("#screen-image").decode()]);
  }
  return {measure,render,reset,ready};
};
