// ===== STATE =====
const state = {
  speed: 0,
  targetSpeed: 0,
  gear: 'P',
  gears: ['R', 'P', 'D', 'N', 'L', 'S'],
  gearIndex: 1,
  theme: 'white',
  range: 245,
  trees: [],
  roadOffset: 0,
};

// ===== THEME COLORS (read from CSS vars at runtime) =====
function getVar(name) {
  return getComputedStyle(document.getElementById('dashboard')).getPropertyValue(name).trim();
}

// ===== DOM REFS =====
const speedoCanvas = document.getElementById('speedo-canvas');
const speedoCtx = speedoCanvas.getContext('2d');
const roadCanvas = document.getElementById('road-canvas');
const roadCtx = roadCanvas.getContext('2d');
const speedNumber = document.getElementById('speed-number');
const currentGear = document.getElementById('current-gear');
const rangeValue = document.getElementById('range-value');
const dashboard = document.getElementById('dashboard');

// ===== SPEEDOMETER =====
function drawSpeedometer() {
  const size = 360;
  const dpr = window.devicePixelRatio || 1;
  speedoCanvas.width = size * dpr;
  speedoCanvas.height = size * dpr;
  speedoCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const ctx = speedoCtx;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 28;

  const accent = getVar('--accent') || '#64b4ff';
  const textMuted = getVar('--text-muted') || 'rgba(255,255,255,0.18)';
  const textSec = getVar('--text-secondary') || 'rgba(255,255,255,0.4)';
  const needleColor = getVar('--needle') || '#ff3b3b';
  const accentGlow = getVar('--accent-glow') || 'rgba(100,180,255,0.3)';

  ctx.clearRect(0, 0, size, size);

  const startAngle = Math.PI * 0.75;
  const endAngle = Math.PI * 2.25;

  // Outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
  ctx.strokeStyle = textSec;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Track arc
  ctx.beginPath();
  ctx.arc(cx, cy, r, startAngle, endAngle);
  ctx.strokeStyle = textSec;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Active arc
  const speedFraction = Math.min(state.speed / 160, 1);
  if (speedFraction > 0.005) {
    const activeEnd = startAngle + (endAngle - startAngle) * speedFraction;

    // Glow layer
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, activeEnd);
    ctx.strokeStyle = accentGlow;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Solid layer
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, activeEnd);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Tick marks
  for (let i = 0; i <= 160; i += 5) {
    const frac = i / 160;
    const angle = startAngle + (endAngle - startAngle) * frac;
    const isMajor = i % 20 === 0;
    const innerR = r - (isMajor ? 32 : 16);
    const outerR = r - 6;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
    ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
    ctx.strokeStyle = textSec;
    ctx.lineWidth = isMajor ? 3.5 : 2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Labels on major ticks (skip 0 to avoid overlapping center)
    if (isMajor && i > 0) {
      const labelR = r - 58;
      ctx.font = '600 18px Orbitron, monospace';
      ctx.fillStyle = textSec;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(i.toString(), cx + Math.cos(angle) * labelR, cy + Math.sin(angle) * labelR);
    }
  }

  // Needle
  const needleAngle = startAngle + (endAngle - startAngle) * speedFraction;
  const needleLen = r - 44;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(needleAngle);

  // Needle shadow/glow
  ctx.shadowColor = needleColor;
  ctx.shadowBlur = 20;

  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(needleLen, -3);
  ctx.lineTo(needleLen, 3);
  ctx.lineTo(-12, 0);
  ctx.closePath();
  ctx.fillStyle = needleColor;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();

  // No center cap — centerless pointer
}

// ===== ROAD SCENE =====
function initTrees() {
  state.trees = [];
  for (let i = 0; i < 10; i++) {
    state.trees.push({
      x: 0.2 + Math.random() * 0.6,
      z: 0.3 + Math.random() * 0.7,
      side: i % 2 === 0 ? -1 : 1,
      size: 0.6 + Math.random() * 0.6,
      type: Math.random() > 0.4 ? 'round' : 'tall',
    });
  }
}

function drawRoadScene() {
  // Road scene uses the background JPG image — no canvas drawing needed
}

// ===== THEMES =====
function setTheme(theme) {
  state.theme = theme;
  dashboard.className = 'theme-' + theme;
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === theme);
  });
}

// ===== GEARS =====
function setGear(index) {
  state.gearIndex = Math.max(0, Math.min(index, state.gears.length - 1));
  state.gear = state.gears[state.gearIndex];
  currentGear.textContent = state.gear;

  // Update the 3-slot display: left, center (active), right
  const gearLeft = document.getElementById('gear-left');
  const gearCenter = document.getElementById('gear-center');
  const gearRight = document.getElementById('gear-right');

  const leftIdx = state.gearIndex - 1;
  const rightIdx = state.gearIndex + 1;

  gearLeft.textContent = leftIdx >= 0 ? state.gears[leftIdx] : '';
  gearCenter.textContent = state.gear;
  gearRight.textContent = rightIdx < state.gears.length ? state.gears[rightIdx] : '';
}

