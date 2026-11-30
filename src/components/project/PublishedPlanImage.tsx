import { useEffect, useState, type ImgHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';

/** Render only uploaded plan media; missing or failed media has an explicit state. */
export function PublishedPlanImage({ src, alt, className, style, missingLabel, ...imageProps }: ImgHTMLAttributes<HTMLImageElement> & { missingLabel?: string }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return <div role="img" aria-label={missingLabel || t('unitInventory.noPlan')} className={className} style={style}><span className="block p-4 text-sm text-center">{missingLabel || t('unitInventory.noPlan')}</span></div>;
  return <img {...imageProps} src={src} alt={alt} className={className} style={style} onError={() => setFailed(true)} />;
}
