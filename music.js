function attachMusic(player) {
  const audio = player.querySelector('audio');
  const playButton = player.querySelector('.music-main');
  const caption = playButton.querySelector('[data-music-caption]');
  const volumeButton = player.querySelector('.music-volume');
  const startTime = Number(audio.dataset.start);
  const storageKey = 'maryam-music';
  const activationEvents = ['click', 'touchend', 'keydown'];
  let channel;
  let pausedByUser = Boolean(preferences().pausedByUser);
  let started = false;
  let unavailable = false;
  let pending = false;
  let playRequest = 0;

  try {
    if (typeof BroadcastChannel === 'function') channel = new BroadcastChannel(storageKey);
  } catch {
    // Some embedded browsers restrict communication between tabs.
  }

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

  function isPlaying() {
    return !pending && !audio.paused && !audio.ended;
  }

  function showState() {
    const playing = isPlaying();
    player.dataset.playing = String(playing);
    player.dataset.muted = String(audio.muted);
    if (playing) caption.textContent = 'Пауза';
    else if (pending) caption.textContent = 'Загрузка…';
    else if (unavailable) caption.textContent = 'Повторить запуск';
    else caption.textContent = started ? 'Продолжить музыку' : 'Включить музыку';
    volumeButton.setAttribute('aria-pressed', String(audio.muted));
    const volumeLabel = audio.muted ? 'Включить звук' : 'Выключить звук';
    volumeButton.setAttribute('aria-label', volumeLabel);
    volumeButton.title = volumeLabel;
  }

  function seekToStart() {
    try {
      if (audio.currentTime !== startTime) audio.currentTime = startTime;
    } catch {
      // Some browsers only accept seeking after the metadata has loaded.
    }
  }

  async function play() {
    const request = ++playRequest;
    if (audio.error) {
      started = false;
      audio.load();
    }
    unavailable = false;
    pending = true;
    showState();
    try {
      if (!started || audio.ended) seekToStart();
      await audio.play();
    } catch (error) {
      if (request === playRequest) {
        unavailable = Boolean(audio.error) || error.name === 'NotSupportedError';
      }
    } finally {
      if (request === playRequest) {
        pending = false;
        showState();
      }
    }
  }

  function pause() {
    playRequest++;
    pending = false;
    audio.pause();
    showState();
  }

  function playOnInteraction(event) {
    if (event.composedPath().includes(player) || event.repeat || isPlaying()) return;
    void play();
  }

  function stopListeningForInteraction() {
    for (const type of activationEvents) {
      document.removeEventListener(type, playOnInteraction, true);
    }
  }

  function startAutomatically() {
    if (pausedByUser) return;
    for (const type of activationEvents) {
      document.addEventListener(type, playOnInteraction, { capture: true, passive: true });
    }
    void play();
  }

  audio.addEventListener('loadedmetadata', () => {
    if (!started && !audio.seeking) seekToStart();
  });
  audio.addEventListener('playing', () => {
    if (audio.paused) return;
    started = true;
    pending = false;
    stopListeningForInteraction();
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
    if (data === 'playing' && !audio.paused) pause();
  });

  playButton.addEventListener('click', () => {
    pausedByUser = isPlaying();
    remember({ pausedByUser });
    if (pausedByUser) {
      stopListeningForInteraction();
      pause();
    } else {
      void play();
    }
  });
  volumeButton.addEventListener('click', () => {
    audio.muted = !audio.muted;
    remember({ muted: audio.muted });
    showState();
  });

  window.addEventListener('pagehide', () => {
    stopListeningForInteraction();
    pause();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) startAutomatically();
  });
  player.hidden = false;
  audio.volume = 0.75;
  audio.muted = Boolean(preferences().muted);
  showState();
  startAutomatically();
}

attachMusic(document.querySelector('.music'));