// ===== INPUT =====
const keys = {};
document.addEventListener('keydown', e => {
  keys[e.key] = true;
  if (e.key === 'ArrowLeft') {
    setGear(state.gearIndex - 1);
  }
  if (e.key === 'ArrowRight') {
    setGear(state.gearIndex + 1);
  }
  if (e.key === ' ') {
    e.preventDefault();
    const themes = ['white', 'sunset', 'fade', 'black'];
    const idx = (themes.indexOf(state.theme) + 1) % themes.length;
    setTheme(themes[idx]);
  }
});
document.addEventListener('keyup', e => { keys[e.key] = false; });

// Click handlers
document.querySelectorAll('.theme-btn').forEach(btn => {
  btn.addEventListener('click', () => setTheme(btn.dataset.theme));
});

document.querySelectorAll('.media-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.media-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Switch media panel view
    const view = btn.dataset.media;
    document.querySelectorAll('.media-view').forEach(v => v.classList.remove('active'));
    const target = document.querySelector(`.media-view[data-view="${view === 'apps' ? 'apps' : view}"]`);
    if (target) target.classList.add('active');
  });
});

// App grid icon clicks — switch to corresponding tab
function switchMediaView(viewName) {
  document.querySelectorAll('.media-btn').forEach(b => b.classList.remove('active'));
  const btn = document.querySelector(`.media-btn[data-media="${viewName}"]`);
  if (btn) btn.classList.add('active');
  document.querySelectorAll('.media-view').forEach(v => v.classList.remove('active'));
  const target = document.querySelector(`.media-view[data-view="${viewName}"]`);
  if (target) target.classList.add('active');
}

document.querySelectorAll('.app-icon').forEach(icon => {
  icon.addEventListener('click', () => {
    const label = icon.querySelector('span')?.textContent.toLowerCase();
    if (label === 'phone') switchMediaView('phone');
    else if (label === 'music') switchMediaView('music');
  });
});

// Gear display clicks — left/right shift gear
document.getElementById('gear-left').addEventListener('click', () => setGear(state.gearIndex - 1));
document.getElementById('gear-right').addEventListener('click', () => setGear(state.gearIndex + 1));

const gearArrows = document.querySelectorAll('.gear-arrow');
gearArrows[0]?.addEventListener('click', () => setGear(state.gearIndex - 1));
gearArrows[1]?.addEventListener('click', () => setGear(state.gearIndex + 1));

// ===== PEDAL BUTTONS =====
const gasBtn = document.getElementById('gas-btn');
const brakeBtn = document.getElementById('brake-btn');
let gasPressed = false;
let brakePressed = false;

gasBtn.addEventListener('mousedown', () => { gasPressed = true; gasBtn.classList.add('active'); });
gasBtn.addEventListener('mouseup', () => { gasPressed = false; gasBtn.classList.remove('active'); });
gasBtn.addEventListener('mouseleave', () => { gasPressed = false; gasBtn.classList.remove('active'); });
gasBtn.addEventListener('touchstart', (e) => { e.preventDefault(); gasPressed = true; gasBtn.classList.add('active'); });
gasBtn.addEventListener('touchend', () => { gasPressed = false; gasBtn.classList.remove('active'); });

brakeBtn.addEventListener('mousedown', () => { brakePressed = true; brakeBtn.classList.add('active'); });
brakeBtn.addEventListener('mouseup', () => { brakePressed = false; brakeBtn.classList.remove('active'); });
brakeBtn.addEventListener('mouseleave', () => { brakePressed = false; brakeBtn.classList.remove('active'); });
brakeBtn.addEventListener('touchstart', (e) => { e.preventDefault(); brakePressed = true; brakeBtn.classList.add('active'); });
brakeBtn.addEventListener('touchend', () => { brakePressed = false; brakeBtn.classList.remove('active'); });

// ===== ANIMATION LOOP =====
function update() {
  if (keys['ArrowUp'] || gasPressed) {
    state.targetSpeed = Math.min(state.targetSpeed + 1.5, 160);
  } else if (keys['ArrowDown'] || brakePressed) {
    state.targetSpeed = Math.max(state.targetSpeed - 2, 0);
  } else {
    state.targetSpeed = Math.max(state.targetSpeed - 0.25, 0);
  }

  state.speed += (state.targetSpeed - state.speed) * 0.07;
  state.roadOffset += state.speed * 0.0003;

  // Drain range slowly
  if (state.speed > 0) {
    state.range = Math.max(0, state.range - state.speed * 0.00002);
  }

  // Update DOM
  speedNumber.textContent = Math.round(state.speed);
  rangeValue.textContent = Math.round(state.range);
}

