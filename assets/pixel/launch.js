(() => {
  "use strict";
  const preview = document.querySelector(".launch-preview");
  const input = preview.querySelector("#preview-name");
  const card = preview.querySelector("#card-sample");
  const title = card.querySelector("#sample-title");
  const email = card.querySelector("#sample-email");
  const domain = card.querySelector("#sample-domain");

  // A visual example only. Keep the name on this page and out of inquiry URLs.
  function render() {
    const name = input.value.trim() || input.placeholder;
    const letters = name.toLowerCase().normalize("NFKD").replace(/&/g, "and")
      .replace(/[^a-z0-9]/g, "") || "yourbusiness";
    // Suggest a shorter address for long names so the type stays legible.
    const slug = letters.slice(0, 18);
    card.dataset.look = preview.querySelector("input:checked").value;
    const length = Array.from(name).length;
    card.dataset.size = length > 30 ? "long" : length > 16 ? "medium" : "short";
    title.textContent = name;
    domain.textContent = slug + ".com";
    email.textContent = "hello@" + domain.textContent;
  }

  preview.addEventListener("input", render);
  window.addEventListener("pageshow", render);
  render();
  preview.hidden = false;
})();
