(() => {
  "use strict";
  const preview = document.querySelector(".launch-preview");
  if (!preview) return;
  // Each sample pairs a service with a concrete first step and two useful questions.
  const types = [
    {
      sector: "Fishing charters", name: "Saltline Charters", photo: "pixel/trades/fishing",
      headline: "Meet me at first light.", action: "Plan a charter",
      topic: ["Which trip sounds right?", "Inshore fishing", "Family fishing trip", "Sunset cruise"],
      timing: ["How many guests?", "2 guests", "3 guests", "4 guests", "Just me"],
      colors: ["#10333c", "#a6e7da", "#f4eedb"],
      mark: "M5 45Q30 14 63 39L75 29L72 43L75 56L63 47Q33 69 5 45ZM25 32L38 19L50 33M29 33Q41 44 30 56M19 42h2M43 42l10 1M19 64q10-5 20 0t20 0"
    },
    {
      sector: "Pool service", name: "Bayside Pool Care", photo: "showcase/gallery/services",
      headline: "Enjoy the water. Skip the work.", action: "Get a pool quote",
      topic: ["What does your pool need?", "Weekly service", "A green pool cleanup", "A one-time cleaning"],
      timing: ["How is your pool treated?", "Salt system", "Chlorine", "I’m not sure"],
      colors: ["#073448", "#87e1ff", "#e1f7fa"],
      mark: "M18 35a22 22 0 0 1 44 0M7 43q8-8 17 0t17 0t17 0t16 0M7 54q8-8 17 0t17 0t17 0t16 0M17 65q7-6 15 0t16 0t16 0"
    },
    {
      sector: "Kitchen & bath remodeling", name: "Oak & Arch", photo: "pixel/trades/kitchen",
      headline: "A kitchen to gather in.", action: "Discuss my remodel",
      topic: ["Which space are you updating?", "Kitchen", "Bathroom", "Both rooms"],
      timing: ["When would you like to start?", "Within 3 months", "In 3–6 months", "Still gathering ideas"],
      colors: ["#393225", "#f7c191", "#faf0e0"],
      mark: "M11 69V36a29 29 0 1 1 58 0v33H11ZM22 69V36a18 18 0 1 1 36 0v33M33 69V36a7 7 0 1 1 14 0v33M11 50h11M58 50h11"
    },
    {
      sector: "Landscaping", name: "Cypress & Co.", photo: "showcase/courtyard-after",
      headline: "A little more life outside.", action: "Plan a site visit",
      topic: ["What do you have in mind?", "New planting beds", "A backyard redesign", "Regular upkeep"],
      timing: ["Which part of the property?", "Front yard", "Backyard", "Entire property"],
      colors: ["#183c2e", "#cedf91", "#f1f0dc"],
      mark: "M40 72V35M40 46Q16 28 40 6Q64 28 40 46ZM40 64Q10 64 8 32Q37 34 40 64ZM40 64Q70 64 72 32Q43 34 40 64Z"
    },
    {
      sector: "Home watch", name: "Palm & Shore", photo: "demos/local-tools/florida-home",
      headline: "Home, in good hands.", action: "Ask about visits",
      topic: ["How often would you like visits?", "Weekly", "Every other week", "While I’m on vacation"],
      timing: ["What kind of home?", "Single-family home", "Condo", "Townhouse"],
      colors: ["#172841", "#fac388", "#f9ead6"],
      mark: "M6 42L40 12L74 42M17 41v24h46V41M31 65V42h18v23M40 23v8M35 27h10"
    },
    {
      sector: "Marine detailing", name: "Trimline Marine", photo: "pixel/trades/boat",
      headline: "Back to a mirror finish.", action: "Request a detail",
      topic: ["Which service do you need?", "Full detail", "Wash and wax", "Oxidation removal"],
      timing: ["How long is the boat?", "Under 20 ft", "20–30 ft", "Over 30 ft"],
      colors: ["#092a4a", "#b4e8f8", "#e4f3fb"],
      mark: "M8 47L39 6v41ZM48 20L71 47H48ZM9 55H71L60 66H20ZM40 55v11"
    },
    {
      sector: "Outdoor lighting", name: "Afterglow", photo: "pixel/trades/lighting",
      headline: "Stay out a little longer.", action: "Plan my lighting",
      topic: ["What would you like to light?", "Patio and pool", "Pathways", "Front of the house"],
      timing: ["Is there an existing system?", "Starting fresh", "Adding more lights", "Replacing a system"],
      colors: ["#27223b", "#ffcc83", "#f4ead6"],
      mark: "M40 6L46 30L70 36L46 42L40 66L34 42L10 36L34 30ZM60 9v12M54 15h12M16 52v16M8 60h16"
    },
    {
      sector: "Event catering", name: "Gather Table", photo: "showcase/gallery/menu",
      headline: "Pass the good stuff.", action: "Ask about my event",
      topic: ["What are you celebrating?", "A wedding", "A private dinner", "A company event"],
      timing: ["How many people are coming?", "Up to 20", "21–50", "51–100", "More than 100"],
      colors: ["#592418", "#ffac77", "#fff0d7"],
      mark: "M10 50a30 30 0 0 1 60 0ZM5 57h70M15 64h50M40 20v-8M34 12h12M21 42q3-8 10-11"
    },
    {
      sector: "Art & interiors", name: "Stillwater Studio", photo: "showcase/gallery/art",
      headline: "Find your piece of the coast.", action: "Ask about artwork",
      topic: ["What are you looking for?", "An original painting", "A custom commission", "A print"],
      timing: ["Where will it go?", "My home", "An office", "A gift"],
      colors: ["#343e39", "#e3cfad", "#faf4ea"],
      mark: "M9 9h62v62H9ZM9 55l22-27 36 43M42 41l11-12 18 23M9 62q29-10 62 1M50 18a4 4 0 1 0 0 .1"
    },
    {
      sector: "Other local services", name: "Suncoast Services", photo: "showcase/gallery/property",
      headline: "Local help, close to home.", action: "Request a quote",
      topic: ["How can we help?", "A new project", "One-time service", "Ongoing service"],
      timing: ["When do you need help?", "As soon as possible", "Within a month", "Flexible timing"],
      colors: ["#2c302e", "#ffb87a", "#fbf1dd"],
      mark: "M15 45a25 25 0 0 1 50 0M40 6v8M11 15l7 7M69 15l-7 7M5 49h70M14 59h52M25 69h30"
    }
  ];

  const get = selector => preview.querySelector(selector);
  const each = (selector, callback) => preview.querySelectorAll(selector).forEach(callback);
  const write = (selector, value) => each(selector, el => { el.textContent = value; });
  const picker = get("#preview-type");
  const input = get("#preview-name");
  const custom = get("#preview-sector");
  const sector = () => (!get("#custom-sector").hidden && custom.value.trim()) || current.sector;
  const concept = get(".concept");
  const choice = get("#request-choice");
  const timing = get("#request-timing");
  const panel = { site: get(".concept-site"), print: get(".concept-cards"), lead: get(".concept-lead") };
  let current, view = "site";

  types.forEach(({ sector }, index) => picker.add(new Option(sector, String(index))));

  function question(select, [prompt, ...values]) {
    select.labels[0].textContent = prompt;
    select.replaceChildren(...values.map(value => new Option(value)));
  }

  function personalize() {
    const name = input.value.trim() || current.name;
    const slug = name.toLowerCase().normalize("NFKD").replace(/&/g, "and")
      .replace(/[^a-z0-9]/g, "").slice(0, 18) || "yourbusiness";
    const length = Array.from(name).length;
    concept.dataset.size = length > 30 ? "long" : length > 17 ? "medium" : "short";
    write("[data-brand]", name);
    write("[data-domain]", slug + ".com");
    write("[data-email]", "hello@" + slug + ".com");
  }

  function show(viewName, moveFocus = false) {
    view = viewName;
    const page = view === "mail" ? "lead" : view;
    for (const [key, el] of Object.entries(panel)) el.hidden = key !== page;
    each(".concept-nav button", button => button.setAttribute("aria-pressed", button.dataset.open === page));
    get(".concept-form").hidden = view === "mail";
    get(".concept-mail").hidden = view !== "mail";
    if (view === "mail") {
      write(".concept-mail strong", "New request · " + choice.value);
      const fields = get(".concept-mail dl");
      fields.replaceChildren();
      for (const select of [choice, timing]) {
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = select.labels[0].textContent;
        dd.textContent = select.value;
        fields.append(dt, dd);
      }
    }
    write("#preview-caption", {
      site: "Try “" + current.action + "” in the sample site.",
      print: "Sample addresses. We’ll check availability with you.",
      lead: "Try two questions a customer could answer.",
      mail: "This is a preview. No message was sent."
    }[view]);
    if (moveFocus) {
      const target = get(view === "mail" ? ".concept-mail small" : ".concept-form strong");
      target.focus({ preventScroll:true });
      if (target.getBoundingClientRect().top < 0) get(".concept-nav").scrollIntoView({block:"start"});
    }
  }

  function changeBusiness() {
    current = types[picker.selectedIndex] || types[0];
    input.placeholder = current.name;
    get("#custom-sector").hidden = picker.selectedIndex !== types.length - 1;
    write("[data-sector]", sector());
    write("[data-headline]", current.headline);
    write("[data-action]", current.action);
    each(".trade-mark path", path => path.setAttribute("d", current.mark));
    ["--deep", "--accent", "--light"].forEach((property, i) =>
      concept.style.setProperty(property, current.colors[i]));
    each(".concept-photo", image => {
      image.onerror = () => { image.hidden = true; };
      image.onload = () => { image.hidden = false; };
      image.src = "/assets/" + current.photo + ".webp";
    });
    question(choice, current.topic);
    question(timing, current.timing);
    personalize();
    show(view === "mail" ? "lead" : view);
  }

  function stylePreview() {
    concept.dataset.look = get("[name=look]:checked").value;
    if (view === "lead" || view === "mail") show("site");
  }

  picker.addEventListener("change", changeBusiness);
  input.addEventListener("input", personalize);
  custom.addEventListener("input", () => write("[data-sector]", sector()));
  each("[name=look]", radio => radio.addEventListener("change", stylePreview));
  each("[data-open]", button => button.addEventListener("click", () => {
    show(button.dataset.open, !button.closest(".concept-nav"));
  }));

  // Only the explicit sample print action gets the two-panel layout.
  const resetPrint = () => document.body.classList.remove("printing-launch");
  window.addEventListener("afterprint", resetPrint);
  get("#save-concept").addEventListener("click", () => {
    write("[data-style]", get("[name=look]:checked + span").textContent + " style");
    document.body.classList.add("printing-launch");
    window.print();
  });

  // Transfer only the chosen direction, never the simulated customer's answers.
  // One use in this tab keeps the visitor's name out of URLs and analytics.
  get(".concept-caption a").addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const style = get("[name=look]:checked + span").textContent;
    const note = "I’m interested in Business Launch. I liked the " + style +
      " design for " + sector() + " and the “" + current.action +
      "” button. Can we talk about a version for my business?";
    try {
      sessionStorage.setItem("nubric-launch-draft", JSON.stringify({
        business: input.value.trim(), note, expires: Date.now() + 120000
      }));
    } catch { /* The standard launch inquiry also works without storage. */ }
  });

  stylePreview();
  changeBusiness();
  preview.hidden = false;
  window.addEventListener("pageshow", () => {
    if (current !== types[picker.selectedIndex]) changeBusiness();
    personalize();
    write("[data-sector]", sector());
    concept.dataset.look = get("[name=look]:checked").value;
  });
})();