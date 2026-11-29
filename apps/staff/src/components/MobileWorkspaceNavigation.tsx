import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type Swiper from "swiper";
import { mountSwipeNavigation } from "../../../../packages/customer-design-system/interactions.mjs";

export function MobileWorkspaceNavigation({
  activePage,
  children,
  count,
  direction,
  label,
}: {
  activePage: string;
  children: ReactNode;
  count: number;
  direction: "ltr" | "rtl";
  label: string;
}) {
  const element = useRef<HTMLElement>(null);
  const instance = useRef<Swiper | null>(null);

  useEffect(() => {
    const navigation = element.current;
    if (!navigation) return;
    const mobile = window.matchMedia("(max-width: 760px)");
    let unmount: (() => void) | undefined;
    const update = () => {
      unmount?.();
      unmount = undefined;
      instance.current = null;
      if (mobile.matches) {
        unmount = mountSwipeNavigation(navigation, {
          label,
          on: {
            afterInit(swiper: Swiper) {
              instance.current = swiper;
              revealActivePage(navigation, swiper);
            },
          },
        });
      }
    };
    update();
    mobile.addEventListener("change", update);
    return () => {
      mobile.removeEventListener("change", update);
      unmount?.();
      instance.current = null;
    };
  }, [count, direction, label]);

  useEffect(() => {
    if (element.current && instance.current) {
      revealActivePage(element.current, instance.current);
    }
  }, [activePage]);

  return (
    <nav
      ref={element}
      className="mobile-bottom-nav swiper"
      aria-label={label}
      data-testid="mobile-bottom-nav"
      dir={direction}
      style={{ "--staff-mobile-tab-count": Math.max(1, count) } as CSSProperties}
    >
      <div className="swiper-wrapper">{children}</div>
    </nav>
  );
}

function revealActivePage(navigation: HTMLElement, swiper: Swiper) {
  const active = navigation.querySelector<HTMLElement>('[aria-current="page"]');
  const slide = active?.closest<HTMLElement>(".swiper-slide");
  if (!slide || !active) return;
  const bounds = navigation.getBoundingClientRect();
  const tab = active.getBoundingClientRect();
  if (tab.left < bounds.left || tab.right > bounds.right) {
    swiper.slideTo(swiper.slides.indexOf(slide), 0);
  }
}
