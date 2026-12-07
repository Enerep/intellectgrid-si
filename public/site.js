/* IntellectGrid — page choreography. The loader, the sculpture that docks into each section,
   the page re-toning as you scroll, the pinned lab track, type that reacts to the pointer,
   a custom cursor, live performance readouts, and a project inquiry that only drafts an email.
   Nothing is sent or stored by this site. */
(() => {
  'use strict';
  const root = document.documentElement;
  const config = window.SITE_CONFIG || { contactEmail: 'batcontact.help@gmail.com', domain: 'intellectgrid.si', brand: 'IntellectGrid' };
  const sculpture = window.IntellectSculpture;
  const field = window.SignalField;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const wide = matchMedia('(min-width: 901px)');
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const smooth = t => t * t * (3 - 2 * t);
  const status = $('#experiment-status');
  const themeColor = $('meta[name="theme-color"]');
  const toneColors = { paper: '#eeeae1', ink: '#1b1c19', orange: '#fa4f2d' };
  const shapeNames = { knot: 'Entanglement', orbit: 'Orbital thinking', lattice: 'A common thread' };
  const announce = message => { if (status) status.textContent = message; };

  /* Contact links */
  $$('[data-contact]').forEach(link => { link.href = `mailto:${config.contactEmail}`; });
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    $$('[data-sister]').forEach(link => { link.href = `${location.protocol}//${location.hostname}:4312`; });
  }

  /* Motion and sound */
  const motionButton = $('#motion-toggle');
  const soundButton = $('#sound-toggle');
  let paused = reduced.matches, audio = null, soundOn = false;
  function syncMotion() {
    const hold = paused || !!$('dialog[open]');
    sculpture?.setPaused(hold);
    field?.setPaused(hold);
    root.classList.toggle('is-paused', hold);
    motionButton.setAttribute('aria-pressed', String(paused));
    motionButton.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    if (audio) audio.master.gain.setTargetAtTime(soundOn && !hold && !document.hidden ? .05 : 0, audio.context.currentTime, .15);
  }
  function toggleMotion() { paused = !paused; syncMotion(); announce(paused ? 'Animation paused.' : 'Animation playing.'); }
  motionButton.addEventListener('click', toggleMotion);
  reduced.addEventListener('change', event => { paused = event.matches; syncMotion(); renderStats(); });
  document.addEventListener('visibilitychange', () => { syncMotion(); if (!document.hidden) request(); });

  function playNotes(notes, duration = .6, level = .17) {
    if (!audio || !soundOn || paused || document.hidden) return;
    const now = audio.context.currentTime;
    notes.forEach((frequency, index) => {
      const oscillator = audio.context.createOscillator();
      const gain = audio.context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(level, now + index * .07 + .04);
      gain.gain.exponentialRampToValueAtTime(.0001, now + duration + index * .07);
      oscillator.connect(gain).connect(audio.master);
      oscillator.start(now + index * .07);
      oscillator.stop(now + duration + index * .07 + .1);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    });
  }
  soundButton.addEventListener('click', async () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) { announce('Sound is unavailable in this browser.'); return; }
      if (!audio) {
        const context = new AudioContext();
        const master = context.createGain();
        master.gain.value = 0;
        master.connect(context.destination);
        audio = { context, master };
      }
      await audio.context.resume();
      soundOn = !soundOn;
      soundButton.setAttribute('aria-pressed', String(soundOn));
      syncMotion();
      announce(soundOn ? 'Sound on.' : 'Sound off.');
      if (soundOn) playNotes([130.81, 196, 261.63], 1.8);
    } catch { announce('Sound could not start.'); }
  });
  window.addEventListener('field:pulse', () => playNotes([392 + Math.random() * 120], .5, .08));

  /* Type you can touch: every character gets its own variable-font weight. */
  function splitChars(element) {
    const chars = [];
    const visit = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          const fragment = document.createDocumentFragment();
          [...child.textContent].forEach(letter => {
            if (/\s/.test(letter)) { fragment.append(letter); return; }
            const span = document.createElement('span');
            span.className = 'char'; span.textContent = letter;
            fragment.append(span); chars.push({ span, weight: 600, target: 600 });
          });
          child.replaceWith(fragment);
        } else if (child.nodeType === Node.ELEMENT_NODE && !child.classList.contains('title-asterisk')) visit(child);
      });
    };
    visit(element);
    return chars;
  }
  const touchGroups = $$('[data-touch]').map(element => ({ element, chars: splitChars(element) }));
  const touchChars = touchGroups.flatMap(group => group.chars);

  /* The manifesto lights up word by word as it scrolls through. */
  const manifesto = $('[data-words]');
  let words = [];
  if (manifesto && !reduced.matches) {
    const parts = manifesto.textContent.trim().split(/(\s+)/);
    manifesto.textContent = '';
    parts.forEach(part => {
      if (/^\s+$/.test(part)) { manifesto.append(part); return; }
      const span = document.createElement('span');
      span.className = 'word'; span.textContent = part;
      manifesto.append(span); words.push(span);
    });
    manifesto.classList.add('words-ready');
  }

  /* Reveal on scroll */
  if ('IntersectionObserver' in window && !reduced.matches) {
    root.classList.add('reveal-ready');
    const revealer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      revealer.unobserve(entry.target);
    }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    $$('[data-reveal]').forEach(element => revealer.observe(element));
  }

  /* Hero controls */
  const shapeButtons = $$('.hero-play [data-shape]');
  let heroShape = 'knot';
  function setHeroShape(next, quiet = false) {
    heroShape = next;
    if (activeSection?.id === 'top' || !activeSection) sculpture?.setShape(next);
    shapeButtons.forEach(button => {
      const active = button.dataset.shape === next;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $('#sculpture-caption').textContent = `Fig. 00${Object.keys(shapeNames).indexOf(next) + 1} / ${shapeNames[next]}`;
    if (quiet) return;
    announce(`${shapeNames[next]}.`);
    const base = next === 'knot' ? 130.81 : next === 'orbit' ? 146.83 : 164.81;
    playNotes([base, base * 1.5, base * 2], 1.4);
  }
  shapeButtons.forEach(button => button.addEventListener('click', () => setHeroShape(button.dataset.shape)));
  let burstTimer = null;
  function burst() {
    sculpture?.burst();
    const button = $('#burst-button');
    button.classList.add('is-bursting');
    clearTimeout(burstTimer);
    burstTimer = setTimeout(() => button.classList.remove('is-bursting'), 1600);
    playNotes([65.41, 98, 130.81, 261.63], 2);
    announce('Pattern broken. It will find its way back.');
  }
  $('#burst-button').addEventListener('click', burst);

  /* Services: an accordion whose hover and focus reshape the sculpture. */
  const services = $$('.service');
  let serviceShape = null;
  function openService(item, open) {
    item.classList.toggle('is-open', open);
    $('.service-row', item).setAttribute('aria-expanded', String(open));
    $('.service-body', item).inert = !open;
  }
  services.forEach(item => {
    openService(item, false);
    const row = $('.service-row', item);
    row.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      services.forEach(other => openService(other, other === item && open));
      if (open) { serviceShape = item.dataset.shape; sculpture?.setShape(serviceShape); playNotes([196, 293.66], .9, .1); }
    });
    const preview = () => {
      serviceShape = item.dataset.shape;
      if (activeSection?.id === 'services') sculpture?.setShape(serviceShape);
    };
    item.addEventListener('pointerenter', preview);
    row.addEventListener('focus', preview);
  });
  $('.service-list')?.addEventListener('pointerleave', () => {
    const open = services.find(item => item.classList.contains('is-open'));
    serviceShape = open ? open.dataset.shape : null;
    if (activeSection?.id === 'services') sculpture?.setShape(serviceShape || 'lattice');
  });

  /* Sections: where the sculpture docks, which tone the page takes, what the header says. */
  const sections = $$('main > section, .site-footer');
  const anchorOf = new Map(sections.map(section => [section, $('[data-anchor]', section)]));
  const navLinks = $$('.site-nav a');
  const indexNumber = $('#index-number'), indexName = $('#index-name');
  let activeSection = null, lastPose = { x: innerWidth * .7, y: innerHeight * .5, r: 200, o: 0 };

  function poseOf(section) {
    const anchor = anchorOf.get(section);
    if (!anchor) return null;
    const rect = anchor.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return null;
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: Math.min(rect.width, rect.height) * .5, o: 1 };
  }
  const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, r: a.r + (b.r - a.r) * t, o: a.o + (b.o - a.o) * t });

  function enterSection(section) {
    if (section === activeSection) return;
    const previous = activeSection;
    activeSection = section;
    const tone = section.dataset.tone || 'paper';
    if (root.dataset.tone !== tone) {
      root.dataset.tone = tone;
      themeColor?.setAttribute('content', toneColors[tone]);
    }
    const label = $('.section-label span', section)?.textContent.replace(/[()]/g, '') || '00';
    indexNumber.textContent = section.id === 'top' ? '00' : label;
    indexName.textContent = section.dataset.section || '';
    navLinks.forEach(link => link.classList.toggle('is-current', link.getAttribute('href') === `#${section.id}`));
    if (section.id === 'top') sculpture?.setShape(heroShape);
    else if (section.id === 'services') sculpture?.setShape(serviceShape || section.dataset.shape);
    else if (section.dataset.shape) sculpture?.setShape(section.dataset.shape);
    if (section.id === 'contact' && previous && previous.id !== 'contact' && loaded && !reduced.matches) setTimeout(() => sculpture?.burst(), 350);
  }

  function choreograph(viewHeight) {
    /* The hand-off to the next section runs while its top rises from the bottom edge to 35%
       of the screen, so the sculpture always flies between two places you can see. */
    const handoff = viewHeight * .35;
    const rects = sections.map(section => section.getBoundingClientRect());
    let index = 0;
    rects.forEach((rect, i) => { if (rect.top <= handoff) index = i; });
    const current = sections[index], next = sections[index + 1];
    const t = next ? smooth(clamp((viewHeight - rects[index + 1].top) / (viewHeight - handoff))) : 0;
    const a = poseOf(current), b = next ? poseOf(next) : null;
    let pose;
    if (reduced.matches) {
      const target = t > .5 ? b : a;
      pose = target || { ...lastPose, o: 0 };
    } else if (a && b) pose = mix(a, b, t);
    else if (a) pose = { ...a, r: a.r * (1 - t * .3), o: 1 - t };
    else if (b) pose = { ...b, r: b.r * (.7 + t * .3), o: t };
    else pose = { ...lastPose, o: 0 };
    lastPose = pose;
    sculpture?.setPose(pose);
    enterSection(t > .5 && next ? next : current);
  }

  /* The lab: vertical scroll drives a horizontal track. */
  const lab = $('#work'), labTrack = $('#lab-track'), labBar = $('#lab-bar'), labCount = $('#lab-count');
  const labImages = $$('.lab-media img');
  const labCards = $$('.lab-card');
  let labDistance = 0;
  function layoutLab() {
    if (!lab) return;
    if (!wide.matches) { lab.style.height = ''; labTrack.style.transform = ''; labDistance = 0; return; }
    labTrack.style.transform = 'translate3d(0,0,0)';
    labDistance = Math.max(0, labTrack.scrollWidth - innerWidth);
    lab.style.height = `${Math.round(innerHeight + labDistance)}px`;
  }
  function updateLab(viewWidth, viewHeight) {
    if (!labDistance) return;
    const rect = lab.getBoundingClientRect();
    const progress = clamp(-rect.top / Math.max(1, rect.height - viewHeight));
    labTrack.style.transform = `translate3d(${(-progress * labDistance).toFixed(1)}px,0,0)`;
    labBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    let shown = 1;
    labCards.forEach((card, i) => {
      const box = card.getBoundingClientRect();
      if (box.left + box.width * .5 < viewWidth * .72) shown = i + 1;
    });
    if (progress > .985) shown = labCards.length;
    labCount.textContent = String(shown).padStart(2, '0');
    labImages.forEach(image => {
      const box = image.parentElement.getBoundingClientRect();
      const offset = (box.left + box.width / 2 - viewWidth / 2) / viewWidth;
      image.style.setProperty('--shift', `${(-offset * 40).toFixed(1)}px`);
    });
  }

  /* Process line */
  const process = $('#process'), processFill = $('#process-fill'), steps = $$('.step');
  function updateProcess(viewHeight) {
    if (!process) return;
    const rect = process.getBoundingClientRect();
    const progress = clamp((viewHeight * .78 - rect.top) / (rect.height * .72));
    processFill.style.transform = `scaleX(${progress.toFixed(4)})`;
    steps.forEach((step, i) => step.classList.toggle('is-on', progress >= i / steps.length + .04));
  }

  function updateWords(viewHeight) {
    if (!words.length) return;
    const rect = manifesto.getBoundingClientRect();
    const progress = clamp((viewHeight * .82 - rect.top) / (rect.height + viewHeight * .3));
    const lit = Math.round(progress * words.length * 1.15);
    words.forEach((word, i) => word.classList.toggle('is-lit', i < lit));
  }

  /* Footer wordmark fills the width exactly. */
  const footerWord = $('.footer-word');
  function fitFooterWord() {
    if (!footerWord) return;
    footerWord.style.fontSize = '';
    const available = footerWord.parentElement.clientWidth - parseFloat(getComputedStyle(footerWord.parentElement).paddingLeft) * 2;
    const size = parseFloat(getComputedStyle(footerWord).fontSize);
    const natural = footerWord.scrollWidth;
    if (natural > 0) footerWord.style.fontSize = `${(size * available / natural * .985).toFixed(2)}px`;
  }

  /* Live readouts. Every number here is measured in this browser. */
  const proof = $('#proof');
  let proofVisible = false, fpsFrames = 0, fpsSince = 0;
  function setStat(selector, value, unit = '') {
    const element = $(selector);
    if (!element) return;
    element.textContent = String(value);
    if (unit) { const small = document.createElement('span'); small.className = 'unit'; small.textContent = unit; element.append(small); }
  }
  function renderStats() {
    const stats = sculpture?.stats?.() || {};
    setStat('#stat-tris', stats.triangles ? stats.triangles.toLocaleString('en-US') : 'None');
    setStat('#stat-build', stats.buildMs ? Math.max(1, Math.round(stats.buildMs)) : '--', stats.buildMs ? 'ms' : '');
    const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
    let bytes = 0, thirdParty = 0;
    entries.forEach(entry => {
      bytes += entry.transferSize || entry.encodedBodySize || 0;
      try { if (new URL(entry.name, location.href).origin !== location.origin) thirdParty++; } catch { /* ignore */ }
    });
    setStat('#stat-weight', bytes ? Math.round(bytes / 1024).toLocaleString('en-US') : '--', bytes ? 'KB' : '');
    setStat('#stat-third', thirdParty);
    $('#stat-third')?.classList.toggle('is-zero', thirdParty === 0);
    setStat('#stat-motion', reduced.matches ? 'Reduced' : 'Full');
  }
  if (proof && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      proofVisible = entries[0].isIntersecting;
      fpsFrames = 0; fpsSince = performance.now();
      if (proofVisible) renderStats();
    }, { threshold: .05 }).observe(proof);
  }

  /* Marquee: drifts, and runs with your scroll. */
  const marquee = $('#marquee-track');
  let marqueeOffset = 0, marqueeHalf = 0, scrollDirection = 1;
  if (marquee) {
    marquee.innerHTML += marquee.innerHTML;
    marqueeHalf = marquee.scrollWidth / 2;
  }

  /* Cursor and magnetic buttons, for mouse users only. */
  const ring = $('.cursor-ring'), dot = $('.cursor-dot'), cursorLabel = $('.cursor-label');
  const pointer = { x: -100, y: -100, ringX: -100, ringY: -100, moved: 0, inside: false };
  const magnets = $$('[data-magnetic]').map(element => ({ element, x: 0, y: 0, tx: 0, ty: 0 }));
  let cursorEnabled = false;
  function enableCursor(on) {
    cursorEnabled = on && finePointer.matches && !$('dialog[open]') && !root.classList.contains('still');
    root.classList.toggle('has-cursor', cursorEnabled);
  }
  enableCursor(true);
  finePointer.addEventListener('change', () => enableCursor(true));
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.moved = performance.now(); pointer.inside = true;
    root.classList.remove('cursor-hidden');
    request();
  }, { passive: true });
  root.addEventListener('mouseleave', () => { pointer.inside = false; root.classList.add('cursor-hidden'); request(); });
  document.addEventListener('pointerover', event => {
    if (!cursorEnabled) return;
    const target = event.target instanceof Element ? event.target : null;
    const labeled = target?.closest('[data-cursor]');
    const interactive = target?.closest('a, button, label, input, textarea, [tabindex]');
    root.classList.toggle('cursor-labeled', !!labeled);
    root.classList.toggle('cursor-hover', !labeled && !!interactive);
    if (labeled) cursorLabel.textContent = labeled.dataset.cursor;
  });

  /* Header: tucks away when you read downwards, returns when you scroll up. */
  let lastHeaderY = scrollY;
  function updateHeader(y) {
    root.classList.toggle('is-scrolled', y > 12);
    const delta = y - lastHeaderY;
    if (Math.abs(delta) > 6) {
      root.classList.toggle('header-hidden', delta > 0 && y > innerHeight * .6 && !$('dialog[open]'));
      lastHeaderY = y;
    }
  }

  /* One frame loop for everything that follows scroll or the pointer. */
  let frame = null, previous = 0, lastY = scrollY, velocity = 0, dirty = true, loaded = false;
  function request() { if (frame === null && !document.hidden) frame = requestAnimationFrame(loop); }
  function loop(now) {
    frame = null;
    const dt = previous ? Math.min(.05, (now - previous) / 1000) : 1 / 60;
    previous = now;
    const viewWidth = innerWidth, viewHeight = innerHeight, y = scrollY;
    const dy = y - lastY;
    lastY = y;
    velocity += (dy / dt - velocity) * .25;
    if (Math.abs(dy) > .5) { scrollDirection = Math.sign(dy); dirty = true; }
    let busy = false;

    if (dirty) {
      dirty = false;
      choreograph(viewHeight);
      updateLab(viewWidth, viewHeight);
      updateProcess(viewHeight);
      updateWords(viewHeight);
      updateHeader(y);
    }
    if (Math.abs(velocity) > 900) sculpture?.setEnergy((Math.abs(velocity) - 900) / 7000);
    if (Math.abs(velocity) > 5) busy = true; else velocity = 0;

    if (marquee && !paused && !reduced.matches) {
      const box = marquee.parentElement.getBoundingClientRect();
      if (box.bottom > 0 && box.top < viewHeight) {
        marqueeOffset -= (48 * scrollDirection + velocity * .22) * dt;
        if (marqueeHalf) marqueeOffset = ((marqueeOffset % marqueeHalf) - marqueeHalf) % marqueeHalf;
        marquee.style.transform = `translate3d(${marqueeOffset.toFixed(1)}px,0,0)`;
        busy = true;
      }
    }

    if (cursorEnabled) {
      const follow = reduced.matches ? 1 : 1 - Math.exp(-dt * 18);
      pointer.ringX += (pointer.x - pointer.ringX) * follow;
      pointer.ringY += (pointer.y - pointer.ringY) * follow;
      dot.style.transform = `translate3d(${pointer.x}px,${pointer.y}px,0)`;
      ring.style.transform = `translate3d(${pointer.ringX.toFixed(1)}px,${pointer.ringY.toFixed(1)}px,0)`;
      if (Math.abs(pointer.x - pointer.ringX) + Math.abs(pointer.y - pointer.ringY) > .3) busy = true;
    }

    if (finePointer.matches && !reduced.matches) {
      const recent = now - pointer.moved < 1200;
      magnets.forEach(magnet => {
        if (recent) {
          const rect = magnet.element.getBoundingClientRect();
          const cx = rect.left + rect.width / 2 - magnet.x, cy = rect.top + rect.height / 2 - magnet.y;
          const dx = pointer.x - cx, dy2 = pointer.y - cy;
          const reach = Math.max(rect.width, rect.height) * .5 + 34;
          const inside = pointer.inside && Math.abs(dx) < rect.width / 2 + 34 && Math.abs(dy2) < rect.height / 2 + 34;
          magnet.tx = inside ? dx * .28 * clamp(1 - Math.hypot(dx, dy2) / (reach * 2.2), .35, 1) : 0;
          magnet.ty = inside ? dy2 * .36 * clamp(1 - Math.hypot(dx, dy2) / (reach * 2.2), .35, 1) : 0;
        }
        magnet.x += (magnet.tx - magnet.x) * (1 - Math.exp(-dt * 12));
        magnet.y += (magnet.ty - magnet.y) * (1 - Math.exp(-dt * 12));
        if (Math.abs(magnet.x) + Math.abs(magnet.y) < .05 && !magnet.tx && !magnet.ty) { magnet.x = magnet.y = 0; }
        else busy = true;
        magnet.element.style.translate = `${magnet.x.toFixed(2)}px ${magnet.y.toFixed(2)}px`;
      });

      if (touchChars.length) {
        const radius = 240;
        touchGroups.forEach(group => {
          const box = group.element.getBoundingClientRect();
          const near = pointer.inside && pointer.y > box.top - radius && pointer.y < box.bottom + radius && box.bottom > 0 && box.top < viewHeight;
          group.chars.forEach(char => {
            if (near) {
              const rect = char.span.getBoundingClientRect();
              const distance = Math.hypot(pointer.x - (rect.left + rect.width / 2), pointer.y - (rect.top + rect.height / 2));
              const influence = smooth(clamp(1 - distance / radius));
              char.target = 600 - influence * 300;
            } else char.target = 600;
            char.weight += (char.target - char.weight) * (1 - Math.exp(-dt * 10));
            if (Math.abs(char.target - char.weight) < .5) char.weight = char.target; else busy = true;
            char.span.style.setProperty('--w', char.weight.toFixed(0));
          });
        });
      }
    }

    if (proofVisible) {
      fpsFrames++;
      if (now - fpsSince > 1000) {
        setStat('#stat-fps', Math.round(fpsFrames * 1000 / (now - fpsSince)));
        fpsFrames = 0; fpsSince = now;
      }
      busy = true;
    }
    if (busy || dirty) request(); else previous = 0;
  }
  window.addEventListener('scroll', () => { dirty = true; request(); }, { passive: true });
  function layout() {
    layoutLab();
    fitFooterWord();
    if (marquee) marqueeHalf = marquee.scrollWidth / 2;
    choreograph(innerHeight);
    updateLab(innerWidth, innerHeight);
    dirty = true; request();
  }
  let resizeTimer = null;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 80); dirty = true; request(); });
  wide.addEventListener('change', layout);
  document.fonts?.ready.then(layout);
  window.addEventListener('load', layout);
  layout();

  /* Loader: counts to 100 as fonts and the page arrive, then opens like a curtain. */
  const loaderCount = $('#loader-count');
  function finishLoading() {
    if (loaded) return;
    loaded = true;
    root.classList.add('is-loaded');
    sculpture?.intro();
    setTimeout(() => $('.loader')?.remove(), 1400);
    layout();
  }
  if (reduced.matches || root.classList.contains('still') || !loaderCount) finishLoading();
  else {
    /* Time-based, so a throttled tab can never stall it: at least 0.9s, at most about 2.6s. */
    const started = performance.now();
    let goal = 24;
    document.fonts?.ready.then(() => { goal = Math.max(goal, 72); });
    const complete = () => { goal = 100; };
    if (document.readyState === 'complete') complete(); else window.addEventListener('load', complete);
    setTimeout(complete, 1800);
    const count = () => {
      if (loaded) return;
      const elapsed = performance.now() - started;
      const shown = Math.min(goal, elapsed / 9, 100);
      loaderCount.textContent = String(Math.floor(shown)).padStart(3, '0');
      if (shown >= 100) { setTimeout(finishLoading, 140); return; }
      if (document.hidden) setTimeout(count, 50); else requestAnimationFrame(count);
    };
    count();
    setTimeout(finishLoading, 3200);
  }

  /* Dialogs: the inquiry and the phone menu. */
  const inquiryDialog = $('#inquiry-dialog'), menuDialog = $('#menu-dialog'), menuButton = $('#menu-button');
  let opener = null;
  function openDialog(dialog, trigger) {
    if (menuDialog.open && dialog !== menuDialog) { menuDialog.close(); trigger = menuButton; }
    opener = trigger;
    dialog.showModal();
    root.classList.add('dialog-open');
    enableCursor(false);
    syncMotion();
  }
  $$('[data-inquire]').forEach(button => button.addEventListener('click', () => openDialog(inquiryDialog, button)));
  menuButton.addEventListener('click', () => openDialog(menuDialog, menuButton));
  $$('[data-menu-link]').forEach(link => link.addEventListener('click', () => { opener = null; menuDialog.close(); }));
  $$('dialog').forEach(dialog => {
    $('[data-close]', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog || dialog === menuDialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if ($('dialog[open]')) return;
      root.classList.remove('dialog-open');
      enableCursor(true);
      syncMotion();
      opener?.focus({ preventScroll: true });
    });
  });

  const form = $('#inquiry-form');
  const result = $('#inquiry-result');
  const inquiryStatus = $('#inquiry-status');
  const typeField = $('.chips', form);
  const typeError = document.createElement('p');
  typeError.className = 'form-error'; typeError.id = 'type-error'; typeError.hidden = true;
  typeError.textContent = 'Pick the closest one. "Not sure yet" is fine.';
  typeField.after(typeError);
  let inquiry = null;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const type = String(data.get('type') || '');
    if (!type) {
      typeField.classList.add('is-invalid'); typeError.hidden = false;
      $('input', typeField).focus();
      return;
    }
    if (!form.reportValidity()) return;
    const name = String(data.get('name')).trim();
    if (!name) { form.elements.name.setCustomValidity('Please enter your name.'); form.elements.name.reportValidity(); return; }
    const lines = [
      'Hello,',
      '',
      `I'd like to talk to ${config.brand} about a project.`,
      '',
      `What: ${type}`,
      `Budget: ${String(data.get('budget') || 'Not sure yet')}`,
      `Timing: ${String(data.get('when') || '').trim() || 'Flexible'}`,
      `Name: ${name}`,
      `Email: ${String(data.get('email')).trim()}`,
      '',
      String(data.get('message') || '').trim() || 'Happy to share more on a call.',
      '',
      'Thanks,',
      name,
    ];
    inquiry = { subject: `Project inquiry: ${type}`, body: lines.join('\n') };
    $('#email-inquiry').href = `mailto:${config.contactEmail}?subject=${encodeURIComponent(inquiry.subject)}&body=${encodeURIComponent(inquiry.body)}`;
    $('#webmail-inquiry').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(config.contactEmail)}&su=${encodeURIComponent(inquiry.subject)}&body=${encodeURIComponent(inquiry.body)}`;
    result.hidden = false;
    inquiryStatus.textContent = 'Your email is ready. Open it in your email app or Gmail, or copy it.';
    $('#email-inquiry').focus({ preventScroll: true });
    result.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
  });
  form.addEventListener('input', () => {
    form.elements.name.setCustomValidity('');
    if (form.elements.type.value) { typeField.classList.remove('is-invalid'); typeError.hidden = true; }
    inquiry = null; result.hidden = true; inquiryStatus.textContent = '';
  });
  $('#copy-inquiry').addEventListener('click', async () => {
    if (!inquiry) return;
    const text = `To: ${config.contactEmail}\nSubject: ${inquiry.subject}\n\n${inquiry.body}`;
    try {
      await navigator.clipboard.writeText(text);
      inquiryStatus.textContent = 'Copied. Paste it into an email and send it when you are ready.';
    } catch {
      const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url; link.download = `${config.domain}-project-inquiry.txt`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      inquiryStatus.textContent = 'Your draft was downloaded as a text file.';
    }
  });

  /* Keyboard. Letter keys work anywhere; Space and arrows only while the sculpture has focus,
     so they never steal page scrolling. */
  const stage = $('#sculpture-stage');
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || $('dialog[open]')) return;
    if (event.target.closest?.('input, textarea, select, [contenteditable=true]')) return;
    const key = event.key.toLowerCase();
    const onStage = event.target === stage;
    if (!event.repeat && ['1', '2', '3'].includes(key)) setHeroShape(Object.keys(shapeNames)[Number(key) - 1]);
    else if (!event.repeat && key === 'p') toggleMotion();
    else if (!event.repeat && key === 'r') { sculpture?.reset(); setHeroShape('knot', true); announce('View reset.'); }
    else if (onStage && (key === ' ' || key === 'enter') && !event.repeat) { event.preventDefault(); burst(); }
    else if (onStage && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) {
      event.preventDefault();
      sculpture?.rotate(key === 'arrowleft' ? -.2 : key === 'arrowright' ? .2 : 0, key === 'arrowup' ? -.15 : key === 'arrowdown' ? .15 : 0);
    }
  });

  /* A link can open the sculpture in any form: /?form=orbit */
  const requestedForm = { entangle: 'knot', knot: 'knot', orbit: 'orbit', lattice: 'lattice' }[new URLSearchParams(location.search).get('form')];
  if (requestedForm) { sculpture?.setShape(requestedForm); setHeroShape(requestedForm, true); }

  renderStats();
  syncMotion();
  window.addEventListener('sculpture:firstframe', renderStats);
  request();
})();
