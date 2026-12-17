/**
 * Add-to-bag animation: lifts a copy of the product photo, arcs it into the header bag icon
 * (`[data-cart-anchor]`) and makes the icon bounce. Resolves once the photo has landed.
 * Does nothing when the shopper prefers reduced motion or the photo is not on screen.
 */
export async function flyIntoBag(source: HTMLElement | null) {
  if (typeof window === 'undefined' || !source) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const from = source.getBoundingClientRect();
  if (from.width === 0 || from.height === 0) return;

  const anchor = document.querySelector<HTMLElement>('[data-cart-anchor]');
  const to = anchor?.getBoundingClientRect() ?? new DOMRect(window.innerWidth - 48, 16, 24, 24);

  const img = source instanceof HTMLImageElement ? source : source.querySelector('img');
  const ghost = document.createElement('img');
  ghost.src = img ? img.currentSrc || img.src : '';
  ghost.alt = '';
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    objectFit: 'cover',
    borderRadius: '20px',
    background: '#fff',
    boxShadow: '0 24px 48px -12px rgba(38,35,32,0.35)',
    zIndex: '100',
    pointerEvents: 'none',
    willChange: 'transform, opacity',
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const end = Math.max(0.04, 22 / from.width);
  const lift = Math.min(1.25, 1 + 60 / from.width);
  const mid = (lift + end) / 2;

  const flight = ghost.animate(
    [
      { transform: 'translate(0px, 0px) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
      { transform: `translate(0px, -28px) scale(${lift}) rotate(-5deg)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 140}px) scale(${mid}) rotate(10deg)`, opacity: 1, offset: 0.62 },
      { transform: `translate(${dx}px, ${dy}px) scale(${end}) rotate(0deg)`, opacity: 0.35, offset: 1 },
    ],
    { duration: 1050, easing: 'cubic-bezier(0.55, 0, 0.3, 1)', fill: 'forwards' }
  );
  try {
    await flight.finished;
  } catch {
    // Cancelled (e.g. the page navigated away): just clean up.
  } finally {
    ghost.remove();
  }

  anchor?.animate(
    [
      { transform: 'scale(1) rotate(0deg)' },
      { transform: 'scale(1.35) rotate(-12deg)' },
      { transform: 'scale(0.9) rotate(6deg)' },
      { transform: 'scale(1.08) rotate(0deg)' },
      { transform: 'scale(1) rotate(0deg)' },
    ],
    { duration: 560, easing: 'ease-out' }
  );
}
