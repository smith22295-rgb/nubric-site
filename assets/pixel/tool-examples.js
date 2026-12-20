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
    refresh();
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
      const step = rail.matches ? 1 : phone.matches ? 3 : 4;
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
    tint("cup",finish==="Lagoon"?"":finish.toLowerCase());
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

  // A photographic base with masked finish changes keeps reflections and hardware intact.
  const field = id => find("#"+id);
  const choice = name => find("input[name='"+name+"']:checked").value;
  const number = id => Number(field(id).value);
  const write = (id, value) => { field(id).textContent = value; };
  function range(id, units) {
    const n = number(id);
    write(id+"-read", n + (units === "%" ? "" : " ") + units);
    return n;
  }
  function tint(asset, finish) {
    const copy = find("."+asset+"-art .recoat");
    if (finish) copy.setAttribute("filter","url(#"+asset+"-"+finish+")");
    else copy.removeAttribute("filter");
  }
  function renderBoat() {
    const name = field("boat-name").value.trim();
    const sport = choice("typeface") === "sport";
    const ink = field("boat-type");
    const color = choice("hull");
    const length = range("boat-ft","ft");
    ink.textContent = sport ? name.toUpperCase() : name;
    ink.setAttribute("font-family",sport?"Instrument, sans-serif":"Georgia, serif");
    ink.setAttribute("font-style","italic");
    ink.setAttribute("font-weight",sport?"700":"bold");
    ink.setAttribute("font-size","78");
    const w = ink.getComputedTextLength();
    if (w > 505) ink.setAttribute("font-size",78*505/w);
    tint("boat",color==="ocean" ? "" : color);
    const fee = dollars(length*95+(name ? 100 : 0));
    const spec = length+" ft · "+color+" wrap, both sides · "+(name?"“"+ink.textContent+"” in "+choice("typeface")+" lettering":"No lettering");
    write("boat-cost",fee);
    write("boat-spec",spec+" · "+fee);
    find(".boat-art").setAttribute("aria-label",spec);
  }
  // These sample departures are generated locally and never reserve a boat.
  const charters = {
    inshore:{name:"Inshore fishing",hours:4,max:4,base:525,extra:75,slots:[["7 am","1 pm"],["1 pm"],["7 am"]]},
    reef:{name:"Offshore reef",hours:8,max:6,base:1200,extra:100,slots:[["6 am"],["6:30 am"],["6 am"]]},
    family:{name:"Family fishing",hours:2,max:5,base:325,extra:40,slots:[["9 am","3 pm"],["10 am","4 pm"],["3 pm"]]}
  };
  function departureOptions(group, values) {
    const set = find("."+group);
    const current = set.querySelector("input:checked")?.value;
    const selected = values.includes(current) ? current : values[0];
    set.querySelectorAll("label").forEach(label=>label.remove());
    values.forEach(value=>{
      const label=document.createElement("label"),input=document.createElement("input"),caption=document.createElement("span");
      input.type="radio";
      input.name=group;
      input.value=value;
      input.checked=value===selected;
      caption.textContent=value;
      label.append(input,caption);
      set.append(label);
    });
  }
  const dates = [1,2,4].map(offset => {
    const day = new Date();
    day.setDate(day.getDate()+offset);
    return day.toLocaleDateString("en-US",{weekday:"short",day:"numeric",month:"short"});
  });
  departureOptions("sail-days",dates);
  function charter(event) {
    const trip = charters[field("trip-type").value];
    field("anglers").max=trip.max;
    const count=range("anglers","of "+trip.max);
    const day=choice("sail-days");
    if (!event || event.target.id==="trip-type" || event.target.name==="sail-days") {
      departureOptions("sail-times",trip.slots[dates.indexOf(day)]);
    }
    const slot=day+" · "+choice("sail-times");
    const total=trip.base+Math.max(0,count-2)*trip.extra, deposit=total*.2;
    write("trip-name",trip.name);
    write("trip-slot",slot+" · "+trip.hours+" hrs");
    write("trip-total",dollars(total));
    write("trip-detail",dollars(deposit)+" deposit · "+dollars(total-deposit)+" due at the dock. Includes bait and tackle.");
    write("fishing-spec",trip.name+" · "+slot+" · "+count+(count===1?" guest":" guests")+" · "+dollars(total)+" including a "+dollars(deposit)+" deposit.");
  }
  const compare=find(".compare-photo");
  function interior(event) {
    const room=choice("interior-room"), cabinet=choice("cabinet"), floor=choice("flooring");
    const original=event?.type==="click" && compare.getAttribute("aria-pressed")!=="true";
    compare.setAttribute("aria-pressed",original);
    compare.textContent=original?"Back to my design":"View original";
    for (const asset of ["kitchen","bath"]) {
      const art=find("."+asset+"-art");
      art.toggleAttribute("hidden",asset!==room);
      tint(asset, original || cabinet==="navy" ? "" : cabinet);
      art.querySelector(".floor-grid").toggleAttribute("hidden", original || floor==="stone");
    }
    write("remodel-spec",(room==="bath"?"Bathroom":"Kitchen")+" · "+field("cab-work").selectedOptions[0].textContent+" · "+cabinet+" finish · "+(floor==="stone"?"limestone":"checkerboard")+" floor.");
  }
  compare.addEventListener("click",interior);
  find(".order-tile").addEventListener("click",()=>{
    const index=panels.indexOf(field("tile"));
    activate(index);
    panels[index].focus({preventScroll:true});
    reveal(index);
  });
  // All box sizes, prices and waste percentages in this exercise are sample catalog values.
  const tileSizes = {
    "12":{w:12,h:24,per:8,rate:56,color:"#be8465"},
    "24":{w:24,h:24,per:4,rate:72,color:"#708783"},
    "8":{w:8,h:8,per:18,rate:36,color:"#a58669"}
  };
  function attrs(id, values) {
    for (const [key,value] of Object.entries(values)) field(id).setAttribute(key,value);
  }
  function layout() {
    const width=range("tile-w","ft"), depth=range("tile-h","ft"), area=width*depth;
    const t=tileSizes[choice("format")], offset=choice("bond")==="offset";
    const waste=offset?15:10, coverage=t.w*t.h*t.per/144;
    const boxes=Math.ceil(area*(100+waste)/(coverage*100));
    const scale=Math.min(356/width,274/depth), w=width*scale, h=depth*scale;
    const x=245-w/2,y=193-h/2;
    const a=t.h*scale/12,b=t.w*scale/12,shift=offset?a/2:0;
    attrs("tile-repeat",{width:a,height:b*2});
    attrs("tile-joints",{d:"M0 0H"+a+"M0 "+b+"H"+a+"M0 0V"+b+"M"+shift+" "+b+"v"+b+"M"+a+" 0V"+(offset?b:b*2),"stroke-width":Math.min(1.7,b*.11)});
    attrs("tile-field",{transform:"translate("+x+" "+y+")"});
    attrs("tile-base",{width:w,height:h,fill:t.color});
    attrs("tile-grid",{width:w,height:h});
    attrs("tile-dims",{d:"M"+x+" "+(y-13)+"h"+w+"m0 -6v12M"+x+" "+(y-19)+"v12M"+(x-13)+" "+y+"v"+h+"m-6 0h12M"+(x-19)+" "+y+"h12"});
    attrs("tile-dim-a",{x:245,y:y-23});
    attrs("tile-dim-b",{transform:"translate("+(x-25)+" 193) rotate(-90)"});
    write("tile-dim-a",width+" ft");
    write("tile-dim-b",depth+" ft");
    write("tile-area",area+" sq ft");
    const label=t.w+" × "+t.h+" in", style=offset?"Staggered":"Straight lay";
    write("tile-format",label);
    write("tile-pattern",style);
    write("tile-cost",boxes+" boxes");
    write("tile-qty",coverage+" sq ft per box · "+waste+"% extra for cuts · "+dollars(t.rate)+" per box");
    const spec=width+" × "+depth+" ft · "+label+" · "+style+" · "+boxes+" boxes ("+boxes*coverage+" sq ft) · "+dollars(boxes*t.rate)+" in tile.";
    write("tile-spec",spec);
    find(".tile-plan").setAttribute("aria-label",spec);
  }
  function illuminate() {
    const hue=choice("water-hue"), level=range("pool-power","%");
    const trees=field("palms").checked, path=field("garden-lights").checked;
    tint("lighting",hue==="aqua"?"":hue);
    find(".palm-shadow").setAttribute("opacity",trees?0:1);
    find(".path-shadow").setAttribute("opacity",path?0:1);
    find(".pool-dimmer").setAttribute("opacity",1-level/100);
    const amount=1300+(trees?540:0)+(path?260:0);
    write("light-cost",dollars(amount));
    const spec="2 "+(hue==="lagoon"?"blue":hue)+" pool lights at "+level+"%"+(trees?" · 3 palm uplights":"")+(path?" · 2 path lights":"");
    write("lighting-spec",spec+" · "+dollars(amount)+" installed.");
    find(".lighting-art").setAttribute("aria-label",spec);
  }
  function damage() {
    const selected=[...lab.querySelectorAll(".rooms [aria-pressed=true]")];
    const size=selected.reduce((sum,b)=>sum+Number(b.dataset.area),0);
    const rooms=new Intl.ListFormat("en-US").format(selected.map(b=>b.textContent.toLowerCase()));
    const spread=choice("spreading");
    const issue=field("incident").value+" · "+choice("noticed").toLowerCase()+" · "+(spread==="Yes"?"still spreading":spread==="No"?"no spread reported":"spread unknown");
    write("rooms-count",selected.length+(selected.length===1?" room":" rooms"));
    write("damage-area",size+" sq ft");
    write("damage-label",spread==="Yes"?"Priority callback":"Callback request");
    write("damage-details",rooms?"Check the "+rooms+".":"Select at least one room on the plan.");
    write("restoration-spec",issue+". "+(rooms?"Rooms to inspect include the "+rooms+" ("+size+" sq ft of floor space).":"Room list pending."));
  }
  for (const btn of lab.querySelectorAll(".rooms button")) btn.addEventListener("click",()=>{
    btn.setAttribute("aria-pressed",btn.getAttribute("aria-pressed")!=="true");
    damage();
  });
  // Missing photography should never leave artwork floating over a blank surface.
  function missingPhoto(image) {
    const art=image.closest(".studio-photo") || image;
    if (art.nextElementSibling?.classList.contains("photo-status")) return;
    const status=document.createElement("p");
    status.className="photo-status";
    status.textContent="Photo unavailable. You can still try the options and review your selections below.";
    art.classList.add("photo-unavailable");
    art.after(status);
  }
  for (const image of lab.querySelectorAll(".studio-photo image, .trip-photo img")) {
    image.addEventListener("error",()=>missingPhoto(image), {once:true});
    if (image.complete && !image.naturalWidth) missingPhoto(image);
  }
  const demos = {boat:renderBoat,fishing:charter,remodel:interior,tile:layout,lighting:illuminate,restoration:damage,product:renderProduct};
  for (const [id,render] of Object.entries(demos)) field(id).addEventListener("input",render);
  function refresh() {
    const selected=panels.find(panel=>!panel.hidden);
    if (selected) demos[selected.id]?.();
  }
  document.fonts.ready.then(refresh);
  window.addEventListener("pageshow",refresh);
  restart();
  estimate();
  select(0);
  lab.classList.add("lab-ready");
  fromURL();
  window.addEventListener("hashchange",fromURL);
  window.addEventListener("pageshow",() => {estimate();updateBill();});
})();
