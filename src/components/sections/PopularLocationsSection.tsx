import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { SectionHeader } from '../ui/SectionHeader';
const wazirAkbarKhanAttachedImg = '/assets/aistudio/image_2026-11-07_145116957_784694df.png';
const shahrENawAttachedImg = '/assets/aistudio/images__3__ba0d2d31.jpg';
const karte4AttachedImg = '/assets/aistudio/image_012cf284.png';
const taimaniAttachedImg = '/assets/aistudio/F4_13_-_Photo_552c711f.jpg';

const MotionLink = motion.create(Link);

interface District {
  searchKey: string;
  nameKey: string;
  subtitleKey: string;
  landmark: string;
  image: string;
}

const DISTRICTS: District[] = [
  {
    searchKey: 'Wazir Akbar Khan',
    nameKey: 'locations.wakName',
    subtitleKey: 'locations.wakSubtitle',
    landmark: 'Wazir Akbar Khan & Bibi Mahro Hill, Kabul',
    image: wazirAkbarKhanAttachedImg,
  },
  {
    searchKey: 'Shahr-e-Naw',
    nameKey: 'locations.snName',
    subtitleKey: 'locations.snSubtitle',
    landmark: 'Shahr-e-Naw Skyline & Commercial Core, Kabul',
    image: shahrENawAttachedImg,
  },
  {
    searchKey: 'Karte 4',
    nameKey: 'locations.k4Name',
    subtitleKey: 'locations.k4Subtitle',
    landmark: 'Karte 4 Residential & Cultural District, Kabul',
    image: karte4AttachedImg,
  },
  {
    searchKey: 'Taimani',
    nameKey: 'locations.taimaniName',
    subtitleKey: 'locations.taimaniSubtitle',
    landmark: 'Project Taimani Residential Blocks, Kabul',
    image: taimaniAttachedImg,
  },
];

export const PopularLocationsSection = () => {
  const { t } = useTranslation();

  return (
    <section className="section-padding" style={{ background: 'var(--color-brand-cream)' }}>
      <div className="container-custom">
        <SectionHeader
          eyebrow={t('locations.eyebrow')}
          title={t('locations.title')}
          subtitle={t('locations.subtitle')}
          cta={{ label: t('locations.cta'), href: '/properties' }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {DISTRICTS.map((d, i) => (
            <MotionLink
              key={d.searchKey}
              to={`/properties?search=${encodeURIComponent(d.searchKey)}`}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -6 }}
              className="ap-ui-panel group flex flex-col overflow-hidden hover:border-brand-gold transition-colors"
            >
              <div className="aspect-[1.62] overflow-hidden bg-brand-cream">
                <img
                  src={d.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="flex items-start justify-between gap-3 p-4">
                <div>
                  <p className="font-heading font-bold text-brand-navy text-lg leading-tight">{t(d.nameKey)}</p>
                  <p className="mt-1 text-neutral-600 text-xs">{t(d.subtitleKey)}</p>
                </div>
                <ArrowUpRight size={20} className="shrink-0 text-brand-navy rtl:-scale-x-100" aria-hidden="true" />
              </div>
            </MotionLink>
          ))}
        </div>
      </div>
    </section>
  );
};


