(() => {
  'use strict';
  const dollars = (cents) => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', minimumFractionDigits:0, maximumFractionDigits:2}).format(cents / 100);
  const turnoverRates = {1: 10500, 2: 13500, 3: 17000, 4: 21000};
  const turnoverExtras = [
    {key: 'linens', label: 'Fresh linens', cents: 2500},
    {key: 'patio', label: 'Patio reset', cents: 2000},
    {key: 'sameDay', label: 'Same-day turnover', cents: 3500},
  ];

  function calculateEstimate(bedrooms, selectedExtras) {
    if (!Object.hasOwn(turnoverRates, bedrooms)) return null;

    const items = [
      {label: bedrooms + '-bedroom turnover', cents: turnoverRates[bedrooms]},
      ...turnoverExtras.filter(extra => selectedExtras.has(extra.key)),
    ];
    const totalCents = items.reduce((total, item) => total + item.cents, 0);
    return {items, totalCents};
  }

  const option = (id,label) => ({id,label});
  function startIntake() {
    return {step:'start',route:null,details:{},complete:false,reply:'Hi! I can help with home watch, pool care or a check before you arrive. What do you need?',choices:[option('watch','Home watch while I’m away'),option('pool','Pool care'),option('return','Getting ready to return'),option('person','I’d rather talk to someone')]};
  }
  function intakeSummary(state) {
    const d=state.details;
    if (!state.complete) return 'The inquiry fills in as you answer.';
    if (state.route==='watch') return `Home watch for a ${d.Property.toLowerCase()}, with ${d.Visits.toLowerCase()}.${d.Extras ? ' Include pool care.' : ''}`;
    if (state.route==='pool') return `${d.Schedule} pool care for ${d.Pool==='Screened pool' ? 'a screened' : 'an open-air'} pool.`;
    if (state.route==='return') return `A pre-arrival home check. Arrival: ${d.Arrival.toLowerCase()}.${d.Extras ? ' Include a pool check.' : ''}`;
    return 'The customer would like a personal conversation about property care.';
  }
  function advanceIntake(previous,action) {
    if (!previous.choices.some(choice => choice.id===action)) return previous;
    if (action==='restart') return startIntake();
    if (action==='review') return previous;
    const state={...previous,details:{...previous.details},choices:[],complete:false};
    const finish=(reply) => {
      state.complete=true;state.step='complete';state.reply=reply;
      state.choices=[option('review','Review the inquiry'),option('restart','Start again')];
      if (state.route==='watch' && state.details.Property==='Single-family home' && !state.details.Extras) state.choices.unshift(option('add-pool','Include pool care'));
      return state;
    };
    if (action==='add-pool') {state.details.Extras='Pool care';return finish('Added pool care to your home-watch request.');}
    if (previous.step==='start') {
      state.route=action;
      if (action==='watch') {state.details.Service='Home watch';state.step='watch-property';state.reply='Home-watch visits can include checks for visible issues and photo updates. What type of property needs looking after?';state.choices=[option('condo','Condo'),option('house','Single-family home')];}
      if (action==='pool') {state.details.Service='Pool care';state.step='pool-type';state.reply='Let’s start with the pool setting. Is it screened or open to the air?';state.choices=[option('screened','Screened pool'),option('open','Open-air pool')];}
      if (action==='return') {state.details.Service='Pre-arrival check';state.step='arrival';state.reply='Let’s plan a check before you get back. When are you returning?';state.choices=[option('soon','Within a week'),option('later','In the next month')];}
      if (action==='person') {state.details.Service='Personal follow-up';return finish('Some questions are better handled by a person. A live assistant can pass your request to the team instead of making you repeat the conversation.');}
      return state;
    }
    if (previous.step==='watch-property') {state.details.Property=action==='condo'?'Condo':'Single-family home';state.step='watch-frequency';state.reply='How often would you like a visit?';state.choices=[option('weekly','Weekly visits'),option('twice','Twice a month')];return state;}
    if (previous.step==='watch-frequency') {state.details.Visits=action==='weekly'?'Weekly visits':'Twice-monthly visits';return finish('Your request is ready to review. The team can follow up about access, availability and pricing.');}
    if (previous.step==='pool-type') {state.details.Pool=action==='screened'?'Screened pool':'Open-air pool';state.step='pool-schedule';state.reply='Will you need care throughout the year, or while you’re away?';state.choices=[option('year','Year-round care'),option('seasonal','While I’m away')];return state;}
    if (previous.step==='pool-schedule') {state.details.Schedule=action==='year'?'Year-round':'Seasonal';return finish('Your pool setting and schedule are in the request. The team can follow up with the service details and a quote.');}
    if (previous.step==='arrival') {state.details.Arrival=action==='soon'?'Within a week':'In the next month';state.step='return-scope';state.reply='Would you like the pool checked before you arrive, too?';state.choices=[option('home-only','Home check only'),option('with-pool','Home and pool check')];return state;}
    if (previous.step==='return-scope') {if(action==='with-pool')state.details.Extras='Pool check';return finish('Your arrival window and requested checks are ready for the team. They can confirm availability and make the arrangements with you.');}
    return previous;
  }
  // Pure rules are also exercised by local Node tests, without a browser or network.
  if (typeof module !== 'undefined' && module.exports) {module.exports={calculateEstimate,startIntake,advanceIntake,intakeSummary};return;}
  const root=document.querySelector('.tools-page');
  if (!root) return;
  const $=selector=>root.querySelector(selector), $$=selector=>[...root.querySelectorAll(selector)];
  const tabs=$$('[data-tool-tab]'), panels=$$('[data-tool-panel]');
  const hashes={visual:'try-builder',estimate:'calculators',assistant:'ai-examples'};
  function selectTool(key,{focus=false,writeHash=false}={}) {
    if (!Object.hasOwn(hashes,key)) return;
    tabs.forEach(tab=>{const active=tab.dataset.toolTab===key;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;if(active&&focus)tab.focus({preventScroll:true});});
    panels.forEach(panel=>{panel.hidden=panel.dataset.toolPanel!==key;});
    if(writeHash)try{history.replaceState(history.state,'','#'+hashes[key]);}catch{/* The controls work without history access. */}
  }
  function restoreHash() {
    const key=Object.keys(hashes).find(key=>hashes[key]===location.hash.slice(1));
    if(key){selectTool(key);$('#explore-tools').scrollIntoView({block:'start',behavior:'instant'});}
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>selectTool(tab.dataset.toolTab,{writeHash:true}));
    tab.addEventListener('keydown',event=>{const keys={ArrowRight:(index+1)%tabs.length,ArrowLeft:(index+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};if(Object.hasOwn(keys,event.key)){event.preventDefault();selectTool(tabs[keys[event.key]].dataset.toolTab,{focus:true,writeHash:true});}});
  });
  $('.tools-tabs').hidden=false;
  restoreHash();window.addEventListener('hashchange',restoreHash);
  // Initial native fragment scrolling can run after deferred scripts and font layout.
  // Re-align once after load, unless the visitor has already begun exploring.
  let visitorInteracted=false;
  ['pointerdown','keydown','wheel','touchstart'].forEach(type=>window.addEventListener(type,()=>{visitorInteracted=true;},{once:true,passive:true}));
  window.addEventListener('load',()=>requestAnimationFrame(()=>{if(!visitorInteracted)restoreHash();}),{once:true});

  function detailRow(label, value) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    row.append(term, detail);
    return row;
  }

  const estimateForm = $('[data-estimate-form]');
  const estimateReview = $('[data-estimate-review]');
  const estimateRequest = $('#estimate-request');
  function showEstimateRequest(open) {
    estimateRequest.hidden = !open;
    estimateReview.setAttribute('aria-expanded', String(open));
    estimateReview.textContent = open ? 'Close request preview' : 'Preview the request';
  }

  function updateEstimate() {
    const choices = new FormData(estimateForm);
    const result = calculateEstimate(choices.get('bedrooms'), choices);
    estimateReview.disabled = !result;
    if (!result) {
      $('[data-estimate-total]').textContent = '—';
      $('[data-estimate-compact-total]').textContent = '—';
      $('[data-estimate-lines]').replaceChildren();
      showEstimateRequest(false);
      return;
    }

    const total = dollars(result.totalCents);
    $('[data-estimate-total]').textContent = total;
    $('[data-estimate-compact-total]').textContent = total;
    $('[data-estimate-lines]').replaceChildren(...result.items.map(item => detailRow(item.label, dollars(item.cents))));
    const work = result.items.map(item => item.label.toLowerCase()).join(', ');
    $('[data-estimate-summary]').textContent = 'Requested: ' + work + '. Sample estimate: ' + total + ' per visit.';
  }

  estimateForm.addEventListener('submit', event => event.preventDefault());
  estimateForm.addEventListener('change', updateEstimate);
  $('[data-estimate-reset]').addEventListener('click', () => {
    estimateForm.reset();
    showEstimateRequest(false);
    updateEstimate();
  });
  estimateReview.addEventListener('click', () => {
    const open = estimateRequest.hidden;
    showEstimateRequest(open);
    if (open) estimateRequest.scrollIntoView({block: 'nearest', behavior: 'instant'});
  });
  updateEstimate();


  let intake=startIntake();
  const transcript=$('[data-assistant-transcript]'), choices=$('[data-assistant-choices]');
  function addBubble(text,customer=false){const bubble=document.createElement('div'),p=document.createElement('p');bubble.className='assistant-bubble'+(customer?' is-customer':'');p.textContent=text;bubble.append(p);transcript.append(bubble);transcript.scrollTop=transcript.scrollHeight;}
  function renderIntake(focus=false){
    choices.replaceChildren();intake.choices.forEach(choice=>{const button=document.createElement('button');button.type='button';button.dataset.intakeAction=choice.id;button.textContent=choice.label;choices.append(button);});
    const details=$('[data-handoff-details]');details.replaceChildren();
    const entries=Object.entries(intake.details);if(!entries.length)entries.push(['Service','Waiting for a choice']);
    details.append(...entries.map(([key, value]) => detailRow(key, value)));
    $('[data-handoff-summary]').textContent=intakeSummary(intake);$('[data-handoff-ready]').hidden=!intake.complete;
    if(focus)choices.firstElementChild?.focus({preventScroll:true});
  }
  function restartIntake(focus=false){intake=startIntake();transcript.replaceChildren();addBubble(intake.reply);renderIntake(focus);}
  choices.addEventListener('click',event=>{
    const button=event.target.closest('button[data-intake-action]');if(!button||!choices.contains(button))return;
    const action=button.dataset.intakeAction;if(!intake.choices.some(choice=>choice.id===action))return;
    const keyboard=event.detail===0;
    if(action==='restart'){restartIntake(keyboard);return;}
    if(action==='review'){const handoff=$('[data-assistant-handoff]');handoff.focus({preventScroll:true});handoff.scrollIntoView({block:'nearest',behavior:'instant'});return;}
    const next=advanceIntake(intake,action);if(next===intake)return;
    addBubble(button.textContent,true);intake=next;addBubble(intake.reply);renderIntake(keyboard);
  });
  $('[data-assistant-reset]').addEventListener('click',event=>restartIntake(event.detail===0));
  restartIntake();
})();
