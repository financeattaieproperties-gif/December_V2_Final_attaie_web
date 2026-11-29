import { useEffect, useRef, useState } from 'react';
import { FileCheck2, ImagePlus, Upload as UploadIcon, X } from 'lucide-react';
import { CustomerApiError, type UploadPurpose } from './api';
import { useSession } from './session';
import { Button, ErrorNotice, useMutation } from './ui';

const fileRules = {
  listing_photo: { mime: ['image/jpeg', 'image/png', 'image/webp'], mb: 5 },
  agency_portrait: { mime: ['image/jpeg', 'image/png'], mb: 5 },
  agency_tazkira: { mime: ['image/jpeg', 'image/png', 'application/pdf'], mb: 8 },
  agency_licence: { mime: ['image/jpeg', 'image/png', 'application/pdf'], mb: 8 },
  agency_registration: { mime: ['image/jpeg', 'image/png', 'application/pdf'], mb: 8 },
} satisfies Record<UploadPurpose, { mime: string[]; mb: number }>;

export function UploadControl({ purpose, label, onUpload, disabled, onBusyChange }: {
  purpose: UploadPurpose; label: string; onUpload: (id: string) => void; disabled?: boolean; onBusyChange?: (busy: boolean) => void;
}) {
  const { api, t } = useSession();
  const task = useMutation();
  const [pending, setPending] = useState<File>();
  const upload = (file: File) => void task.run(async () => {
    setPending(file);
    onBusyChange?.(true);
    try {
      const rules = fileRules[purpose];
      if (!file.size || file.size > rules.mb * 1024 * 1024 || (file.type && !rules.mime.includes(file.type))) {
        throw new CustomerApiError('INVALID_MEDIA', 415);
      }
      const result = await api.upload(file, purpose);
      onUpload(result.id);
      setPending(undefined);
    } finally { onBusyChange?.(false); }
  });
  const Icon = purpose === 'listing_photo' ? ImagePlus : UploadIcon;
  return <div className="c-upload-control">
    <label className={`ap-ui-secondary c-button c-file-button ${disabled || task.busy ? 'c-disabled' : ''}`}><Icon size={18} aria-hidden="true" /><span>{task.busy ? t('Working…') : label}</span>
      <input className="c-sr-only" type="file" accept={fileRules[purpose].mime.join(',')} disabled={disabled || task.busy} aria-label={label} onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) upload(file);
      }} />
    </label>
    <ErrorNotice error={pending && task.error} />
    {pending && !task.busy && <div className="c-actions"><Button onClick={() => upload(pending)} disabled={disabled}>{t('Retry upload')}</Button><Button onClick={() => setPending(undefined)}>{t('Discard failed upload')}</Button></div>}
  </div>;
}

export function PrivatePhoto({ id, onRemove, disabled }: { id: string; onRemove?: () => void; disabled?: boolean }) {
  const { api, t } = useSession();
  const [image, setImage] = useState<string>();
  const [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    api.download(id, controller.signal).then(blob => {
      if (controller.signal.aborted || !api.isSessionCurrent()) return;
      url = URL.createObjectURL(blob);
      setImage(url);
    }).catch(error => { if (!controller.signal.aborted) setError(error); });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [api, id, attempt]);
  return <div className="c-private-photo">
    {image ? <img src={image} alt={t('Photos')} /> : <div className="c-image-fallback">{error ? <ErrorNotice error={error} retry={() => { setError(undefined); setAttempt(value => value + 1); }} /> : t('Loading…')}</div>}
    {onRemove && <Button disabled={disabled} type="button" className="c-photo-remove" aria-label={t('Remove photo')} onClick={onRemove}><X size={18} aria-hidden="true" /></Button>}
  </div>;
}

export function DownloadEvidence({ id, name }: { id: string; name: string }) {
  const { api, t } = useSession();
  const task = useMutation();
  const active = useRef<AbortController>(null);
  useEffect(() => () => active.current?.abort(), [api, id]);
  return <div className="c-evidence-download"><Button disabled={task.busy} onClick={() => void task.run(async () => {
    const controller = new AbortController();
    active.current = controller;
    try {
      const blob = await api.download(id, controller.signal);
      if (controller.signal.aborted || !api.isSessionCurrent()) return;
      const reference = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const extension: Record<string, string> = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
      link.href = reference;
      link.download = `${name}${extension[blob.type] || ''}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(reference), 30_000);
    } catch (error) {
      if (!controller.signal.aborted && api.isSessionCurrent()) throw error;
    } finally {
      if (active.current === controller) active.current = null;
    }
  })}><FileCheck2 size={17} aria-hidden="true" />{t(task.busy ? 'Working…' : 'Download file')}</Button><ErrorNotice error={task.error} /></div>;
}
