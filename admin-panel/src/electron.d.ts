export type ImageDialogResult = {
  fileBuffer: string;
  mimeType: string;
  fileName: string;
} | null;

export interface VaultBridgeRequest {
  id: string;
  url: string;
  method: string;
  contentType: string | null;
  csrf: string | null;
  body?: ArrayBuffer;
}

export interface VaultBridgeResponse {
  status: number;
  contentType: string;
  body: ArrayBuffer;
}

interface ElectronAPI {
  readonly isElectron: true;
  readonly platform: NodeJS.Platform;

  minimize: () => void;
  maximize: () => void;
  close: () => void;
  isMaximized: () => Promise<boolean>;

  onMaximizeChange: (cb: (maximized: boolean) => void) => () => void;
  onNavigate: (cb: (path: string) => void) => () => void;

  openImageDialog: () => Promise<ImageDialogResult>;
  notify: (title: string, body: string) => Promise<void>;
  getVersion: () => Promise<string>;
  openExternal: (url: string) => Promise<void>;
  vaultRequest: (request: VaultBridgeRequest) => Promise<VaultBridgeResponse>;
  cancelVaultRequest: (id: string) => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
