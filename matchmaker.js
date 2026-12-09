// Ashden Manor: the MatchMaker.
// Reads the couple's answers, asks pricing.js for the quote, and shows it line by line.
// All prices live in pricing.js; this file only displays what quote() returns.

// ---------------------------------------------------------------------------
// MatchMaker
// ---------------------------------------------------------------------------
(() => {
  'use strict';
  const { quote, formatGBP, maxEveningGuests, MAX_GUESTS, EVENING_GUEST } = window.AshdenPricing;
  const form = document.getElementById('mm-form');
  if (form) {
    const $ = (sel) => form.querySelector(sel);
    const dayInput = $('#mm-day');
    const eveInput = $('#mm-eve');
    const slider = (id) => form.querySelector(`.slider[data-sync="${id}"]`);
    const linesEl = $('[data-lines]');
    const totalEl = $('[data-total]');
    const whenEl = $('[data-when]');
    const barTotal = document.querySelector('[data-bar-total]');
    const eveHint = $('#mm-eve-hint');
    let last = null;
    // Read whole numbers only; anything else is treated as not yet answered.
    const int = (v) => (/^\d+$/.test(v.trim()) ? Number(v) : NaN);
    const answers = () => {
      const data = new FormData(form);
      return {
        month: data.get('month') ? Number(data.get('month')) : NaN,
        day: data.get('day') || '',
        dayGuests: int(dayInput.value),
        eveningGuests: int(eveInput.value || '0'),
        gardenCeremony: data.get('gardenCeremony') === 'on',
        dressingRoom: data.get('dressingRoom') === 'on',
      };
    };
    // Keep evening guests inside the 100 limit whenever day guests change.
    const syncLimits = () => {
      const d = int(dayInput.value);
      const max =
        Number.isInteger(d) && d >= 1 && d <= MAX_GUESTS
          ? maxEveningGuests(d)
          : maxEveningGuests(1);
      eveInput.max = String(max);
      slider('mm-eve').max = String(max);
      const e = int(eveInput.value || '0');
      let note = '';
      if (Number.isInteger(e) && e > max) {
        eveInput.value = String(max);
        note = ` We’ve reduced your evening guests to ${max} to stay within ${MAX_GUESTS}.`;
      }
      slider('mm-eve').value = eveInput.value || '0';
      if (note) document.getElementById('mm-announce').textContent = note.trim();
      eveHint.textContent =
        Number.isInteger(d) && d >= 1 && d <= MAX_GUESTS
          ? `£${EVENING_GUEST} each. Ashden hosts up to ${MAX_GUESTS} guests through the day, so with ${d} day ${d === 1 ? 'guest' : 'guests'} you can add up to ${max} in the evening.${note}`
          : `£${EVENING_GUEST} each, up to ${MAX_GUESTS} guests in total through the day.`;
    };
    const render = () => {
      const a = answers();
      const q = quote(a);
      linesEl.innerHTML = '';
      if (!q.ok) {
        const missing = q.errors;
        let msg = 'Choose a month and a day to see your price.';
        if (!missing.includes('month') && !missing.includes('day')) {
          msg = missing.includes('dayGuests')
            ? `Choose between 1 and ${MAX_GUESTS} day guests.`
            : `Evening guests: up to ${maxEveningGuests(a.dayGuests)} with ${a.dayGuests} day guests.`;
        }
        whenEl.textContent = msg;
        totalEl.textContent = '—';
        barTotal.textContent =
          missing.includes('month') || missing.includes('day')
            ? 'Choose a month and day'
            : 'Check your guest numbers';
        last = null;
        return;
      }
      const dayLabel = q.lines[0].label.replace('Exclusive use, ', '');
      whenEl.textContent = dayLabel;
      for (const line of q.lines) {
        const li = document.createElement('li');
        li.className = 'qline';
        li.dataset.line = line.id;
        li.innerHTML = `<span class="qline__label"></span><span class="qline__dots" aria-hidden="true"></span><span class="qline__amount"></span>${line.detail ? '<span class="qline__detail"></span>' : ''}`;
        li.querySelector('.qline__label').textContent = line.label;
        li.querySelector('.qline__amount').textContent = formatGBP(line.amount);
        if (line.detail) li.querySelector('.qline__detail').textContent = line.detail;
        linesEl.append(li);
      }
      const text = formatGBP(q.total);
      if (totalEl.textContent !== text) {
        totalEl.textContent = text;
        totalEl.classList.remove('is-new');
        void totalEl.offsetWidth; // restart the small highlight
        totalEl.classList.add('is-new');
      }
      barTotal.textContent = text;
      last = q;
    };
    // Steppers, sliders and typed numbers all feed the same inputs.
    form.addEventListener('click', (e) => {
      const btn = e.target.closest('.stepper__btn');
      if (!btn) return;
      const input = form.querySelector(`#${btn.dataset.for}`);
      const min = Number(input.min),
        max = Number(input.max);
      const now = int(input.value);
      const next = Math.min(
        max,
        Math.max(min, (Number.isInteger(now) ? now : min) + Number(btn.dataset.step)),
      );
      input.value = String(next);
      slider(input.id).value = String(next);
      syncLimits();
      render();
    });
    form.addEventListener('input', (e) => {
      const t = e.target;
      if (t.classList.contains('slider')) {
        const target = form.querySelector(`#${t.dataset.sync}`);
        target.value = t.value;
      } else if (t === dayInput || t === eveInput) {
        const v = int(t.value);
        if (Number.isInteger(v))
          slider(t.id).value = String(Math.min(Number(t.max), Math.max(Number(t.min), v)));
      }
      syncLimits();
      render();
    });
    // Tidy a typed number when the field is left: keep it inside the allowed range.
    [dayInput, eveInput].forEach((input) =>
      input.addEventListener('change', () => {
        const v = int(input.value);
        const min = Number(input.min),
          max = Number(input.max);
        input.value = String(
          Number.isInteger(v) ? Math.min(max, Math.max(min, v)) : input === dayInput ? 50 : 0,
        );
        slider(input.id).value = input.value;
        syncLimits();
        render();
      }),
    );
    // ---- The lead: name and email (shown on screen only; nothing is sent) ----
    const setErr = (id, msg, control) => {
      const el = form.querySelector(`#${id}`);
      el.textContent = msg ?? '';
      el.hidden = !msg;
      if (control)
        msg
          ? control.setAttribute('aria-invalid', 'true')
          : control.removeAttribute('aria-invalid');
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#mm-name');
      const email = $('#mm-email');
      const nOk = name.value.trim().length > 0;
      const eOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
      setErr(
        'mm-when-error',
        last ? null : 'Choose a month and a day first, so we can send you a price.',
      );
      setErr(
        'mm-name-error',
        nOk ? null : 'Enter your names so we know who we’re writing to.',
        name,
      );
      setErr(
        'mm-email-error',
        eOk ? null : 'Enter an email address in the format name@example.com.',
        email,
      );
      if (!last) {
        form.querySelector('input[name="month"]').focus();
        return;
      }
      if (!nOk) {
        name.focus();
        return;
      }
      if (!eOk) {
        email.focus();
        return;
      }
      const send = $('.quote__send');
      send.disabled = true;
      send.textContent = 'Sending…';
      setTimeout(() => {
        const done = $('[data-done]');
        done.querySelector('[data-done-text]').textContent =
          `${name.value.trim()}, we’ll email this price (${formatGBP(last.total)} for ${whenEl.textContent}) to ${email.value.trim()}, and the team will be in touch about your date.`;
        $('[data-lead]').hidden = true;
        done.hidden = false;
        done.focus();
        send.disabled = false;
        send.textContent = 'Send me this price';
        window.dispatchEvent(new CustomEvent('enquiry:sent'));
      }, 800);
    });
    $('[data-again]').addEventListener('click', () => {
      $('[data-done]').hidden = true;
      $('[data-lead]').hidden = false;
      form.querySelector('input[name="month"]:checked')?.focus();
    });
    syncLimits();
    render();
  }
})();
