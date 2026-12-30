'use strict';
// Decorative assets must never hold up input, saving, or the in-game clock.
(() => {
  const root = document.documentElement;
  const community = el('community');
  const services = document.querySelector('.services');
  const requested = new Map();

  function image(name, priority = 'auto') {
    if (!requested.has(name)) {
      const img = new Image();
      img.fetchPriority = priority;
      requested.set(name, new Promise(resolve => {
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = name + '.webp';
      }));
    }
    return requested.get(name);
  }

  // Switch back to the complete sheet if an opening sheet is unavailable.
  function opening(name) {
    return image(name + '-start').then(ok => {
      if (!ok) {
        root.style.setProperty('--first-' + name, 'url(' + name + '.webp)');
        return image(name);
      }
    });
  }

  // Returning players may already have a hat or grown animals. Don't fetch
  // the starter version until one of its poses is actually in use.
  function whenNeeded(name, nodes) {
    const needed = () => nodes.some(node => node.hasAttribute('data-opening'));
    if (needed()) return opening(name);
    const changes = new MutationObserver(() => {
      if (!needed()) return;
      changes.disconnect();
      opening(name);
    });
    for (const node of nodes) changes.observe(node, {attributeFilter:['data-opening']});
  }

  let serviceReady, bayReady;
  function revealServices() {
    if (serviceReady) return;
    root.classList.remove('wait-service');
    serviceReady = Promise.all([opening('keepsakes'), whenNeeded('pasture', [el('pasture')])]);
  }
  function revealBay() {
    if (bayReady) return;
    root.classList.remove('wait-bay');
    bayReady = image('bay');
  }

  // A visitor can scroll or tab into a section before the farm is painted.
  const near = node => node.getBoundingClientRect().top < innerHeight + 80;
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (entry.target === services) revealServices();
        else revealBay();
      }
    }, {rootMargin:'80px'});
    if (!near(services)) observer.observe(services);
    if (!near(community)) observer.observe(community);
  }
  services.addEventListener('focusin', revealServices, {once:true});
  community.addEventListener('focus', revealBay, {once:true});
  function release() {
    revealServices();
    if (near(community) || !('IntersectionObserver' in window)) revealBay();
  }
  const limit = setTimeout(release, 6000);
  const primary = [image(root.dataset.sky), image('actors'), image('pug'), whenNeeded('puppy', [el('speech'), el('pet')])];
  Promise.all(primary).then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
    clearTimeout(limit);
    release();
  })));

  // Warm one likely next sheet per pause. Re-evaluate after the action has
  // finished, so an old queue cannot keep downloading after the player moves on.
  function candidates(target) {
    const next = [];
    if (s.harvests && !s.boat && tour?.step < 3) next.push('day', 'special');
    if (tour?.step === 3 || target === 'visit') next.push('friends', 'villagers');
    if (s.selected.length || target === 'port') next.push('friends', 'dock', 'shops');
    if (s.selected.length === 2 && !canSail(s)) next.unshift('villagers', 'friends');
    if (level(s) === 4 || target === 'pasture') next.push('pasture');
    if (s.boat >= 2 && !s.market) next.push('festival');
    if (s.fair.tasks === 6) next.push('pier', 'marina');
    if (s.market && s.mine.length === 9 && !book.hill) next.push('hills', 'cultivars');
    return next;
  }
  function constrained() {
    const net = navigator.connection;
    return document.hidden || net?.saveData || ['slow-2g','2g','3g'].includes(net?.effectiveType)
      || net?.downlink < 4 || net?.rtt >= 300;
  }
  let busy = false, timer, generation = 0;
  function plan(event) {
    const target = event.target.closest?.('button')?.id;
    const ticket = ++generation;
    clearTimeout(timer);
    if (busy || constrained()) return;
    const warm = async () => {
      if (ticket !== generation || busy || constrained() || !serviceReady) return;
      await Promise.all([serviceReady, bayReady]);
      if (ticket !== generation || busy || constrained()) return;
      const resources = performance.getEntriesByType?.('resource') || [];
      if (resources.some(r => r.encodedBodySize > 100000 && r.duration > 1500
          && performance.now() - r.responseEnd < 5000)) return;
      const name = candidates(target).find(n => !requested.has(n)
        && !resources.some(r => r.name.endsWith('/' + n + '.webp')));
      if (!name) return;
      busy = true;
      await image(name, 'low');
      busy = false;
    };
    timer = setTimeout(() => {
      if ('requestIdleCallback' in window) requestIdleCallback(warm);
      else warm();
    }, 650);
  }
  document.addEventListener('click', plan, true);
})();
