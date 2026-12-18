(() => {
  const id = (name) => document.getElementById(name);
  const root = document.documentElement;

  // Navigation
  const nav = id('navigation'),
    menu = id('nav-toggle'),
    browse = id('browse');
  const isOpen = (el) => el.getAttribute('aria-expanded') === 'true';
  const save = (name, value) => {
    try {
      localStorage.setItem('nk.' + name, value);
    } catch {}
  };
  const load = (name) => {
    try {
      return localStorage.getItem('nk.' + name);
    } catch {
      return null;
    }
  };

  function showDemos(on) {
    browse.setAttribute('aria-expanded', String(on));
    id('browse-list').hidden = !on;
  }
  function showNav(on) {
    nav.classList.toggle('visible', on);
    menu.setAttribute('aria-expanded', String(on));
    if (!on) showDemos(false);
  }
  browse.addEventListener('click', () => showDemos(!isOpen(browse)));
  menu.addEventListener('click', () => {
    showNav(!isOpen(menu));
    if (isOpen(menu)) nav.querySelector('a').focus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (isOpen(browse)) {
      showDemos(false);
      browse.focus();
    } else if (isOpen(menu)) {
      showNav(false);
      menu.focus();
    }
  });
  ['click', 'focusin'].forEach((type) =>
    document.addEventListener(type, (event) => {
      if (!event.target.closest('.demos-menu')) showDemos(false);
      if (!event.target.closest('.mast') || (type === 'click' && event.target.closest('a')))
        showNav(false);
    })
  );
  matchMedia('(max-width:760px)').addEventListener('change', () => showNav(false));

  // Theme and sound
  const theme = id('theme');
  function displayTheme() {
    const dark = root.dataset.theme === 'dark';
    theme.title = dark ? 'Use light theme' : 'Use dark theme';
    theme.setAttribute('aria-pressed', String(dark));
    root.dataset.bsTheme = root.dataset.theme;
  }
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save('theme', root.dataset.theme);
    displayTheme();
  });
  displayTheme();

  const audio = id('audio');
  let sound = load('sound') === 'on',
    context;
  function soundLabel() {
    audio.setAttribute('aria-pressed', String(sound));
    audio.querySelector('span').textContent = sound ? 'Sound on' : 'Sound off';
    audio.title = sound ? 'Disable interface sounds' : 'Enable interface sounds';
  }
  function chime() {
    try {
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') context.resume().catch(() => {});
      const osc = context.createOscillator(),
        gain = context.createGain(),
        now = context.currentTime;
      osc.frequency.value = 620;
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.05);
      gain.gain.setValueAtTime(0.043, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain).connect(context.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } catch {
      sound = false;
      soundLabel();
    }
  }
  audio.hidden = !(window.AudioContext || window.webkitAudioContext);
  soundLabel();
  audio.addEventListener('click', () => {
    sound = !sound;
    save('sound', sound ? 'on' : 'off');
    soundLabel();
  });
  document.addEventListener('click', (e) => {
    if (sound && e.target.closest('button, a') && !e.target.closest('.beats')) chime();
  });

  // Home carousel and layout
  if (id('hero-photo')) {
    const scenes = [
      ['manaslu', 'Manaslu', '8,163 m', 'Morning light on Manaslu, photographed from Samagaon'],
      [
        'everest',
        'Mount Everest',
        '8,848.86 m',
        'Everest on the left and Nuptse on the right at sunset',
      ],
      [
        'annapurna',
        'Annapurna I',
        '8,091 m',
        'Sunlight on the ridge of Annapurna I from base camp',
      ],
    ];
    let current = 0;
    const photo = id('hero-photo');
    function switchTo(step) {
      current = (current + step + scenes.length) % scenes.length;
      const [key, summit, height, alt] = scenes[current];
      photo.src = 'photos/' + key + '.jpg';
      photo.alt = alt;
      photo.parentElement.dataset.scene = key;
      id('summit-name').textContent = summit;
      id('elevation').textContent = height;
      if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
        photo.animate(
          [
            { opacity: 0.5, transform: 'scale(1.015)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          { duration: 350, easing: 'ease-out' }
        );
      }
    }
    id('next').addEventListener('click', () => switchTo(1));
    id('prev').addEventListener('click', () => switchTo(-1));
    document.querySelector('.photo-nav').addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        switchTo(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    let start;
    const cover = document.querySelector('.cover');
    cover.addEventListener(
      'touchstart',
      (e) => {
        start = e.touches.length === 1 ? e.touches[0] : null;
      },
      { passive: true }
    );
    cover.addEventListener('touchend', (e) => {
      if (!start) return;
      const end = e.changedTouches[0],
        delta = end.screenX - start.screenX;
      if (Math.abs(delta) > 55 && Math.abs(end.screenY - start.screenY) < 40)
        switchTo(delta < 0 ? 1 : -1);
      start = null;
    });
    function layout(key) {
      id('projects').classList.toggle('gallery', key === 'gallery');
      ['rows', 'gallery'].forEach((option) =>
        id(option).setAttribute('aria-pressed', String(option === key))
      );
    }
    ['rows', 'gallery'].forEach((key) =>
      id(key).addEventListener('click', () => {
        layout(key);
        save('layout', key);
      })
    );
    layout(load('layout') === 'gallery' ? 'gallery' : 'rows');
  }

  // Source code viewer
  const reader = id('reader');
  if (!reader) return;
  if (window.Prism) Prism.highlightAllUnder(document.querySelector('.learn'));
  const picker = id('source-choice'),
    code = id('source-code'),
    copy = id('copy-code');
  let pending;
  function read() {
    const [source, lang] = picker.value.split('/');
    code.className = 'language-' + lang;
    code.textContent =
      source === 'experiment' ? window.initialMarkup : id(source).textContent.trim();
    if (window.Prism) Prism.highlightElement(code);
    code.parentElement.scrollTo(0, 0);
    copy.textContent = 'Copy code';
    clearTimeout(pending);
  }
  picker.addEventListener('change', read);
  id('source-open').addEventListener('click', () => {
    read();
    reader.showModal();
  });
  id('source-close').addEventListener('click', () => reader.close());
  reader.addEventListener('click', (event) => {
    if (event.target === reader) reader.close();
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      copy.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = 'Text selected';
    }
    clearTimeout(pending);
    pending = setTimeout(() => {
      copy.textContent = 'Copy code';
    }, 1800);
  });
})();
