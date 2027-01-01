(function (global) {
  'use strict';

  /* Сезонна палітра VideoVortex */
  const ACCENT_VARS = ['--accent-primary', '--accent-hover', '--accent-soft', '--accent-border'];

  const SEASON_ACCENTS = {
    halloween: {
      '--accent-primary': '#fb923c',
      '--accent-hover': '#f97316',
      '--accent-soft': 'rgba(251,146,60,.22)',
      '--accent-border': 'rgba(251,146,60,.48)'
    },
    stnicholas: {
      '--accent-primary': '#dc2626',
      '--accent-hover': '#b91c1c',
      '--accent-soft': 'rgba(220,38,38,.18)',
      '--accent-border': 'rgba(220,38,38,.45)'
    },
    newyear: {
      '--accent-primary': '#7dd3fc',
      '--accent-hover': '#38bdf8',
      '--accent-soft': 'rgba(125,211,252,.22)',
      '--accent-border': 'rgba(125,211,252,.48)'
    },
    valentine: {
      '--accent-primary': '#fb7185',
      '--accent-hover': '#f43f5e',
      '--accent-soft': 'rgba(251,113,133,.22)',
      '--accent-border': 'rgba(251,113,133,.48)'
    },
    independence: {
      '--accent-primary': '#60a5fa',
      '--accent-hover': '#3b82f6',
      '--accent-soft': 'rgba(96,165,250,.26)',
      '--accent-border': 'rgba(255,221,0,.55)'
    },
    vyshyvanka: {
      '--accent-primary': '#f87171',
      '--accent-hover': '#ef4444',
      '--accent-soft': 'rgba(248,113,113,.26)',
      '--accent-border': 'rgba(248,113,113,.5)'
    },
    easter: {
      '--accent-primary': '#c4b5fd',
      '--accent-hover': '#a78bfa',
      '--accent-soft': 'rgba(196,181,253,.22)',
      '--accent-border': 'rgba(196,181,253,.48)'
    }
  };

  const SEASON_CLASSES = Object.keys(SEASON_ACCENTS).map((key) => 'vv-season-' + key);

  let activeTheme = null;
  let snowTimer = null;

  const reducedMotion = () =>
    Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function holidayForDate(date) {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    if (month === 10 && (day === 30 || day === 31)) return 'halloween';
    if (month === 12 && day >= 6 && day <= 10) return 'stnicholas';
    if ((month === 12 && day >= 15) || (month === 1 && day <= 25)) return 'newyear';
    if (month === 2 && (day === 13 || day === 14)) return 'valentine';
    if (month === 8 && (day === 23 || day === 24)) return 'independence';
    if (month === 5 && (day === 20 || day === 21)) return 'vyshyvanka';
    if (month === 4 && day >= 10 && day <= 25) return 'easter';
    return null;
  }

  function clearEffects() {
    document.body.classList.remove(...SEASON_CLASSES);
    ACCENT_VARS.forEach((name) => document.documentElement.style.removeProperty(name));
    if (snowTimer) {
      global.clearInterval(snowTimer);
      snowTimer = null;
    }
    document.querySelectorAll('.vv-seasonal-snowflake, .vv-seasonal-garland, .vv-seasonal-decoration')
      .forEach((node) => node.remove());
  }

  function spawnSnowflake() {
    if (!activeTheme || reducedMotion()) return;
    const flake = document.createElement('span');
    flake.className = 'vv-seasonal-snowflake';
    flake.setAttribute('aria-hidden', 'true');
    flake.textContent = ['❄', '❅', '❆'][Math.floor(Math.random() * 3)];
    flake.style.left = Math.random() * 100 + 'vw';
    flake.style.fontSize = 10 + Math.random() * 18 + 'px';
    flake.style.opacity = (0.2 + Math.random() * 0.8).toFixed(2);
    flake.style.animation = 'vv-seasonal-fall ' + (5 + Math.random() * 4) + 's linear forwards';
    document.body.appendChild(flake);
    global.setTimeout(() => flake.remove(), 10000);
  }

  function addGarland() {
    const garland = document.createElement('div');
    garland.className = 'vv-seasonal-garland';
    garland.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 16; i++) {
      const bulb = document.createElement('span');
      bulb.className = 'vv-garland-bulb';
      bulb.style.left = ((i + 0.5) / 16 * 100).toFixed(2) + '%';
      bulb.style.animationDelay = (Math.random() * 1.6).toFixed(2) + 's';
      garland.appendChild(bulb);
    }
    document.body.appendChild(garland);
  }

  function apply(theme) {
    clearEffects();
    activeTheme = theme || null;
    if (!theme || !SEASON_ACCENTS[theme]) return;

    document.body.classList.add('vv-season-' + theme);
    Object.entries(SEASON_ACCENTS[theme]).forEach(([name, value]) => {
      document.documentElement.style.setProperty(name, value);
    });

    if (theme === 'newyear' || theme === 'stnicholas') {
      if (!reducedMotion()) snowTimer = global.setInterval(spawnSnowflake, 450);
    }
    if (theme === 'newyear') addGarland();
    if (theme === 'halloween') {
      const fog = document.createElement('div');
      fog.className = 'vv-seasonal-decoration vv-seasonal-fog';
      fog.setAttribute('aria-hidden', 'true');
      document.body.appendChild(fog);
    }
  }

  function init() {
    apply(holidayForDate(new Date()));
  }

  global.UAL = global.UAL || {};
  global.UAL.seasonal = { init, apply, holidayForDate, current: () => activeTheme, clear: clearEffects };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window);
