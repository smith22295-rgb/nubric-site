(() => {
  "use strict";
  const find = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const entries = all(".project-list a");
  let selected = entries[0];
  let currentShot = "home";
  const archive = window.createStudioArchive(find(".project-list"), entries, entry => {
    selectProject(entry);
    rememberSelection();
  });
  const viewer = find("#close-up");
  const zoom = find(".zoom-frame button");
  const preview = zoom.querySelector("img");
  const details = {
    yonder:["shops","Compare shop tiers","unsure"],
    harmony:["websites","See website pricing","unsure"],
    performance:["websites","See website pricing","unsure"],
    engraving:["shops","Compare shop tiers","unsure"],
    axiom:["tools","Explore custom ordering","custom"],
    forge:["tools","Explore custom ordering","custom"],
    foodplot:["tools","Explore interactive tools","content"]
  };
  function resetZoom(){
    zoom.setAttribute("aria-pressed","false");
    zoom.setAttribute("aria-label","Zoom in");
    zoom.parentNode.scrollTo(0,0);
  }
  function showPreview(){
    resetZoom();
    preview.src=find("#project-image").src;
    preview.alt=find("#project-image").alt;
    find("#close-up-title").textContent=selected.textContent;
  }
  find(".view-large").addEventListener("click",()=>{
    if(!viewer.showModal){window.location.href=find("#project-image").src;return;}
    viewer.showModal();
    showPreview();
  });
  find(".close-preview").addEventListener("click",()=>viewer.close());
  viewer.addEventListener("close",()=>{
    if(!viewer.open)find(".view-large").focus({preventScroll:true});
  });
  viewer.addEventListener("click",event=>{
    if(event.target!==viewer)return;
    const rect=viewer.getBoundingClientRect();
    if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom)viewer.close();
  });
  zoom.addEventListener("click",e=>{
    if(zoom.getAttribute("aria-pressed")==="true"){resetZoom();return;}
    const box=preview.getBoundingClientRect();
    const x=e.detail?(e.clientX-box.left)/box.width:.5;
    const y=e.detail?(e.clientY-box.top)/box.height:.5;
    zoom.setAttribute("aria-pressed","true");
    zoom.setAttribute("aria-label","Zoom out");
    const frame=zoom.parentNode;
    frame.scrollTo(x*frame.scrollWidth-frame.clientWidth/2,y*frame.scrollHeight-frame.clientHeight/2);
  });
  viewer.addEventListener("keydown",event=>{
    if(!["ArrowLeft","ArrowRight"].includes(event.key) || zoom.getAttribute("aria-pressed")==="true")return;
    event.preventDefault();
    selectShot(currentShot==="home"?"detail":"home");
    rememberSelection();
  });


  function rememberSelection() {
    const hash = "#" + selected.dataset.id + (currentShot === "detail" ? "?shot=detail" : "");
    if (location.hash !== hash) history.replaceState(null, "", hash);
  }
  function selectShot(shot) {
    currentShot = shot;
    const isDetail = shot === "detail";
    const src = "/assets/pixel/" + selected.dataset.id + (isDetail ? "-detail" : "") + ".webp";
    archive.show(selected, src, selected.textContent + " — " + (isDetail ? selected.dataset.detail : "homepage"));
    all(".shot-choices button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.shot === shot)));
    if(viewer.open)showPreview();
  }
  function selectProject(entry) {
    if (entry !== selected) currentShot = "home";
    selected = entry;
    const {id, detail, desc, category} = entry.dataset;
    const position = entries.indexOf(entry);
    entries.forEach((item, i) => {
      if (entry === item) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
    });
    find("#project-title").textContent = entry.textContent;
    find("#project-desc").textContent = desc;
    find("#project-category").textContent = category;
    find("#project-counter").textContent = (position + 1) + " / " + entries.length;
    find("#project-announcement").textContent = entry.textContent + ", project " + (position + 1) + " of " + entries.length;
    find("#case-link").href = entry.href;
    all('[data-shot="detail"]').forEach(button=>button.textContent=detail);
    const [route,label,service]=details[id];
    const guides = {shops:"/online-stores", websites:"/websites", tools:"/custom-tools"};
    find("#related-service").href=guides[route];
    find("#related-service .link-text").textContent=label;
    find("#project-ask").href="/contact?service="+service+"&example="+id+"#project-brief";
    selectShot(currentShot);
  }
  all(".shot-choices button").forEach(button => button.addEventListener("click", () => {
    selectShot(button.dataset.shot);
    rememberSelection();
  }));

  document.documentElement.classList.add("enhanced");

  function restoreProject() {
    const [key, query] = location.hash.slice(1).split("?");
    const entry = entries.find(link => link.dataset.id === key) || entries[0];
    currentShot = "home";
    selectProject(entry);
    if (new URLSearchParams(query).get("shot") === "detail") selectShot("detail");
  }
  window.addEventListener("hashchange", restoreProject);
  restoreProject();
})();