function render() {
  drawSpeedometer();
  drawRoadScene();
}

function loop() {
  update();
  render();
  requestAnimationFrame(loop);
}

// ===== MUSIC PLAYER (MP3) =====
const musicState = {
  playing: false,
  audio: null,
  trackIndex: 0,
  tracks: [
    { title: 'Rainy Study Café', artist: 'Focus FM', file: 'mroneilovealot-rainy-study-cafe-409654.mp3', art: 'rainystudycafe.png' },
    { title: 'Jazz Lounge', artist: 'Smooth Sounds FM', file: 'happinessinmusic-jazz-lounge-400455.mp3', art: 'jazzlounge.webp' },
    { title: 'Summer Beach', artist: 'Beachwave FM', file: 'soundgallerybydmitrytaras-summer-beach-385533.mp3', art: 'summerbeach.png' },
  ],
};

function startMusic() {
  if (musicState.playing) return;
  const track = musicState.tracks[musicState.trackIndex];
  if (!track.file) return;

  const audio = musicState.audio || new Audio();
  if (audio.src === '' || !audio.src.endsWith(track.file)) {
    audio.src = track.file;
  }
  audio.loop = true;
  audio.play();
  musicState.audio = audio;
  musicState.playing = true;
  updatePlayButton();
}

function stopMusic() {
  if (!musicState.playing) return;
  if (musicState.audio) musicState.audio.pause();
  musicState.playing = false;
  updatePlayButton();
}

function loadTrack() {
  const track = musicState.tracks[musicState.trackIndex];
  if (musicState.audio) {
    musicState.audio.pause();
    musicState.audio.currentTime = 0;
  }
  if (track.file) {
    if (!musicState.audio) musicState.audio = new Audio();
    musicState.audio.src = track.file;
    musicState.audio.loop = true;
  }
}

function updatePlayButton() {
  const btn = document.getElementById('play-btn');
  if (musicState.playing) {
    btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" fill="currentColor"/></svg>';
    btn.title = 'Pause';
  } else {
    btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
    btn.title = 'Play';
  }
}

function updateTrackDisplay() {
  const track = musicState.tracks[musicState.trackIndex];
  document.getElementById('song-title').textContent = track.title;
  document.getElementById('song-artist').textContent = track.artist;
  const artEl = document.getElementById('album-art');
  if (track.art) {
    artEl.innerHTML = '<img src="' + track.art + '" alt="Album art" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">';
  } else {
    artEl.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1014 17V7h4V3h-6z"/></svg>';
  }
}

document.getElementById('play-btn').addEventListener('click', () => {
  if (musicState.playing) stopMusic();
  else startMusic();
});

document.getElementById('next-btn').addEventListener('click', () => {
  const wasPlaying = musicState.playing;
  stopMusic();
  musicState.trackIndex = (musicState.trackIndex + 1) % musicState.tracks.length;
  updateTrackDisplay();
  loadTrack();
  if (wasPlaying) startMusic();
});

document.getElementById('prev-btn').addEventListener('click', () => {
  const wasPlaying = musicState.playing;
  stopMusic();
  musicState.trackIndex = (musicState.trackIndex - 1 + musicState.tracks.length) % musicState.tracks.length;
  updateTrackDisplay();
  loadTrack();
  if (wasPlaying) startMusic();
});

// ===== GUIDED TOUR =====
const tourSteps = [
  {
    target: '#theme-buttons',
    title: 'Themes',
    desc: 'Click to switch themes, or press Space to cycle.',
    arrow: 'right',
  },
  {
    target: '#media-icons',
    title: 'Media Tabs',
    desc: 'Switch between Music, Phone, and Apps.',
    arrow: 'bottom',
    arrowTarget: '.media-btn[data-media="phone"]',
  },
  {
    target: '.media-view[data-view="music"]',
    title: 'Music Player',
    desc: 'Play, pause, and skip tracks.',
    arrow: 'right',
  },
  {
    target: '#top-center',
    title: 'Gear Selector',
    desc: 'Click the arrows to shift, or press Arrow Left / Right.',
    arrow: 'bottom',
  },
  {
    target: '#pedals',
    title: 'Gas & Brake',
    desc: 'Hold to drive or brake. Also Arrow Up / Arrow Down.',
    arrow: 'bottom',
  },
  {
    target: '#help-btn',
    title: 'Help',
    desc: 'Hover here anytime for all controls.',
    arrow: 'bottom',
  },
];

