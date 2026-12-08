const {
  app,
  BrowserWindow,
  Menu,
  Notification,
  Tray,
  dialog,
  globalShortcut,
  ipcMain,
  nativeImage,
  screen,
} = require('electron');
const fs = require('node:fs');
const path = require('node:path');

// Store data cleanly in macOS Application Support (separate from legacy ~/Documents/FocusCycles)
const customDataDir =
  process.env.FOCUS_CYCLES_DATA_DIR ||
  path.join(app.getPath('appData'), 'Focus Cycles');
fs.mkdirSync(customDataDir, { recursive: true });
app.setPath('userData', customDataDir);

const DATA_FILE = path.join(customDataDir, 'focus-cycles-data.json');
const BACKUP_FILE = path.join(customDataDir, 'focus-cycles-data.bak.json');
const BOUNDS_FILE = path.join(customDataDir, 'window-state.json');
const MINI_BOUNDS_FILE = path.join(customDataDir, 'mini-window-state.json');

let mainWindow = null;
let popoverWindow = null;
let miniWindow = null;
let tray = null;
let lastPopoverBlurAt = 0;
let isQuitting = false;
let currentMiniLayout = 'bar'; // 'bar' | 'card'
let miniOnMinimize = true;
let savedNormalBounds = null;
let savedMiniPositions = {};
let writeQueue = Promise.resolve();

function atomicWriteFile(filePath, content, backupPath) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf8');
  if (backupPath && fs.existsSync(filePath)) {
    try {
      fs.copyFileSync(filePath, backupPath);
    } catch {
      // Keep write resilient even if backup copy fails
    }
  }
  fs.renameSync(tmpPath, filePath);
}

function atomicWriteJson(filePath, payload, backupPath) {
  atomicWriteFile(filePath, JSON.stringify(payload, null, 2) + '\n', backupPath);
}

function readJsonSafe(filePath, fallbackPath) {
  for (const candidate of [filePath, fallbackPath]) {
    if (!candidate || !fs.existsSync(candidate)) continue;
    try {
      return JSON.parse(fs.readFileSync(candidate, 'utf8'));
    } catch {
      // Fall through to backup
    }
  }
  return null;
}

