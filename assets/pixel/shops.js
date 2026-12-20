(() => {
  "use strict";
  const find = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const productCount = find("#product-count");
  const tiers = all(".shop-table tbody tr");
  const shopAsk=find("#shop-inquiry");
  const shopCustom=find("#offer-shops .inline-ask");
  const guideLink=find("#offer-shops .guide-end a");
  function findShop(){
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
    shopAsk.hidden=!valid;
    if(!valid)shopAsk.removeAttribute("href");
    if(valid){
      shopAsk.querySelector(".link-text").textContent=tier?"Ask about Shop "+tier.dataset.limit:"Request a catalog quote";
      shopAsk.href="/contact?service=shop"+(tier?tier.dataset.limit:"custom")+"&products="+quantity+"#project-brief";
    }
    guideLink.href=valid?shopAsk.href:"/contact#project-brief";
    tiers.forEach(row=>{
      row.querySelector("a").href=row===tier?shopAsk.href:"/contact?service=shop"+row.dataset.limit+"#project-brief";
    });
    shopCustom.href=valid&&!tier?shopAsk.href:"/contact?service=shopcustom#project-brief";
  }
  productCount.addEventListener("input",findShop);

  window.addEventListener("pageshow",findShop);
  findShop();
  document.documentElement.classList.add("enhanced");
})();
