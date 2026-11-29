import { gsap } from 'gsap';
import Swiper from 'swiper';
import { A11y, FreeMode, Mousewheel } from 'swiper/modules';

/** Scoped DOM animation shared by separate React runtimes. Call the returned cleanup on unmount. */
export function setupArchitecturalMotion(root, options = {}) {
  if (!root || typeof window === 'undefined') return () => {};
  const media = gsap.matchMedia(root);
  media.add({ reduce: '(prefers-reduced-motion: reduce)', animate: '(prefers-reduced-motion: no-preference)' }, context => {
    const nodes = root.querySelectorAll(options.selector || '[data-ap-motion]');
    if (!nodes.length || context.conditions?.reduce) return;
    gsap.fromTo(nodes, { opacity: 0.75, y: 8 }, { opacity: 1, y: 0, duration: 0.24, stagger: 0.025, ease: 'power1.out', clearProps: 'opacity,transform' });
  });
  return () => media.revert();
}

/** Enhances a horizontal navigation/gallery; vertical document scrolling remains native. */
export function mountSwipeNavigation(element, options = {}) {
  if (!element || typeof window === 'undefined') return () => {};
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const swiper = new Swiper(element, {
    modules: [A11y, FreeMode, Mousewheel],
    slidesPerView: 'auto',
    spaceBetween: 8,
    freeMode: { enabled: true, momentum: true, momentumBounce: false },
    watchOverflow: true,
    nested: true,
    observer: true,
    observeParents: true,
    mousewheel: { forceToAxis: true, releaseOnEdges: true },
    a11y: { enabled: true, containerMessage: options.label || 'Scrollable navigation', slideRole: 'group', itemRoleDescriptionMessage: 'navigation item' },
    speed: preference.matches ? 0 : 220,
    ...options,
  });
  const updatePreference = () => { swiper.params.speed = preference.matches ? 0 : 220; };
  preference.addEventListener('change', updatePreference);
  return () => { preference.removeEventListener('change', updatePreference); swiper.destroy(true, true); };
}