function clampBoundsToWorkArea(bounds) {
  const display = screen.getDisplayMatching(bounds);
  const area = display.workArea;
  const width = Math.min(Math.max(bounds.width, 460), area.width);
  const height = Math.min(Math.max(bounds.height, 440), area.height);
  const x = Math.min(Math.max(bounds.x, area.x), area.x + area.width - width);
  const y = Math.min(Math.max(bounds.y, area.y), area.y + area.height - height);
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

function loadWindowBounds() {
  const saved = readJsonSafe(BOUNDS_FILE);
  if (saved && typeof saved.width === 'number' && typeof saved.height === 'number') {
    return clampBoundsToWorkArea(saved);
  }
  const area = screen.getPrimaryDisplay().workArea;
  const width = Math.min(1120, area.width - 80);
  const height = Math.min(740, area.height - 80);
  return {
    x: Math.round(area.x + (area.width - width) / 2),
    y: Math.round(area.y + (area.height - height) / 2),
    width,
    height,
  };
}

function saveWindowBounds(bounds) {
  try {
    atomicWriteJson(BOUNDS_FILE, bounds);
  } catch {
    // Non-fatal
  }
}

function saveMiniPosition(layout, bounds) {
  savedMiniPositions[layout] = { x: bounds.x, y: bounds.y, width: bounds.width };
  try {
    atomicWriteJson(MINI_BOUNDS_FILE, savedMiniPositions);
  } catch {
    // Non-fatal
  }
}

function getMiniBounds(layout) {
  const target = layout === 'card' ? 'card' : 'bar';
  const base = savedNormalBounds || (mainWindow && !mainWindow.isDestroyed() ? mainWindow.getBounds() : null);
  const display = base ? screen.getDisplayMatching(base) : screen.getPrimaryDisplay();
  const area = display.workArea;
  const remembered = savedMiniPositions[target];

  if (target === 'card') {
    const width = 344;
    const height = 186;
    const x =
      typeof remembered?.x === 'number'
        ? Math.min(Math.max(remembered.x, area.x + 12), area.x + area.width - width - 12)
        : area.x + area.width - width - 20;
    const y =
      typeof remembered?.y === 'number'
        ? Math.min(Math.max(remembered.y, area.y + 12), area.y + area.height - height - 12)
        : area.y + 20;
    return { x: Math.round(x), y: Math.round(y), width, height };
  }

  const width = Math.min(590, area.width - 32);
  const height = 64;
  const x =
    typeof remembered?.x === 'number'
      ? Math.min(Math.max(remembered.x, area.x + 12), area.x + area.width - width - 12)
      : Math.round(area.x + (area.width - width) / 2);
  const y =
    typeof remembered?.y === 'number'
      ? Math.min(Math.max(remembered.y, area.y + 12), area.y + area.height - height - 12)
      : area.y + 14;
  return { x: Math.round(x), y: Math.round(y), width, height };
}

function ensureMiniWindow() {
  if (miniWindow && !miniWindow.isDestroyed()) return miniWindow;
  const bounds = getMiniBounds(currentMiniLayout);
  miniWindow = new BrowserWindow({
    ...bounds,
    show: false,
    frame: false,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  miniWindow.setAlwaysOnTop(true, 'floating');
  if (process.platform === 'darwin') {
    miniWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }

  if (process.env.VITE_DEV_URL) {
    miniWindow.loadURL(`${process.env.VITE_DEV_URL}?mini=1`);
  } else {
    miniWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), {
      query: { mini: '1' },
    });
  }

  miniWindow.on('moved', () => {
    if (miniWindow && !miniWindow.isDestroyed() && miniWindow.isVisible()) {
      saveMiniPosition(currentMiniLayout, miniWindow.getBounds());
    }
  });

  return miniWindow;
}

function showMiniHud(layout) {
  if (layout === 'bar' || layout === 'card') {
    currentMiniLayout = layout;
  }
  const win = ensureMiniWindow();
  const bounds = getMiniBounds(currentMiniLayout);
  win.setBounds(bounds, false);
  win.setAlwaysOnTop(true, 'floating');
  win.showInactive();
}

function hideMiniHud(restoreMain = false) {
  if (miniWindow && !miniWindow.isDestroyed() && miniWindow.isVisible()) {
    saveMiniPosition(currentMiniLayout, miniWindow.getBounds());
    miniWindow.hide();
  }
  if (restoreMain && mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
}

function sendMenuCommand(command) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (command !== 'toggle-mini' && command !== 'toggle-timer') {
    hideMiniHud(false);
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.focus();
  }
  mainWindow.webContents.send('menu:command', command);
}

function buildAppMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' },
              { type: 'separator' },
              {
                label: 'Settings…',
                accelerator: 'CmdOrCtrl+,',
                click: () => sendMenuCommand('open-settings'),
              },
              { type: 'separator' },
              { role: 'services' },
              { type: 'separator' },
              { role: 'hide' },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit' },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'Command Menu…',
          accelerator: 'CmdOrCtrl+K',
          click: () => sendMenuCommand('command-palette'),
        },
        {
          label: 'New Session',
          accelerator: 'CmdOrCtrl+N',
          click: () => sendMenuCommand('new-session'),
        },
        {
          label: 'Export Session Markdown…',
          accelerator: 'CmdOrCtrl+Shift+E',
          click: () => sendMenuCommand('export-md'),
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'Session',
      submenu: [
        {
          label: 'Start / Pause Timer',
          accelerator: 'CmdOrCtrl+Shift+Space',
          click: () => sendMenuCommand('toggle-timer'),
        },
        {
          label: 'Park a Thought…',
          accelerator: 'CmdOrCtrl+D',
          click: () => sendMenuCommand('park-thought'),
        },
        { type: 'separator' },
        { label: 'Cycles', click: () => sendMenuCommand('tab-work') },
        { label: 'Prepare', click: () => sendMenuCommand('tab-prepare') },
        { label: 'Debrief', click: () => sendMenuCommand('tab-debrief') },
        { label: 'History', click: () => sendMenuCommand('tab-history') },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Float Mini Bar',
          accelerator: 'CmdOrCtrl+M',
          click: () => sendMenuCommand('toggle-mini'),
        },
        {
          label: 'Change Scene…',
          click: () => sendMenuCommand('open-backgrounds'),
        },
        {
          label: 'Toggle Always on Top',
          accelerator: 'CmdOrCtrl+Shift+T',
          click: () => sendMenuCommand('toggle-pin'),
        },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        { label: 'Show Introduction', click: () => sendMenuCommand('replay-intro') },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function ensurePopoverWindow() {
  if (popoverWindow && !popoverWindow.isDestroyed()) return popoverWindow;
  popoverWindow = new BrowserWindow({
    width: 344,
    height: 296,
    show: false,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  if (process.platform === 'darwin') {
    popoverWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }

  if (process.env.VITE_DEV_URL) {
    popoverWindow.loadURL(`${process.env.VITE_DEV_URL}?popover=1`);
  } else {
    popoverWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), {
      query: { popover: '1' },
    });
  }

  popoverWindow.on('blur', () => {
    lastPopoverBlurAt = Date.now();
    if (popoverWindow && !popoverWindow.isDestroyed()) {
      popoverWindow.hide();
    }
  });

  return popoverWindow;
}

function togglePopover() {
  const win = ensurePopoverWindow();
  if (win.isVisible()) {
    win.hide();
    return;
  }
  if (Date.now() - lastPopoverBlurAt < 180) {
    return;
  }

  const popWidth = 344;
  const trayBounds = tray ? tray.getBounds() : null;
  const display = trayBounds
    ? screen.getDisplayNearestPoint({ x: trayBounds.x, y: trayBounds.y })
    : screen.getPrimaryDisplay();
  const area = display.workArea;

  const rawX = trayBounds
    ? Math.round(trayBounds.x + trayBounds.width / 2 - popWidth / 2)
    : Math.round(area.x + area.width - popWidth - 16);
  const x = Math.min(Math.max(rawX, area.x + 8), area.x + area.width - popWidth - 8);
  const y = trayBounds ? Math.round(trayBounds.y + trayBounds.height + 6) : area.y + 8;

  win.setPosition(x, y, false);
  win.show();
  win.focus();
}

function buildTray() {
  if (process.platform !== 'darwin') return;
  const iconPath = path.join(__dirname, 'MenuTemplate.png');
  if (!fs.existsSync(iconPath)) return;
  const img = nativeImage.createFromPath(iconPath);
  img.setTemplateImage(true);
  tray = new Tray(img);
  tray.setToolTip('Focus Cycles (⌘⇧F)');

  tray.on('click', () => togglePopover());
  tray.on('right-click', () => {
    const contextMenu = Menu.buildFromTemplate([
      { label: 'Quick Status (⌘⇧F)', click: () => togglePopover() },
      {
        label: 'Open Focus Cycles',
        click: () => hideMiniHud(true),
      },
      {
        label: 'Float Mini Bar (⌘M)',
        click: () => {
          if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide();
          showMiniHud(currentMiniLayout);
        },
      },
      { type: 'separator' },
      { label: 'Start / Pause Timer', click: () => sendMenuCommand('toggle-timer') },
      { label: 'Park a Thought', click: () => sendMenuCommand('park-thought') },
      { type: 'separator' },
      {
        label: 'Quit Focus Cycles',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray.popUpContextMenu(contextMenu);
  });
}

function createWindow() {
  const initialBounds = loadWindowBounds();
  savedNormalBounds = initialBounds;

  const existingStore = readJsonSafe(DATA_FILE, BACKUP_FILE);
  if (existingStore && typeof existingStore === 'object' && existingStore.appearance) {
    if (typeof existingStore.appearance.miniOnMinimize === 'boolean') {
      miniOnMinimize = existingStore.appearance.miniOnMinimize;
    }
    if (existingStore.appearance.miniLayout === 'card' || existingStore.appearance.miniLayout === 'bar') {
      currentMiniLayout = existingStore.appearance.miniLayout;
    }
  }

  mainWindow = new BrowserWindow({
    ...initialBounds,
    minWidth: 460,
    minHeight: 440,
    show: false,
    backgroundColor: '#0e1d26',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 16, y: 16 },
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  if (process.env.VITE_DEV_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    if (process.env.FOCUS_CYCLES_HIDDEN === '1') return;
    mainWindow.show();
  });

  const savedMinis = readJsonSafe(MINI_BOUNDS_FILE);
  if (savedMinis && typeof savedMinis === 'object') {
    savedMiniPositions = savedMinis;
  }

  const persistWindowGeometry = () => {
    if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isFullScreen()) return;
    savedNormalBounds = mainWindow.getBounds();
    saveWindowBounds(savedNormalBounds);
  };

  mainWindow.on('resized', persistWindowGeometry);
  mainWindow.on('moved', persistWindowGeometry);

  // Automatically float the Mini Bar HUD whenever the user minimizes the main window
  mainWindow.on('minimize', () => {
    if (miniOnMinimize && !isQuitting) {
      showMiniHud(currentMiniLayout);
    }
  });

  mainWindow.on('restore', () => {
    hideMiniHud(false);
  });

  mainWindow.on('show', () => {
    hideMiniHud(false);
  });

  mainWindow.on('close', (e) => {
    if (isQuitting || process.platform !== 'darwin') return;
    e.preventDefault();
    if (mainWindow.isFullScreen()) {
      mainWindow.once('leave-full-screen', () => {
        if (!isQuitting && mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.hide();
        }
      });
      mainWindow.setFullScreen(false);
    } else {
      mainWindow.hide();
    }
  });
}

// IPC handlers
ipcMain.handle('store:load', () => readJsonSafe(DATA_FILE, BACKUP_FILE));
ipcMain.handle('store:data-path', () => DATA_FILE);

ipcMain.handle('store:save', (event, storeData) => {
  if (storeData && typeof storeData === 'object' && storeData.appearance) {
    if (typeof storeData.appearance.miniOnMinimize === 'boolean') {
      miniOnMinimize = storeData.appearance.miniOnMinimize;
    }
    if (storeData.appearance.miniLayout === 'bar' || storeData.appearance.miniLayout === 'card') {
      currentMiniLayout = storeData.appearance.miniLayout;
    }
  }
  for (const win of [mainWindow, popoverWindow, miniWindow]) {
    if (win && !win.isDestroyed() && win.webContents.id !== event.sender.id) {
      win.webContents.send('store:updated', storeData);
    }
  }
  const job = writeQueue.then(() => {
    atomicWriteJson(DATA_FILE, storeData, BACKUP_FILE);
    return { ok: true };
  });
  writeQueue = job.catch(() => {});
  return job.catch((err) => ({ ok: false, error: err?.message || 'Write failed' }));
});

ipcMain.handle('tray:update-title', (_event, title) => {
  if (!tray || process.platform !== 'darwin') return;
  try {
    const clean = typeof title === 'string' ? title : '';
    tray.setTitle(clean ? ` ${clean}` : '', { fontType: 'monospacedDigit' });
  } catch {
    // Non-fatal
  }
});

ipcMain.handle('app:notify', (_event, { title, body }) => {
  try {
    // Bounce Dock icon subtly on macOS
    if (process.platform === 'darwin' && app.dock) {
      try {
        app.dock.bounce('informational');
      } catch {
        // Ignore
      }
    }

    // If the main window isn't focused/visible, surface the glowing Time's Up Mini Bar
    // without stealing keyboard focus so the user immediately sees time is up.
    const mainFocused =
      mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible() && mainWindow.isFocused();
    if (!mainFocused) {
      showMiniHud(currentMiniLayout);
    }

    if (Notification.isSupported()) {
      const n = new Notification({
        title: String(title || 'Focus Cycles'),
        body: String(body || ''),
        silent: false,
      });
      n.on('click', () => hideMiniHud(true));
      n.show();
      return { ok: true };
    }
  } catch {
    // Ignore
  }
  return { ok: false };
});

ipcMain.handle('window:open-main', (_event, command) => {
  if (popoverWindow && !popoverWindow.isDestroyed()) {
    popoverWindow.hide();
  }
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow();
  }
  if (command === 'toggle-mini') {
    if (miniWindow && !miniWindow.isDestroyed() && miniWindow.isVisible()) {
      hideMiniHud(true);
    } else {
      mainWindow.hide();
      showMiniHud(currentMiniLayout);
    }
    return;
  }
  hideMiniHud(true);
  if (typeof command === 'string' && command) {
    mainWindow.webContents.send('menu:command', command);
  }
});

ipcMain.handle('mini:show', (_event, miniLayout) => {
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()) {
    mainWindow.hide();
  }
  showMiniHud(miniLayout || currentMiniLayout);
});

ipcMain.handle('mini:hide', (_event, restoreMain) => {
  hideMiniHud(Boolean(restoreMain));
});

ipcMain.handle('mini:set-on-minimize', (_event, enabled) => {
  miniOnMinimize = Boolean(enabled);
});

ipcMain.handle('hud:action', (_event, { action, payload }) => {
  if (action === 'expand') {
    hideMiniHud(true);
    return;
  }
  if (action === 'toggle-layout') {
    const next = currentMiniLayout === 'bar' ? 'card' : 'bar';
    currentMiniLayout = next;
    if (miniWindow && !miniWindow.isDestroyed() && miniWindow.isVisible()) {
      miniWindow.setBounds(getMiniBounds(next), false);
    }
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('hud:action', { action, payload });
  }
});

ipcMain.handle('popover:hide', () => {
  if (popoverWindow && !popoverWindow.isDestroyed()) {
    popoverWindow.hide();
  }
});

ipcMain.handle('window:set-mode', (_event, mode, miniLayout) => {
  if (mode === 'mini') {
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()) {
      mainWindow.hide();
    }
    showMiniHud(miniLayout || currentMiniLayout);
  } else {
    hideMiniHud(true);
  }
});

