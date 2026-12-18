// Electron shell for the Christmas game. Plain ESM, loaded as-is (no build step).
// Serves the Angular production build from a privileged `app://game/` origin so that
// ES modules, fetch and localStorage behave as on a normal https site.
import { app, BrowserWindow, Menu, protocol, screen, session, shell } from 'electron';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const SCHEME = 'app';
const HOST = 'game';
const START_URL = `${SCHEME}://${HOST}/`;
const WEB_ROOT = path.join(app.getAppPath(), 'dist', 'christmas-gift', 'browser');
const INDEX_FILE = path.join(WEB_ROOT, 'index.html');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.txt': 'text/plain; charset=utf-8',
};

// Must run before `ready`.
protocol.registerSchemesAsPrivileged([
  {
    scheme: SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
  },
]);

/** Maps an app:// URL to a file inside WEB_ROOT, or null if it would escape it. */
function resolveFile(requestUrl) {
  const { pathname } = new URL(requestUrl);
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const file = path.resolve(WEB_ROOT, '.' + path.posix.normalize('/' + decoded));
  const relative = path.relative(WEB_ROOT, file);
  if (relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return file;
}

async function isFile(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

async function serve(request) {
  const url = new URL(request.url);
  if (url.host !== HOST) return new Response('Not found', { status: 404 });

  const file = resolveFile(request.url);
  if (file === null) return new Response('Forbidden', { status: 403 });

  // Client-side routes ("/" or no extension) fall back to the app shell; missing assets 404.
  let target = file;
  if (!(await isFile(file))) {
    if (url.pathname !== '/' && path.posix.extname(url.pathname) !== '') {
      return new Response('Not found', { status: 404 });
    }
    target = INDEX_FILE;
  }
  try {
    const body = await readFile(target);
    const type = MIME_TYPES[path.extname(target).toLowerCase()] ?? 'application/octet-stream';
    return new Response(body, { headers: { 'content-type': type } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}

function isAppUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.protocol === `${SCHEME}:` && url.host === HOST;
  } catch {
    return false;
  }
}

function openIfWeb(rawUrl) {
  try {
    const { protocol: p } = new URL(rawUrl);
    if (p === 'http:' || p === 'https:') void shell.openExternal(rawUrl);
  } catch {
    // Ignore malformed URLs.
  }
}

/** @type {BrowserWindow | null} */
let mainWindow = null;

function createWindow() {
  // Landscape like the desktop designs (~1280×800), but never larger than the work area,
  // e.g. 1280×672 on a 1080p laptop at 150 % or 1366×728.
  const { width: areaWidth, height: areaHeight } = screen.getPrimaryDisplay().workAreaSize;
  mainWindow = new BrowserWindow({
    width: Math.max(360, Math.min(1280, areaWidth - 40)),
    height: Math.max(500, Math.min(800, areaHeight - 40)),
    center: true,
    minWidth: 360,
    minHeight: 500,
    resizable: true,
    show: false,
    title: 'Štědrý den',
    backgroundColor: '#1d2a44',
    // Packaged builds take the icon from the .exe / .app; this is for dev runs.
    icon: app.isPackaged ? undefined : path.join(app.getAppPath(), 'build', 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  const { webContents } = mainWindow;

  // The reward link uses target="_blank": open it in the default browser.
  webContents.setWindowOpenHandler(({ url }) => {
    openIfWeb(url);
    return { action: 'deny' };
  });

  // Never navigate the game window away from the app origin.
  webContents.on('will-navigate', (event, url) => {
    if (isAppUrl(url)) return;
    event.preventDefault();
    openIfWeb(url);
  });

  // No menu on Windows/Linux, so give F11 back for fullscreen.
  if (process.platform !== 'darwin') {
    webContents.on('before-input-event', (event, input) => {
      if (input.type === 'keyDown' && input.key === 'F11' && mainWindow) {
        event.preventDefault();
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
      }
    });
  }

  // Show on ready-to-show, but never leave the window invisible (load failure, slow start).
  const reveal = () => {
    clearTimeout(revealTimer);
    if (mainWindow && !mainWindow.isVisible()) mainWindow.show();
  };
  const revealTimer = setTimeout(reveal, 3000);
  mainWindow.once('ready-to-show', reveal);
  webContents.once('did-fail-load', reveal);
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  void mainWindow.loadURL(START_URL);
}

/** macOS: Cmd+Q, Cmd+W, Cmd+M, fullscreen and copy/paste; no reload or devtools. */
function buildMacMenu() {
  return Menu.buildFromTemplate([
    {
      role: 'appMenu',
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    { role: 'editMenu' },
    {
      role: 'windowMenu',
      submenu: [{ role: 'minimize' }, { role: 'close' }, { role: 'togglefullscreen' }],
    },
  ]);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.on('window-all-closed', () => app.quit());

  app.whenReady().then(() => {
    protocol.handle(SCHEME, serve);
    // The game needs no camera, microphone, notifications etc.
    session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) =>
      callback(false),
    );
    session.defaultSession.setPermissionCheckHandler(() => false);
    Menu.setApplicationMenu(process.platform === 'darwin' ? buildMacMenu() : null);
    createWindow();
  });
}
