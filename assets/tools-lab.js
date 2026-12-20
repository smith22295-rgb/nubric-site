(() => {
  'use strict';
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = require('./pixel/property-tools.js');
    return;
  }
  const {calculateEstimate,startIntake,advanceIntake,intakeSummary,dollars} = window.NubricPropertyTools;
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
