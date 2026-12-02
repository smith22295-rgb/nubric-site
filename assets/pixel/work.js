(() => {
  "use strict";
  const find = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const entries = all(".project-list a");
  let selected = entries[0];
  let currentShot = "home";
  const archive = window.createStudioArchive(find(".project-list"), entries, selectProject);
  function selectShot(shot) {
    currentShot = shot;
    const isDetail = shot === "detail";
    const src = "/assets/pixel/" + selected.dataset.id + (isDetail ? "-detail" : "") + ".webp";
    archive.show(selected, src, selected.textContent + " — " + (isDetail ? selected.dataset.detail : "homepage"));
    all(".shot-choices button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.shot === shot)));
  }
  function selectProject(entry) {
    if (entry !== selected) currentShot = "home";
    selected = entry;
    const {id, detail, desc, category} = entry.dataset;
    const position = entries.indexOf(entry);
    entries.forEach(item => {
      if (entry === item) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
    });
    find("#project-title").textContent = entry.textContent;
    find("#project-desc").textContent = desc;
    find("#project-category").textContent = category;
    find("#project-counter").textContent = (position + 1) + " / " + entries.length;
    find("#project-announcement").textContent = entry.textContent + ", project " + (position + 1) + " of " + entries.length;
    find("#case-link").href = entry.href;
    if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
    find('[data-shot="detail"]').textContent = detail;
    selectShot(currentShot);
  }
  all(".shot-choices button").forEach(button => button.addEventListener("click", () => selectShot(button.dataset.shot)));

  document.documentElement.classList.add("enhanced");
  function restoreProject() {
    selectProject(entries.find(entry => "#" + entry.dataset.id === location.hash) || entries[0]);
  }
  window.addEventListener("hashchange", restoreProject);
  restoreProject();
})();
