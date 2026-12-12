function initHeroLoop(figure: HTMLElement): void {
  const button = figure.querySelector<HTMLButtonElement>('[data-loop-toggle]')!;
  const video = figure.querySelector<HTMLVideoElement>('video');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = true;
  let visible = false;

  const sync = () => {
    const playing = enabled && visible && !document.hidden && !preference.matches;
    figure.toggleAttribute('data-playing', playing && !video);
    button.hidden = preference.matches;
    button.textContent = enabled ? 'Pause animation' : 'Play animation';
    if (!video) return;
    if (preference.matches) figure.removeAttribute('data-video-ready');
    if (!playing) {
      video.pause();
      return;
    }
    video.src ||= video.dataset.src!;
    void video.play().catch(() => {
      // A pause can interrupt play while the browser is still loading the source.
      if (!visible || document.hidden || preference.matches || !enabled) return;
      enabled = false;
      sync();
    });
  };

  video?.addEventListener('playing', () => figure.setAttribute('data-video-ready', ''));
  video?.addEventListener('error', () => figure.removeAttribute('data-video-ready'));
  button.addEventListener('click', () => {
    enabled = !enabled;
    sync();
  });
  preference.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(figure);
}

export function initMedia(): void {
  const hero = document.querySelector<HTMLElement>('[data-hero-loop]');
  if (hero && 'IntersectionObserver' in window) initHeroLoop(hero);

  for (const preview of document.querySelectorAll<HTMLDetailsElement>('[data-project-preview] details')) {
    const video = preview.querySelector<HTMLVideoElement>('video');
    if (!video) continue;
    preview.addEventListener('toggle', () => {
      if (preview.open) {
        video.src ||= video.dataset.src!;
        video.hidden = false;
      } else {
        video.pause();
      }
    });
  }
}
