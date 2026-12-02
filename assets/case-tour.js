(() => {
  'use strict';
  const dialog = document.querySelector('dialog[data-case-preview]');
  if (dialog && typeof dialog.showModal === 'function') {
    const image = dialog.querySelector('#dialog-image');
    const close = dialog.querySelector('.dialog-close');
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => document.body.classList.remove('dialog-open'));
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    document.querySelectorAll('[data-preview]').forEach(link => link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      dialog.querySelector('#dialog-title').textContent = link.dataset.title;
      dialog.querySelector('#dialog-caption').textContent = link.dataset.caption;
      dialog.querySelector('.dialog-original').href = link.href;
      dialog.showModal();
      dialog.scrollTop = 0;
      document.body.classList.add('dialog-open');
    }));
  }
  document.querySelectorAll('[data-case-tour]').forEach(tour => {
    const panels = [...tour.querySelectorAll('[data-tour-panel]')];
    const tabs = [...tour.querySelectorAll('[data-tour-tab]')];
    const thumbs = [...tour.querySelectorAll('[data-tour-thumb]')];
    const controls = tour.querySelector('.tour-controls');
    if (panels.length < 2 || panels.length !== tabs.length) return;
    let current = 0;
    const select = (next, focus = false, announce = true) => {
      current = (next + panels.length) % panels.length;
      panels.forEach((panel, i) => { panel.hidden = i !== current; });
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === current));
        tab.tabIndex = i === current ? 0 : -1;
      });
      thumbs.forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
      tour.querySelector('.tour-count').textContent = `${current + 1} / ${panels.length}`;
      if (announce) tour.querySelector('.tour-status').textContent = `View ${current + 1} of ${panels.length}: ${tabs[current].dataset.label}`;
      if (focus) tabs[current].focus({preventScroll:true});
      // Reveal the selected label in its horizontal strip without scrolling the page.
      const strip = tour.querySelector('.tour-selectors');
      const active = tabs[current];
      const left = active.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
      if (left < strip.scrollLeft) strip.scrollLeft = left;
      else if (left + active.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = left + active.offsetWidth - strip.clientWidth;
    };
    tour.querySelector('.tour-selectors').setAttribute('role','tablist');
    tabs.forEach((tab, i) => {
      tab.setAttribute('role','tab');
      tab.setAttribute('aria-controls',panels[i].id);
      panels[i].setAttribute('role','tabpanel');
      panels[i].setAttribute('aria-labelledby',tab.id);
      tab.addEventListener('click', e => { e.preventDefault(); select(i); });
      tab.addEventListener('keydown', e => {
        let next;
        if(e.key === 'ArrowRight') next = current + 1;
        if(e.key === 'ArrowLeft') next = current - 1;
        if(e.key === 'Home') next = 0;
        if(e.key === 'End') next = panels.length - 1;
        if(next !== undefined) { e.preventDefault(); select(next,true); }
      });
    });
    thumbs.forEach((button, i) => button.addEventListener('click', () => select(i)));
    tour.querySelector('[data-tour-prev]').addEventListener('click', () => select(current - 1));
    tour.querySelector('[data-tour-next]').addEventListener('click', () => select(current + 1));
    tour.classList.add('is-interactive');
    controls.hidden = false;
    const anchorIndex = () => panels.findIndex((p,i) => location.hash === '#' + p.id || location.hash === '#' + tabs[i].id);
    select(Math.max(0, anchorIndex()),false,false);
    window.addEventListener('hashchange', () => {
      const index = anchorIndex();
      if (index >= 0) select(index);
    });
  });
})();
