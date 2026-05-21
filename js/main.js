/* ════════════════════════════════════════════════════════════════
   GIDEX V3 · Main engine
   Lenis smooth scroll · SplitText · Reveal · Moments · Tilt
   ════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const isMobile = () => window.matchMedia('(max-width: 880px)').matches;
  const reduced  = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, mn, mx) => Math.max(mn, Math.min(mx, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ─────────────────────────────────────────────────────────────
  // SplitText — preserves inner HTML (spans for styling)
  // Walks DOM and wraps each text-node character in a span,
  // keeping inline styled spans (lime, serif, etc) intact
  // ─────────────────────────────────────────────────────────────
  let _splitIndex = 0;
  function splitTextNode(node, parent, type) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent;
      const frag = document.createDocumentFragment();
      if (type === 'words') {
        const words = text.split(/(\s+)/);
        words.forEach(w => {
          if (/^\s+$/.test(w)) {
            frag.appendChild(document.createTextNode(w));
          } else if (w) {
            const span = document.createElement('span');
            span.className = 'split-word';
            span.style.setProperty('--i', _splitIndex++);
            span.textContent = w;
            frag.appendChild(span);
          }
        });
      } else {
        for (const c of text) {
          if (c === ' ') { frag.appendChild(document.createTextNode(' ')); continue; }
          const span = document.createElement('span');
          span.className = 'split-char';
          span.style.setProperty('--i', _splitIndex++);
          span.textContent = c;
          frag.appendChild(span);
        }
      }
      parent.replaceChild(frag, node);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      // Recurse into element — child nodes get split but element keeps its classes/styles
      const children = [...node.childNodes];
      children.forEach(child => splitTextNode(child, node, type));
    }
  }

  function splitText(el) {
    const type = el.dataset.split || 'chars';
    _splitIndex = 0;
    const children = [...el.childNodes];
    children.forEach(child => splitTextNode(child, el, type));
  }

  $$('[data-split]').forEach(splitText);

  // ─────────────────────────────────────────────────────────────
  // Lenis smooth scroll
  // ─────────────────────────────────────────────────────────────
  let lenis = null;
  if (!reduced() && window.Lenis) {
    const onMobile = isMobile();
    lenis = new window.Lenis({
      // Mobile scroll faster (only duration, recorrido stays)
      duration: onMobile ? 0.50 : 0.85,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      smoothTouch: false,
      // Recorrido stays the same
      touchMultiplier: onMobile ? 2.4 : 1.8,
      wheelMultiplier: onMobile ? 1.7 : 1.5,
    });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);

    // expose for moments
    window.__lenis = lenis;
  }

  // ─────────────────────────────────────────────────────────────
  // Year
  // ─────────────────────────────────────────────────────────────
  const yEl = $('#year'); if (yEl) yEl.textContent = new Date().getFullYear();

  // ─────────────────────────────────────────────────────────────
  // Hero load reveal
  // ─────────────────────────────────────────────────────────────
  const hero = $('.hero');
  if (hero) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        hero.classList.add('is-loaded');
        // Trigger title splits
        setTimeout(() => {
          $$('.hero__title [data-split]').forEach(el => el.classList.add('is-in'));
        }, 200);
      });
    });
  }

  // Mobile scroll cue · show after delay, fade on first scroll
  const mobileCue = $('#scroll-cue-mobile');
  if (mobileCue) {
    setTimeout(() => mobileCue.classList.add('is-visible'), 1500);
    let cueHidden = false;
    function hideCue() {
      if (cueHidden) return;
      if (window.scrollY > 120) {
        mobileCue.classList.remove('is-visible');
        cueHidden = true;
        window.removeEventListener('scroll', hideCue);
      }
    }
    window.addEventListener('scroll', hideCue, { passive: true });
  }

  // ─────────────────────────────────────────────────────────────
  // Nav scroll state + hide on scroll down
  // ─────────────────────────────────────────────────────────────
  const nav = $('.nav');
  let lastY = window.scrollY, navTick = false;
  function onScrollNav() {
    if (navTick) return;
    navTick = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      nav?.classList.toggle('is-scrolled', y > 24);
      if (y > 240) nav?.classList.toggle('is-hidden', y > lastY + 6);
      else nav?.classList.remove('is-hidden');
      lastY = y;
      handleStickyCta(y);
      navTick = false;
    });
  }
  window.addEventListener('scroll', onScrollNav, { passive: true });

  // ─────────────────────────────────────────────────────────────
  // Sticky CTA · always visible after hero (desktop + mobile)
  // ─────────────────────────────────────────────────────────────
  const stickyCta = $('#sticky-cta');
  const heroEl = $('.hero');
  const ctaFinal = $('.cta-final');
  function handleStickyCta(y) {
    if (!stickyCta) return;
    const heroBottom = heroEl ? heroEl.offsetTop + heroEl.offsetHeight - 220 : 600;
    const ctaTop = ctaFinal ? ctaFinal.offsetTop - window.innerHeight + 160 : Infinity;
    stickyCta.classList.toggle('is-visible', y > heroBottom && y < ctaTop);
  }

  // ─────────────────────────────────────────────────────────────
  // Smooth anchor scroll
  // ─────────────────────────────────────────────────────────────
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const target = $(href);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -40, duration: 1.2 });
      else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 40, behavior: 'smooth' });
    });
  });

  // ─────────────────────────────────────────────────────────────
  // Reveal on view (IntersectionObserver)
  // ─────────────────────────────────────────────────────────────
  const revealEls = $$('[data-reveal], [data-split]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(ent => {
        if (ent.isIntersecting) {
          ent.target.classList.add('is-in');
          io.unobserve(ent.target);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach(el => {
      // Skip hero title — handled at load
      if (el.closest('.hero__title')) return;
      io.observe(el);
    });
  } else {
    revealEls.forEach(el => el.classList.add('is-in'));
  }

  // ─────────────────────────────────────────────────────────────
  // FAQ accordion
  // ─────────────────────────────────────────────────────────────
  $$('.faq__q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq__item');
      const isOpen = item.classList.contains('is-open');
      $$('.faq__item').forEach(i => {
        if (i !== item) {
          i.classList.remove('is-open');
          const b = $('.faq__q', i); b?.setAttribute('aria-expanded', 'false');
        }
      });
      item.classList.toggle('is-open', !isOpen);
      btn.setAttribute('aria-expanded', String(!isOpen));
    });
  });

  // Hero tilt removed — kept clean static floating animation only

  // ─────────────────────────────────────────────────────────────
  // MOMENT 1 · Antigravity with PAUSE at center (3 phases, smoother)
  // Section is 180vh; viewport 100vh → 80vh scrollable
  // Phase 1 (0-40%): rise from below to hold position
  // Phase 2 (40-60%): HOLD (perceived pause)
  // Phase 3 (60-100%): continue rising above
  // Hold position: -6vh (slightly above center as requested)
  // ─────────────────────────────────────────────────────────────
  const easeInOut = (t) => t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const momentAntiSec = $('.moment-anti');
  if (momentAntiSec) {
    const prod = $('.moment-anti__product', momentAntiSec);
    const HOLD_Y = -6;
    // Symmetric overflow on BOTH ends of the pin:
    //   - First 20% of progress (first half of Rise) happens BEFORE pin starts
    //   - Last 20% of progress (second half of Continue) happens AFTER pin ends
    //   - Pin range covers the middle 60% of progress (20-80%)
    const PRE_PIN  = 0.20;
    const POST_PIN = 0.20;
    const PIN_RANGE = 1 - PRE_PIN - POST_PIN;   // 0.60

    let raf = false;
    function update() {
      if (raf) return;
      raf = true;
      requestAnimationFrame(() => {
        const rect = momentAntiSec.getBoundingClientRect();
        const vh = window.innerHeight;
        const pinScroll = rect.height - vh;
        const total = pinScroll / PIN_RANGE;
        const offset = PRE_PIN * total;
        // p = 0 when section's top is `offset` below viewport top (still entering)
        // p = PRE_PIN when pin starts (rect.top = 0)
        // p = 1 - POST_PIN when pin ends (rect.top = -pinScroll)
        // p = 1 a bit after pin ends, during natural scroll
        const p = clamp((-rect.top + offset) / total, 0, 1);

        let y, scale, rotZ;

        if (p < 0.40) {
          // Phase 1 — Rise (first half before pin, second half during pin)
          const ph = easeInOut(p / 0.40);
          y = lerp(40, HOLD_Y, ph);
          scale = lerp(0.88, 1, ph);
          rotZ = lerp(-1.5, 0, ph);
        } else if (p < 0.60) {
          // Phase 2 — Hold (during pin center)
          y = HOLD_Y;
          scale = 1;
          rotZ = 0;
        } else {
          // Phase 3 — Continue (first half during pin, second half after pin)
          const ph = easeInOut((p - 0.60) / 0.40);
          y = lerp(HOLD_Y, -40, ph);
          scale = lerp(1, 1.04, ph);
          rotZ = lerp(0, 1.5, ph);
        }

        if (prod) {
          prod.style.transform = `translate(-50%, calc(-50% + ${y}vh)) scale(${scale}) rotate(${rotZ}deg)`;
        }
        raf = false;
      });
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  // Moment 2 removed by design — kept clean direct flow Marca #1 → $49 → En Cuenca

  // Price moment — rotation removed (looked rough on the asymmetric image)

  // ─────────────────────────────────────────────────────────────
  // Analytics hook
  // ─────────────────────────────────────────────────────────────
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-event]');
    if (!t) return;
    // window.fbq && window.fbq('track', 'Contact', { event: t.dataset.event });
  }, { passive: true });

  // ─────────────────────────────────────────────────────────────
  // Initial paint
  // ─────────────────────────────────────────────────────────────
  onScrollNav();

})();
