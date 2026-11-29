import {
  app,
  BrowserWindow,
  ipcMain,
  Tray,
  Menu,
  nativeImage,
  dialog,
  Notification,
  shell,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
} from 'electron';
import { join } from 'path';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { pathToFileURL } from 'url';
import type { VaultBridgeRequest, VaultBridgeResponse } from '../../src/electron';

// ── Window state persistence ──────────────────────────────────────────────────
const stateFile = join(app.getPath('userData'), 'window-state.json');

interface WindowState {
  x?: number;
  y?: number;
  width: number;
  height: number;
  maximized: boolean;
}

function loadWindowState(): WindowState {
  try {
    if (existsSync(stateFile)) {
      return JSON.parse(readFileSync(stateFile, 'utf-8'));
    }
  } catch { /* ignore */ }
  return { width: 1300, height: 820, maximized: false };
}

function saveWindowState(win: BrowserWindow) {
  try {
    const bounds = win.getBounds();
    const state: WindowState = {
      ...bounds,
      maximized: win.isMaximized(),
    };
    writeFileSync(stateFile, JSON.stringify(state));
  } catch { /* ignore */ }
}

// ── Single instance lock ──────────────────────────────────────────────────────
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

// ── Globals ───────────────────────────────────────────────────────────────────
let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
const isDev = !app.isPackaged;

// ── Tray icon (inline 16×16 PNG, gold "A") ───────────────────────────────────
const TRAY_ICON_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAoklEQVQ4T2NkIBIwEqmPgWoGHPj/' +
  'fxsDA8M2BgaGk0D8nxgNQxoYGBh2MjAwlJKqgYGBgeH///+JBLQxMDAcJEYzA8MB/f//zxPS' +
  'QBCgugFkACMDAwMDiQaQYADFDSBBA5INoLgBJGhA0gYUNyBpA4obUNSAogYUNSBpA4obUNQA' +
  'ZQNKGlDUgKIGJG1AcQOKGlDUgGQDShpQ1ICiBiRtAADHVxMRkFMHeAAAAABJRU5ErkJggg==';

function createTray(win: BrowserWindow) {
  const icon = nativeImage.createFromDataURL(`data:image/png;base64,${TRAY_ICON_B64}`);
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('Attaie Admin');

  const menu = Menu.buildFromTemplate([
    {
      label: 'Show / Hide',
      click: () => {
        if (win.isVisible()) win.hide();
        else { win.show(); win.focus(); }
      },
    },
    { type: 'separator' },
    { label: 'Quit Attaie Admin', click: () => app.quit() },
  ]);

  tray.setContextMenu(menu);
  tray.on('double-click', () => { win.show(); win.focus(); });
}

