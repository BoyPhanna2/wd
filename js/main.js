/* ==========================================================================
   Main Application Logic — Rendering, Countdown, .ics Calendar, Gallery, Forms
   ========================================================================== */

(function () {
  let countdownInterval = null;
  let lastCountdown = { days: null, hours: null, minutes: null, seconds: null };
  let lightboxIndex = 0;
  let lastFocusedTrigger = null;
  const submittedWishes = [];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function createKanokCorner(posClass) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', `kanok-corner ${posClass} kbach-draw`);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#kanok-corner');
    svg.appendChild(use);
    return svg;
  }

  function renderStory(dict) {
    const container = document.getElementById('story-milestones');
    if (!container || !dict.story) return;
    container.innerHTML = '';

    dict.story.milestones.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className = 'story-item card-lift reveal';
      card.style.setProperty('--reveal-delay', `${idx * 90}ms`);

      card.innerHTML = `
        <div class="story-year">
          <svg class="lotus-bullet" aria-hidden="true"><use href="#lotus-icon"/></svg>
          <span>${escapeHtml(item.year)}</span>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.body)}</p>
      `;
      container.appendChild(card);
    });
  }

  function renderSchedule(dict) {
    const container = document.getElementById('schedule-grid');
    if (!container || !dict.schedule) return;
    container.innerHTML = '';

    dict.schedule.events.forEach((ev, idx) => {
      const card = document.createElement('article');
      card.className = 'schedule-item card-lift reveal';
      card.style.setProperty('--reveal-delay', `${idx * 70}ms`);

      card.innerHTML = `
        <span class="schedule-time">
          <svg width="14" height="14" aria-hidden="true"><use href="#icon-clock"/></svg>
          ${escapeHtml(ev.time)}
        </span>
        <h3>${escapeHtml(ev.title)}</h3>
        <p>${escapeHtml(ev.detail)}</p>
        <span class="schedule-location">
          <svg width="14" height="14" aria-hidden="true"><use href="#icon-pin"/></svg>
          ${escapeHtml(ev.location)}
        </span>
      `;
      container.appendChild(card);
    });
  }

  function renderVenue(dict) {
    if (!dict.config) return;
    const dirLink = document.getElementById('directions-link');
    const mapIframe = document.getElementById('venue-map-iframe');
    if (dirLink && dict.config.mapDirectionsUrl) {
      dirLink.href = dict.config.mapDirectionsUrl;
    }
    if (mapIframe && dict.config.mapEmbedUrl && mapIframe.dataset.loadedUrl !== dict.config.mapEmbedUrl) {
      mapIframe.src = dict.config.mapEmbedUrl;
      mapIframe.dataset.loadedUrl = dict.config.mapEmbedUrl;
    }
  }

  function renderParty(dict) {
    const container = document.getElementById('party-grid');
    if (!container || !dict.party) return;
    container.innerHTML = '';

    dict.party.members.forEach((member, idx) => {
      const card = document.createElement('article');
      card.className = 'party-card has-kanok-corners card-lift reveal';
      card.style.setProperty('--reveal-delay', `${idx * 70}ms`);
      card.appendChild(createKanokCorner('kanok-corner--tl'));
      card.appendChild(createKanokCorner('kanok-corner--tr'));

      const role = document.createElement('p');
      role.className = 'party-role';
      role.textContent = member.role;

      const name = document.createElement('h3');
      name.textContent = member.name;

      const rel = document.createElement('p');
      rel.className = 'party-relation';
      rel.textContent = member.relation;

      card.append(role, name, rel);
      container.appendChild(card);
    });
  }

  function createKhmerFrameOverlay(includeCrest) {
    const overlay = document.createElement('div');
    overlay.className = 'khmer-frame-overlay';
    overlay.setAttribute('aria-hidden', 'true');

    ['tl', 'tr', 'bl', 'br'].forEach((pos) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', `khmer-filigree khmer-filigree--${pos}`);
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#khmer-filigree-corner');
      svg.appendChild(use);
      overlay.appendChild(svg);
    });

    if (includeCrest) {
      ['top', 'bottom'].forEach((edge) => {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', `khmer-crest khmer-crest--${edge}`);
        const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', '#khmer-arch-crest');
        svg.appendChild(use);
        overlay.appendChild(svg);
      });
    }

    return overlay;
  }

  function renderGallery(dict) {
    const container = document.getElementById('gallery-grid');
    if (!container || !dict.gallery) return;
    container.innerHTML = '';

    dict.gallery.items.forEach((item, idx) => {
      const isFeatured = idx % 2 === 0;
      const figure = document.createElement('figure');
      figure.className = `gallery-card khmer-photo-frame ${isFeatured ? 'khmer-photo-frame--royal' : 'khmer-photo-frame--gallery'} card-lift reveal`;
      figure.style.setProperty('--reveal-delay', `${idx * 70}ms`);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-trigger';
      btn.setAttribute('aria-label', item.caption || item.alt);
      btn.addEventListener('click', () => openLightbox(idx, btn));

      const stage = document.createElement('div');
      stage.className = 'khmer-photo-stage';

      const img = document.createElement('img');
      img.src = item.src;
      img.width = item.width || 800;
      img.height = item.height || 600;
      img.loading = 'lazy';
      img.alt = item.alt;

      stage.append(img, createKhmerFrameOverlay(isFeatured));

      const caption = document.createElement('figcaption');
      caption.className = 'gallery-caption';
      caption.textContent = item.caption;

      btn.append(stage, caption);
      figure.appendChild(btn);
      container.appendChild(figure);
    });
  }

  function renderGiftAndWishes(dict) {
    const acctEl = document.getElementById('bank-account-num');
    if (acctEl && dict.config) {
      acctEl.textContent = dict.config.bankAccountNumber;
    }

    const listEl = document.getElementById('wishes-list');
    if (!listEl || !dict.wishes) return;
    listEl.innerHTML = '';

    const combined = [...submittedWishes, ...dict.wishes.initialWishes];
    combined.forEach((wish) => {
      const item = document.createElement('article');
      item.className = 'wish-item';
      item.innerHTML = `
        <div class="wish-header">
          <span class="wish-author">${escapeHtml(wish.name)}</span>
          <span class="wish-meta">${escapeHtml([wish.relation, wish.date].filter(Boolean).join(' • '))}</span>
        </div>
        <p class="wish-body">${escapeHtml(wish.message)}</p>
      `;
      listEl.appendChild(item);
    });
  }

  function renderFaq(dict) {
    const container = document.getElementById('faq-list');
    if (!container || !dict.faq) return;
    container.innerHTML = '';

    dict.faq.items.forEach((item, idx) => {
      const details = document.createElement('details');
      details.className = 'faq-item reveal';
      details.style.setProperty('--reveal-delay', `${idx * 60}ms`);
      if (idx === 0) details.open = true;

      const summary = document.createElement('summary');
      summary.textContent = item.q;

      const body = document.createElement('p');
      body.textContent = item.a;

      details.append(summary, body);
      container.appendChild(details);
    });
  }

  function renderContact(dict) {
    const container = document.getElementById('contact-grid');
    if (!container || !dict.contact) return;
    container.innerHTML = '';

    dict.contact.cards.forEach((cardData, idx) => {
      const card = document.createElement('article');
      card.className = 'contact-card has-kanok-corners card-lift reveal';
      card.style.setProperty('--reveal-delay', `${idx * 80}ms`);
      card.appendChild(createKanokCorner('kanok-corner--tl'));
      card.appendChild(createKanokCorner('kanok-corner--tr'));

      const telHref = `tel:${cardData.phone.replace(/[^+\d]/g, '')}`;
      const tgHandle = cardData.telegram.replace(/^@/, '');

      const content = document.createElement('div');
      content.innerHTML = `
        <p class="contact-role">${escapeHtml(cardData.role)}</p>
        <h3>${escapeHtml(cardData.name)}</h3>
        <ul class="contact-details">
          <li><strong>${escapeHtml(dict.contact.phoneLabel)}</strong> <a href="${escapeHtml(telHref)}">${escapeHtml(cardData.phone)}</a></li>
          <li><strong>${escapeHtml(dict.contact.telegramLabel)}</strong> <a href="https://t.me/${escapeHtml(tgHandle)}" target="_blank" rel="noopener noreferrer">${escapeHtml(cardData.telegram)}</a></li>
          <li><strong>${escapeHtml(dict.contact.emailLabel)}</strong> <a href="mailto:${escapeHtml(cardData.email)}">${escapeHtml(cardData.email)}</a></li>
        </ul>
      `;
      card.appendChild(content);
      container.appendChild(card);
    });
  }

  function renderAll(dict) {
    renderStory(dict);
    renderSchedule(dict);
    renderVenue(dict);
    renderParty(dict);
    renderGallery(dict);
    renderGiftAndWishes(dict);
    renderFaq(dict);
    renderContact(dict);
    if (window.WeddingAnimations) {
      window.WeddingAnimations.refreshReveals();
    }
    startCountdown(dict);
  }

  // Countdown Timer
  function updateUnit(el, valueStr, key) {
    if (!el) return;
    if (lastCountdown[key] !== valueStr) {
      el.textContent = valueStr;
      el.classList.remove('is-tick');
      window.requestAnimationFrame(() => el.classList.add('is-tick'));
      lastCountdown[key] = valueStr;
    }
  }

  function startCountdown(dict) {
    if (countdownInterval) window.clearInterval(countdownInterval);
    const targetMs = new Date(dict.config.weddingDateIso).getTime();
    const grid = document.getElementById('countdown-grid');
    const arrived = document.getElementById('countdown-arrived');
    const dEl = document.getElementById('cd-days');
    const hEl = document.getElementById('cd-hours');
    const mEl = document.getElementById('cd-minutes');
    const sEl = document.getElementById('cd-seconds');

    function tick() {
      const diff = targetMs - Date.now();
      if (Number.isNaN(targetMs) || diff <= 0) {
        if (grid) grid.hidden = true;
        if (arrived) arrived.hidden = false;
        return;
      }
      if (grid) grid.hidden = false;
      if (arrived) arrived.hidden = true;

      const totalSec = Math.floor(diff / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;

      updateUnit(dEl, String(days).padStart(2, '0'), 'days');
      updateUnit(hEl, String(hours).padStart(2, '0'), 'hours');
      updateUnit(mEl, String(mins).padStart(2, '0'), 'minutes');
      updateUnit(sEl, String(secs).padStart(2, '0'), 'seconds');
    }

    tick();
    countdownInterval = window.setInterval(tick, 1000);
  }

  // .ics Add-to-Calendar Generator
  function formatIcsUtc(iso) {
    return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  }

  function downloadCalendarIcs() {
    const dict = window.WeddingI18n.getDict();
    if (!dict) return;

    const start = formatIcsUtc(dict.config.weddingDateIso);
    const end = formatIcsUtc(dict.config.weddingEndIso);
    const stamp = formatIcsUtc(new Date().toISOString());
    const summary = `${dict.hero.brideName} & ${dict.hero.groomName} — ${dict.hero.eyebrow}`;
    const location = dict.hero.venueDisplay;
    const description = dict.hero.invitationLine;

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Khmer Wedding Website//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:wedding-${start}@khmerwedding.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${summary}`,
      `LOCATION:${location}`,
      `DESCRIPTION:${description}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'wedding-invitation.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  // Lightbox
  function openLightbox(index, triggerEl) {
    const dict = window.WeddingI18n.getDict();
    if (!dict || !dict.gallery || !dict.gallery.items.length) return;

    const lightbox = document.getElementById('lightbox');
    lastFocusedTrigger = triggerEl || document.activeElement;
    lightboxIndex = (index + dict.gallery.items.length) % dict.gallery.items.length;

    updateLightboxContent(dict);
    lightbox.hidden = false;
    lightbox.classList.add('is-open');
    document.getElementById('lightbox-close').focus();
  }

  function updateLightboxContent(dict) {
    const item = dict.gallery.items[lightboxIndex];
    const img = document.getElementById('lightbox-img');
    const cap = document.getElementById('lightbox-caption');
    img.src = item.src;
    img.alt = item.alt;
    cap.textContent = `${item.caption} (${lightboxIndex + 1}/${dict.gallery.items.length})`;
  }

  function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox || lightbox.hidden) return;
    lightbox.classList.remove('is-open');
    lightbox.hidden = true;
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
    }
  }

  function stepLightbox(delta) {
    const dict = window.WeddingI18n.getDict();
    if (!dict || !dict.gallery) return;
    lightboxIndex = (lightboxIndex + delta + dict.gallery.items.length) % dict.gallery.items.length;
    updateLightboxContent(dict);
  }

  // Form Submissions (Formspree / Demo Fallback)
  function showFormStatus(el, message, isError) {
    el.textContent = message;
    el.className = `form-status is-visible ${isError ? 'form-status--error' : 'form-status--success'}`;
  }

  async function handleFormSubmit(form, endpoint, statusEl, submitBtn, textKeys, onDemoOrSuccess) {
    const dict = window.WeddingI18n.getDict();
    const strings = dict[textKeys];
    const isPlaceholder = !endpoint || endpoint.includes('YOUR_');

    submitBtn.disabled = true;
    submitBtn.textContent = strings.submittingBtn;

    const formData = new FormData(form);

    try {
      if (isPlaceholder) {
        showFormStatus(statusEl, strings.demoMsg, false);
        onDemoOrSuccess(formData);
        form.reset();
      } else {
        const res = await fetch(endpoint, {
          method: 'POST',
          body: formData,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error('Submission failed');
        showFormStatus(statusEl, strings.successMsg, false);
        onDemoOrSuccess(formData);
        form.reset();
      }
    } catch (err) {
      showFormStatus(statusEl, strings.errorMsg, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = strings.submitBtn;
    }
  }

  function setupInteractions() {
    // Language toggle
    const langBtn = document.getElementById('lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        window.WeddingI18n.toggle();
      });
    }

    // Music toggle
    const musicBtn = document.getElementById('music-toggle');
    if (musicBtn) {
      musicBtn.addEventListener('click', () => {
        const dict = window.WeddingI18n.getDict();
        window.WeddingAnimations.toggleMusic(dict?.config || {}, musicBtn, dict);
      });
    }

    // Mobile hamburger menu
    const burgerBtn = document.getElementById('hamburger-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    if (burgerBtn && mobileMenu) {
      burgerBtn.addEventListener('click', () => {
        const open = burgerBtn.getAttribute('aria-expanded') === 'true';
        const next = !open;
        burgerBtn.setAttribute('aria-expanded', String(next));
        mobileMenu.hidden = !next;
        mobileMenu.classList.toggle('is-open', next);

        const dict = window.WeddingI18n.getDict();
        if (dict && dict.nav) {
          burgerBtn.setAttribute('aria-label', next ? dict.nav.menuCloseAria : dict.nav.menuOpenAria);
        }
      });

      mobileMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          burgerBtn.setAttribute('aria-expanded', 'false');
          mobileMenu.hidden = true;
          mobileMenu.classList.remove('is-open');
        });
      });
    }

    // Calendar buttons
    document.getElementById('hero-calendar-btn')?.addEventListener('click', downloadCalendarIcs);
    document.getElementById('venue-calendar-btn')?.addEventListener('click', downloadCalendarIcs);

    // Copy Bank Account Number
    const copyBtn = document.getElementById('copy-account-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const dict = window.WeddingI18n.getDict();
        const acct = dict?.config?.bankAccountNumber || '';
        if (!acct) return;
        try {
          await navigator.clipboard.writeText(acct);
        } catch {
          const temp = document.createElement('input');
          temp.value = acct;
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          temp.remove();
        }
        copyBtn.textContent = dict.gift.copiedBtn;
        window.setTimeout(() => {
          const latest = window.WeddingI18n.getDict();
          copyBtn.textContent = latest?.gift?.copyBtn || dict.gift.copyBtn;
        }, 2200);
      });
    }

    // Lightbox events
    document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
    document.getElementById('lightbox-prev')?.addEventListener('click', () => stepLightbox(-1));
    document.getElementById('lightbox-next')?.addEventListener('click', () => stepLightbox(1));
    document.getElementById('lightbox')?.addEventListener('click', (e) => {
      if (e.target.id === 'lightbox') closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      const lb = document.getElementById('lightbox');
      if (!lb || lb.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });

    // RSVP form
    const rsvpForm = document.getElementById('rsvp-form');
    if (rsvpForm) {
      rsvpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const dict = window.WeddingI18n.getDict();
        const statusEl = document.getElementById('rsvp-status');
        const submitBtn = document.getElementById('rsvp-submit');
        const nameVal = rsvpForm.elements.name.value.trim();
        const attendingVal = rsvpForm.elements.attending.value;

        if (!nameVal) {
          showFormStatus(statusEl, dict.rsvp.validationName, true);
          rsvpForm.elements.name.focus();
          return;
        }
        if (!attendingVal) {
          showFormStatus(statusEl, dict.rsvp.validationAttending, true);
          return;
        }

        handleFormSubmit(
          rsvpForm,
          dict.config.rsvpEndpoint,
          statusEl,
          submitBtn,
          'rsvp',
          () => {}
        );
      });
    }

    // Wishes / Guestbook form
    const wishesForm = document.getElementById('wishes-form');
    if (wishesForm) {
      wishesForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const dict = window.WeddingI18n.getDict();
        const statusEl = document.getElementById('wishes-status');
        const submitBtn = document.getElementById('wishes-submit');
        const nameVal = wishesForm.elements.name.value.trim();
        const msgVal = wishesForm.elements.message.value.trim();

        if (!nameVal || !msgVal) {
          showFormStatus(statusEl, dict.wishes.validationRequired, true);
          return;
        }

        handleFormSubmit(
          wishesForm,
          dict.config.wishesEndpoint,
          statusEl,
          submitBtn,
          'wishes',
          (fd) => {
            submittedWishes.unshift({
              name: fd.get('name').toString().trim(),
              relation: fd.get('relation').toString().trim(),
              message: fd.get('message').toString().trim(),
              date: new Date().toLocaleDateString(dict.lang === 'km' ? 'km-KH' : 'en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              }),
            });
            renderGiftAndWishes(window.WeddingI18n.getDict());
          }
        );
      });
    }
  }

  function initSplash() {
    const splash = document.getElementById('wedding-splash');
    const openBtn = document.getElementById('splash-open-btn');
    const quietBtn = document.getElementById('splash-open-quiet');
    const splashLangBtn = document.getElementById('splash-lang-btn');
    if (!splash) return;

    document.body.classList.add('splash-locked');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function dismissSplash({ withMusic }) {
      if (splash.classList.contains('is-opening')) return;

      if (withMusic) {
        const musicBtn = document.getElementById('music-toggle');
        const dict = window.WeddingI18n.getDict();
        if (musicBtn && window.WeddingAnimations && !window.WeddingAnimations.isMusicPlaying()) {
          window.WeddingAnimations.toggleMusic(dict?.config || {}, musicBtn, dict);
        }
      }

      splash.classList.add('is-opening');
      document.body.classList.remove('splash-locked');

      window.setTimeout(
        () => {
          splash.hidden = true;
          document.querySelector('.nav-brand')?.focus({ preventScroll: true });
        },
        reduced ? 180 : 920
      );
    }

    openBtn?.addEventListener('click', () => dismissSplash({ withMusic: true }));
    quietBtn?.addEventListener('click', () => dismissSplash({ withMusic: false }));
    splashLangBtn?.addEventListener('click', () => window.WeddingI18n.toggle());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !splash.hidden && !splash.classList.contains('is-opening')) {
        dismissSplash({ withMusic: false });
      }
    });
  }

  document.addEventListener('wedding:langchange', (e) => {
    renderAll(e.detail.dict);
  });

  document.addEventListener('DOMContentLoaded', async () => {
    initSplash();
    setupInteractions();
    window.WeddingAnimations.init();
    try {
      await window.WeddingI18n.init();
    } catch (err) {
      console.error(err);
    }
  });
})();
