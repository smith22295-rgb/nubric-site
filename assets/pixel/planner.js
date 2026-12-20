(() => {
  "use strict";
  // Keep the current photograph visible until its replacement has decoded.
  // A later choice always supersedes an earlier request on slow connections.
  const planner=document.querySelector(".patio-demo");
  const scene=planner.querySelector(".scene");
  const status=document.querySelector("#plan-summary");
  const shade=planner.querySelector("#pergola");
  const light=planner.querySelector("#evening");
  const initial=scene.querySelector(".scene-layer");
  const layers=new Map([["pergola-day",initial]]);
  let active="pergola-day",serial=0;
  async function illustrate(){
    const request=++serial;
    const tone=planner.querySelector("input:checked[type=radio]");
    const key=(shade.checked?"pergola":"open")+(light.checked?"-evening":"-day");
    scene.dataset.tone=tone.value;
    if(!layers.has(key)){
      const layer=initial.cloneNode(true);
      layer.classList.remove("shown");
      for(const img of layer.children){
        img.loading="eager";
        img.src="/assets/demos/patio-v2/"+key+".webp";
      }
      layers.set(key,layer);
      scene.append(layer);
    }
    const next=layers.get(key);
    scene.setAttribute("aria-busy","true");
    try{
      if(key!==active)await Promise.all([...next.children].map(img=>img.decode()));
      if(request!==serial)return;
      layers.get(active).classList.remove("shown");
      next.classList.add("shown");
      active=key;
      const description=[tone.labels[0].textContent.trim()+" stone",shade.checked?"Pergola":"Open sky",light.checked?"Evening lights":"Daylight"];
      scene.setAttribute("aria-label","Sample patio, "+description.join(", "));
      const finish=tone.value==="ivory"?"an ivory":"a "+tone.value;
      const features=[shade.checked?"a pergola":"an open view of the sky","poolside seating"];
      if(light.checked)features.push("evening lighting");
      const last=features.pop();
      status.textContent="I’d like a quote for "+finish+" stone patio with "+features.join(", ")+" and "+last+".";
    }catch{
      if(request!==serial)return;
      shade.checked=active.startsWith("pergola");
      light.checked=active.endsWith("evening");
      next.remove();
      layers.delete(key);
      status.textContent="That preview couldn’t load. Try the option again.";
    }finally{
      if(request===serial)scene.setAttribute("aria-busy","false");
    }
  }
  planner.addEventListener("change",illustrate);
  window.addEventListener("pageshow",()=>{illustrate();});
  document.documentElement.classList.add("enhanced");
})();
