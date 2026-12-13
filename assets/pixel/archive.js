// The same project selection drives the archive, laptop and case-study link.
window.createStudioArchive = function (stage, entries, choose) {
  const cards = entries.map(link => {
    const title = link.textContent;
    const image = new Image();
    image.alt = "";
    image.src = "/assets/pixel/" + link.dataset.id + ".webp";
    const name = document.createElement("span");
    name.className = "visually-hidden";
    name.textContent = title;
    const face = document.createElement("span");
    face.className = "cover-face";
    face.style.setProperty("--cover-art", 'url("' + image.src + '")');
    face.append(image);
    link.replaceChildren(face, name);
    link.draggable = false;
    return {link, face, image, title, home:image.getAttribute("src")};
  });
  let active = 0;
  let drag;
  let dragFrame = 0;
  let suppressClick = 0;
  const count = cards.length;
  const wrap = index => ((index % count) + count) % count;
  const spacing = () => Math.max(1, Math.min(stage.clientWidth * .29, 300));

  function paint(fraction = 0) {
    const step = spacing();
    cards.forEach(({link}, i) => {
      const d = wrap(i - active - fraction + count / 2) - count / 2;
      const distance = Math.abs(d);
      link.style.setProperty("--slide-x", (d * step) + "px");
      link.style.setProperty("--slide-z", -Math.min(distance * 155, 450) + "px");
      link.style.setProperty("--turn", (-Math.sign(d) * Math.min(distance * 58, 58)) + "deg");
      link.style.setProperty("--size", 1 - Math.min(distance * .13, .3));
      link.style.zIndex = String(100 - Math.round(distance * 20));
      const fade = Math.max(0, Math.min(1, (distance - 1.9) / .9));
      link.style.opacity = String(1 - fade * fade * (3 - 2 * fade));
      link.inert = distance >= 2.8;
    });
  }
  function show(entry, src, alt) {
    const old = cards[active];
    const next = entries.indexOf(entry);
    if (active !== next) {
      old.image.src = old.home;
      old.image.alt = "";
      old.image.removeAttribute("id");
      old.face.style.setProperty("--cover-art", 'url("' + old.image.src + '")');
      active = next;
    }
    const current = cards[active];
    current.image.id = "project-image";
    current.image.src = src;
    current.image.alt = alt;
    current.face.style.setProperty("--cover-art", 'url("' + current.image.src + '")');
    cards.forEach(({link,title}, i) => {
      link.tabIndex = i === active ? 0 : -1;
      link.setAttribute("aria-label", (i === active ? "Open case study for " : "Show ") + title);
    });
    paint();
  }
  function move(index, focus = false) {
    const target = entries[wrap(index)];
    choose(target);
    if (focus) target.focus({preventScroll:true});
  }
  for (const [i,{link}] of cards.entries()) {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      if (event.detail && performance.now() < suppressClick) { event.preventDefault(); return; }
      if (i !== active) { event.preventDefault(); move(i); }
    });
  }
  document.querySelectorAll(".archive-controls [data-step]").forEach(button => {
    button.addEventListener("click", () => move(active + Number(button.dataset.step)));
  });
  stage.addEventListener("keydown", event => {
    const targets = {ArrowLeft:active - 1, ArrowRight:active + 1, Home:0, End:count - 1};
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    move(targets[event.key], true);
  });
  stage.addEventListener("dragstart", event => event.preventDefault());
  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = 0;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  });
  stage.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(event.clientY - drag.y) * 1.2) {
      drag.moved = true;
      stage.setPointerCapture(event.pointerId);
      stage.classList.add("dragging");
    }
    if (!drag.moved) return;
    drag.dx = dx;
    if (!dragFrame) dragFrame = requestAnimationFrame(() => {
      dragFrame = 0;
      if (drag?.moved) paint(-drag.dx / spacing());
    });
  });
  function release(event, cancel = false) {
    if (!drag || (event && drag.id !== event.pointerId)) return;
    const {id,x,moved} = drag;
    drag = null;
    cancelAnimationFrame(dragFrame);
    dragFrame = 0;
    stage.classList.remove("dragging");
    if (stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
    if (!moved) return;
    suppressClick = performance.now() + 650;
    const dx = cancel ? 0 : event.clientX - x;
    if (Math.abs(dx) > Math.min(70, stage.clientWidth * .10)) {
      move(active + (Math.round(-dx / spacing()) || -Math.sign(dx)));
    } else paint();
  }
  stage.addEventListener("pointerup", event => release(event));
  stage.addEventListener("pointercancel", event => release(event, true));
  stage.addEventListener("lostpointercapture", event => { if (event.target === stage) release(event, true); });
  stage.addEventListener("pointerleave", () => { if (drag && !drag.moved) drag = null; });
  window.addEventListener("blur", () => release(null, true));
  new ResizeObserver(() => paint(drag?.moved ? -drag.dx / spacing() : 0)).observe(stage);
  return {show};
};
