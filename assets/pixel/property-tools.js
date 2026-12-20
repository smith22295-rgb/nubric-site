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
    return {step:'start',route:null,details:{},complete:false,reply:'What would you like us to check?',choices:[option('watch','Home watch while I’m away'),option('pool','Pool care'),option('return','Getting ready to return'),option('person','I’d rather talk to someone')]};
  }
  function intakeSummary(state) {
    const d=state.details;
    if (!state.complete) return 'Choose a service to start your request.';
    if (state.route==='watch') return `Home watch for a ${d.Property.toLowerCase()}, with ${d.Visits.toLowerCase()}.${d.Extras ? ' Include pool care.' : ''}`;
    if (state.route==='pool') return `${d.Schedule} pool care for ${d.Pool==='Screened pool' ? 'a screened' : 'an open-air'} pool.`;
    if (state.route==='return') return `A home check before arrival ${d.Arrival.toLowerCase()}.${d.Extras ? ' Include a pool check.' : ''}`;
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
  const rules = Object.freeze({calculateEstimate, startIntake, advanceIntake, intakeSummary, dollars});
  if (typeof module !== 'undefined' && module.exports) module.exports = rules;
  else window.NubricPropertyTools = rules;
})();
