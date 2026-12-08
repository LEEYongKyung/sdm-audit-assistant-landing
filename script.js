// ---------- 방문 집계 (GA4) ----------
const GA_ID = 'G-MQ0Z60BEJR';
const GA_HOST = 'leeyongkyung.github.io'; // 운영 주소에서만 집계한다

window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }

if (location.hostname === GA_HOST) {
  gtag('js', new Date());
  gtag('config', GA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const tag = document.createElement('script');
  tag.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  tag.async = true;
  tag.fetchPriority = 'low';
  document.head.append(tag);
}

function track(name, params) {
  if (location.hostname === GA_HOST) gtag('event', name, params);
}

for (const link of document.querySelectorAll('[data-start]')) {
  link.addEventListener('click', () => track('start_click', { location: link.dataset.start }));
}

// ---------- 분야별 질문 보기 ----------
const chips = document.querySelectorAll('[data-filter]');
const questions = document.querySelectorAll('.question');

function showField(field) {
  for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.filter === field));
  for (const card of questions) card.hidden = field !== 'all' && card.dataset.field !== field;
}

for (const chip of chips) chip.addEventListener('click', () => showField(chip.dataset.filter));
for (const link of document.querySelectorAll('a[data-field]')) {
  link.addEventListener('click', () => showField(link.dataset.field)); // 이동은 href="#examples"가 맡는다
}

// ---------- 질문 복사 ----------
const status = document.querySelector('#copy-status');
const timers = new WeakMap();

async function copy(button, target) {
  let ok = true;
  try {
    await navigator.clipboard.writeText(target.textContent.trim());
  } catch {
    ok = false;
  }

  const card = button.closest('.question');
  const label = button.querySelector('.label');
  clearTimeout(timers.get(button));
  button.toggleAttribute('data-copied', ok);
  label.textContent = ok ? '복사되었습니다' : '질문 복사';
  card.querySelector('.copy-fail').hidden = ok;
  status.textContent = '';
  setTimeout(() => { // 같은 문구도 다시 읽히도록 비운 뒤 채운다
    status.textContent = ok
      ? '질문이 복사되었습니다.'
      : '자동 복사에 실패했습니다. 질문 문구를 직접 선택해 복사해 주세요.';
  }, 50);

  if (!ok) return;
  track('question_copy', { field: card.dataset.field });
  timers.set(button, setTimeout(() => {
    button.removeAttribute('data-copied');
    label.textContent = '질문 복사';
    status.textContent = '';
  }, 2200));
}

if ('CommandEvent' in window) {
  // command 이벤트는 버블링되지 않아 캡처 단계에서 받는다
  document.addEventListener('command', (event) => {
    if (event.command === '--copy') copy(event.source, event.target);
  }, true);
} else {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[command="--copy"]');
    if (button) copy(button, document.getElementById(button.getAttribute('commandfor')));
  });
}

// ---------- 움직임 멈추기 ----------
const motionToggle = document.querySelector('.motion-toggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const syncToggle = () => { motionToggle.hidden = reducedMotion.matches; };

syncToggle();
reducedMotion.addEventListener('change', syncToggle);
motionToggle.addEventListener('click', () => {
  const paused = document.documentElement.classList.toggle('paused');
  motionToggle.querySelector('span').textContent = paused ? '움직임 다시 켜기' : '움직임 멈추기';
  syncVideo();
});

// ---------- 모델 설정 영상: 보일 때만 자동 재생 ----------
const video = document.querySelector('.model-video');
let videoVisible = false;
let stoppedByUser = false;
let autoPausing = false;

function syncVideo() {
  const allowed = !reducedMotion.matches && !document.documentElement.classList.contains('paused');
  if (videoVisible && allowed && !stoppedByUser) {
    video.play().catch(() => {}); // 자동 재생이 막히면 재생 버튼으로 볼 수 있다
  } else if (!video.paused && (!videoVisible || !allowed)) {
    autoPausing = true;
    video.pause();
  }
}

// 직접 멈춘 영상은 다시 자동 재생하지 않는다
video.addEventListener('pause', () => {
  if (!autoPausing) stoppedByUser = true;
  autoPausing = false;
});
video.addEventListener('play', () => { stoppedByUser = false; });
reducedMotion.addEventListener('change', syncVideo);
new IntersectionObserver(([entry]) => {
  videoVisible = entry.isIntersecting;
  syncVideo();
}, { threshold: 0.5 }).observe(video);

// 자막은 화면을 가리지 않도록 영상 아래 줄에 표시한다 (문구: assets/select-model.vtt)
const captions = video.textTracks[0];
const captionLine = document.querySelector('.model-caption');
captions.mode = 'hidden';
captions.addEventListener('cuechange', () => {
  const cue = captions.activeCues?.[0];
  if (cue) captionLine.textContent = cue.text;
});