let tourCurrentStep = 0;
let tourPrevHighlight = null;

function showTourIntro() {
  const overlay = document.getElementById('tour-overlay');
  overlay.classList.add('active');

  const popup = document.getElementById('tour-popup');
  const title = document.getElementById('tour-title');
  const desc = document.getElementById('tour-desc');
  const stepCount = document.getElementById('tour-step-count');
  const nextBtn = document.getElementById('tour-next');
  const skipBtn = document.getElementById('tour-skip');

  title.textContent = 'Welcome to the Dashboard';
  desc.textContent = 'Take a quick tour?';
  stepCount.textContent = '';
  nextBtn.textContent = 'Yes';
  skipBtn.textContent = 'Skip';

  // Center the popup in the dashboard
  popup.className = 'tour-intro';
  popup.style.transform = '';
  popup.style.top = '140px';
  popup.style.left = '480px';

  tourShowingIntro = true;
}

let tourShowingIntro = false;

function startTour() {
  tourShowingIntro = false;
  tourCurrentStep = 0;
  showTourStep();
}

function endTour() {
  const overlay = document.getElementById('tour-overlay');
  overlay.classList.remove('active');
  if (tourPrevHighlight) {
    tourPrevHighlight.classList.remove('tour-highlight');
    tourPrevHighlight = null;
  }
}

function showTourStep() {
  const step = tourSteps[tourCurrentStep];
  const el = document.querySelector(step.target);
  if (!el) return endTour();

  // Remove previous highlight
  if (tourPrevHighlight) tourPrevHighlight.classList.remove('tour-highlight');
  el.classList.add('tour-highlight');
  tourPrevHighlight = el;

  // Update popup content
  document.getElementById('tour-title').textContent = step.title;
  document.getElementById('tour-desc').textContent = step.desc;
  document.getElementById('tour-step-count').textContent = (tourCurrentStep + 1) + ' / ' + tourSteps.length;
  document.getElementById('tour-next').textContent = tourCurrentStep === tourSteps.length - 1 ? 'Done' : 'Next';

  // Position popup near the target — always inside dashboard
  const popup = document.getElementById('tour-popup');
  const dashRect = document.getElementById('dashboard').getBoundingClientRect();
  const elRect = el.getBoundingClientRect();

  const relTop = elRect.top - dashRect.top;
  const relLeft = elRect.left - dashRect.left;
  const popupW = 240;
  const popupH = 120; // approximate height
  const dashW = 1200;
  const dashH = 420;

  let top, left, arrowClass;

  // Try preferred direction, fall back if it would go outside
  // Use arrowTarget for positioning center if specified
  const posEl = step.arrowTarget ? document.querySelector(step.arrowTarget) : el;
  const posRect = posEl.getBoundingClientRect();
  const posCenterX = (posRect.left - dashRect.left) + posRect.width / 2;

  if (step.arrow === 'bottom' && relTop - popupH - 14 > 10) {
    // Above element
    top = relTop - popupH - 14;
    left = posCenterX - popupW / 2;
    arrowClass = 'arrow-bottom';
  } else if (step.arrow === 'bottom' || step.arrow === 'top') {
    // Below element (fallback or preferred)
    top = relTop + elRect.height + 14;
    left = posCenterX - popupW / 2;
    arrowClass = 'arrow-top';
  } else if (step.arrow === 'right') {
    // Right of element
    top = relTop + elRect.height / 2 - popupH / 2;
    left = relLeft + elRect.width + 14;
    arrowClass = 'arrow-left';
  } else if (step.arrow === 'left') {
    // Left of element
    top = relTop + elRect.height / 2 - popupH / 2;
    left = relLeft - popupW - 14;
    arrowClass = 'arrow-right';
  }

  // Clamp within dashboard bounds
  left = Math.max(10, Math.min(left, dashW - popupW - 10));
  top = Math.max(10, Math.min(top, dashH - popupH - 10));

  popup.className = arrowClass;
  popup.style.transform = '';
  popup.style.top = top + 'px';
  popup.style.left = left + 'px';

}

function tourNextHandler() {
  tourCurrentStep++;
  if (tourCurrentStep >= tourSteps.length) {
    endTour();
  } else {
    showTourStep();
  }
}

document.getElementById('tour-next').addEventListener('click', () => {
  if (tourShowingIntro) {
    startTour();
  } else {
    tourNextHandler();
  }
});

document.getElementById('tour-skip').addEventListener('click', endTour);
document.getElementById('tour-backdrop').addEventListener('click', endTour);

// ===== INIT =====
initTrees();
setTheme('white');
setGear(1); // P
loop();

// Start tour on first load
setTimeout(showTourIntro, 600);
