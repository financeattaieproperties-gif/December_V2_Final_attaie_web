import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Maximize2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type Swiper from 'swiper';
import { mountSwipeNavigation } from '../../../packages/customer-design-system/interactions.mjs';

interface Props {
  images: string[];
  alt: string;
}

interface GallerySlidesProps extends Props {
  active: number;
  onChange: (index: number) => void;
  fullscreen?: boolean;
}

function GallerySlides({ images, alt, active, onChange, fullscreen = false }: GallerySlidesProps) {
  const { t, i18n } = useTranslation();
  const slidesRef = useRef<HTMLDivElement>(null);
  const swiperRef = useRef<Swiper | null>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    const clearNavigation = mountSwipeNavigation(slidesRef.current, {
      slidesPerView: 1,
      spaceBetween: 0,
      freeMode: false,
      mousewheel: false,
      a11y: false,
      observer: false,
      observeParents: false,
      initialSlide: activeRef.current,
      on: {
        init: (swiper: Swiper) => { swiperRef.current = swiper; },
        slideChange: (swiper: Swiper) => onChange(swiper.activeIndex),
      },
    });
    return () => {
      clearNavigation();
      swiperRef.current = null;
    };
  }, [images, i18n.language, onChange]);

  useEffect(() => {
    activeRef.current = active;
    const swiper = swiperRef.current;
    if (swiper && swiper.activeIndex !== active) swiper.slideTo(active, undefined, false);
  }, [active]);

  return (
    <div ref={slidesRef} className="ap-swipe-navigation site-gallery-slides">
      <div className="swiper-wrapper">
        {images.map((src, index) => (
          <div key={`${src}-${index}`} className="swiper-slide" aria-hidden={index !== active}>
            <img
              src={src}
              alt={`${alt} — ${t('propertyGallery.position', { number: index + 1, total: images.length })}`}
              referrerPolicy="no-referrer"
              loading={index === active || fullscreen ? 'eager' : 'lazy'}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ImageGallery({ images, alt }: Props) {
  const { t, i18n } = useTranslation();
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selected = Math.min(active, images.length - 1);
  const hasMultiple = images.length > 1;
  const isRtl = i18n.dir() === 'rtl';

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (lightbox && dialog && !dialog.open) dialog.showModal();
  }, [lightbox]);

  if (!images.length) return null;

  const go = (step: number) => setActive((index) => Math.max(0, Math.min(index + step, images.length - 1)));
  const handleArrows = (event: React.KeyboardEvent) => {
    if (!hasMultiple || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    go((event.key === 'ArrowRight') === !isRtl ? 1 : -1);
  };

  const navButtons = (
    <div className="site-gallery-controls" role="group" aria-label={t('propertyGallery.navigation')}>
      <button type="button" disabled={selected === 0} onClick={() => go(-1)} aria-label={t('propertyGallery.previous')}>
        <ArrowLeft size={20} className="rtl:rotate-180" aria-hidden="true" />
      </button>
      <span aria-live="polite">{selected + 1} / {images.length}</span>
      <button type="button" disabled={selected === images.length - 1} onClick={() => go(1)} aria-label={t('propertyGallery.next')}>
        <ArrowRight size={20} className="rtl:rotate-180" aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div className="container-custom site-gallery">
      <div className="site-gallery-frame" onKeyDown={handleArrows}>
        <GallerySlides images={images} alt={alt} active={selected} onChange={setActive} />
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setLightbox(true)}
          aria-label={t('propertyGallery.open')}
          className="ap-ui-secondary site-gallery-expand"
        >
          <Maximize2 size={16} aria-hidden="true" />
          <span>{t('propertyGallery.fullscreen')}</span>
        </button>
        {hasMultiple && navButtons}
      </div>

      {hasMultiple && (
        <div className="site-gallery-thumbnails" aria-label={t('propertyGallery.navigation')} role="group" onKeyDown={handleArrows}>
          {images.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={t('propertyGallery.view', { number: index + 1 })}
              aria-pressed={index === selected}
            >
              <img src={src} alt="" referrerPolicy="no-referrer" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        className="site-gallery-dialog"
        aria-label={t('propertyGallery.title')}
        onKeyDown={handleArrows}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onClose={() => {
          setLightbox(false);
          triggerRef.current?.focus();
        }}
      >
        {lightbox && (
          <motion.div className="site-gallery-fullscreen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
            <div className="site-gallery-dialog-header">
              <h2>{alt}</h2>
              <button type="button" className="ap-ui-secondary" aria-label={t('propertyGallery.close')} onClick={() => dialogRef.current?.close()}>
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <GallerySlides images={images} alt={alt} active={selected} onChange={setActive} fullscreen />
            {hasMultiple && navButtons}
          </motion.div>
        )}
      </dialog>
    </div>
  );
}
