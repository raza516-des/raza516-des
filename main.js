// Ashden Manor: page behaviour.
// Each part is self-contained. Without JavaScript the page is complete;
// with "reduce motion" switched on, the animations don't run.

// ---------------------------------------------------------------------------
// Header: turns dark over the evening sections
// ---------------------------------------------------------------------------
(() => {
  'use strict';
  // Darken the header once the section beneath it is one of the evening (dark) sections.
  const header = document.querySelector('.site-header');
  const zones = Array.from(document.querySelectorAll('main > section, body > footer'));
  if (header && zones.length) {
    let queued = false;
    const update = () => {
      queued = false;
      const line = header.offsetHeight;
      const zone = zones.find((z) => {
        const r = z.getBoundingClientRect();
        return r.top <= line && r.bottom > line;
      });
      const dark =
        !!zone && (zone.classList.contains('theme-olive') || zone.classList.contains('theme-ink'));
      header.classList.toggle('is-dark', dark);
    };
    addEventListener(
      'scroll',
      () => {
        if (!queued) {
          queued = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true },
    );
    addEventListener('resize', update);
    update();
  }
})();

// ---------------------------------------------------------------------------
// How the day moves through the house: album cards settle back as the next one slides over
// ---------------------------------------------------------------------------
(() => {
  'use strict';
  // As each card slides up, the one beneath settles back a little, like album pages.
  const cards = Array.from(document.querySelectorAll('.day__cards .card'));
  const stacking = matchMedia('(min-width: 48rem) and (min-height: 40rem)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let queued = false;
  const update = () => {
    queued = false;
    if (!stacking.matches || reduced) {
      cards.forEach((c) => c.style.removeProperty('--p'));
      return;
    }
    for (let i = 0; i < cards.length - 1; i++) {
      const a = cards[i].getBoundingClientRect();
      const b = cards[i + 1].getBoundingClientRect();
      const p = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
      cards[i].style.setProperty('--p', p.toFixed(3));
    }
  };
  addEventListener(
    'scroll',
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  addEventListener('resize', update);
  update();
})();

// ---------------------------------------------------------------------------
// Food: the big 100 counts up once
// ---------------------------------------------------------------------------
(() => {
  'use strict';
  // The big 100 counts up once as it comes into view (left at 100 with reduced motion).
  const num = document.querySelector('.hundred__num');
  if (num && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    num.textContent = '0';
    new IntersectionObserver(
      ([en], obs) => {
        if (!en.isIntersecting) return;
        obs.disconnect();
        const start = performance.now(),
          dur = 1700;
        const tick = (t) => {
          const k = Math.min(1, (t - start) / dur);
          num.textContent = String(Math.round(100 * (1 - Math.pow(1 - k, 3))));
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    ).observe(num);
  }
})();

// ---------------------------------------------------------------------------
// Evening: golden sparks behind the headline, and a sparkler trail under the cursor
// ---------------------------------------------------------------------------
(() => {
  'use strict';
  // Embers: small golden sparks drift upwards behind the headline. On a laptop, moving the
  // mouse over the stage leaves a short sparkler trail. Paused when off screen; a still scatter
  // of sparks when reduced motion is on.
  const canvas = document.querySelector('.evening__sparks');
  const stage = document.querySelector('.evening__stage');
  if (canvas && stage) {
    const ctx = canvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const colours = ['255,241,214', '243,217,164', '201,168,119', '233,217,199'];
    let W = 0,
      H = 0,
      sparks = [],
      running = false,
      raf = 0;
    // pre-rendered glow sprites, one per colour, so each frame stays cheap
    const sprites = colours.map((c) => {
      const s = document.createElement('canvas');
      s.width = s.height = 64;
      const g = s.getContext('2d');
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, `rgba(${c},1)`);
      grad.addColorStop(0.18, `rgba(${c},0.85)`);
      grad.addColorStop(0.45, `rgba(${c},0.18)`);
      grad.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return s;
    });
    const make = (x, y, burst = false) => {
      const max = burst ? 40 + Math.random() * 40 : 260 + Math.random() * 320;
      return {
        x: x ?? Math.random() * W,
        y: y ?? H + Math.random() * H * 0.2,
        vx: burst ? (Math.random() - 0.5) * 2.4 * dpr : (Math.random() - 0.5) * 0.25 * dpr,
        vy: burst ? (Math.random() - 0.7) * 2.4 * dpr : -(0.25 + Math.random() * 0.8) * dpr,
        r: (burst ? 1.2 + Math.random() * 1.8 : 1 + Math.random() * 2.8) * dpr,
        life: 0,
        max,
        c: String((Math.random() * colours.length) | 0),
        tw: Math.random() * Math.PI * 2,
      };
    };
    const resize = () => {
      const r = stage.getBoundingClientRect();
      W = canvas.width = Math.round(r.width * dpr);
      H = canvas.height = Math.round(r.height * dpr);
      const count = Math.round(Math.min(170, Math.max(55, r.width / 10)));
      sparks = Array.from({ length: count }, () => {
        const s = make();
        s.y = Math.random() * H;
        s.life = Math.random() * s.max;
        return s;
      });
      if (reduced) draw(false);
    };
    const draw = (step) => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        if (step) {
          s.life += 1;
          s.tw += 0.08;
          s.x += s.vx + Math.sin(s.tw * 0.5) * 0.15 * dpr;
          s.y += s.vy;
          if (s.max < 100) s.vy += 0.03 * dpr; // trail sparks fall away
        }
        const fadeIn = Math.min(1, s.life / 40);
        const fadeOut = Math.max(0, 1 - s.life / s.max);
        const a = fadeIn * fadeOut * (0.55 + 0.45 * Math.sin(s.tw));
        if (a > 0.01) {
          const size = s.r * 8.5;
          ctx.globalAlpha = a;
          ctx.drawImage(sprites[+s.c], s.x - size / 2, s.y - size / 2, size, size);
        }
        if (step && (s.life >= s.max || s.y < -20)) {
          if (s.max < 100) sparks.splice(i, 1);
          else sparks[i] = make();
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };
    const loop = () => {
      draw(true);
      if (running) raf = requestAnimationFrame(loop);
    };
    new ResizeObserver(resize).observe(stage);
    if (!reduced) {
      new IntersectionObserver(([en]) => {
        running = en.isIntersecting;
        cancelAnimationFrame(raf);
        if (running) raf = requestAnimationFrame(loop);
      }).observe(stage);
      // a sparkler trail under the cursor (or a finger)
      let last = 0;
      const trail = (clientX, clientY) => {
        const now = performance.now();
        if (now - last < 16) return;
        last = now;
        const r = canvas.getBoundingClientRect();
        const x = (clientX - r.left) * dpr,
          y = (clientY - r.top) * dpr;
        for (let i = 0; i < 4; i++) sparks.push(make(x, y, true));
        if (sparks.length > 420) sparks.splice(0, sparks.length - 420);
      };
      stage.addEventListener('pointermove', (e) => trail(e.clientX, e.clientY));
    }
  }
})();

// ---------------------------------------------------------------------------
// Enquiry form: validation, sending state and confirmation (no back end, by design)
// ---------------------------------------------------------------------------
(() => {
  'use strict';
  // No back end by design: the brief asks for a form that looks and behaves like a real one.
  // To go live, POST the FormData in onSubmit (e.g. to a Cloudflare Pages Function).
  const form = document.getElementById('enquiry-form');
  const done = document.getElementById('enquiry-done');
  const doneText = document.getElementById('enquiry-done-text');
  const again = document.getElementById('enquiry-again');
  if (form && done && doneText && again) {
    const now = new Date();
    const thisYear = now.getFullYear();
    const thisMonth = now.getMonth() + 1;
    // Drop any year that has passed since the site was built.
    const yearSelect = form.elements.namedItem('year');
    Array.from(yearSelect.options).forEach((o) => {
      if (o.value && Number(o.value) < thisYear) o.remove();
    });
    const field = (name) => form.elements.namedItem(name);
    const setError = (id, control, message) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (message) {
        el.textContent = message;
        el.hidden = false;
        control?.setAttribute('aria-invalid', 'true');
      } else {
        el.textContent = '';
        el.hidden = true;
        control?.removeAttribute('aria-invalid');
      }
    };
    const validate = () => {
      const names = field('names');
      const email = field('email');
      const guests = field('guests');
      const month = field('month');
      const year = field('year');
      const problems = [];
      const namesMsg = names.value.trim()
        ? null
        : 'Enter your names so we know who we’re writing to.';
      setError('f-names-error', names, namesMsg);
      if (namesMsg) problems.push(names);
      const emailVal = email.value.trim();
      let emailMsg = null;
      if (!emailVal) emailMsg = 'Enter an email address so we can reply.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal))
        emailMsg = 'Enter an email address in the format name@example.com.';
      setError('f-email-error', email, emailMsg);
      if (emailMsg) problems.push(email);
      let dateMsg = null;
      if (
        month.value &&
        year.value &&
        Number(year.value) === thisYear &&
        Number(month.value) < thisMonth
      ) {
        dateMsg = 'That month has already passed. Choose a later month or year.';
      }
      setError('f-date-error', month, dateMsg);
      if (dateMsg) problems.push(month);
      const guestsMsg = guests.value ? null : 'Choose a guest range, or “Not sure yet”.';
      setError('f-guests-error', guests, guestsMsg);
      if (guestsMsg) problems.push(guests);
      return problems;
    };
    let attempted = false;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      attempted = true;
      const problems = validate();
      if (problems.length) {
        problems[0].focus();
        return;
      }
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      submit.textContent = 'Sending…';
      // Simulated network delay, so the sending state is visible.
      window.setTimeout(() => {
        const names = field('names').value.trim();
        const email = field('email').value.trim();
        doneText.textContent = `Thank you, ${names}. We’ll reply to ${email} with available dates and a price for your day.`;
        form.hidden = true;
        done.hidden = false;
        done.focus();
        window.dispatchEvent(new CustomEvent('enquiry:sent'));
        submit.disabled = false;
        submit.textContent = 'Send enquiry';
      }, 900);
    });
    // After the first attempt, clear each error as soon as it's fixed.
    form.addEventListener('input', () => {
      if (attempted) validate();
    });
    form.addEventListener('change', () => {
      if (attempted) validate();
    });
    again.addEventListener('click', () => {
      form.reset();
      attempted = false;
      form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
      form.querySelectorAll('.field__error').forEach((el) => {
        el.hidden = true;
      });
      done.hidden = true;
      form.hidden = false;
      field('names').focus();
    });
  }
})();

// ---------------------------------------------------------------------------
// Photo viewer: tap or click any photo to see it larger
// ---------------------------------------------------------------------------
(() => {
  'use strict';
  const root = document.documentElement;
  /* ---------- Photo lightbox (phones and desktops) ---------- */
  const pics = Array.from(document.querySelectorAll('main picture')).filter(
    (p) => !p.closest('.hero__strip, .evening__band'),
  );
  const dialog = document.querySelector('.lightbox');
  const lbImg = dialog.querySelector('.lightbox__img');
  const lbCap = dialog.querySelector('.lightbox__caption');
  const lbCount = dialog.querySelector('.lightbox__count');
  let current = 0;
  let opener = null;
  const largest = (pic) => {
    const img = pic.querySelector('img');
    const set = pic.querySelector('source')?.getAttribute('srcset') || img.getAttribute('srcset');
    if (set) {
      const last = set
        .split(',')
        .map((s) => s.trim().split(' ')[0])
        .filter(Boolean)
        .pop();
      if (last) return last;
    }
    return img.currentSrc || img.src;
  };
  const show = (i) => {
    current = (i + pics.length) % pics.length;
    const pic = pics[current];
    const img = pic.querySelector('img');
    lbImg.classList.remove('is-in');
    lbImg.src = largest(pic);
    lbImg.alt = img.alt;
    lbCap.textContent = img.alt;
    lbCount.textContent = `${current + 1} of ${pics.length}`;
    lbImg
      .decode()
      .catch(() => {})
      .finally(() => requestAnimationFrame(() => lbImg.classList.add('is-in')));
  };
  pics.forEach((pic, i) => {
    const alt = pic.querySelector('img')?.alt || 'photo';
    // <picture> can't take a button role, so its wrapper becomes the control
    const trigger = pic.parentElement;
    pic.classList.add('zoomable');
    trigger.tabIndex = 0;
    trigger.setAttribute('role', 'button');
    trigger.setAttribute('aria-label', `Enlarge photo: ${alt}`);
    trigger.dataset.lb = '';
    const open = () => {
      opener = trigger;
      show(i);
      dialog.showModal();
      root.classList.add('lb-open');
      window.__lenis?.stop();
    };
    trigger.addEventListener('click', open);
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
  dialog.querySelector('.lightbox__close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.lightbox__prev').addEventListener('click', () => show(current - 1));
  dialog.querySelector('.lightbox__next').addEventListener('click', () => show(current + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  // click on the dark backdrop closes
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    root.classList.remove('lb-open');
    window.__lenis?.start();
    opener?.focus({ preventScroll: true });
  });
  // swipe between photos on phones
  let touchX = 0;
  dialog.addEventListener(
    'touchstart',
    (e) => {
      touchX = e.touches[0].clientX;
    },
    { passive: true },
  );
  dialog.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
  });
})();

// ---------------------------------------------------------------------------
// Motion: smooth scrolling, scroll reveals, petals and button lean
// ---------------------------------------------------------------------------
(() => {
  'use strict';
  const Lenis = window.Lenis;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  /* ---------- Smooth, weighted scrolling on laptops ---------- */
  let lenis = null;
  if (!reduced && finePointer) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 });
    window.__lenis = lenis;
    const raf = (t) => {
      lenis.raf(t);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }
  // In-page links glide to their section, clear of the sticky header.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    // scroll-padding-top on <html> already keeps sections clear of the header
    if (lenis) lenis.scrollTo(el, { duration: 1.6 });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    if (a.classList.contains('skip-link')) {
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
    }
  });
  if (!reduced) {
    root.classList.add('motion');
    /* ---------- Headings rise word by word; intro lines follow ---------- */
    document.querySelectorAll('main h2').forEach((h) => {
      const words = (h.textContent || '').trim().split(/\s+/);
      h.innerHTML = words
        .map(
          (w, i) =>
            `<span class="w"><span style="--i:${i}">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></span>`,
        )
        .join(' ');
    });
    const watch = [
      ...document.querySelectorAll('main h2, main h3, main .lead, main .ornament'),
      ...document.querySelectorAll('main picture:not(.shield-frame__photo)'),
    ].filter(
      (el) => !el.closest('.hero') && !(el.tagName === 'PICTURE' && el.closest('.evening__band')),
    );
    watch.forEach((el) => el.classList.add('will-reveal'));
    // A fully veiled photo has no visible area, so the browser would never report it in view.
    // Watch each photo's frame instead, and lift the veil on the photo inside it.
    const targetOf = new Map();
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          (targetOf.get(en.target) ?? en.target).classList.add('is-in');
          io.unobserve(en.target);
        }),
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
    );
    watch.forEach((el) => {
      const observed = el.tagName === 'PICTURE' ? el.parentElement : el;
      targetOf.set(observed, el);
      io.observe(observed);
    });
    /* ---------- Petals fall when an enquiry is sent ---------- */
    addEventListener('enquiry:sent', () => {
      const canvas = document.createElement('canvas');
      canvas.className = 'petals';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.append(canvas);
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const W = (canvas.width = innerWidth * dpr);
      const H = (canvas.height = innerHeight * dpr);
      const colours = ['#E9D9C7', '#F5F1EA', '#907B60', '#8C9685', '#C1B6AE', '#d8c3a5'];
      const petals = Array.from({ length: 130 }, () => ({
        x: Math.random() * W,
        y: -Math.random() * H * 0.35,
        r: (7 + Math.random() * 9) * dpr,
        vy: (2.2 + Math.random() * 2.4) * dpr,
        sway: Math.random() * Math.PI * 2,
        spin: Math.random() * Math.PI,
        vs: (Math.random() - 0.5) * 0.06,
        c: colours[(Math.random() * colours.length) | 0],
      }));
      const start = performance.now();
      const draw = (now) => {
        const t = now - start;
        ctx.clearRect(0, 0, W, H);
        ctx.globalAlpha = t > 3600 ? Math.max(0, 1 - (t - 3600) / 900) : 1;
        for (const p of petals) {
          p.y += p.vy;
          p.sway += 0.03;
          p.spin += p.vs;
          p.x += Math.sin(p.sway) * 0.9 * dpr;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.spin);
          ctx.scale(1, Math.abs(Math.sin(p.sway * 0.8)) * 0.6 + 0.4);
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (t < 4500) requestAnimationFrame(draw);
        else canvas.remove();
      };
      requestAnimationFrame(draw);
    });
  } else {
    // Reduced motion: hold the crest shimmer still.
    document.querySelectorAll('svg.foil').forEach((s) => s.pauseAnimations());
  }
  if (!reduced && finePointer) {
    /* ---------- Buttons lean gently towards the cursor ---------- */
    document.querySelectorAll('.btn').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.translate = `${(e.clientX - (r.left + r.width / 2)) * 0.18}px ${(e.clientY - (r.top + r.height / 2)) * 0.25}px`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.translate = '';
      });
    });
  }
})();
