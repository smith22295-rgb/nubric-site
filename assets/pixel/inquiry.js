(() => {
  "use strict";
  const service = document.querySelector("#brief-service");
  const notes = document.querySelector("#brief-notes");
  const email = document.querySelector(".contact-block .email");
  const projects = new Map([
    ["yonder","Yonder Maps"], ["harmony","Harmony Home Services"],
    ["performance","Performance Pool Care"], ["forge","File2Forge"],
    ["engraving","A to Z Engraving"], ["axiom","Axiom Tags"],
    ["foodplot","Food Plot Calculator"]
  ]);
  const query = new URLSearchParams(location.search);
  const project = projects.get(query.get("example"));
  if (project && !notes.value.trim()) {
    notes.value = "I liked " + project + " in your portfolio. Can we discuss something similar for my business?\n\nMy idea:\n";
  }
  const feature = query.get("feature");
  if (query.get("service") === "custom" && !notes.value.trim() &&
      ["Rental cleaning calculator","Home watch inquiry","Boat wrap designer","Fishing charter planner","Remodel visualizer","Tile order calculator","Landscape lighting designer","Restoration intake map"].includes(feature)) {
    notes.value = "I liked the " + feature.toLowerCase() + " demo. Can we discuss a similar tool for my business?\n\nMy idea:\n";
  }
  function updateEmail() {
    const label = service.value === "unsure" ? "Free consultation" : service.selectedOptions[0].textContent;
    const count = query.get("products");
    const isShop = /^shop(?:10|25|50|100|custom)$/.test(service.value);
    let extra = project || "";
    if (service.value === query.get("service")) {
      if (isShop && /^[1-9][0-9]{0,14}$/.test(count)) extra = count + (count === "1" ? " product" : " products");
      if (service.value === "custom" && ["Outdoor-living visualizer","Service estimate tool","Product builder","AI assistant","Rental cleaning calculator","Home watch inquiry","Boat wrap designer","Fishing charter planner","Remodel visualizer","Tile order calculator","Landscape lighting designer","Restoration intake map"].includes(query.get("feature"))) extra = query.get("feature");
    }
    email.href = "mailto:info@nubric.dev?subject=" + encodeURIComponent([label,extra].filter(Boolean).join(" — "));
  }
  updateEmail();
  service.addEventListener("change",updateEmail);
  window.addEventListener("pageshow",updateEmail);
})();
