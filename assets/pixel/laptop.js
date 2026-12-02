(() => {
  "use strict";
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
  const entries = [...document.querySelectorAll("#laptop-projects a")];
  const reel = find(".reel");
  const stage = find("#stage");
  const screen = find("#screen-image");
  const filmButton = find(".film-control");
  const heroCopy = find(".hero-copy");
  const openingDialog = find(".opening-dialog");
  const phone = matchMedia("(max-width: 700px), (orientation: landscape) and (pointer: coarse) and (max-height: 550px) and (max-width: 1000px)");
  const studio = stage.parentElement;
  const filmLabel = find(".film-label");
  const scrub = find(".scrub");
  const caption = find(".shot-caption span");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const camera = window.createPixelCamera?.(stage);
  const duration = 9100;
  let playRequest = 0;
  let materialsReady = false;

  let animation = null;
  let frameId = 0;
  let lastCaption = "";

  function setImmersive(active) {
    if (!openingDialog || typeof openingDialog.showModal !== "function" || openingDialog.open === active) return;
    if (active) {
      // Keep the page at its current scroll position while its stage is in the top layer.
      studio.style.setProperty("--opening-space", stage.offsetHeight + "px");
      const focusTarget = document.activeElement === scrub ? scrub : filmButton;
      heroCopy.inert = true;
      openingDialog.append(stage);
      openingDialog.showModal();
      focusTarget.focus({preventScroll:true});
    } else {
      const hadFocus = openingDialog.contains(document.activeElement);
      openingDialog.close();
      openingDialog.before(stage);
      heroCopy.inert = false;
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

  function selectProject(entry) {
    const id = entry.dataset.id;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(entries[i] === entry)));
    screen.closest(".screen-face").dataset.site = id;
    screen.src = "/assets/pixel/" + id + ".webp";
    screen.alt = entry.textContent + " on the studio laptop";
    find(".tray-intro p").textContent = entry.textContent;
    const detail = find(".desk-detail");
    detail.href = "/work/#" + id;
    detail.setAttribute("aria-label", "View project: " + entry.textContent);
  }
  function render(now) {
    if (!animation) return;
    const t = animation.pausedAt ?? clamp((now - animation.start) / duration);
    camera.render(t);
    const copy = ease(.76,.97,t);
    stage.style.setProperty("--copy-show",copy.toFixed(3));
    stage.style.setProperty("--copy-rise",((1-copy)*14).toFixed(1)+"px");
    stage.style.setProperty("--progress",t.toFixed(3));
    const percent = Math.round(t*100);
    if (Number(scrub.value) !== percent) scrub.value = percent;
    const message = t<.23 ? "Inside a pixel" : t<.41 ? "Through the color filter" : t<.54 ? "The polarizing film" : t<.66 ? "Through the cover glass" : t<.83 ? "A website takes shape" : "The studio comes into view";
    if(message!==lastCaption){caption.textContent=message;lastCaption=message;}
    if(t>=1) finish();
    else if(animation.pausedAt == null) frameId=requestAnimationFrame(render);
  }
  function finish() {
    playRequest++;
    if(frameId) cancelAnimationFrame(frameId);
    frameId=0;animation=null;
    stage.classList.remove("playing","scrubbing","preparing");
    camera?.reset();
    setImmersive(false);
    filmLabel.textContent="Replay opening";
    find(".replay-icon").textContent="↺";
    scrub.value=100;
  }
  function begin(pausedAt) {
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
    filmLabel.textContent="Skip opening";
    setImmersive(phone.matches);
    if(materialsReady){begin(pausedAt);return;}
    camera.ready().then(() => {
      materialsReady = true;
      if (request === playRequest && !document.hidden) begin(pausedAt);
    }).catch(() => {
      if (request === playRequest) finish();
    });
  }
  filmButton.addEventListener("click", () => {
    if(stage.classList.contains("preparing")){finish();return;}
    if(animation?.pausedAt != null){
      animation.start=performance.now()-animation.pausedAt*duration;
      animation.pausedAt=null;stage.classList.remove("scrubbing");filmLabel.textContent="Skip opening";find(".replay-icon").textContent="→";
      render(performance.now());
    }else if(animation) finish();
    else play();
  });
  find(".film-exit")?.addEventListener("click", finish);
  openingDialog?.addEventListener("cancel", event => { event.preventDefault(); finish(); });
  scrub.addEventListener("input", () => {
    const value=Number(scrub.value)/100;
    if(value===1){finish();return;}
    if(!animation) play(value);
    else {
      cancelAnimationFrame(frameId);frameId=0;
      animation.pausedAt=value;stage.classList.add("scrubbing");render(performance.now());
    }
    filmLabel.textContent="Play from here";find(".replay-icon").textContent="▷";
  });
  window.addEventListener("resize", () => {
    if(!animation) return;
    camera.measure();
    if(animation.pausedAt!=null) render(performance.now());
  });
  phone.addEventListener("change", () => {
    if (!animation && !stage.classList.contains("preparing")) return;
    setImmersive(phone.matches);
    if (animation) {
      camera.measure();
      if (animation.pausedAt != null) render(performance.now());
    }
  });
  reduceMotion.addEventListener("change", () => { if(reduceMotion.matches) finish(); });
  document.addEventListener("visibilitychange", () => {
    if(document.hidden && (animation || stage.classList.contains("preparing"))) finish();
  });
  document.addEventListener("keydown", event => {
    if(event.key === "Escape" && (animation || stage.classList.contains("preparing"))) {
      event.preventDefault();
      finish();
    }
  });
  heroCopy.querySelector("a").addEventListener("focus", () => {
    if (!heroCopy.inert) finish();
  });
  find(".skip-link").addEventListener("click", event => {
    event.preventDefault();
    find("#main").focus();
  });
  document.documentElement.classList.add("enhanced");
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
