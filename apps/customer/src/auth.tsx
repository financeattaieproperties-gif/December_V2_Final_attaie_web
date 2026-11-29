import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Building2, MailCheck, UserRound } from 'lucide-react';
import { createUserWithEmailAndPassword, GoogleAuthProvider, reload, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { type AccountType, type Profile } from './api';
import { customerAuth, useSession } from './session';
import { ActionLink, Busy, Button, ErrorNotice, Field, Header, useMutation } from './ui';

const legalReturn = (state: unknown): string => {
  if (!state || typeof state !== 'object' || !('returnTo' in state) || typeof state.returnTo !== 'string') return '/dashboard';
  const path = state.returnTo;
  return /^\/(?:$|(?:search|results|filters|properties|saved|dashboard|listings|agency|inquiries|notifications|profile)(?:[/?#]|$))/.test(path) && !path.includes('\\') ? path : '/dashboard';
};

export function RequireAccount({ children }: { children: ReactNode }) {
  const { authReady, user, profile, profileError, reloadProfile } = useSession();
  const location = useLocation();
  const state = { returnTo: `${location.pathname}${location.search}` };
  if (!authReady) return <Busy />;
  if (!user) return <Navigate to="/login" replace state={state} />;
  if (profileError) return <ErrorNotice error={profileError} retry={() => { void reloadProfile().catch(() => {}); }} />;
  if (profile === undefined) return <Busy />;
  if (!profile) return <Navigate to="/account-type" replace state={state} />;
  return children;
}

export function VerificationRequired() {
  const { t } = useSession();
  const location = useLocation();
  return <div className="c-callout"><MailCheck size={19} aria-hidden="true" /><div><strong>{t('Verify your email to continue.')}</strong><p>{t('Email verification is required to upload files, submit an application or listing, and send messages.')}</p><ActionLink to="/verify" state={{ returnTo: `${location.pathname}${location.search}` }}>{t('Verify your email')}</ActionLink></div></div>;
}

function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  return <div className="c-auth"><section className="ap-ui-panel c-auth-panel"><Header title={title} />{children}</section></div>;
}

export function SignIn({ mode }: { mode: 'sign-in' | 'create-account' | 'reset' }) {
  const { user, authReady, profile, profileError, reloadProfile, t } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const mutation = useMutation();
  const [resetRequested, setResetRequested] = useState(false);
  const creating = mode === 'create-account';
  const resetting = mode === 'reset';
  const target = legalReturn(location.state);
  const routeState = { returnTo: target };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email')).trim();
    const password = String(fields.get('password') || '');
    void mutation.run(async () => {
      if (resetting) {
        try { await sendPasswordResetEmail(customerAuth, email); }
        catch (error) { if (!(error && typeof error === 'object' && 'code' in error && error.code === 'auth/user-not-found')) throw error; }
        setResetRequested(true);
      } else if (creating) {
        await createUserWithEmailAndPassword(customerAuth, email, password);
        navigate('/verify', { replace: true, state: routeState });
      } else {
        await signInWithEmailAndPassword(customerAuth, email, password);
        navigate(target, { replace: true });
      }
    });
  };

  const google = () => void mutation.run(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(customerAuth, provider);
    navigate(target, { replace: true });
  });

  if (!authReady) return <Busy />;
  if (user && !resetting) {
    if (profileError) return <ErrorNotice error={profileError} retry={() => { void reloadProfile().catch(() => {}); }} />;
    if (creating) return <Navigate to="/verify" replace state={routeState} />;
    if (profile === undefined) return <Busy />;
    return <Navigate to={profile ? target : '/account-type'} replace state={routeState} />;
  }
  const title = t(resetting ? 'Reset password' : creating ? 'Create account' : 'Sign in');
  return <AuthFrame title={title}>
    {resetRequested ? <p className="c-success" role="status">{t('If an account exists for this email, a reset link has been sent.')}</p> : <form className="c-form" onSubmit={submit}>
      <Field label={t('Email address')} type="email" name="email" autoComplete="email" required dir="ltr" />
      {!resetting && <Field label={t('Password')} type="password" minLength={creating ? 6 : undefined} name="password" autoComplete={creating ? 'new-password' : 'current-password'} required dir="ltr" />}
      {!creating && !resetting && <Link className="c-text-link c-inline-end" to="/reset-password" state={routeState}>{t('Forgot password?')}</Link>}
      <ErrorNotice error={mutation.error} />
      <Button type="submit" primary disabled={mutation.busy}>{mutation.busy ? t('Working…') : resetting ? t('Send reset link') : title}</Button>
    </form>}
    {!resetting && <Button className="c-google" onClick={google} disabled={mutation.busy}>{t('Continue with Google')}</Button>}
    <p className="c-auth-switch">{!resetting && t(creating ? 'Already have an account?' : 'New to Attaie Properties?')}{' '}<Link className="c-text-link" to={creating || resetting ? '/login' : '/register'} state={routeState}>{t(resetting ? 'Back to sign in' : creating ? 'Sign in' : 'Create account')}</Link></p>
  </AuthFrame>;
}

export function VerifyEmail() {
  const { authReady, user, profile, verified, reloadProfile, t } = useSession();
  const mutation = useMutation();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [message, setMessage] = useState<'Verification email sent.' | 'Your email is still unverified.'>();
  const target = legalReturn(state);
  if (!authReady) return <Busy />;
  if (!user) return <Navigate to="/login" replace state={{ returnTo: target }} />;
  const continueTo = (next: Profile | null | undefined) => navigate(next ? target : '/account-type', { replace: true, state: { returnTo: target } });
  const send = () => void mutation.run(async () => {
    setMessage(undefined);
    await sendEmailVerification(user);
    setMessage('Verification email sent.');
  });
  const check = () => void mutation.run(async () => {
    setMessage(undefined);
    await reload(user);
    await user.getIdToken(true);
    if (user.emailVerified) continueTo(await reloadProfile());
    else setMessage('Your email is still unverified.');
  });
  return <AuthFrame title={t('Verify your email')}>
    <p dir="ltr" className="c-identity-email">{user.email}</p>
    {verified ? <p className="c-success" role="status">{t('Email verified')}</p> : <><p>{t('Open the verification link sent to your email, then return here.')}</p><p>{t('Email verification is required to upload files, submit an application or listing, and send messages.')}</p></>}
    {message && <p role="status">{t(message)}</p>}
    <ErrorNotice error={mutation.error} />
    <div className="c-form-actions">{verified ? <Button primary onClick={() => continueTo(profile)}>{t('Continue')}</Button> : <><Button primary disabled={mutation.busy} onClick={send}>{t('Send verification email')}</Button><Button disabled={mutation.busy} onClick={check}>{t('I verified my email')}</Button><Button disabled={mutation.busy} onClick={() => continueTo(profile)}>{t('Continue')}</Button></>}</div>
  </AuthFrame>;
}

export function ChooseAccount() {
  const { authReady, user, profile, profileError, reloadProfile, setProfile, api, language, t } = useSession();
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const mutation = useMutation();
  const { state } = useLocation();
  const navigate = useNavigate();
  const target = legalReturn(state);
  if (!authReady) return <Busy />;
  if (!user) return <Navigate to="/register" replace state={{ returnTo: target }} />;
  if (profileError) return <ErrorNotice error={profileError} retry={() => { void reloadProfile().catch(() => {}); }} />;
  if (profile === undefined) return <Busy />;
  if (profile) return <Navigate to={target} replace />;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void mutation.run(async () => {
      const profile = await api.request<Profile>('/profile', { method: 'PUT', body: { accountType, fullName: String(form.get('fullName')).trim(), phone: String(form.get('phone')).trim() } });
      await api.request('/preferences', { method: 'PUT', body: { language } }).catch(() => {});
      setProfile(profile);
      navigate(target, { replace: true });
    });
  };
  return <AuthFrame title={t('Account type')}><form className="c-form" onSubmit={submit}>
    <fieldset className="c-account-types"><legend className="c-sr-only">{t('Account type')}</legend>{(['individual', 'company'] as const).map(type => {
      const Icon = type === 'individual' ? UserRound : Building2;
      return <label key={type} className="c-account-option"><input type="radio" name="accountType" value={type} checked={accountType === type} onChange={() => setAccountType(type)} /><Icon size={22} aria-hidden="true" /><span><strong>{t(type === 'individual' ? 'Individual' : 'Company')}</strong><small>{t(type === 'individual' ? 'List property in your own name.' : 'List properties as a real estate company after verification.')}</small></span></label>;
    })}</fieldset>
    <Field label={t('Full name')} name="fullName" autoComplete="name" defaultValue={user.displayName || ''} required maxLength={120} />
    <Field label={t('Contact phone')} name="phone" type="tel" autoComplete="tel" maxLength={24} dir="ltr" />
    <ErrorNotice error={mutation.error} /><Button type="submit" primary disabled={mutation.busy}>{t(mutation.busy ? 'Working…' : 'Continue')}</Button>
    <Button className="c-signout-alternate" disabled={mutation.busy} onClick={() => void mutation.run(async () => { await signOut(customerAuth); navigate('/login', { replace: true }); })}>{t('Use another account')}</Button>
  </form></AuthFrame>;
}
