(() => {
  'use strict';

  const carousel = document.querySelector('[data-home-carousel]');
  if (!carousel) return;

  const viewport = carousel.querySelector('[data-home-slides]');
  const projects = Array.from(viewport.children);
  const controls = carousel.querySelector('[data-home-controls]');
  const count = carousel.querySelector('[data-home-count]');
  const status = carousel.querySelector('[data-home-status]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let selected = -1;
  let requested = null;
  let scrollTimer;

  function indexAtScrollPosition() {
    return Math.max(0, Math.min(projects.length - 1, Math.round(viewport.scrollLeft / viewport.clientWidth)));
  }

  function updateControls() {
    const index = indexAtScrollPosition();
    if (index === selected) return;

    selected = index;
    count.textContent = (index + 1) + ' / ' + projects.length;
    const name = projects[index].querySelector('strong').textContent;
    status.textContent = name + '. Project ' + (index + 1) + ' of ' + projects.length + '.';
    projects.forEach((project, position) => {
      project.tabIndex = position === index ? 0 : -1;
    });
  }

  function select(index, moveFocus = false) {
    const target = (index + projects.length) % projects.length;
    const wrapped = target !== index;
    requested = target;
    viewport.scrollTo({
      left: target * viewport.clientWidth,
      behavior: reducedMotion.matches || wrapped ? 'auto' : 'smooth',
    });
    if (moveFocus) projects[target].focus({preventScroll:true});
  }

  function move(step) {
    select((requested ?? indexAtScrollPosition()) + step);
  }

  viewport.addEventListener('scroll', () => {
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      requested = null;
      updateControls();
    }, 110);
  }, {passive:true});

  viewport.addEventListener('pointerdown', () => { requested = null; }, {passive:true});
  viewport.addEventListener('keydown', event => {
    const index = requested ?? indexAtScrollPosition();
    const positions = {ArrowLeft:index - 1, ArrowRight:index + 1, Home:0, End:projects.length - 1};
    if (!Object.hasOwn(positions, event.key)) return;

    event.preventDefault();
    select(positions[event.key], projects.includes(event.target));
  });

  carousel.querySelector('[data-home-prev]').addEventListener('click', () => move(-1));
  carousel.querySelector('[data-home-next]').addEventListener('click', () => move(1));
  carousel.classList.add('is-ready');
  controls.hidden = false;
  updateControls();
})();