ipcMain.handle('window:set-always-on-top', (_event, enabled) => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  const flag = Boolean(enabled);
  mainWindow.setAlwaysOnTop(flag, flag ? 'floating' : 'normal');
  return mainWindow.isAlwaysOnTop();
});

ipcMain.handle('window:get-always-on-top', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  return mainWindow.isAlwaysOnTop();
});

ipcMain.handle('file:save-text', async (_event, { defaultFilename, content }) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultFilename || 'focus-cycles.md',
  });
  if (canceled || !filePath) return { ok: false, canceled: true };
  try {
    atomicWriteFile(filePath, String(content || ''));
    return { ok: true, path: filePath };
  } catch (err) {
    return { ok: false, error: err?.message || 'Could not save file' };
  }
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => hideMiniHud(true));

  app.whenReady().then(() => {
    if (process.platform === 'darwin' && app.dock) {
      const dockIcon = path.join(__dirname, 'icon.png');
      if (fs.existsSync(dockIcon)) app.dock.setIcon(dockIcon);
    }
    buildAppMenu();
    buildTray();
    createWindow();
    if (process.platform === 'darwin') {
      ensurePopoverWindow();
      ensureMiniWindow();
      try {
        globalShortcut.register('CommandOrControl+Shift+F', () => togglePopover());
      } catch {
        // Non-fatal if shortcut is already claimed
      }
    }
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });

  app.on('activate', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      createWindow();
    } else {
      hideMiniHud(true);
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
