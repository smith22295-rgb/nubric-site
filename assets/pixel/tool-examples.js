(() => {
  "use strict";
  const lab = document.querySelector("[data-lab]");
  const find = selector => lab.querySelector(selector);
  const tabs = [...lab.querySelectorAll(".lab-tabs a")];
  const panels = tabs.map(tab => find(tab.hash));
  const standalone = !document.querySelector("#studio");
  const menu = find(".lab-tabs");
  const rail = matchMedia("(min-width: 1080px)");
  const phone = matchMedia("(max-width: 795px)");
  function orient(){
    menu.setAttribute("aria-orientation",rail.matches?"vertical":"horizontal");
  }
  function select(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", i === index);
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    const following = tabs[(index+1) % tabs.length].querySelector("span");
    find(".next-demo span").textContent = "Next · " + following.firstChild.textContent;
    if (index === 0) renderProduct();
  }
  function fromURL() {
    const hash = location.hash.split("?")[0];
    const index = tabs.findIndex(tab => tab.hash === hash);
    if (index < 0 && !standalone && hash !== "#offer-tools") return;
    select(Math.max(0,index));
    if (index >= 0) requestAnimationFrame(()=>reveal(index));
  }
  function reveal(index) {
    const target = phone.matches ? panels[index] : lab;
    target.scrollIntoView({block:"start",behavior:"instant"});
  }
  function activate(i) {
    select(i);
    if (standalone) history.replaceState(history.state, "", tabs[i].hash);
    else if (location.hash !== "#offer-tools") history.replaceState(history.state, "", "#offer-tools");
  }
  find(".next-demo").addEventListener("click",() => {
    const next = (panels.findIndex(panel=>!panel.hidden)+1)%tabs.length;
    activate(next);
    panels[next].focus({preventScroll:true});
    reveal(next);
  });
  find(".all-demos").addEventListener("click",() => {
    tabs[panels.findIndex(panel=>!panel.hidden)].focus({preventScroll:true});
    menu.scrollIntoView({block:"start"});
  });
  menu.setAttribute("role","tablist");
  orient();
  rail.addEventListener("change",orient);
  tabs.forEach((tab, i) => {
    tab.setAttribute("role","tab");
    tab.setAttribute("aria-controls",panels[i].id);
    panels[i].setAttribute("role","tabpanel");
    panels[i].tabIndex = 0;
    tab.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      activate(i);
      if (!rail.matches && event.detail > 0) reveal(i);
    });
    tab.addEventListener("keydown", event => {
      const step = rail.matches ? 1 : phone.matches ? 2 : 3;
      const next = {ArrowLeft:i-1, ArrowRight:i+1, ArrowUp:i-step, ArrowDown:i+step, Home:0, End:tabs.length-1, " ":i}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const dest = (next+tabs.length) % tabs.length;
      tabs[dest].focus();
      activate(dest);
    });
  });
  const dollars = amount => "$" + amount.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2
  });
  const product = find("#product");
  const lettering = find("#cup-lettering");
  const stage = find(".cup-stage");
  // The preview and the shop's example order use the same selections.
  function renderProduct() {
    const name = find("#inscription").value.trim().toUpperCase();
    const finish = find("[name=finish]:checked").value;
    const motif = find("[name=motif]:checked").value;
    const count = Number(find("#cup-count").value);
    const price = count >= 100 ? 18 : count >= 48 ? 21 : count >= 24 ? 23 : count >= 12 ? 26 : 32;
    stage.dataset.finish = finish.toLowerCase();
    stage.dataset.art = motif.toLowerCase();
    find("#finish-caption").textContent = finish;
    lettering.textContent = name;
    lettering.setAttribute("font-size", "19");
    lettering.setAttribute("letter-spacing", "2");
    const width = lettering.getComputedTextLength();
    if (width > 148) {
      lettering.setAttribute("letter-spacing", ".6");
      lettering.setAttribute("font-size", String(19*148/width));
    }
    const spec = count+" "+finish+" tumbler"+(count===1?"":"s")+" · "+motif+(name?" · “"+name+"”":" · No text");
    find(".cup-art").setAttribute("aria-label",spec);
    find("#cup-spec").textContent = spec;
    find("#cup-total").textContent = dollars(count*price);
    find("#unit-price").textContent = "Sample pricing · "+dollars(price)+" each";
  }
  product.addEventListener("input",renderProduct);
  document.fonts.ready.then(renderProduct);

  const area = find("#area");
  function estimate() {
    const size = Number(area.value);
    const base = Math.max(100, size*.25);
    const extras = [...lab.querySelectorAll("#estimate input:checked")];
    const price = dollars(extras.reduce((sum, extra) => sum+Number(extra.value),base));
    const feet = size.toLocaleString("en-US")+" sq ft";
    const items = [feet+" driveway", ...extras.map(extra => extra.id === "walk"?"walkway":"lanai")].join(" + ");
    area.setAttribute("aria-valuetext",feet);
    find("#area-value").textContent = feet;
    find("#wash-items").textContent = items;
    find("#wash-spec").textContent = items+" · "+price+" estimate";
    find("#wash-price").textContent = price;
    find("#wash-total").textContent = price;
  }
  find("#estimate").addEventListener("input",estimate);


  // The full-page examples and this picker share the same prices and intake paths.
  const {calculateEstimate,advanceIntake,intakeSummary,startIntake,dollars:formatCents} = window.NubricPropertyTools;
  const rental = find("#rental");
  function row(label, value) {
    const block = document.createElement("div");
    const key = document.createElement("dt");
    const detail = document.createElement("dd");
    key.textContent = label;
    detail.textContent = value;
    block.append(key,detail);
    return block;
  }
  function updateBill() {
    const beds = find('[name="bedrooms"]:checked').value;
    const extras = new Set([...rental.querySelectorAll('input[type=checkbox]:checked')].map(el=>el.value));
    const {items,totalCents} = calculateEstimate(beds,extras);
    const visits = Number(find("#visit-count").value);
    const total = formatCents(totalCents*visits);
    find("#bill-items").replaceChildren(...items.map(item=>row(item.label,formatCents(item.cents))));
    find("#per-visit").textContent = formatCents(totalCents);
    find("#rental-total").textContent = total;
    const count = visits + (visits===1?" visit":" visits");
    find("#bill-foot").textContent = count+" this month · "+total;
    find("#rental-list").textContent = [...items.map(item=>item.label), count, total].join(" · ");
  }
  rental.addEventListener("input",updateBill);
  updateBill();

  const historySteps = [startIntake()];
  const options = find("#watch-choices");
  const previous = find("#watch-back");
  function showStep(focus = false) {
    const current = historySteps[historySteps.length-1];
    const entries = Object.entries(current.details);
    find("#watch-details").replaceChildren(...(entries.length ? entries : [["Service","Choose an option"]]).map(pair=>row(...pair)));
    find("#watch-question").textContent = current.reply;
    find("#watch-summary").textContent = current.complete ? intakeSummary(current)
      : entries.length ? entries.map(([,value])=>value).join(" · ") : "A short request with the property, service and schedule.";
    options.replaceChildren();
    for (const choice of current.choices) {
      if (choice.id === "restart" || choice.id === "review") continue;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = choice.label;
      button.dataset.answer = choice.id;
      options.append(button);
    }
    previous.hidden = historySteps.length < 2;
    if (focus) (options.firstElementChild || find("#watch-summary")).focus();
  }
  options.addEventListener("click",event => {
    const choice = event.target.closest("button")?.dataset.answer;
    if (!choice) return;
    const current = historySteps[historySteps.length-1];
    historySteps.push(advanceIntake(current,choice));
    showStep(event.detail===0);
  });
  previous.addEventListener("click",event => {
    if (historySteps.length>1) historySteps.pop();
    showStep(event.detail===0 || historySteps.length===1);
  });
  find("#watch-reset").addEventListener("click",event => {
    historySteps.length=1;
    showStep(event.detail===0);
  });
  showStep();

  // This is a local conversation preview. No network, contact capture or chat storage.
  const log = find("#conversation");
  const question = find("#question");
  const replies = find("#replies");
  const topics = ["Weekly cleaning","Green pool","Repairs","Pricing"];
  let lead;
  function say(text, fromVisitor = false) {
    const bubble = document.createElement("p");
    if (fromVisitor) bubble.className = "visitor";
    bubble.textContent = text;
    log.append(bubble);
    while (log.childElementCount > 14) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  function suggest(options) {
    replies.replaceChildren();
    for (const choice of options) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = choice;
      button.addEventListener("click",() => {
        const keyboard = button.matches(":focus-visible");
        answer(choice);
        if (keyboard) (replies.firstElementChild || find("#restart-chat")).focus({preventScroll:true});
      });
      replies.append(button);
    }
  }
  function report(next) {
    find("#chat-job").textContent = lead.service || "Awaiting question";
    find("#chat-area").textContent = lead.area || "Unknown";
    find("#chat-pool").textContent = lead.type || "Unknown";
    find("#chat-next").textContent = next;
  }
  function restart() {
    lead = {};
    question.value = "";
    log.replaceChildren();
    say("Hi! Our crew is off for the evening. I can help with cleaning, repairs or a quote. What’s happening with your pool?");
    suggest(topics);
    report("Try a weekly service inquiry or ask about a repair.");
  }
  function answer(text) {
    text = text.trim();
    if (!text) return;
    say(text,true);
    question.value = "";
    const message = text.toLowerCase();
    const city = ["Venice","Nokomis","Osprey"].find(place => message.includes(place.toLowerCase()));
    const type = /salt/.test(message) ? "Saltwater" : /chlorine/.test(message) ? "Chlorine" : /not sure/.test(message) ? "Check on site" : "";
    const service = /repair|leak|pump|heater|equipment|broken|filter/.test(message) ? "Equipment repair"
      : /green|algae|cloudy/.test(message) ? "Green pool cleanup"
      : /week|clean|maintenan|routine|regular service/.test(message) ? "Weekly cleaning" : "";
    const coverage = /where|service area|coverage|do you serve|do you service/.test(message);
    const pricing = /pric|much|cost|rate|quote/.test(message);
    const outside = /elsewhere|other town|sarasota|north port|tampa|bradenton|englewood|punta gorda|port charlotte/.test(message);
    if (city || outside) lead.area = city || "Check coverage";
    if (type) lead.type = type;
    if (service) lead.service = service;
    const help = /person|human|callback|talk to|call me|team/.test(message);
    if (!help && /hours|open|available|when can/.test(message) && !service) {
      say("The crew confirms appointments during business hours. I can take the details now. What kind of service do you need?");
      suggest(topics.slice(0,3));
      report("Confirm availability before scheduling.");
      return;
    }
    if (help || !(service || type || city || outside || pricing || coverage)) {
      say("That’s one for the team. I’d pass your question and the details we have to a person.");
      report("Personal follow-up requested. Review the conversation before replying.");
      suggest(topics);
      return;
    }
    const intro = pricing ? "Pricing depends on the pool and the work involved. The team confirms the price before booking. "
      : coverage ? "Our sample route covers Venice, Nokomis and Osprey. "
      : service === "Weekly cleaning" ? "Weekly visits include skimming, brushing and water testing. "
      : service === "Green pool cleanup" ? "The crew will need to assess the water before quoting a cleanup. "
      : service === "Equipment repair" ? "A technician can review the equipment issue with you. " : "";
    if (lead.area === "Check coverage") {
      say("That’s outside our usual route. A person will need to confirm coverage first.");
      report("Check the location with the customer before offering a visit.");
      suggest(["Venice","Nokomis","Osprey","Talk to a person"]);
    } else if (!lead.service) {
      say(intro+"Which service are you looking for?");
      suggest(topics.slice(0,3));
      report("Confirm the service before estimating.");
    } else if (!lead.area) {
      say(intro+"Where is the pool?");
      suggest(["Venice","Nokomis","Osprey","Elsewhere"]);
      report("Check the service area for "+lead.service.toLowerCase()+".");
    } else if (!lead.type) {
      say(intro+"Is it a saltwater or chlorine pool?");
      suggest(["Saltwater","Chlorine","Not sure"]);
      report("Confirm the pool type with the customer.");
    } else {
      say(intro+"I have the basics for "+lead.service.toLowerCase()+" in "+lead.area+". In a live chat I’d ask how the team can reach you. This preview stops here.");
      const next = lead.service === "Equipment repair" ? "Ask for an equipment photo and schedule a technician review." :
        lead.service === "Green pool cleanup" ? "Ask for a pool photo and arrange an assessment." : "Confirm the pool size and prepare a weekly service quote.";
      report(next);
      suggest(["Talk to a person"]);
    }
  }
  find("#ask").addEventListener("click",() => answer(question.value));
  question.addEventListener("keydown",event => {
    if(event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      answer(question.value);
    }
  });
  find("#restart-chat").addEventListener("click",restart);
  restart();
  estimate();
  select(0);
  lab.classList.add("lab-ready");
  fromURL();
  window.addEventListener("hashchange",fromURL);
  window.addEventListener("pageshow",() => {renderProduct();estimate();updateBill();});
})();
