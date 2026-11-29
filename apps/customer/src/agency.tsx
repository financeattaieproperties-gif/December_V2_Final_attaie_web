import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, FileCheck2 } from 'lucide-react';
import { CustomerApiError, type Agency, type AgencyFields, type UploadPurpose } from './api';
import { VerificationRequired } from './auth';
import { type TextKey } from './i18n';
import { useSession } from './session';
import { ActionLink, Busy, Button, Empty, ErrorNotice, Field, Header, Status, TextArea, dateLabel, useMutation, useRead } from './ui';
import { DownloadEvidence, UploadControl } from './uploads';

const draftDefaults: AgencyFields = {
  businessName: '', registrationNo: '', businessAddress: '', representativeName: '', businessDetails: '', businessEmail: '', businessPhone: '',
  registrationId: null, tazkiraId: null, portraitId: null, licenceId: null,
};

const steps = [ ['details', 'Company details'], ['contacts', 'Company contacts'], ['documents', 'Evidence documents'] ] as const;
const fields = [
  { id: 'registrationId', purpose: 'agency_registration', label: 'Company registration', required: false },
  { id: 'licenceId', purpose: 'agency_licence', label: 'Business licence', required: true },
  { id: 'tazkiraId', purpose: 'agency_tazkira', label: 'Representative Tazkira', required: true },
  { id: 'portraitId', purpose: 'agency_portrait', label: 'Representative portrait', required: true },
] as const satisfies { id: keyof AgencyFields; purpose: UploadPurpose; label: TextKey; required: boolean }[];

function getDraft(record?: Agency | null): AgencyFields {
  if (!record) return draftDefaults;
  return Object.fromEntries(Object.entries(draftDefaults).map(([key, fallback]) => [key, record[key as keyof AgencyFields] ?? fallback])) as unknown as AgencyFields;
}

export function AgencyPage() {
  const { stage } = useParams();
  const { t, profile } = useSession();
  const source = useRead<Agency | null>(profile?.accountType === 'company' ? '/agency' : null);
  const stepIndex = steps.findIndex(([key]) => key === stage);
  const isCorrection = stage === 'corrections';
  const status = source.data?.status;
  const canEdit = !status || status === 'draft' || status === 'changes_requested' || status === 'rejected';
  const edit = canEdit && (isCorrection || stepIndex !== -1);
  return <div className="c-page"><Header title={t(isCorrection ? 'Correct application' : 'Company verification')} back={edit ? '/agency/status' : '/dashboard'} />
    {profile?.accountType !== 'company' && <Empty title="Use a company account to submit company verification." />}
    {source.pending && <Busy />}<ErrorNotice error={source.error} retry={source.reload} />
    {source.data !== undefined && (edit ? <AgencyEditor key={`${source.data?.id ?? 'new'}:${source.data?.version ?? 0}`} account={source.data} step={isCorrection ? 0 : stepIndex} reload={source.reload} isCorrection={isCorrection} /> : <AgencyStatusPanel account={source.data} />)}
  </div>;
}

function AgencyStatusPanel({ account }: { account: Agency | null }) {
  const { language, t } = useSession();
  if (!account) return <Empty title="No application submitted yet." action={<ActionLink to="/agency/details" primary>{t('Start application')}</ActionLink>} />;
  return <div className="c-dashboard-grid"><section className="ap-ui-panel c-status-panel"><div className="c-section-heading"><h2>{t('Verification status')}</h2><Status status={account.status} /></div><p dir="auto"><strong>{account.businessName}</strong></p>
    {account.reviewNote && <div className="c-callout"><div><strong>{t('Review note')}</strong><p dir="auto" className="c-preline">{account.reviewNote}</p></div></div>}
    {account.status === 'draft' && <ActionLink to="/agency/details" primary>{t('Continue application')}</ActionLink>}
    {(account.status === 'changes_requested' || account.status === 'rejected') && <ActionLink to="/agency/corrections" primary>{t('Correct application')}</ActionLink>}
    {fields.some(field => account[field.id]) && <><h3>{t('Evidence documents')}</h3><ul className="c-evidence-list">{fields.map(field => account[field.id] && <li key={field.id}><span>{t(field.label)}</span><DownloadEvidence name={t(field.label)} id={account[field.id]!} /></li>)}</ul></>}
  </section><section className="ap-ui-panel c-dashboard-section"><h2>{t('Submission history')}</h2>
    {account.history.length === 0 && <p className="c-muted">{t('No application submitted yet.')}</p>}
    <ol className="c-history">{account.history.map((event, index) => <li key={`${event.version}:${index}`}><Status status={event.status} /><time dateTime={event.createdAt}>{dateLabel(event.createdAt, language)}</time>{event.note && <p dir="auto" className="c-preline">{event.note}</p>}</li>)}</ol>
  </section></div>;
}

