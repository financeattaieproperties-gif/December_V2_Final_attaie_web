type Token = (forceRefresh: boolean) => Promise<string | null>;
type Transport = (url: string, init: RequestInit) => Promise<Response>;
interface SessionLifecycle {
  isCurrent: () => boolean;
  invalidate: () => void;
}

export class CustomerApiError extends Error {
  constructor(readonly code: string, readonly status: number, readonly requestId?: string, message?: string) {
    super(message || code);
    this.name = 'CustomerApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE';
  body?: object;
  public?: boolean;
  signal?: AbortSignal;
}

export const customerApiBase = '/customer-api/v1';
export const customerId = (id: string) => encodeURIComponent(id);

export class CustomerApi {
  private readonly pendingKeys = new Map<string, string>();
  private readonly uploadKeys = new WeakMap<File, Map<string, string>>();

  constructor(
    private readonly getToken: Token,
    private readonly send: Transport = (url, options) => fetch(url, options),
    private readonly session?: SessionLifecycle,
  ) {}

  isSessionCurrent() {
    return this.session?.isCurrent() ?? true;
  }

  private checkSession(signal?: AbortSignal) {
    signal?.throwIfAborted();
    if (!this.isSessionCurrent()) throw new CustomerApiError('SESSION_CHANGED', 401);
  }

