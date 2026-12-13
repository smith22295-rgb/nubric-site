(() => {
  "use strict";
  const menu = document.querySelector(".service-navigation details");
  if (!menu) return;
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary").focus();
  });
  document.addEventListener("click", event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  menu.addEventListener("focusout", event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
  // A visitor can already be using the menu when slow images finish loading.
  window.addEventListener("pageshow", event => {
    if (event.persisted) menu.open = false;
  });
})();
