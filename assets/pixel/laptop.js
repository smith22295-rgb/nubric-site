(() => {
  "use strict";
  document.documentElement.classList.add("enhanced");
  const oldSections = new Map([
    ["#services", "/services"], ["#work", "/work/"], ["#about", "/about"],
    ["#contact", "/contact"], ["#business-tools", "/custom-tools"],
    ["#how-we-work", "/process"], ["#ios-apps", "/apps"]
  ]);
  function followOldLink() {
    const destination = oldSections.get(location.hash);
    if (destination) location.replace(destination);
    return Boolean(destination);
  }
  if (followOldLink()) return;
  window.addEventListener("hashchange", followOldLink);
  const find = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const entries = all("#laptop-projects a");
  const reel = find(".reel");
  const stage = find("#stage");
  const studio = find("#studio");
  const openingDialog = find(".opening-dialog");
  const hero = find(".hero-copy");
  const tagline = hero.querySelector("em");
  const phone = matchMedia("(max-width: 700px), (orientation: landscape) and (pointer: coarse) and (max-height: 550px) and (max-width: 1000px)");
  const screen = find("#screen-image");
  const filmButton = find(".film-control");
  const filmLabel = find(".film-label");
  const scrub = find(".scrub");
  const caption = find(".shot-caption span");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const camera = window.createPixelCamera?.(stage);
  const duration = 7400;
  let playRequest = 0;
  let preparedProject = "";
  let selected = entries[0];
  let animation = null;
  let landing;
  let loadLimit;
  let pendingSeek;
  let frameId = 0;
  let lastCaption = "";

  function setImmersive(active) {
    if (typeof openingDialog.showModal !== "function" || openingDialog.open === active) return;
    if (active) {
      studio.style.setProperty("--opening-space", stage.offsetHeight + "px");
      const control = document.activeElement === scrub ? scrub : filmButton;
      hero.inert = true;
      openingDialog.append(stage);
      openingDialog.showModal();
      control.focus({preventScroll:true});
    } else {
      const hadFocus = openingDialog.contains(document.activeElement);
      openingDialog.close();
      openingDialog.before(stage);
      hero.inert = false;
      studio.style.removeProperty("--opening-space");
      if (hadFocus && !document.hidden) filmButton.focus({preventScroll:true});
    }
  }

  const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
  function ease(start, end, value) {
    const x = clamp((value - start) / (end - start));
    return x * x * (3 - 2 * x);
  }
  function makeButton(entry) {
    const id = entry.dataset.id;
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Show " + entry.textContent + " on the laptop");
    button.title = entry.textContent;
    const img = new Image();
    img.alt = "";
    img.src = "/assets/pixel/" + id + ".webp";
    button.append(img);
    button.addEventListener("click", () => { finish(); selectProject(entry); });
    return button;
  }
  const buttons = entries.map(makeButton);
  reel.append(...buttons);
  function cycleLaptop(dir){
    finish();
    const next=(entries.indexOf(selected)+dir+entries.length)%entries.length;
    selectProject(entries[next]);
  }
  for(const button of all("[data-hop]"))button.addEventListener("click",()=>cycleLaptop(Number(button.dataset.hop)));
  reel.addEventListener("keydown",event=>{
    if(!["ArrowLeft","ArrowRight"].includes(event.key))return;
    event.preventDefault();
    cycleLaptop(event.key==="ArrowLeft"?-1:1);
    buttons[entries.indexOf(selected)].focus({preventScroll:true});
  });
  function centerSelection(){
    const button=buttons[entries.indexOf(selected)];
    if(!reel.clientWidth)return;
    const diff=button.getBoundingClientRect().left-reel.getBoundingClientRect().left+(button.offsetWidth-reel.clientWidth)/2;
    reel.scrollBy({left:diff,behavior:reduceMotion.matches?"instant":"smooth"});
  }
  new ResizeObserver(centerSelection).observe(reel);


  function selectProject(entry) {
    selected = entry;
    const id = entry.dataset.id;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(entries[i] === entry)));
    screen.closest(".screen-face").dataset.site = id;
    screen.src = "/assets/pixel/" + id + ".webp";
    screen.alt = entry.textContent + " on the studio laptop";
    find(".tray-intro p").textContent = entry.textContent;
    const detail = find(".desk-detail");
    detail.href = entry.href;
    detail.setAttribute("aria-label", "View project: " + entry.textContent);
    centerSelection();
  }
  // Echo the screen assembly in the real headline, preserving selectable
  // text. Each row follows the leading edge in small, staggered steps.
  function resetPixels(){
    tagline.style.removeProperty("clip-path");
    tagline.style.removeProperty("--pen");
    tagline.style.removeProperty("--spark");
  }
  function writePixels(t){
    if(t<=.797 || t>=.953 || openingDialog.open){
      if(tagline.style.clipPath)resetPixels();
      return;
    }
    const progress=(t-.797)/.156;
    const pen=progress*144-6;
    const end=Math.ceil(pen),start=end-19;
    const points=["-25% -10%"];
    // Each row contains a solid run and a few separate squares ahead of
    // it. Thresholds stay tied to the grid as the letters resolve.
    for(let y=-2;y<24;y++){
      const top=y*5+"%",bottom=(y+1)*5+"%";
      let lit=false;
      for(let x=start;x<=end;x++){
        const phase=((x*29+y*13+x*y*5)%19+19)%19;
        const active=x+phase<end;
        if(lit===active)continue;
        // Only the ends of contiguous runs need vertices.
        points.push(x+"% "+(lit?bottom:top),x+"% "+(lit?top:bottom));
        lit=active;
      }
      points.push(start+"% "+top,start+"% "+bottom);
    }
    points.push("-25% 120%");
    tagline.style.clipPath="polygon("+points.join(",")+")";
    tagline.style.setProperty("--pen",pen.toFixed(2)+"%");
    tagline.style.setProperty("--spark",(ease(.03,.19,progress)*(1-ease(.71,.91,progress))).toFixed(2));
  }
  function render(now) {
    if (!animation) return;
    const t = animation.pausedAt ?? clamp((now - animation.start) / duration);
    camera.render(t,animation.pausedAt==null);
    stage.style.setProperty("--shade-in",ease(.738,.88,t).toFixed(3));
    stage.style.setProperty("--title-in",ease(.763,.862,t).toFixed(3));
    stage.style.setProperty("--italic-in",ease(.797,.854,t).toFixed(3));
    writePixels(t);
    stage.style.setProperty("--copy-in",ease(.844,.982,t).toFixed(3));
    stage.style.setProperty("--progress",t.toFixed(3));
    const percent = Math.round(t*100);
    if (Number(scrub.value) !== percent) scrub.value = percent;
    const message = t<.16 ? "Inside a pixel" : t<.31 ? "The display lights up" : t<.424 ? "The Nubric mark" : t<.516 ? "Pixel by pixel" : t<.611 ? "A website takes shape" : t<.725 ? "Behind the glass" : "The studio comes into view";
    if(message!==lastCaption){caption.textContent=message;lastCaption=message;}
    if(t>=1) land();
    else if(animation.pausedAt == null) frameId=requestAnimationFrame(render);
    else {
      // WebKit can present the previous canvas buffer on a single isolated
      // draw. Present this pose again, then stop completely until input resumes.
      frameId=requestAnimationFrame(()=>{
        if(animation?.pausedAt===t)frameId=requestAnimationFrame(()=>{if(animation?.pausedAt===t)camera.render(t);});
      });
    }
  }
  // The modal and inline phone layouts frame the desk differently. Carry a
  // non-interactive last frame across the boundary, matching the actual LCD.
  function land(){
    if(!openingDialog.open || !stage.classList.contains("portrait-frame") ||
       reduceMotion.matches || !stage.animate){finish();return;}
    const frame=find(".photograph").cloneNode(false);
    frame.append(find(".world").cloneNode(true));
    frame.querySelector("[id]")?.removeAttribute("id");
    frame.setAttribute("aria-hidden","true");
    frame.className="film-landing playing portrait-frame";
    const from=find(".glass").getBoundingClientRect();
    finish();
    const to=find(".glass").getBoundingClientRect();
    const bounds=find(".photograph").getBoundingClientRect();
    if(!to.width || bounds.bottom<=0 || bounds.top>=innerHeight)return;
    const scale=to.width/from.width;
    const x=to.x-from.x*scale,y=to.y-from.y*scale;
    document.body.append(frame);
    const end="translate("+x+"px,"+y+"px) scale("+scale+")";
    const timing={duration:500,easing:"cubic-bezier(.45,0,.23,1)",fill:"forwards"};
    frame.firstElementChild.animate([{transform:"none"},{transform:end}],timing);
    landing=frame.animate([
      {clipPath:"inset(0px 0px)",opacity:1},
      {offset:.87,opacity:1},
      {clipPath:"inset("+bounds.top+"px 0px "+(innerHeight-bounds.bottom)+"px)",opacity:0}
    ],timing);
    landing.onfinish=landing.oncancel=()=>{frame.remove();if(landing?.effect.target===frame)landing=null;};
  }
  function finish() {
    landing?.cancel();
    clearTimeout(loadLimit);
    playRequest++;
    if(frameId) cancelAnimationFrame(frameId);
    frameId=0;animation=null;
    stage.classList.remove("playing","scrubbing","preparing");
    resetPixels();
    camera?.reset();
    setImmersive(false);
    filmLabel.textContent="Replay opening";
    find(".replay-icon").textContent="↺";
    scrub.value=100;
    stage.style.setProperty("--progress",1);
  }
  function begin(pausedAt) {
    clearTimeout(loadLimit);
    stage.classList.remove("preparing");
    stage.classList.add("playing");
    stage.classList.toggle("scrubbing",pausedAt != null);
    camera.measure();
    filmLabel.textContent = pausedAt == null ? "Skip opening" : "Play from here";
    find(".replay-icon").textContent = pausedAt == null ? "→" : "▷";
    animation = {start:performance.now(),pausedAt};
    render(animation.start);
  }
  function play(pausedAt = null) {
    if(!camera) return;
    finish();
    const request = playRequest;
    stage.classList.add("preparing");
    pendingSeek=pausedAt;
    stage.style.setProperty("--progress",pausedAt??0);
    scrub.value=(pausedAt??0)*100;
    filmLabel.textContent="Skip opening";
    find(".replay-icon").textContent="→";
    setImmersive(phone.matches);
    if(preparedProject===screen.src){begin(pausedAt);return;}
    loadLimit=setTimeout(()=>{if(request===playRequest)finish();},2500);
    camera.ready().then(() => {
      if (request !== playRequest || document.hidden) return;
      preparedProject=screen.src;
      begin(pendingSeek);
    }).catch(() => {
      if (request === playRequest) finish();
    });
  }
  filmButton.addEventListener("click", () => {
    if(stage.classList.contains("preparing")){finish();return;}
    if(animation?.pausedAt != null){
      cancelAnimationFrame(frameId);
      animation.start=performance.now()-animation.pausedAt*duration;
      animation.pausedAt=null;stage.classList.remove("scrubbing");filmLabel.textContent="Skip opening";find(".replay-icon").textContent="→";
      render(performance.now());
    }else if(animation) finish();
    else play();
  });
  openingDialog.addEventListener("cancel", event => { event.preventDefault(); finish(); });
  find("#film").addEventListener("displaylost",()=>{preparedProject="";finish();});
  find(".film-exit").addEventListener("click", finish);
  scrub.addEventListener("input", () => {
    const value=Number(scrub.value)/100;
    if(value===1){finish();return;}
    if(stage.classList.contains("preparing")){
      pendingSeek=value;
      stage.style.setProperty("--progress",value);
      return;
    }
    if(!animation) play(value);
    else {
      cancelAnimationFrame(frameId);frameId=0;
      animation.pausedAt=value;stage.classList.add("scrubbing");render(performance.now());
    }
    filmLabel.textContent="Play from here";find(".replay-icon").textContent="▷";
  });
  window.addEventListener("resize", () => {
    landing?.cancel();
    if(!animation) return;
    camera.measure();
    if(animation.pausedAt!=null) render(performance.now());
  });
  phone.addEventListener("change", () => {
    if (!animation && !stage.classList.contains("preparing")) return;
    setImmersive(phone.matches);
    if (!animation) return;
    camera.measure();
    if (animation.pausedAt != null) render(performance.now());
  });
  reduceMotion.addEventListener("change", () => { if(reduceMotion.matches) finish(); });
  document.addEventListener("visibilitychange", () => {
    if(document.hidden && (animation || stage.classList.contains("preparing"))) finish();
  });
  document.addEventListener("keydown", event => {
    if(event.key === "Escape" && (animation || stage.classList.contains("preparing"))) finish();
  });
  hero.addEventListener("focusin", () => { if (!hero.inert) finish(); });
  find(".skip-link").addEventListener("click", event => {
    event.preventDefault();
    find("#main").focus();
  });

  selectProject(entries[0]);
  if (!camera) { find(".film-transport").hidden = true; return; }
  const motionAllowed = !reduceMotion.matches && !matchMedia("(forced-colors: active)").matches;
  let seen = false;
  try { seen = sessionStorage.getItem("nubric-studio-opening") === "seen"; } catch {}
  if (motionAllowed && !seen) {
    try { sessionStorage.setItem("nubric-studio-opening", "seen"); } catch {}
    play();
  }
})();
