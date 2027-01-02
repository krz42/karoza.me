// What pages of the blog gain over plain links: pictures open over the page, lists go on by themselves, a link is fetched before the click.
// Without this file a picture opens as a file and a list goes on at its next page.
(() => {
  const root = document.documentElement;
  const say = (be, en, pl) => ({ be, en, pl })[root.dataset.ui] ?? en;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const make = (tag, of = {}, ...inside) => { const one = Object.assign(document.createElement(tag), of); one.append(...inside); return one; };

  // Pictures

  /** The first picture of a video is asked for only where the video is seen. */
  const posters = () => { for (const video of document.querySelectorAll('video[data-poster]')) if (video.offsetParent) { video.poster = video.dataset.poster; video.removeAttribute('data-poster'); } };
  posters();

  const TALL = 2.6; // such a picture, a long screenshot, is read by scrolling down
  const open = (link) => {
    const links = [...(link.closest('.post, .item') ?? document).querySelectorAll('a.see')];
    let now = links.indexOf(link), goal = now, timer, closing;

    const slides = make('div', { className: 'slides', tabIndex: -1 },...links.map((one) => {
      const small = one.querySelector('img');
      const [width, height] = [+small.getAttribute('width'), +small.getAttribute('height')];
      const picture = make('img', { alt: small.alt, draggable: false });
      const slide = make('figure', { className: `slide${height / width > TALL ? ' tall' : ''}` }, picture);
      slide.style.cssText = `--w:${width};--h:${height}`;
      const caption = one.closest('figure')?.querySelector('figcaption');
      if (caption) slide.append(caption.cloneNode(true));
      return slide;
    }));
    const pictureOf = (i) => slides.children[i].querySelector('img');
    const button = (name, label, path, onclick) => {
      const one = make('button', { type: 'button', className: name, ariaLabel: label, onclick });
      one.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
      return one;
    };
    const back = button('back', say('Папярэдняя', 'Previous', 'Poprzedni'), 'm15 5-7 7 7 7', () => go(goal - 1));
    const on = button('on', say('Наступная', 'Next', 'Następny'), 'm9 5 7 7-7 7', () => go(goal + 1));
    const close = button('close', say('Закрыць', 'Close', 'Zamknij'), 'M5 5l14 14M19 5 5 19', () => leave());
    const place = make('p', { className: 'place' });
    place.setAttribute('aria-live', 'polite');
    const view = make('dialog', { className: 'viewer', ariaLabel: say('Карцінкі', 'Pictures', 'Obrazki') }, slides, ...(links.length > 1 ? [back, on, place] : []), close);

    /** The picture of the page stands in until the whole one comes. */
    const load = (i) => {
      const picture = links[i] && pictureOf(i);
      if (!picture || picture.src) return;
      const small = links[i].querySelector('img');
      if (small.complete && small.currentSrc) picture.style.backgroundImage = `url("${small.currentSrc}")`;
      picture.onload = () => { picture.style.backgroundImage = ''; };
      picture.src = links[i].href;
    };
    const show = (i) => {
      now = i;
      load(i); load(i + 1); load(i - 1);
      place.textContent = `${i + 1} / ${links.length}`;
      back.disabled = !i;
      on.disabled = i === links.length - 1;
    };
    const go = (i, behavior = calm.matches ? 'instant' : 'smooth') => {
      goal = Math.max(0, Math.min(links.length - 1, i));
      slides.scrollTo({ left: goal * slides.clientWidth, behavior });
    };
    /** From the place on the page to the whole screen, or back there. */
    const fly = (i, backwards) => {
      const from = links[i].querySelector('img').getBoundingClientRect(), to = pictureOf(i).getBoundingClientRect();
      const options = { duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)', direction: backwards ? 'reverse' : 'normal' };
      links[i].style.visibility = 'hidden';
      const flight = pictureOf(i).animate([{ transformOrigin: '0 0', transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(${from.width / to.width},${from.height / to.height})` }, { transformOrigin: '0 0', transform: 'none' }], options);
      view.animate([{ backgroundColor: 'transparent' }, {}], options);
      return flight.finished.catch(() => {}).then(() => { links[i].style.visibility = ''; });
    };
    const leave = async () => {
      if (closing) return;
      closing = true;
      view.classList.add('leaving');
      const { top, bottom } = links[now].getBoundingClientRect();
      if (bottom < 0 || top > innerHeight) links[now].scrollIntoView({ block: 'center', behavior: 'instant' });
      if (!calm.matches) await fly(now, true);
      view.close();
    };

    view.addEventListener('click', ({ target }) => { if (!target.closest('button, figcaption')) leave(); });
    view.addEventListener('cancel', (event) => { event.preventDefault(); leave(); });
    view.addEventListener('close', () => {
      view.remove();
      removeEventListener('resize', turned);
      visualViewport?.removeEventListener('resize', zoomed);
      root.style.overflow = document.body.style.paddingRight = '';
      links[now].focus({ preventScroll: true });
    });
    view.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const { key } = event;
      const moves = { ArrowLeft: () => go(goal - 1), ArrowRight: () => go(goal + 1), Home: () => go(0), End: () => go(links.length - 1), ArrowUp: () => slides.children[now].scrollBy(0, -120), ArrowDown: () => slides.children[now].scrollBy(0, 120) };
      if (moves[key]) { event.preventDefault(); moves[key](); }
    });
    slides.addEventListener('scroll', () => {
      const i = Math.round(slides.scrollLeft / slides.clientWidth);
      if (i !== now && links[i]) show(i);
      clearTimeout(timer);
      timer = setTimeout(() => { goal = now; }, 150);
    }, { passive: true });
    // A swipe up or down puts the picture back.
    let start;
    slides.addEventListener('touchstart', ({ touches }) => { start = touches.length === 1 && !(visualViewport?.scale > 1.01) ? touches[0] : null; }, { passive: true });
    slides.addEventListener('touchend', ({ changedTouches: [end] }) => {
      const down = start && Math.abs(end.clientY - start.clientY);
      if (down > 70 && down > 2 * Math.abs(end.clientX - start.clientX) && !slides.children[now].matches('.tall')) leave();
    }, { passive: true });
    const turned = () => { if (!(visualViewport?.scale > 1.01)) go(goal, 'instant'); };
    /** A picture brought closer with two fingers is moved by one, not turned over. */
    const zoomed = () => slides.classList.toggle('near', visualViewport.scale > 1.01);

    document.body.style.paddingRight = `${innerWidth - root.clientWidth}px`;
    root.style.overflow = 'hidden';
    document.body.append(view);
    view.showModal();
    close.focus();
    show(now);
    go(now, 'instant');
    addEventListener('resize', turned);
    visualViewport?.addEventListener('resize', zoomed);
    if (!calm.matches) fly(now);
  };
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a.see');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !window.HTMLDialogElement) return;
    event.preventDefault();
    open(link);
  });

  // Lists

  const LANGUAGE = /\/(be|en|pl)$/;
  const parts = {};
  /** Puts the next part of a list after its end; the link stays when it does not come. */
  const more = async (link) => {
    if (link.ariaBusy) return;
    link.ariaBusy = 'true';
    try {
      const answer = await fetch(link.href);
      if (!answer.ok) throw answer;
      const next = new DOMParser().parseFromString(await answer.text(), 'text/html');
      const end = link.parentNode, rows = end.previousElementSibling;
      const fresh = [...next.querySelector('.rows').children].map((one) => document.importNode(one, true));
      const last = [...rows.querySelectorAll('.year')].at(-1)?.textContent;
      if (fresh[0].matches('.year') && fresh[0].textContent === last) fresh.shift();
      // A page without a language in its address keeps its links without it.
      if (!LANGUAGE.test(location.pathname.replace(/\/\d+$/, ''))) for (const one of fresh.flatMap((row) => [...row.querySelectorAll('a[href^="/blog"]')])) one.setAttribute('href', one.getAttribute('href').replace(LANGUAGE, ''));
      rows.append(...fresh);
      posters();
      const list = rows.parentNode.className;
      parts[list] = (parts[list] ?? 0) + 1;
      const further = next.querySelector('.more');
      if (further) { const one = document.importNode(further, true); end.replaceWith(one); watch?.observe(one); } else end.remove();
      return true;
    } catch { link.ariaBusy = null; }
  };
  const watch = window.IntersectionObserver && new IntersectionObserver((seen) => {
    for (const { isIntersecting, target } of seen) if (isIntersecting) more(target.firstElementChild);
  }, { rootMargin: '1500px' });
  const ends = document.querySelectorAll('.more');
  const start = async () => {
    // A step back to a list that was long finds the same place.
    const kept = performance.getEntriesByType('navigation')[0]?.type !== 'navigate' && history.state?.parts;
    if (kept) {
      let moved = false;
      for (const kind of ['wheel', 'touchmove', 'keydown']) addEventListener(kind, () => { moved = true; }, { once: true, passive: true });
      for (const [list, count] of Object.entries(kept)) for (let i = 0; i < count; i++) {
        const link = document.querySelector(`.${list} .more a`);
        if (!link || !await more(link)) break;
      }
      await document.fonts.ready;
      const { at, top } = history.state, item = document.querySelectorAll('.item')[at];
      if (!moved && item) scrollBy({ top: item.getBoundingClientRect().top - top, behavior: 'instant' });
    }
    for (const end of document.querySelectorAll('.more')) watch?.observe(end);
  };
  if (ends.length) {
    // When the page is already being left it is too late to write, so the place is kept at every stop and before a click.
    // The place is a post and where it stands: a distance from the top changes with the letters and the pictures.
    const keep = () => {
      const all = [...document.querySelectorAll('.item')], at = all.findIndex((item) => item.getBoundingClientRect().bottom > 0);
      history.replaceState({ parts, at, top: all[at]?.getBoundingClientRect().top }, '');
    };
    let stop;
    start().then(() => {
      addEventListener('scroll', () => { clearTimeout(stop); stop = setTimeout(keep, 200); }, { passive: true });
      addEventListener('click', keep, { capture: true });
    });
  }

  // Links: a browser that draws pages in advance by the rules on the page needs no help

  if (!HTMLScriptElement.supports?.('speculationrules') && !navigator.connection?.saveData) {
    const asked = new Set();
    const ask = ({ target }) => {
      const link = target.closest?.('a[href^="/blog"]');
      if (!link || asked.has(link.pathname) || link.pathname === location.pathname) return;
      asked.add(link.pathname);
      fetch(link.pathname, { priority: 'low' }).catch(() => {});
    };
    for (const kind of ['pointerover', 'touchstart']) document.addEventListener(kind, ask, { passive: true });
  }
})();
