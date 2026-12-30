(() => {
  'use strict';

  const form = document.getElementById('project-brief');
  if (!form) return;
  const field = id => document.getElementById('brief-' + id);
  const service = field('service');
  const notes = field('notes');
  const summary = form.querySelector('[data-service-summary]');
  const email = document.querySelector('.contact-block .email');
  const status = field('status');
  const backup = field('backup');
  const text = field('text');
  const copy = field('copy');
  const primary = document.getElementById('send-brief');
  const query = new URLSearchParams(location.search);
  const preset = query.get('service');
  const demos = ['Before-and-after slider','Interactive lighting and depth','Animated content reveal',
    'Content website with advertising','Product builder','Cover-flow gallery','Outdoor-living visualizer',
    'Service estimate tool','AI assistant','Rental cleaning calculator','Home watch inquiry',
    'Boat wrap designer','Fishing charter planner','Remodel visualizer','Tile order calculator',
    'Landscape lighting designer','Restoration intake map'];
  const projects = new Map([
    ['yonder','Yonder Maps'], ['harmony','Harmony Home Services'],
    ['performance','Performance Pool Care'], ['forge','File2Forge'],
    ['engraving','A to Z Engraving'], ['foodplot','Food Plot Calculator']
  ]);
  const project = projects.get(query.get('example'));
  const feature = query.get('feature');
  const count = query.get('products');
  const products = /^[1-9][0-9]{0,14}$/.test(count) &&
    /^shop(?:10|25|50|100|custom)$/.test(preset) ? count + (count === '1' ? ' product' : ' products') : '';
  if (Array.from(service.options).some(o => o.value === preset)) service.value = preset;
  if (!notes.value.trim()) {
    if (project) notes.value = 'I liked ' + project + ' in your portfolio. Can we discuss something similar for my business?\n\nMy idea:\n';
    else if (demos.includes(feature)) notes.value = 'I liked the ' + feature + ' demo. Can we discuss a similar tool for my business?\n\nMy idea:\n';
    else if (feature === 'SEO and local visibility') notes.value = 'I would like help with SEO and local search visibility.\n\nMy website and goals:\n';
    else if (products) notes.value = 'I plan to launch with ' + products + '.';
  }

  function describe() {
    const label = service.options[service.selectedIndex].textContent;
    const extra = service.value === preset ? products || (demos.includes(feature) ? feature : '') : '';
    field('service-description').value = label;
    summary.hidden = service.value === 'unsure';
    summary.querySelector('strong').textContent = label;
    const subject = [summary.hidden ? 'Free consultation' : label, project || extra].filter(Boolean).join(' — ');
    email.href = 'mailto:info@nubric.dev?subject=' + encodeURIComponent(subject);
  }

  function message() {
    const lines = [['Name','name'], ['Email','email'], ['Service','service-description'],
      ['Business','business'], ['Budget or timing','timing']];
    return lines.filter(([,key]) => field(key).value.trim())
      .map(([title,key]) => title + ': ' + field(key).value.trim())
      .concat('', notes.value.trim()).join('\n');
  }
  function draft() {
    const body = message();
    const href = email.href + '&body=' + encodeURIComponent(body.replace(/\r?\n/g,'\r\n'));
    backup.hidden = false;
    if (href.length > 1800) {
      text.value = body;
      text.hidden = false;
      status.textContent = 'Your message is long. Copy the full inquiry below and email it to info@nubric.dev.';
      return;
    }
    status.textContent = 'Choose Send in your email app to finish. If it didn’t open, copy your inquiry and email it to info@nubric.dev.';
    window.location.href = href;
  }
  copy.addEventListener('click', async () => {
    const body = message();
    try {
      await navigator.clipboard.writeText(body);
      status.textContent = 'Inquiry copied. Paste it into an email to info@nubric.dev and choose Send.';
    } catch {
      text.value = body;
      text.hidden = false;
      text.focus();
      text.select();
      status.textContent = 'Select and copy the text below, then email it to info@nubric.dev.';
    }
  });

  let sending = false;
  let sent = false;
  const byEmail = field('draft');
  const title = primary.firstChild;
  const inputs = [service, field('name'), field('email'), notes, field('business'), field('timing')];

  function updateButton() {
    primary.disabled = sending || sent;
    byEmail.disabled = sending;
    copy.disabled = sending;
    title.nodeValue = sending ? 'Sending… ' : sent ? 'Inquiry sent ' : 'Send inquiry ';
  }

  function clearFeedback() {
    if (sending) return;
    sent = false;
    updateButton();
    text.hidden = true;
    text.value = '';
    status.textContent = '';
  }
  for (const input of [field('name'),notes]) {
    input.addEventListener('input', () => input.setCustomValidity(''));
  }
  form.addEventListener('input',clearFeedback);
  service.addEventListener('change',describe);
  byEmail.addEventListener('click', () => {
    describe();
    draft();
  });

  async function deliver() {
    const data = new FormData();
    data.set('access_key', form.dataset.key);
    data.set('subject', 'Nubric website inquiry — ' + field('service-description').value);
    data.set('from_name', 'Nubric website');
    data.set('name', field('name').value.trim());
    data.set('email', field('email').value.trim());
    data.set('service', field('service-description').value);
    data.set('message', notes.value.trim());
    for (const key of ['business','timing']) {
      const value = field(key).value.trim();
      if (value) data.set(key, value);
    }
    if (field('botcheck').checked) {
      status.textContent = 'Please use the email option below to send your inquiry.';
      return;
    }
    sending = true;
    updateButton();
    for (const input of inputs) input.disabled = true;
    status.textContent = 'Sending your inquiry…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const result = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', body: data, headers: { Accept: 'application/json' },
        credentials: 'omit', redirect: 'error', signal: controller.signal,
        referrerPolicy: 'origin'
      });
      if (!result.ok || (await result.json()).success !== true) throw new Error('Unconfirmed');
      sent = true;
      status.textContent = 'Thanks! Your inquiry was submitted. We aim to reply within one business day.';
    } catch {
      status.textContent = 'We couldn’t confirm your inquiry. Your details are still here. Try again or send by email below.';
    } finally {
      clearTimeout(timeout);
      sending = false;
      for (const input of inputs) input.disabled = false;
      updateButton();
    }
  }

  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (sending || sent) return;
    for (const input of [field('name'),notes]) {
      if (!input.value.trim()) {
        input.setCustomValidity(input === notes ? 'Tell us about your project.' : 'Enter your name.');
        input.reportValidity();
        return;
      }
    }
    describe();
    if (!window.fetch || !window.AbortController || !form.dataset.key) {
      status.textContent = 'Use the email option below to send this inquiry.';
      return;
    }
    deliver();
  });
  describe();
  window.addEventListener('pageshow',describe);
  primary.hidden = false;
  backup.hidden = false;
})();