// ── Native app menu ────────────────────────────────────────────────────────────
function buildAppMenu(win: BrowserWindow) {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        ...(isDev ? [{ role: 'toggleDevTools' as const }] : []),
        { type: 'separator' },
        { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        {
          label: 'Minimize',
          accelerator: 'CmdOrCtrl+M',
          click: () => win.minimize(),
        },
        {
          label: 'Toggle Maximize',
          accelerator: 'CmdOrCtrl+Shift+M',
          click: () => win.isMaximized() ? win.unmaximize() : win.maximize(),
        },
        { type: 'separator' },
        {
          label: 'Navigate to Properties',
          accelerator: 'CmdOrCtrl+1',
          click: () => win.webContents.send('menu:navigate', '/properties'),
        },
        {
          label: 'Navigate to Projects',
          accelerator: 'CmdOrCtrl+2',
          click: () => win.webContents.send('menu:navigate', '/projects'),
        },
        {
          label: 'Navigate to Leads',
          accelerator: 'CmdOrCtrl+3',
          click: () => win.webContents.send('menu:navigate', '/leads'),
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ── IPC Handlers ──────────────────────────────────────────────────────────────
function registerIPC(win: BrowserWindow) {
  // Window controls
  ipcMain.on('win:minimize', () => win.minimize());
  ipcMain.on('win:maximize', () => {
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  });
  ipcMain.on('win:close', () => win.close());
  ipcMain.handle('win:is-maximized', () => win.isMaximized());

  // Native image file dialog
  ipcMain.handle('dialog:open-image', async () => {
    const result = await dialog.showOpenDialog(win, {
      title: 'Select Property Image',
      properties: ['openFile'],
      filters: [
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] },
      ],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const filePath = result.filePaths[0];
    const { readFileSync: read } = await import('fs');
    const buf = read(filePath);
    const ext = filePath.split('.').pop()?.toLowerCase() ?? 'jpg';
    const mimeMap: Record<string, string> = {
      jpg: 'image/jpeg', jpeg: 'image/jpeg',
      png: 'image/png', webp: 'image/webp', gif: 'image/gif',
    };
    const { basename } = await import('path');
    return {
      fileBuffer: buf.toString('base64'),
      mimeType: mimeMap[ext] ?? 'image/jpeg',
      fileName: basename(filePath),
    };
  });

  // OS notification
  ipcMain.handle('notify', (_e, { title, body }: { title: string; body: string }) => {
    if (Notification.isSupported()) {
      new Notification({ title, body, silent: false }).show();
    }
  });

  // App version
  ipcMain.handle('app:version', () => app.getVersion());

  // Open external links
  ipcMain.handle('open:external', (_e, url: string) => shell.openExternal(url));

  // Maximize change events → renderer
  win.on('maximize',   () => win.webContents.send('win:maximize-change', true));
  win.on('unmaximize', () => win.webContents.send('win:maximize-change', false));
}

const VAULT_BRIDGE_LIMIT = 21 * 1024 * 1024;
const V2_VAULT_ORIGIN = 'https://website.attaieproperties.com';

function sameRendererDocument(candidate: string, expected: string): boolean {
  try {
    const url = new URL(candidate);
    url.hash = '';
    return url.href === expected;
  } catch {
    return false;
  }
}

function registerVaultIPC(win: BrowserWindow, rendererUrl: string) {
  const requests = new Map<string, AbortController>();
  const contents = win.webContents;
  const trustedSender = (event: IpcMainEvent | IpcMainInvokeEvent) =>
    event.sender === contents && event.senderFrame === contents.mainFrame
    && sameRendererDocument(event.senderFrame.url, rendererUrl);
  const cancelAll = () => {
    for (const request of requests.values()) request.abort();
    requests.clear();
  };

  ipcMain.handle('vault:request', async (event, request: VaultBridgeRequest): Promise<VaultBridgeResponse> => {
    if (!trustedSender(event) || typeof request?.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(request.id) || requests.has(request.id)) {
      throw new Error('Invalid desktop vault request');
    }
    const target = new URL(request.url);
    const devOrigin = isDev ? process.env['ATTAIE_ADMIN_DEV_VAULT_ORIGIN'] : undefined;
    const devLoopback = target.origin === devOrigin && ['127.0.0.1', 'localhost'].includes(target.hostname)
      && ['https:', 'http:'].includes(target.protocol);
    if ((target.origin !== V2_VAULT_ORIGIN && !devLoopback) || target.pathname !== '/api/vault.php'
      || target.username || target.password || target.hash || target.search.length > 2048
      || !['GET', 'POST', 'DELETE'].includes(request.method)) {
      throw new Error('Desktop Vault requires the V2 testing server');
    }
    for (const key of target.searchParams.keys()) {
      if (!['download_id', 'folder_id', 'q', 'preview'].includes(key)) throw new Error('Invalid desktop vault query');
    }
    const headers = new Headers();
    if (request.method !== 'GET') {
      if (typeof request.csrf !== 'string' || !request.csrf || request.csrf.length > 128
        || typeof request.contentType !== 'string' || !/^(application\/json|multipart\/form-data; boundary=[a-z0-9-]+)$/i.test(request.contentType)
        || !(request.body instanceof ArrayBuffer) || request.body.byteLength > VAULT_BRIDGE_LIMIT) {
        throw new Error('Invalid desktop vault upload or session token');
      }
      headers.set('Content-Type', request.contentType);
      headers.set('X-CSRF-Token', request.csrf);
    }
    const controller = new AbortController();
    requests.set(request.id, controller);
    const timeout = setTimeout(() => controller.abort(), 120_000);
    try {
      const response = await contents.session.fetch(target.href, {
        method: request.method,
        headers,
        credentials: 'include',
        redirect: 'error',
        cache: 'no-store',
        signal: controller.signal,
        body: request.method === 'GET' ? undefined : request.body,
      });
      const reader = response.body?.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      if (reader) {
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > VAULT_BRIDGE_LIMIT) {
              controller.abort();
              throw new Error('Desktop vault response exceeds the permitted size');
            }
            chunks.push(value);
          }
        } finally {
          reader.releaseLock();
        }
      }
      if (controller.signal.aborted) throw new Error('Desktop vault request ended');
      const body = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        body.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return {
        status: response.status,
        contentType: response.headers.get('Content-Type') || 'application/octet-stream',
        body: body.buffer,
      };
    } finally {
      clearTimeout(timeout);
      requests.delete(request.id);
    }
  });
  const cancel = (event: IpcMainEvent, id: string) => {
    if (trustedSender(event)) requests.get(id)?.abort();
  };
  ipcMain.on('vault:cancel', cancel);
  contents.on('will-navigate', (event, url) => {
    if (!sameRendererDocument(url, rendererUrl)) event.preventDefault();
  });
  contents.on('will-redirect', (event, url) => {
    if (!sameRendererDocument(url, rendererUrl)) event.preventDefault();
  });
  contents.on('did-start-navigation', (_event, _url, isInPlace, isMainFrame) => {
    if (isMainFrame && !isInPlace) cancelAll();
  });
  contents.once('destroyed', () => {
    cancelAll();
    ipcMain.removeHandler('vault:request');
    ipcMain.removeListener('vault:cancel', cancel);
  });
}

// ── Create window ─────────────────────────────────────────────────────────────
function createWindow() {
  const state = loadWindowState();

  mainWindow = new BrowserWindow({
    x: state.x,
    y: state.y,
    width: state.width,
    height: state.height,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    show: false,
    backgroundColor: '#F9FAFB',
    webPreferences: {
      preload: join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (state.maximized) mainWindow.maximize();

  // Load renderer
  const rendererFile = join(__dirname, '../renderer/index.html');
  const devRenderer = isDev ? process.env['ELECTRON_RENDERER_URL'] : undefined;
  const rendererUrl = devRenderer ? new URL(devRenderer).href : pathToFileURL(rendererFile).href;
  registerVaultIPC(mainWindow, rendererUrl);
  if (devRenderer) {
    mainWindow.loadURL(devRenderer);
  } else {
    mainWindow.loadFile(rendererFile);
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow!.show();
    if (isDev) mainWindow!.webContents.openDevTools();
  });

  // Handle new-window (open external links in browser)
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Persist state on close
  mainWindow.on('close', () => saveWindowState(mainWindow!));
  mainWindow.on('closed', () => { mainWindow = null; });

  createTray(mainWindow);
  buildAppMenu(mainWindow);
  registerIPC(mainWindow);
}

// ── App lifecycle ─────────────────────────────────────────────────────────────
app.whenReady().then(createWindow);

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// Ensure userData dir exists (for state file)
try {
  const dir = app.getPath('userData');
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
} catch { /* ignore */ }
