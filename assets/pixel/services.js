(() => {
  "use strict";
  const spread=document.querySelector(".service-spread");
  const poster=spread.querySelector(".launch-feature");
  const menu=Array.from(spread.querySelectorAll(".build-menu a"));
  const desktop=matchMedia("(min-width: 761px) and (hover: hover)");
  const previews={
    "/websites":["harmony","Harmony Home Services","A clear path to a first call."],
    "/online-stores":["yonder","Yonder Maps","From a favorite place to a print."],
    "/custom-tools":["/assets/demos/patio-v2/pergola-evening.webp","Interactive patio planner","Let customers try the options."]
  };
  const home=poster.pathname;
  const original=[poster.querySelector("small").textContent,poster.querySelector("strong").textContent];
  function show(link){
    const key=link?.pathname||home;
    const item=menu.find(el=>el.pathname===key);
    menu.forEach(el=>el.classList.toggle("previewed",!!link && el===link));
    if(poster.pathname===key)return;
    const [img,label,title]=previews[key]||[null,...original];
    poster.href=key;
    poster.setAttribute("aria-label","Explore "+item.querySelector(".menu-title").textContent);
    poster.querySelector("small").textContent=label;
    poster.querySelector("strong").textContent=title;
    let art=img && poster.querySelector('[data-art="'+img+'"]');
    if(img && !art){
      art=document.createElement("span");
      art.dataset.art=img;
      art.className="poster-art";
      const picture=new Image();
      picture.alt="";
      picture.src=img.startsWith("/") ? img : "/assets/pixel/"+img+".webp";
      if(key!=="/custom-tools"){
        art.classList.add("site-art");
        art.style.backgroundImage='url("'+item.querySelector("img").src+'")';
      }
      art.append(picture);
      poster.prepend(art);
    }
    for(const layer of poster.querySelectorAll(".poster-art"))layer.classList.toggle("shown",layer===art);
  }
  menu.forEach(link=>{
    link.addEventListener("pointerenter",e=>{if(desktop.matches && e.pointerType!=="touch")show(link);});
    link.addEventListener("focus",()=>{if(desktop.matches)show(link);});
  });
  spread.addEventListener("pointerleave",()=>{if(!spread.matches(":focus-within"))show();});
  spread.addEventListener("focusout",e=>{if(!spread.contains(e.relatedTarget))show();});
  desktop.addEventListener("change",()=>show());
  window.addEventListener("pageshow", event => {
    if (event.persisted) show();
  });
})();
