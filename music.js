function attachMusic(player) {
  const audio = player.querySelector('audio');
  const playButton = player.querySelector('.music-main');
  const caption = playButton.querySelector('[data-music-caption]');
  const volumeButton = player.querySelector('.music-volume');
  const startTime = Number(audio.dataset.start);
  const storageKey = 'maryam-music';
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(storageKey) : null;
  let started = false;
  let unavailable = false;
  let pending = false;

  function preferences() {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey) || '{}') ?? {};
    } catch {
      return {};
    }
  }

  function remember(values) {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ ...preferences(), ...values }));
    } catch {
      // Music remains usable in browsers that limit session storage.
    }
  }

  function showState() {
    const playing = !audio.paused && !audio.ended && !pending;
    player.dataset.playing = String(playing);
    player.dataset.muted = String(audio.muted);
    if (unavailable) caption.textContent = 'Музыка недоступна';
    else if (playing) caption.textContent = 'Пауза';
    else if (pending) caption.textContent = 'Загрузка…';
    else caption.textContent = started ? 'Продолжить музыку' : 'Включить музыку';
    playButton.disabled = unavailable;
    volumeButton.setAttribute('aria-pressed', String(audio.muted));
    const volumeLabel = audio.muted ? 'Включить звук' : 'Выключить звук';
    volumeButton.setAttribute('aria-label', volumeLabel);
    volumeButton.title = volumeLabel;
  }

  async function play() {
    if (unavailable || pending) return;
    pending = true;
    showState();
    try {
      if (!started || audio.ended) audio.currentTime = startTime;
      await audio.play();
    } catch (error) {
      unavailable = Boolean(audio.error) || error.name === 'NotSupportedError';
    } finally {
      pending = false;
      showState();
    }
  }

  audio.addEventListener('playing', () => {
    started = true;
    channel?.postMessage('playing');
    showState();
  });
  audio.addEventListener('pause', showState);
  audio.addEventListener('ended', () => {
    started = false;
    showState();
  });
  audio.addEventListener('error', () => {
    unavailable = true;
    pending = false;
    showState();
  });
  audio.addEventListener('volumechange', showState);
  channel?.addEventListener('message', ({ data }) => {
    if (data === 'playing' && !audio.paused) audio.pause();
  });

  playButton.addEventListener('click', () => {
    if (pending || !audio.paused) {
      remember({ paused: true });
      audio.pause();
      return;
    }
    remember({ paused: false });
    void play();
  });
  volumeButton.addEventListener('click', () => {
    audio.muted = !audio.muted;
    remember({ muted: audio.muted });
    showState();
  });

  window.addEventListener('pagehide', () => audio.pause());
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    const stored = preferences();
    audio.muted = Boolean(stored.muted);
    if (!stored.paused) void play();
  });
  player.hidden = false;
  audio.volume = 0.75;
  const stored = preferences();
  audio.muted = Boolean(stored.muted);
  showState();
  if (!stored.paused) void play();
}

attachMusic(document.querySelector('.music'));
