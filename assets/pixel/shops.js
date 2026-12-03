(() => {
  "use strict";
  const find = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const productCount = find("#product-count");
  const inquiry = find("#shop-inquiry");
  const consultation = find(".guide-end a");
  const tiers = all(".shop-table tbody tr");
  function matchCatalog() {
    const quantity = productCount.valueAsNumber;
    const valid = Number.isSafeInteger(quantity) && quantity > 0;
    const tier = valid && tiers.find(row => quantity <= Number(row.dataset.limit));
    tiers.forEach(row => row.classList.toggle("is-match", row === tier));
    let message = "Enter a product count to find your tier.";
    if (tier) {
      message = "Shop " + tier.dataset.limit + " covers " + quantity + (quantity === 1 ? " product" : " products") + " for " + tier.cells[1].textContent + " in setup.";
      inquiry.textContent = "Ask about Shop " + tier.dataset.limit;
    } else if (valid) {
      message = "For more than 100 products, we’ll quote your launch catalog individually.";
      inquiry.textContent = "Ask about my catalog";
    } else if (productCount.value || productCount.validity.badInput) {
      message = "Enter a whole number of at least 1.";
    }
    find("#shop-match").textContent = message;
    inquiry.hidden = !valid;
    if (valid) {
      const service = tier ? "shop" + tier.dataset.limit : "shopcustom";
      inquiry.href = "/contact?service=" + service + "&products=" + quantity + "#project-brief";
      consultation.href = inquiry.href;
    } else {
      inquiry.removeAttribute("href");
      consultation.href = "/contact#project-brief";
    }
  }
  productCount.addEventListener("input", matchCatalog);
  window.addEventListener("pageshow", matchCatalog);
  matchCatalog();

  document.documentElement.classList.add("enhanced");
})();
