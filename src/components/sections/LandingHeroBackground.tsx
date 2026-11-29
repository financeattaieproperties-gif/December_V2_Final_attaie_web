import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getPublishedVisualConfig } from '../../lib/visualConfigService';
import stitchHeroImg from '../../assets/images/stitch_hero_kabul_panorama.jpg';
import type { LandingHeroConfig } from '../../../shared/visual-config';

export const LandingHeroBackground: React.FC = () => {
  const { t } = useTranslation();
  const [heroConfig, setHeroConfig] = useState<LandingHeroConfig | null>(null);

  useEffect(() => {
    let active = true;
    getPublishedVisualConfig().then((cfg) => {
      if (active && cfg?.landingHero) {
        setHeroConfig(cfg.landingHero);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const activeImageUrl = heroConfig?.imageUrl || stitchHeroImg;
  const focalX = heroConfig?.focalPoint?.x ?? 0.85; // default object-right-top
  const focalY = heroConfig?.focalPoint?.y ?? 0.15;

  return (
    <div className="site-hero-photo">
      <img
        src={activeImageUrl}
        alt={t('landing.heroPhoto')}
        fetchPriority="high"
        style={{
          objectPosition: `${(focalX * 100).toFixed(1)}% ${(focalY * 100).toFixed(1)}%`,
        }}
      />
    </div>
  );
};

export default LandingHeroBackground;
