(() => {
  "use strict";
  const find = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const productCount = find("#product-count");
  const tiers = all(".shop-table tbody tr");
  productCount.addEventListener("input", () => {
    const quantity = productCount.valueAsNumber;
    const valid = Number.isSafeInteger(quantity) && quantity > 0;
    const tier = valid && tiers.find(row => quantity <= Number(row.dataset.limit));
    tiers.forEach(row => row.classList.toggle("is-match", row === tier));
    let message = "Enter a product count to find your tier.";
    if (tier) {
      message = "Shop " + tier.dataset.limit + " covers " + quantity + (quantity === 1 ? " product" : " products") + " for " + tier.cells[1].textContent + " in setup.";
    } else if (valid) {
      message = "For more than 100 products, we’ll quote your launch catalog individually.";
    } else if (productCount.value || productCount.validity.badInput) {
      message = "Enter a whole number of at least 1.";
    }
    find("#shop-match").textContent = message;
  });

  document.documentElement.classList.add("enhanced");
})();
