/* ==========================================================================
   Animations — Scroll reveals, Kbach stroke-draw, hero parallax, petals & audio
   Respects prefers-reduced-motion; animates only transform & opacity.
   ========================================================================== */

(function () {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let revealObserver = null;
  let audioCtx = null;
  let musicTimer = null;
  let musicEl = null;
  let ytFrame = null;
  let isPlaying = false;

  function observeReveals() {
    const targets = document.querySelectorAll('.reveal, .kbach-draw');
    if (prefersReduced.matches || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
      );
    }

    targets.forEach((el) => {
      if (!el.classList.contains('is-visible')) {
        revealObserver.observe(el);
      }
    });
  }

  function initPetals() {
    const layer = document.getElementById('petals-layer');
    if (!layer || prefersReduced.matches || layer.children.length > 0) return;

    const count = 12;
    for (let i = 0; i < count; i++) {
      const petal = document.createElement('span');
      petal.className = 'petal';
      petal.style.left = `${(i * 8.3 + 4) % 96}%`;
      petal.style.setProperty('--petal-dur', `${10 + (i % 5) * 2.4}s`);
      petal.style.setProperty('--petal-delay', `${-(i * 1.4)}s`);
      petal.style.setProperty('--petal-drift', `${(i % 2 === 0 ? 1 : -1) * (25 + (i % 4) * 14)}px`);
      layer.appendChild(petal);
    }
  }

  function initParallax() {
    const angkor = document.getElementById('hero-angkor');
    if (!angkor || prefersReduced.matches) return;

    let ticking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          const y = Math.min(window.scrollY, 450);
          angkor.style.transform = `translate3d(-50%, ${y * 0.12}px, 0)`;
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  // Gentle Khmer pentatonic ambient chime fallback via Web Audio API (no external audio required)
  function startPentatonicChime() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    // Soft Khmer-inspired pentatonic scale frequencies (C5, D5, E5, G5, A5, C6)
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const pattern = [0, 2, 3, 4, 3, 2, 1, 0, 2, 4, 5, 4];
    let step = 0;

    function playNote() {
      if (!isPlaying || !audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[pattern[step % pattern.length]], now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 1.9);
      step += 1;
    }

    playNote();
    musicTimer = window.setInterval(playNote, 950);
  }

  function sendYtCommand(func) {
    if (!ytFrame || !ytFrame.contentWindow) return;
    ytFrame.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args: [] }),
      'https://www.youtube.com'
    );
  }

  function startYoutubeMusic(videoId) {
    if (!ytFrame) {
      ytFrame = document.createElement('iframe');
      ytFrame.id = 'yt-bg-player';
      ytFrame.title = 'Wedding background music';
      ytFrame.width = '200';
      ytFrame.height = '113';
      ytFrame.allow = 'autoplay; encrypted-media';
      ytFrame.tabIndex = -1;
      ytFrame.setAttribute('aria-hidden', 'true');
      ytFrame.style.cssText = 'position:fixed;left:-9999px;bottom:0;opacity:0.01;pointer-events:none;border:0;';

      const params = new URLSearchParams({
        autoplay: '1',
        loop: '1',
        playlist: videoId,
        controls: '0',
        enablejsapi: '1',
        playsinline: '1',
      });
      if (window.location.origin && window.location.origin !== 'null') {
        params.set('origin', window.location.origin);
      }
      ytFrame.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
      document.body.appendChild(ytFrame);
    } else {
      sendYtCommand('playVideo');
    }
  }

  function stopMusic() {
    isPlaying = false;
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
    if (musicEl) {
      musicEl.pause();
    }
    if (ytFrame) {
      sendYtCommand('pauseVideo');
    }
  }

  let currentTrack = '';
  let activeTracks = [];

  function resolveTracks(configOrSrc) {
    if (typeof configOrSrc === 'string') return configOrSrc ? [configOrSrc] : [];
    if (!configOrSrc || typeof configOrSrc !== 'object') return [];

    const tracks = [];
    if (Array.isArray(configOrSrc.audioPlaylist)) {
      configOrSrc.audioPlaylist.filter(Boolean).forEach((t) => tracks.push(t));
    }

    const range = configOrSrc.audioRange;
    if (range && typeof range.pattern === 'string') {
      const start = Number.isInteger(range.start) ? range.start : 1;
      const end = Number.isInteger(range.end) ? range.end : start;
      for (let n = start; n <= end; n += 1) {
        tracks.push(range.pattern.replace('{n}', String(n)));
      }
    }

    if (tracks.length === 0 && configOrSrc.audioSrc) {
      tracks.push(configOrSrc.audioSrc);
    }
    return [...new Set(tracks)];
  }

  function pickRandomTrack(playlist, exclude) {
    if (!Array.isArray(playlist) || playlist.length === 0) return '';
    if (playlist.length === 1) return playlist[0];
    const choices = playlist.filter((src) => src !== exclude);
    const pool = choices.length > 0 ? choices : playlist;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function playNextTrack() {
    if (!isPlaying || !musicEl || activeTracks.length === 0) return;
    currentTrack = pickRandomTrack(activeTracks, currentTrack);
    musicEl.src = currentTrack;
    musicEl.play().catch(() => {});
  }

  function toggleMusic(configOrSrc, btn, dict) {
    const srEl = document.getElementById('music-sr-status');
    if (isPlaying) {
      stopMusic();
      btn.setAttribute('aria-pressed', 'false');
      if (srEl && dict && dict.nav) srEl.textContent = dict.nav.musicOffAria;
      return;
    }

    isPlaying = true;
    btn.setAttribute('aria-pressed', 'true');
    if (srEl && dict && dict.nav) srEl.textContent = dict.nav.musicOnAria;

    activeTracks = resolveTracks(configOrSrc);
    const youtubeId = typeof configOrSrc === 'object' && configOrSrc ? (configOrSrc.youtubeVideoId || '') : '';

    if (activeTracks.length > 0) {
      if (!musicEl) {
        musicEl = new Audio();
        musicEl.addEventListener('ended', () => {
          if (activeTracks.length > 1) playNextTrack();
        });
        musicEl.addEventListener('error', () => {
          if (!isPlaying || activeTracks.length <= 1) return;
          activeTracks = activeTracks.filter((src) => src !== currentTrack);
          playNextTrack();
        });
      }
      musicEl.loop = activeTracks.length === 1;
      if (!currentTrack || !activeTracks.includes(currentTrack)) {
        currentTrack = pickRandomTrack(activeTracks, '');
        musicEl.src = currentTrack;
      }
      musicEl.play().catch(() => {
        if (youtubeId) startYoutubeMusic(youtubeId);
        else startPentatonicChime();
      });
    } else if (youtubeId) {
      startYoutubeMusic(youtubeId);
    } else {
      startPentatonicChime();
    }
  }

  window.WeddingAnimations = {
    init() {
      initPetals();
      initParallax();
      observeReveals();
    },
    refreshReveals: observeReveals,
    toggleMusic,
    isMusicPlaying: () => isPlaying,
  };
})();