function AgencyEditor({ account, step, reload, isCorrection }: { account: Agency | null; step: number; reload: () => void; isCorrection: boolean }) {
  const { api, profile, user, verified, t } = useSession();
  const navigate = useNavigate();
  const [draft, setDraft] = useState(() => getDraft(account));
  const [record, setRecord] = useState(account);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const mutation = useMutation();
  const disabled = uploading || mutation.busy;
  const dirty = !record || JSON.stringify(draft) !== JSON.stringify(getDraft(record));
  const complete = !!(draft.businessName.trim() && draft.businessAddress.trim() && draft.representativeName.trim() && draft.businessDetails.trim() && fields.every(field => !field.required || draft[field.id]));
  const set = <Key extends keyof AgencyFields>(key: Key, value: AgencyFields[Key]) => { setDraft(previous => ({ ...previous, [key]: value })); setSaved(false); };
  const goTo = (index: number) => navigate(`/agency/${steps[index][0]}`, { replace: true });
  const save = (next?: number) => void mutation.run(async () => {
    const result = dirty ? await api.request<Agency>('/agency', { method: 'PUT', body: { ...draft, version: record?.version ?? 0 } }) : record;
    setRecord(result);
    setDraft(getDraft(result));
    setSaved(true);
    if (next !== undefined) goTo(next);
  });
  const submit = () => void mutation.run(async () => {
    if (!record || dirty) return;
    await api.request('/agency/submit', { method: 'POST', body: { version: record.version } });
    navigate('/agency/status', { replace: true });
    reload();
  });

  const input = (key: 'businessName' | 'registrationNo' | 'representativeName' | 'businessEmail' | 'businessPhone', label: TextKey, options: { type?: string; maxLength?: number; dir?: 'ltr' | 'auto' } = {}) => <Field label={t(label)} value={draft[key]} disabled={disabled} onChange={event => set(key, event.target.value)} maxLength={160} dir="auto" {...options} />;

  return <div className="c-editor"><ol className="c-step-list" aria-label={t('Company verification')}>{steps.map(([, label], index) => <li key={label} aria-current={step === index ? 'step' : undefined}><span>{index + 1}</span>{t(label)}</li>)}</ol>
    <form className="ap-ui-panel c-editor-form c-form" onSubmit={event => { event.preventDefault(); save(step < steps.length - 1 ? step + 1 : undefined); }}>
      <h2>{t(steps[step][1])}</h2>
      {isCorrection && account?.reviewNote && <div className="c-callout"><div><strong>{t('Review note')}</strong><p dir="auto">{account.reviewNote}</p></div></div>}
      {step === 0 && <><div className="c-form-grid">{input('businessName', 'Business name', { maxLength: 180 })}{input('registrationNo', 'Registration number', { maxLength: 80 })}</div>
        <TextArea label={t('Business address')} value={draft.businessAddress} onChange={event => set('businessAddress', event.target.value)} disabled={disabled} maxLength={400} dir="auto" />
        <TextArea label={t('Business background')} value={draft.businessDetails} onChange={event => set('businessDetails', event.target.value)} disabled={disabled} maxLength={4000} dir="auto" />
      </>}
      {step === 1 && <><div className="c-account-contact"><h3>{t('Account contact')}</h3><p dir="auto">{profile?.fullName}</p><p dir="ltr">{user?.email}</p>{profile?.phone && <p dir="ltr">{profile.phone}</p>}
        {verified && <span className="c-status ap-ui-status-positive"><BadgeCheck size={16} aria-hidden="true" />{t('Email verified')}</span>} <Link className="c-text-link" to="/profile">{t('Open account settings')}</Link></div>
        {input('representativeName', 'Company representative', { maxLength: 150 })}<div className="c-form-grid">{input('businessEmail', 'Business email', { type: 'email', dir: 'ltr' })}{input('businessPhone', 'Business phone', { type: 'tel', maxLength: 24, dir: 'ltr' })}</div>
      </>}
      {step === 2 && <>{!verified && <VerificationRequired />}<ul className="c-evidence-list">{fields.map(field => {
        const id = draft[field.id];
        return <li key={field.id}><div><strong>{t(field.label)}{field.required && ' *'}</strong><small>{t(field.id === 'portraitId' ? 'JPEG or PNG, up to 5 MB.' : 'PDF, JPEG or PNG, up to 8 MB.')}</small></div>
          {id && <div className="c-evidence-file"><span className="c-status ap-ui-status-positive"><FileCheck2 size={15} aria-hidden="true" />{t('Uploaded')}</span><DownloadEvidence name={t(field.label)} id={id} /></div>}
          {verified && <div className="c-evidence-file"><UploadControl purpose={field.purpose} label={t(id ? 'Replace file' : 'Upload file')} onUpload={uploaded => set(field.id, uploaded)} disabled={disabled} onBusyChange={setUploading} />{id && <Button disabled={disabled} onClick={() => set(field.id, null)}>{t('Remove file')}</Button>}</div>}
        </li>;
      })}</ul>{!complete && <p className="c-callout">{t('Complete the required company details and upload the licence, Tazkira and portrait.')}</p>}</>}
      <ErrorNotice error={mutation.error} />{saved && <p role="status" className="c-success">{t('Draft saved.')}</p>}
      {mutation.error instanceof CustomerApiError && mutation.error.code === 'VERSION_CONFLICT' && <Button onClick={reload}>{t('Reload record')}</Button>}
      <div className="c-form-actions">{step > 0 && <Button disabled={disabled} onClick={() => goTo(step - 1)}>{t('Back')}</Button>}<Button disabled={disabled} onClick={event => { if (event.currentTarget.form?.reportValidity()) save(); }}>{t('Save draft')}</Button>
        {step < steps.length - 1 ? <Button type="submit" primary disabled={disabled}>{t(mutation.busy ? 'Working…' : 'Continue')}</Button> : <Button primary disabled={disabled || dirty || !complete || !verified} onClick={submit}>{t(mutation.busy ? 'Working…' : 'Submit application')}</Button>}
      </div>
    </form>
  </div>;
}