  private async headers(publicAccess: boolean, forceRefresh: boolean, signal?: AbortSignal) {
    const headers = new Headers({ Accept: 'application/json' });
    if (!publicAccess) {
      this.checkSession(signal);
      let token: string | null;
      try {
        token = await this.getToken(forceRefresh);
      } catch {
        this.checkSession(signal);
        throw new CustomerApiError('AUTH_UNAVAILABLE', 503);
      }
      this.checkSession(signal);
      if (!token) throw new CustomerApiError('SIGN_IN_REQUIRED', 401);
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  private async authorized<T>(publicAccess: boolean, signal: AbortSignal | undefined, send: (headers: Headers) => Promise<T>) {
    const request = async (forceRefresh: boolean) => {
      const result = await send(await this.headers(publicAccess, forceRefresh, signal));
      if (!publicAccess) this.checkSession(signal);
      return result;
    };
    try {
      return await request(false);
    } catch (error) {
      if (publicAccess || !this.invalidToken(error)) throw error;
      this.checkSession(signal);
    }
    try {
      return await request(true);
    } catch (error) {
      if (this.invalidToken(error) && !signal?.aborted && this.isSessionCurrent()) this.session?.invalidate();
      throw error;
    }
  }

  private invalidToken(error: unknown) {
    return error instanceof CustomerApiError && error.status === 401 && error.code === 'AUTH_INVALID';
  }

  private async exchange(path: string, options: RequestInit) {
    try {
      return await this.send(`${customerApiBase}${path}`, { ...options, cache: 'no-store', credentials: 'omit', redirect: 'error' });
    } catch (error) {
      if (options.signal?.aborted) throw error;
      throw new CustomerApiError('NETWORK_ERROR', 0);
    }
  }

  private async envelope<T>(response: Response): Promise<T> {
    const envelope = await response.json().catch(() => null);
    if (!response.ok || !envelope || !Object.hasOwn(envelope, 'data')) {
      throw new CustomerApiError(envelope?.error?.code || 'SERVICE_ERROR', response.status, envelope?.requestId, envelope?.error?.message);
    }
    return envelope.data as T;
  }

  private async write<T>(keys: Map<string, string>, signature: string, send: (key: string) => Promise<T>) {
    const key = keys.get(signature) || crypto.randomUUID();
    keys.set(signature, key);
    try {
      const data = await send(key);
      keys.delete(signature);
      return data;
    } catch (error) {
      if (error instanceof CustomerApiError && error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429) {
        keys.delete(signature);
      }
      throw error;
    }
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', signal, body } = options;
    const json = body === undefined ? undefined : JSON.stringify(body);
    const send = (key?: string) => this.authorized(!!options.public, signal, async headers => {
      if (json !== undefined) headers.set('Content-Type', 'application/json');
      if (key) headers.set('Idempotency-Key', key);
      return this.envelope<T>(await this.exchange(path, { method, headers, body: json, signal }));
    });
    if (method === 'GET') return send();
    return this.write(this.pendingKeys, `${method} ${path} ${json ?? ''}`, send);
  }

  async upload(file: File, purpose: UploadPurpose) {
    const form = new FormData();
    form.set('file', file);
    form.set('purpose', purpose);
    const keys = this.uploadKeys.get(file) || new Map<string, string>();
    this.uploadKeys.set(file, keys);
    return this.write<Upload>(keys, purpose, key => this.authorized(false, undefined, async headers => {
      headers.set('Idempotency-Key', key);
      return this.envelope<Upload>(await this.exchange('/uploads', { method: 'POST', headers, body: form }));
    }));
  }

  async download(id: string, signal?: AbortSignal) {
    return this.authorized(false, signal, async headers => {
      headers.set('Accept', '*/*');
      const response = await this.exchange(`/uploads/${customerId(id)}`, { headers, signal });
      if (!response.ok) return this.envelope<never>(response);
      return response.blob();
    });
  }
}

export type Language = 'en' | 'fa';
export type AccountType = 'individual' | 'company';
export type DealType = 'sale' | 'rent';
export type Category = 'villa' | 'apartment' | 'house' | 'commercial' | 'land';
export type ListingStatus = 'draft' | 'pending_review' | 'published' | 'changes_requested' | 'rejected' | 'sold' | 'rented' | 'withdrawn';
export type AgencyStatus = 'draft' | 'submitted' | 'approved' | 'changes_requested' | 'rejected';
export type UploadPurpose = 'listing_photo' | 'agency_tazkira' | 'agency_portrait' | 'agency_licence' | 'agency_registration';

export interface Page<T> { items: T[]; nextOffset: number | null }
export interface Policy { free: true; individualActiveLimit: number | null; intakeConfigured: boolean }
export interface Profile {
  uid: string; fullName: string; phone: string | null; email: string; emailVerified: boolean; accountType: AccountType;
  policy: Policy;
}
export interface Preferences { language: Language; notificationsEnabled: boolean }
export interface ListingFields {
  titleEn: string; titleDa: string; descriptionEn: string; descriptionDa: string;
  cityEn: string; cityDa: string; districtEn: string; districtDa: string;
  category: Category | ''; dealType: DealType | ''; price: string | null; currency: 'USD' | 'AFN'; areaSqm: string | null;
  beds: number | null; baths: number | null; floor: number | null; photoIds: string[];
}
export interface CatalogListing extends Omit<ListingFields, 'photoIds'> {
  id: string; status: ListingStatus; imageUrls: string[]; createdAt: string; updatedAt: string; publishedAt: string | null;
}
export interface OwnedListing extends CatalogListing, ListingFields { version: number; reviewNote: string | null }
export interface AgencyFields {
  businessName: string; registrationNo: string; businessAddress: string; representativeName: string;
  businessDetails: string; businessEmail: string; businessPhone: string;
  tazkiraId: string | null; portraitId: string | null; licenceId: string | null; registrationId?: string | null;
}
export interface Agency extends AgencyFields {
  id: string; status: AgencyStatus; version: number; reviewNote: string | null;
  history: { version: number; status: AgencyStatus; note: string | null; createdAt: string }[];
}
export interface Upload { id: string; purpose: UploadPurpose; mime: string; size: number; name: string; url: string; createdAt: string }
export interface Inquiry {
  id: string; listingId: string; listingTitle: string; direction: 'received' | 'sent'; senderName: string; senderPhone: string;
  message: string; status: string; createdAt: string; updatedAt: string;
}
export interface InquiryMessage { id: string; direction: 'buyer' | 'owner'; message: string; createdAt: string }
export interface InquiryDetail extends Inquiry { messages: Page<InquiryMessage> }
export interface Notification {
  id: string; kind: 'listing_review' | 'agency_review' | 'inquiry_received' | 'inquiry_reply';
  targetId: string; createdAt: string; readAt: string | null;
}
