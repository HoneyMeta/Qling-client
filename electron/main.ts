import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, globalShortcut, screen, desktopCapturer, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import { execFile } from 'child_process';
import { registerAIHandlers } from './ai-ipc';
import { executeNodeCode, checkCodePermissions } from './node-executor';
import { permissionManager, PERMISSIONS, OFFICIAL_APP_PERMISSIONS, setupPermissionIPC } from './permission-manager';

// The built directory structure
//
// ├─┬ dist-electron
// │ ├─┬ main
// │ │ └── index.js
// │ └─┬ preload
// │   └── index.js
// ├─┬ dist
// │ └── index.html

process.env.DIST = path.join(__dirname, '../dist');
// VITE_PUBLIC will be set after app is ready
let VITE_PUBLIC = '';

let mainWindow: BrowserWindow | null = null;
let miniWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let splashWindow: BrowserWindow | null = null;
let screenshotWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

// Default shortcuts
const DEFAULT_SHORTCUT = 'Alt+O';
const DEFAULT_SCREENSHOT_SHORTCUT = 'Alt+S';
let currentShortcut = DEFAULT_SHORTCUT;
let currentScreenshotShortcut = DEFAULT_SCREENSHOT_SHORTCUT;

// Language Config
const DEFAULT_LANGUAGE = 'zh-CN';
const LANGUAGE_NAMES: Record<string, any> = {
  'zh-CN': { showMainWindow: '显示主窗口', quit: '退出', tooltip: '轻灵助手' },
  'en': { showMainWindow: 'Show Main Window', quit: 'Quit', tooltip: 'QingBot' },
  'ja': { showMainWindow: 'メインウィンドウを表示', quit: '終了', tooltip: 'QingBot' },
  'ko': { showMainWindow: '메인 창 표시', quit: '종료', tooltip: 'QingBot' }
};

// Get settings file path
function getSettingsPath() {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'settings.json');
}

// Load settings
function loadSettings() {
  try {
    const settingsPath = getSettingsPath();
    if (fs.existsSync(settingsPath)) {
      const data = fs.readFileSync(settingsPath, 'utf-8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Failed to load settings:', e);
  }
  return {};
}

// Save settings
function saveSettings(settings: any) {
  try {
    const settingsPath = getSettingsPath();
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8');
    return true;
  } catch (e) {
    console.error('Failed to save settings:', e);
    return false;
  }
}

// Get current language
function getCurrentLanguage() {
  const settings = loadSettings();
  return settings.language || DEFAULT_LANGUAGE;
}

// Get language text
function getLangText(key: string) {
  const lang = getCurrentLanguage();
  return LANGUAGE_NAMES[lang]?.[key] || LANGUAGE_NAMES[DEFAULT_LANGUAGE][key];
}

const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;
const MAIN_DIST = path.join(process.env.DIST, 'index.html');
const PRELOAD_PATH = path.join(__dirname, 'preload.js');

function loadWindowUrl(win: BrowserWindow, hash: string = '') {
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL + hash);
  } else {
    // win.loadFile(MAIN_DIST, { hash: hash ? hash.replace('#', '') : undefined }); 
    // Electron loadFile with hash is tricky, usually better to loadURL with file protocol
    win.loadURL(`file://${MAIN_DIST}${hash}`);
  }
}

// Create Mini Window
function createMiniWindow() {
  if (miniWindow && !miniWindow.isDestroyed()) {
    if (miniWindow.isVisible()) {
      miniWindow.hide();
    } else {
      showMiniWindow();
    }
    return;
  }

  const cursorPoint = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursorPoint);
  const { width: screenWidth, height: screenHeight } = display.workAreaSize;
  const { x: screenX, y: screenY } = display.workArea;

  const winWidth = 420;
  const winHeight = 520;

  const x = Math.round(screenX + screenWidth * 0.55);
  const y = Math.round(screenY + screenHeight * 0.15);

  // 加载窗口图标
  const iconPath = path.join(__dirname, '../src/assets/logo.png');
  let windowIcon: Electron.NativeImage | undefined;
  
  try {
    windowIcon = nativeImage.createFromPath(iconPath);
  } catch (error) {
    console.error('Failed to load window icon:', error);
  }

  miniWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    minWidth: 380,
    minHeight: 120,
    x,
    y,
    frame: false,
    transparent: true,
    resizable: true,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    icon: windowIcon,
    webPreferences: {
      preload: PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  loadWindowUrl(miniWindow, '#/mini');

  miniWindow.on('closed', () => {
    miniWindow = null;
  });

  miniWindow.once('ready-to-show', () => {
    showMiniWindow();
  });
}

// Show Mini Window
function showMiniWindow() {
  if (!miniWindow || miniWindow.isDestroyed()) return;
  
  const cursorPoint = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(cursorPoint);
  const { width: screenWidth, height: screenHeight } = display.workAreaSize;
  const { x: screenX, y: screenY } = display.workArea;
  
  const [winWidth, winHeight] = miniWindow.getSize();
  const x = Math.round(screenX + (screenWidth - winWidth) / 2);
  const y = Math.round(screenY + (screenHeight - winHeight) / 2);
  
  miniWindow.setPosition(x, y);
  miniWindow.show();
  miniWindow.focus();
  
  miniWindow.webContents.send('reload-config');
}

// Create Settings Window
function createSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }

  // 加载窗口图标
  const iconPath = path.join(__dirname, '../src/assets/logo.png');
  let windowIcon: Electron.NativeImage | undefined;
  
  try {
    windowIcon = nativeImage.createFromPath(iconPath);
  } catch (error) {
    console.error('Failed to load window icon:', error);
  }

  settingsWindow = new BrowserWindow({
    width: 900,
    height: 650,
    minWidth: 700,
    minHeight: 500,
    frame: false,
    transparent: false,
    parent: mainWindow || undefined,
    modal: false,
    icon: windowIcon,
    webPreferences: {
      preload: PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  loadWindowUrl(settingsWindow, '#/settings');

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

// Register Global Shortcut
function registerGlobalShortcut(shortcut: string) {
  if (currentShortcut) {
    try {
      globalShortcut.unregister(currentShortcut);
    } catch (e) {}
  }
  
  try {
    const success = globalShortcut.register(shortcut, () => {
      createMiniWindow();
    });
    
    if (success) {
      currentShortcut = shortcut;
      console.log(`Global shortcut ${shortcut} registered`);
      return true;
    } else {
      console.error(`Failed to register global shortcut ${shortcut}`);
      return false;
    }
  } catch (e) {
    console.error('Error registering shortcut:', e);
    return false;
  }
}

// Register Screenshot Shortcut
function registerScreenshotShortcut(shortcut: string) {
  if (currentScreenshotShortcut) {
    try {
      globalShortcut.unregister(currentScreenshotShortcut);
    } catch (e) {}
  }
  
  try {
    const success = globalShortcut.register(shortcut, () => {
      startScreenshot();
    });
    
    if (success) {
      currentScreenshotShortcut = shortcut;
      console.log(`Screenshot shortcut ${shortcut} registered`);
      return true;
    } else {
      console.error(`Failed to register screenshot shortcut ${shortcut}`);
      return false;
    }
  } catch (e) {
    console.error('Error registering screenshot shortcut:', e);
    return false;
  }
}

// Start Screenshot
async function startScreenshot() {
  if (screenshotWindow && !screenshotWindow.isDestroyed()) {
    screenshotWindow.close();
    screenshotWindow = null;
    return;
  }
  
  try {
    const primaryDisplay = screen.getPrimaryDisplay();
    
    // 加载窗口图标
    const iconPath = path.join(__dirname, '../src/assets/logo.png');
    let windowIcon: Electron.NativeImage | undefined;
    
    try {
      windowIcon = nativeImage.createFromPath(iconPath);
    } catch (error) {
      console.error('Failed to load window icon:', error);
    }
    
    screenshotWindow = new BrowserWindow({
      x: primaryDisplay.bounds.x,
      y: primaryDisplay.bounds.y,
      width: primaryDisplay.bounds.width,
      height: primaryDisplay.bounds.height,
      frame: false,
      transparent: true,
      fullscreen: true,
      icon: windowIcon,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      show: false,
      webPreferences: {
        preload: PRELOAD_PATH,
        contextIsolation: true,
        nodeIntegration: false
      }
    });
    
    loadWindowUrl(screenshotWindow, '#/screenshot');
    
    screenshotWindow.on('closed', () => {
      screenshotWindow = null;
    });
    
    const scaleFactor = primaryDisplay.scaleFactor || 1;
    const maxScale = Math.min(scaleFactor, 1.25);
    const captureWidth = Math.round(primaryDisplay.bounds.width * maxScale);
    const captureHeight = Math.round(primaryDisplay.bounds.height * maxScale);
    
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: captureWidth, height: captureHeight }
    });
    
    if (sources.length === 0) {
      console.error('Failed to capture screen');
      if (screenshotWindow && !screenshotWindow.isDestroyed()) {
        screenshotWindow.close();
      }
      return;
    }
    
    let screenSource = sources[0];
    for (const source of sources) {
      if (source.display_id === primaryDisplay.id.toString()) {
        screenSource = source;
        break;
      }
    }
    
    const imageDataUrl = screenSource.thumbnail.toDataURL();
    
    if (screenshotWindow && !screenshotWindow.isDestroyed()) {
      if (screenshotWindow.webContents.isLoading()) {
        screenshotWindow.webContents.once('did-finish-load', () => {
          screenshotWindow?.webContents.send('screenshot-image', imageDataUrl);
          screenshotWindow?.show();
        });
      } else {
        screenshotWindow.webContents.send('screenshot-image', imageDataUrl);
        screenshotWindow.show();
      }
    }
    
  } catch (error) {
    console.error('Screenshot failed:', error);
    if (screenshotWindow && !screenshotWindow.isDestroyed()) {
      screenshotWindow.close();
    }
  }
}

// Create Splash Window
function createSplashWindow() {
  // 加载窗口图标
  const iconPath = path.join(__dirname, '../src/assets/logo.png');
  let windowIcon: Electron.NativeImage | undefined;
  
  try {
    windowIcon = nativeImage.createFromPath(iconPath);
  } catch (error) {
    console.error('Failed to load window icon:', error);
  }

  splashWindow = new BrowserWindow({
    width: 320,
    height: 400,
    frame: false,
    transparent: true,
    resizable: false,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    icon: windowIcon,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  
  loadWindowUrl(splashWindow, '#/splash');
}

// Create Main Window
function createWindow() {
  // 加载窗口图标
  const iconPath = path.join(__dirname, '../src/assets/logo.png');
  let windowIcon: Electron.NativeImage | undefined;
  
  try {
    windowIcon = nativeImage.createFromPath(iconPath);
  } catch (error) {
    console.error('Failed to load window icon:', error);
  }

  mainWindow = new BrowserWindow({
    width: 1100,
    height: 800,
    minWidth: 600,
    minHeight: 500,
    frame: false,
    transparent: false,
    show: false,
    icon: windowIcon,
    webPreferences: {
      preload: PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  loadWindowUrl(mainWindow, '/');
  
  mainWindow.once('ready-to-show', () => {
    setTimeout(() => {
      if (splashWindow && !splashWindow.isDestroyed()) {
        splashWindow.close();
        splashWindow = null;
      }
      mainWindow?.show();
    }, 500);
  });
  
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });
}

// Create Tray
function createTray() {
  // 使用新的 logo.png 作为托盘图标
  const iconPath = path.join(__dirname, '../src/assets/logo.png');
  let icon: Electron.NativeImage;
  
  try {
    icon = nativeImage.createFromPath(iconPath);
    // 调整图标大小以适应托盘
    icon = icon.resize({ width: 16, height: 16 });
  } catch (error) {
    // 如果加载失败，使用备用图标
    console.error('Failed to load tray icon:', error);
    const size = 16;
    const canvas = Buffer.alloc(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      canvas[i * 4] = 64;      // R
      canvas[i * 4 + 1] = 150; // G
      canvas[i * 4 + 2] = 255; // B
      canvas[i * 4 + 3] = 255; // A
    }
    icon = nativeImage.createFromBuffer(canvas, { width: size, height: size });
  }
  
  tray = new Tray(icon);
  
  updateTrayMenu();
  
  tray.on('double-click', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });
}

// Update Tray Menu
function updateTrayMenu() {
  if (!tray) return;
  
  const contextMenu = Menu.buildFromTemplate([
    { 
      label: getLangText('showMainWindow'), 
      click: () => {
        mainWindow?.show();
        mainWindow?.focus();
      }
    },
    { type: 'separator' },
    { 
      label: getLangText('quit'), 
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);
  
  tray.setToolTip(getLangText('tooltip'));
  tray.setContextMenu(contextMenu);
}

app.whenReady().then(() => {
  // Set VITE_PUBLIC after app is ready
  VITE_PUBLIC = app.isPackaged ? process.env.DIST! : path.join(process.env.DIST!, '../public');
  process.env.VITE_PUBLIC = VITE_PUBLIC;

  createSplashWindow();
  
  registerAIHandlers();
  setupPermissionIPC();

  createWindow();
  createTray();
  
  const settings = loadSettings();
  const shortcut = settings.quickSummonShortcut || DEFAULT_SHORTCUT;
  registerGlobalShortcut(shortcut);
  
  const screenshotShortcut = settings.screenshotShortcut || DEFAULT_SCREENSHOT_SHORTCUT;
  registerScreenshotShortcut(screenshotShortcut);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

// IPC Handlers

ipcMain.handle('get-drives', async () => {
  if (process.platform !== 'win32') {
      return []; 
  }
  
  return new Promise((resolve) => {
    execFile('wmic', ['logicaldisk', 'get', 'Caption,FreeSpace,Size,VolumeName'], { windowsHide: true }, (err, stdout) => {
        if (err) {
            resolve([]);
            return;
        }
        
        const disks = [];
        const lines = stdout.trim().split('\n');
        
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;
            
            const parts = line.match(/^(\S:)\s+(\d+)\s+(\d+)\s*(.*)$/);
            if (!parts) {
                const simpleParts = line.split(/\s+/);
                if (simpleParts.length >= 3) {
                    const caption = simpleParts[0];
                    const free = parseInt(simpleParts[1]);
                    const size = parseInt(simpleParts[2]);
                    if (!isNaN(free) && !isNaN(size)) {
                        disks.push({
                            path: caption + '\\',
                            name: caption,
                            totalSize: size,
                            freeSpace: free,
                            usedSize: size - free
                        });
                    }
                }
            } else {
                 disks.push({
                    path: parts[1] + '\\',
                    name: parts[1],
                    totalSize: parseInt(parts[3]),
                    freeSpace: parseInt(parts[2]),
                    usedSize: parseInt(parts[3]) - parseInt(parts[2])
                });
            }
        }
        resolve(disks);
    });
  });
});

ipcMain.handle('read-directory', async (_event, dirPath) => {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    const items = [];

    for (const entry of entries) {
      if (entry.name.startsWith('$') || 
          entry.name === 'System Volume Information' ||
          (process.platform === 'darwin' && entry.name.startsWith('.'))) {
        continue;
      }

      const fullPath = path.join(dirPath, entry.name);
      const isDirectory = entry.isDirectory();

      let size = 0;
      if (!isDirectory) {
        try {
          const stats = fs.statSync(fullPath);
          size = stats.size;
        } catch {}
      }

      items.push({
        name: entry.name,
        path: fullPath,
        isDirectory,
        size,
        sizeCalculated: !isDirectory
      });
    }

    return { success: true, items };
  } catch (error: any) {
    return { success: false, error: error.message, items: [] };
  }
});

// Window controls
ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => {
  if (mainWindow) {
    mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
  }
});
ipcMain.on('window-close', () => mainWindow?.close());

ipcMain.on('open-settings-window', () => {
  createSettingsWindow();
});

ipcMain.on('settings-window-minimize', () => {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.minimize();
  }
});

ipcMain.on('settings-window-maximize', () => {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.isMaximized() ? settingsWindow.unmaximize() : settingsWindow.maximize();
  }
});

ipcMain.on('settings-window-close', () => {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.close();
  }
});

ipcMain.handle('get-temp-path', async () => {
  const os = require('os');
  return os.tmpdir();
});

ipcMain.handle('ensure-dir', async (_event, dirPath) => {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('write-file', async (_event, filePath, content) => {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, content, 'utf-8');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('read-file', async (_event, filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return { success: true, content };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Language handler
ipcMain.handle('get-default-language', () => {
  return getCurrentLanguage();
});

// Shortcut handlers
ipcMain.handle('get-shortcut', () => currentShortcut);
ipcMain.handle('set-shortcut', (_event, shortcut) => {
  const success = registerGlobalShortcut(shortcut);
  if (success) {
    const settings = loadSettings();
    settings.quickSummonShortcut = shortcut;
    saveSettings(settings);
  }
  return success;
});

ipcMain.handle('get-screenshot-shortcut', () => currentScreenshotShortcut);
ipcMain.handle('set-screenshot-shortcut', (_event, shortcut) => {
  const success = registerScreenshotShortcut(shortcut);
  if (success) {
    const settings = loadSettings();
    settings.screenshotShortcut = shortcut;
    saveSettings(settings);
  }
  return success;
});

// Screenshot actions
ipcMain.on('start-screenshot', () => startScreenshot());
ipcMain.on('screenshot-cancel', () => {
  if (screenshotWindow && !screenshotWindow.isDestroyed()) {
    screenshotWindow.close();
    screenshotWindow = null;
  }
});

// Screenshot save - save to file
ipcMain.on('screenshot-save', async (_event, imageData: string) => {
  try {
    const { dialog } = require('electron');
    const result = await dialog.showSaveDialog({
      title: '保存截图',
      defaultPath: `screenshot_${Date.now()}.png`,
      filters: [{ name: 'PNG Image', extensions: ['png'] }]
    });

    if (!result.canceled && result.filePath) {
      // Remove data URL prefix and convert to buffer
      const base64Data = imageData.replace(/^data:image\/png;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');
      fs.writeFileSync(result.filePath, buffer);
    }

    // Close screenshot window
    if (screenshotWindow && !screenshotWindow.isDestroyed()) {
      screenshotWindow.close();
      screenshotWindow = null;
    }
  } catch (error) {
    console.error('Failed to save screenshot:', error);
  }
});

// Screenshot copy - copy to clipboard
ipcMain.on('screenshot-copy', async (_event, imageData: string) => {
  try {
    const { clipboard } = require('electron');
    // Remove data URL prefix and convert to buffer
    const base64Data = imageData.replace(/^data:image\/png;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const image = nativeImage.createFromBuffer(buffer);
    clipboard.writeImage(image);

    // Close screenshot window
    if (screenshotWindow && !screenshotWindow.isDestroyed()) {
      screenshotWindow.close();
      screenshotWindow = null;
    }
  } catch (error) {
    console.error('Failed to copy screenshot:', error);
  }
});

// Screenshot analyze - send to AI for analysis
ipcMain.on('screenshot-analyze', async (_event, imageData: string) => {
  try {
    // Close screenshot window first
    if (screenshotWindow && !screenshotWindow.isDestroyed()) {
      screenshotWindow.close();
      screenshotWindow = null;
    }

    // Send to mini window for AI analysis
    if (miniWindow && !miniWindow.isDestroyed()) {
      miniWindow.show();
      miniWindow.focus();
      // 确保窗口已加载完成
      if (miniWindow.webContents.isLoading()) {
        miniWindow.webContents.once('did-finish-load', () => {
          miniWindow?.webContents.send('screenshot-to-analyze', imageData);
        });
      } else {
        miniWindow.webContents.send('screenshot-to-analyze', imageData);
      }
    } else {
      // Create mini window if not exists
      createMiniWindow();
      // Wait for window to be ready, then send image
      const checkAndSend = () => {
        if (miniWindow && !miniWindow.isDestroyed()) {
          if (miniWindow.webContents.isLoading()) {
            miniWindow.webContents.once('did-finish-load', () => {
              miniWindow?.webContents.send('screenshot-to-analyze', imageData);
            });
          } else {
            miniWindow.webContents.send('screenshot-to-analyze', imageData);
          }
        }
      };
      // 等待窗口创建完成
      setTimeout(checkAndSend, 800);
    }
  } catch (error) {
    console.error('Failed to analyze screenshot:', error);
  }
});

ipcMain.on('hide-mini-window', () => {
  if (miniWindow && !miniWindow.isDestroyed()) {
    miniWindow.hide();
  }
});

ipcMain.on('open-main-window', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
  }
});

// Open Folder
ipcMain.handle('open-folder', async (_event, folderPath) => {
  try {
    await shell.openPath(folderPath);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// System Stats - CPU usage tracking
let lastCpuInfo: { idle: number; tick: number } | null = null;
let lastNetStats = { rx: 0, tx: 0, ts: 0 };

function calculateCpuUsage() {
  const os = require('os');
  const cpus = os.cpus();
  let totalIdle = 0;
  let totalTick = 0;

  cpus.forEach((cpu: any) => {
    for (const type in cpu.times) {
      totalTick += cpu.times[type];
    }
    totalIdle += cpu.times.idle;
  });

  let usage = 0;
  if (lastCpuInfo) {
    const idleDiff = totalIdle - lastCpuInfo.idle;
    const tickDiff = totalTick - lastCpuInfo.tick;
    if (tickDiff > 0) {
      usage = 100 - (idleDiff / tickDiff * 100);
    }
  }

  lastCpuInfo = { idle: totalIdle, tick: totalTick };
  return Math.max(0, Math.min(100, Math.round(usage)));
}

// Get system stats (CPU, memory, etc.)
ipcMain.handle('get-system-stats', async () => {
  const os = require('os');
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;

  return {
    cpu: {
      model: cpus[0]?.model || 'Unknown',
      cores: cpus.length,
      speed: cpus[0]?.speed || 0
    },
    memory: {
      total: totalMem,
      used: usedMem,
      free: freeMem,
      percent: Math.round((usedMem / totalMem) * 100)
    },
    platform: process.platform,
    arch: os.arch(),
    hostname: os.hostname(),
    uptime: os.uptime()
  };
});

// Get CPU usage (real-time)
ipcMain.handle('get-cpu-usage', async () => {
  try {
    const os = require('os');
    const usage = calculateCpuUsage();
    const cpus = os.cpus();
    const speed = cpus[0]?.speed || 0;
    return { usage, speed };
  } catch (e) {
    console.error('Failed to get CPU usage:', e);
    return { usage: 0, speed: 0 };
  }
});

// Get disk usage (Windows only)
ipcMain.handle('get-disk-usage', async () => {
  if (process.platform !== 'win32') {
    return [];
  }

  return new Promise((resolve) => {
    execFile('wmic', ['logicaldisk', 'get', 'Caption,FreeSpace,Size,VolumeName'], { windowsHide: true }, (err, stdout) => {
      if (err) {
        console.error('WMIC disk check failed:', err);
        resolve([]);
        return;
      }

      const disks: any[] = [];
      const lines = stdout.trim().split('\n');
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const parts = line.match(/^(\S:)\s+(\d+)\s+(\d+)\s*(.*)$/);
        if (!parts) {
          const simpleParts = line.split(/\s+/);
          if (simpleParts.length >= 3) {
            const caption = simpleParts[0];
            const free = parseInt(simpleParts[1]);
            const size = parseInt(simpleParts[2]);
            if (!isNaN(free) && !isNaN(size) && size > 0) {
              disks.push({
                name: caption,
                total: size,
                free: free,
                used: size - free,
                percent: Math.round(((size - free) / size) * 100)
              });
            }
          }
        } else {
          const size = parseInt(parts[3]);
          const free = parseInt(parts[2]);
          if (size > 0) {
            disks.push({
              name: parts[1],
              total: size,
              free: free,
              used: size - free,
              percent: Math.round(((size - free) / size) * 100)
            });
          }
        }
      }
      resolve(disks);
    });
  });
});

// Get network stats
ipcMain.handle('get-network-stats', async () => {
  try {
    const os = require('os');
    const interfaces = os.networkInterfaces();
    const result: any[] = [];

    for (const name in interfaces) {
      for (const iface of interfaces[name]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          result.push({
            name: name,
            ip: iface.address,
            mac: iface.mac
          });
        }
      }
    }
    return result;
  } catch (e) {
    console.error('Failed to get network stats:', e);
    return [];
  }
});

// Get network speed (Windows only)
ipcMain.handle('get-network-speed', async () => {
  if (process.platform !== 'win32') return { upload: 0, download: 0, interface: 'Unknown' };

  return new Promise((resolve) => {
    execFile('netstat', ['-e'], { windowsHide: true }, (err, stdout) => {
      if (err) {
        resolve({ upload: 0, download: 0, interface: 'Unknown' });
        return;
      }

      const lines = stdout.split('\n');
      const bytesLine = lines.find(l => l.trim().startsWith('Bytes'));

      if (bytesLine) {
        const parts = bytesLine.trim().split(/\s+/);
        if (parts.length >= 3) {
          const rx = parseInt(parts[1]);
          const tx = parseInt(parts[2]);
          const now = Date.now();

          let downloadSpeed = 0;
          let uploadSpeed = 0;

          if (lastNetStats.ts > 0) {
            const timeDiff = (now - lastNetStats.ts) / 1000;
            if (timeDiff > 0) {
              downloadSpeed = Math.max(0, (rx - lastNetStats.rx) / timeDiff);
              uploadSpeed = Math.max(0, (tx - lastNetStats.tx) / timeDiff);
            }
          }

          lastNetStats = { rx, tx, ts: now };

          resolve({
            upload: Math.round(uploadSpeed),
            download: Math.round(downloadSpeed),
            interface: 'Ethernet/WiFi'
          });
          return;
        }
      }
      resolve({ upload: 0, download: 0, interface: 'Unknown' });
    });
  });
});

// Get disk IO (Windows only)
ipcMain.handle('get-disk-io', async () => {
  if (process.platform !== 'win32') return { read: 0, write: 0 };

  return new Promise((resolve) => {
    // 使用 typeperf 获取磁盘读写速度（每秒字节数）
    execFile('typeperf', [
      '\\PhysicalDisk(_Total)\\Disk Read Bytes/sec',
      '\\PhysicalDisk(_Total)\\Disk Write Bytes/sec',
      '-sc', '1'
    ], { windowsHide: true, timeout: 2000 }, (err, stdout) => {
      if (err) {
        resolve({ read: 0, write: 0 });
        return;
      }

      try {
        const lines = stdout.trim().split('\n');
        if (lines.length >= 3) {
          // 第三行包含数据
          const dataLine = lines[2];
          const values = dataLine.split(',');
          
          if (values.length >= 3) {
            // 移除引号并解析数值
            const readBytes = parseFloat(values[1].replace(/"/g, '')) || 0;
            const writeBytes = parseFloat(values[2].replace(/"/g, '')) || 0;
            
            resolve({ 
              read: Math.max(0, readBytes),
              write: Math.max(0, writeBytes)
            });
            return;
          }
        }
      } catch (parseErr) {
        console.error('Parse disk IO error:', parseErr);
      }
      
      resolve({ read: 0, write: 0 });
    });
  });
});

// Get GPU info (Windows only)
ipcMain.handle('get-gpu-info', async () => {
  if (process.platform !== 'win32') return { name: 'Unknown GPU', usage: 0, memory: { used: 0, total: 0 } };

  return new Promise((resolve) => {
    execFile('wmic', ['path', 'win32_videocontroller', 'get', 'Name,AdapterRAM'], { windowsHide: true }, (err, stdout) => {
      if (err) {
        resolve({ name: 'Unknown GPU', usage: 0, memory: { used: 0, total: 0 } });
        return;
      }

      const lines = stdout.trim().split('\n');
      let gpuName = 'Unknown GPU';
      let vram = 0;

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const match = line.match(/^(.*)\s+(\d+)$/);
        if (match) {
          const name = match[1].trim();
          const ram = parseInt(match[2]);

          if (!name.toLowerCase().includes('intel') && ram > 0) {
            gpuName = name;
            vram = ram;
            break;
          }

          if (i === 1) {
            gpuName = name;
            vram = ram;
          }
        }
      }

      resolve({
        name: gpuName,
        usage: 0,
        memory: { used: 0, total: vram }
      });
    });
  });
});

// Get Platform
ipcMain.handle('get-platform', () => {
  return process.platform;
});

// Get Language
ipcMain.handle('get-language', () => {
  return getCurrentLanguage();
});

// Set Language
ipcMain.handle('set-language', (_event, lang) => {
  const settings = loadSettings();
  settings.language = lang;
  saveSettings(settings);
  updateTrayMenu();
  return true;
});

// Calculate folder size
ipcMain.handle('calculate-folder-size', async (_event, folderPath) => {
  const maxFiles = 50000;
  const maxDepth = 20;

  const calculateSizeAsync = async (dir: string, depth = 0): Promise<{ totalSize: number; truncated: boolean }> => {
    let totalSize = 0;
    let fileCount = 0;
    let truncated = false;

    const queue: { path: string; depth: number }[] = [{ path: dir, depth }];

    while (queue.length > 0 && fileCount < maxFiles) {
      const batch = queue.splice(0, 100);

      for (const item of batch) {
        if (fileCount >= maxFiles) {
          truncated = true;
          break;
        }
        if (item.depth > maxDepth) {
          truncated = true;
          continue;
        }

        try {
          const entries = await fs.promises.readdir(item.path, { withFileTypes: true });

          for (const entry of entries) {
            if (fileCount >= maxFiles) {
              truncated = true;
              break;
            }

            if (entry.name.startsWith('$') ||
                entry.name === 'System Volume Information' ||
                entry.name === 'Recovery' ||
                (process.platform === 'darwin' && entry.name.startsWith('.'))) continue;

            const fullPath = path.join(item.path, entry.name);

            try {
              if (entry.isDirectory()) {
                queue.push({ path: fullPath, depth: item.depth + 1 });
              } else {
                const stats = await fs.promises.stat(fullPath);
                totalSize += stats.size;
                fileCount++;
              }
            } catch {
              // Ignore inaccessible files
            }
          }
        } catch {
          // Ignore inaccessible directories
        }
      }

      if (queue.length > 0) {
        await new Promise(resolve => setImmediate(resolve));
      }
    }

    if (queue.length > 0) {
      truncated = true;
    }

    return { totalSize, truncated };
  };

  try {
    const { totalSize, truncated } = await calculateSizeAsync(folderPath);
    return { path: folderPath, size: totalSize, truncated };
  } catch (error: any) {
    return { path: folderPath, size: 0, truncated: false, error: error.message };
  }
});

// Delete path
ipcMain.handle('delete-path', async (_event, targetPath) => {
  const { exec } = require('child_process');

  try {
    const stats = fs.statSync(targetPath);

    if (stats.isDirectory()) {
      try {
        fs.rmSync(targetPath, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
        return { success: true };
      } catch (nodeError: any) {
        return new Promise((resolve) => {
          if (process.platform === 'darwin') {
            exec(`rm -rf "${targetPath}"`, (error: any) => {
              resolve({ success: !error, error: error ? nodeError.message : null });
            });
          } else {
            const cmd = `rd /s /q "${targetPath}"`;
            execFile('cmd.exe', ['/c', cmd], { windowsHide: true }, (error) => {
              resolve({ success: !error, error: error ? nodeError.message : null });
            });
          }
        });
      }
    } else {
      try {
        fs.unlinkSync(targetPath);
        return { success: true };
      } catch (unlinkError: any) {
        return new Promise((resolve) => {
          if (process.platform === 'darwin') {
            exec(`rm -f "${targetPath}"`, (error: any) => {
              resolve({ success: !error, error: error ? unlinkError.message : null });
            });
          } else {
            execFile('cmd.exe', ['/c', `del /f /q "${targetPath}"`], { windowsHide: true }, (error) => {
              resolve({ success: !error, error: error ? unlinkError.message : null });
            });
          }
        });
      }
    }
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return { success: true };
    }
    return { success: false, error: error.message };
  }
});

// Delete multiple paths
ipcMain.handle('delete-paths', async (_event, paths: string[]) => {
  const { exec } = require('child_process');
  const results = [];

  for (const targetPath of paths) {
    const result = await new Promise(async (resolve) => {
      try {
        const stats = fs.statSync(targetPath);

        if (stats.isDirectory()) {
          try {
            fs.rmSync(targetPath, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
            resolve({ path: targetPath, success: true });
          } catch (nodeError: any) {
            if (process.platform === 'darwin') {
              exec(`rm -rf "${targetPath}"`, (error: any) => {
                resolve({ path: targetPath, success: !error, error: error?.message });
              });
            } else {
              execFile('cmd.exe', ['/c', `rd /s /q "${targetPath}"`], { windowsHide: true }, (error) => {
                resolve({ path: targetPath, success: !error, error: error ? nodeError.message : null });
              });
            }
          }
        } else {
          try {
            fs.unlinkSync(targetPath);
            resolve({ path: targetPath, success: true });
          } catch (unlinkError: any) {
            if (process.platform === 'darwin') {
              exec(`rm -f "${targetPath}"`, (error: any) => {
                resolve({ path: targetPath, success: !error, error: error?.message || unlinkError.message });
              });
            } else {
              execFile('cmd.exe', ['/c', `del /f /q "${targetPath}"`], { windowsHide: true }, (error) => {
                resolve({ path: targetPath, success: !error, error: error?.message || unlinkError.message });
              });
            }
          }
        }
      } catch (error: any) {
        if (error.code === 'ENOENT') {
          resolve({ path: targetPath, success: true });
        } else {
          resolve({ path: targetPath, success: false, error: error.message });
        }
      }
    });

    results.push(result);
  }
  return results;
});

// Get folder info
ipcMain.handle('get-folder-info', async (_event, folderPath) => {
  try {
    let totalSize = 0;
    let fileCount = 0;
    let folderCount = 0;
    const subFolders: string[] = [];
    const isMac = process.platform === 'darwin';

    const entries = fs.readdirSync(folderPath, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith('$') || (isMac && entry.name.startsWith('.'))) continue;
      const fullPath = path.join(folderPath, entry.name);

      if (entry.isDirectory()) {
        folderCount++;
        subFolders.push(entry.name);
      } else {
        fileCount++;
        try {
          const stats = fs.statSync(fullPath);
          totalSize += stats.size;
        } catch {}
      }
    }

    return {
      success: true,
      path: folderPath,
      totalSize,
      fileCount,
      folderCount,
      subFolders: subFolders.slice(0, 20)
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Open program
ipcMain.handle('open-program', async (_event, programPath) => {
  try {
    const error = await shell.openPath(programPath);
    if (error) {
      return { success: false, error };
    }
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
});

// Open path
ipcMain.handle('open-path', async (_event, filePath) => {
  try {
    let fullPath = filePath;
    if (!path.isAbsolute(filePath)) {
      fullPath = path.join(__dirname, filePath);
    }
    await shell.openPath(fullPath);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Open with dialog
ipcMain.handle('open-with-dialog', async (_event, filePath) => {
  if (process.platform === 'darwin') {
    try {
      await shell.openPath(filePath);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  } else {
    return new Promise((resolve) => {
      execFile('rundll32.exe', ['shell32.dll,OpenAs_RunDLL', filePath], { windowsHide: true }, (error) => {
        if (error) {
          resolve({ success: false, error: error.message });
        } else {
          resolve({ success: true });
        }
      });
    });
  }
});

// Clean temp folder except
ipcMain.handle('clean-temp-folder-except', async (_event, folderPath, exceptFileName) => {
  try {
    if (!fs.existsSync(folderPath)) {
      return { success: true, deleted: 0 };
    }

    const files = fs.readdirSync(folderPath);
    let deletedCount = 0;

    for (const file of files) {
      if (file === exceptFileName) {
        continue;
      }

      const filePath = path.join(folderPath, file);
      try {
        const stat = fs.statSync(filePath);
        if (stat.isFile()) {
          fs.unlinkSync(filePath);
          deletedCount++;
        }
      } catch {
        // Ignore single file deletion failure
      }
    }

    return { success: true, deleted: deletedCount };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

// Get memory details
ipcMain.handle('get-memory-details', async () => {
  const os = require('os');
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;

  return {
    success: true,
    memory: {
      total: totalMem,
      used: usedMem,
      free: freeMem,
      percent: Math.round((usedMem / totalMem) * 100)
    }
  };
});

// Get running processes (for memory cleaner)
ipcMain.handle('get-processes', async () => {
  if (process.platform !== 'win32') {
    return { success: false, error: 'Only supported on Windows' };
  }

  return new Promise((resolve) => {
    execFile('tasklist', ['/FO', 'CSV', '/NH'], { windowsHide: true, maxBuffer: 1024 * 1024 * 10 }, (err, stdout) => {
      if (err) {
        resolve({ success: false, error: err.message });
        return;
      }

      const processes: any[] = [];
      const lines = stdout.trim().split('\n');

      for (const line of lines) {
        const match = line.match(/"([^"]+)","(\d+)","([^"]+)","([^"]+)","([^"]+)"/);
        if (match) {
          const name = match[1];
          const pid = parseInt(match[2]);
          const memStr = match[5].replace(/[^\d]/g, '');
          const memKB = parseInt(memStr) || 0;

          processes.push({
            name,
            pid,
            memoryMB: memKB / 1024 // Convert KB to MB
          });
        }
      }

      resolve({ success: true, processes });
    });
  });
});

// Kill process
ipcMain.handle('kill-process', async (_event, pid: number) => {
  if (process.platform !== 'win32') {
    return { success: false, error: 'Only supported on Windows' };
  }

  return new Promise((resolve) => {
    execFile('taskkill', ['/PID', pid.toString(), '/F'], { windowsHide: true }, (err) => {
      if (err) {
        resolve({ success: false, error: err.message });
      } else {
        resolve({ success: true });
      }
    });
  });
});

// Registry handlers (Windows only)
ipcMain.handle('get-cleanable-registry-locations', async () => {
  if (process.platform !== 'win32') {
    return { success: false, error: 'Only supported on Windows' };
  }

  // 返回可清理的注册表位置列表
  const locations = [
    // 卸载残留
    { path: 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall', name: '已安装程序 (系统)', category: 'uninstall' },
    { path: 'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall', name: '已安装程序 (用户)', category: 'uninstall' },
    // 启动项
    { path: 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run', name: '系统启动项', category: 'startup' },
    { path: 'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run', name: '用户启动项', category: 'startup' },
    // 最近使用
    { path: 'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Explorer\\RecentDocs', name: '最近文档', category: 'recent' },
    { path: 'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Explorer\\TypedPaths', name: '地址栏历史', category: 'recent' },
    { path: 'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Explorer\\RunMRU', name: '运行历史', category: 'recent' }
  ];

  return { success: true, locations };
});

ipcMain.handle('get-registry-keys', async (_event, rootKey: string, subPath: string) => {
  if (process.platform !== 'win32') {
    return { success: false, error: 'Only supported on Windows', items: [] };
  }

  return new Promise((resolve) => {
    const fullPath = `${rootKey}\\${subPath}`;

    // 使用 reg query 命令查询注册表
    execFile('reg', ['query', fullPath], { windowsHide: true, maxBuffer: 1024 * 1024 * 5 }, (err, stdout) => {
      if (err) {
        resolve({ success: false, error: err.message, items: [] });
        return;
      }

      const items: { name: string; path: string; type: string }[] = [];
      const lines = stdout.split('\n');

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        // 检测子键（以完整路径开头的行）
        if (trimmed.startsWith('HKEY_')) {
          // 这是一个子键路径
          if (trimmed !== fullPath) {
            const keyName = trimmed.split('\\').pop() || trimmed;
            items.push({
              name: keyName,
              path: trimmed,
              type: 'key'
            });
          }
        }
      }

      resolve({ success: true, items });
    });
  });
});

ipcMain.handle('delete-registry-key', async (_event, keyPath: string) => {
  if (process.platform !== 'win32') {
    return { success: false, error: 'Only supported on Windows' };
  }

  return new Promise((resolve) => {
    // 使用 reg delete 命令删除注册表键
    // /f 表示强制删除，不提示确认
    execFile('reg', ['delete', keyPath, '/f'], { windowsHide: true }, (err) => {
      if (err) {
        resolve({ success: false, error: err.message });
      } else {
        resolve({ success: true });
      }
    });
  });
});

// ========== Node.js 执行 API ==========

/**
 * 执行Node.js代码
 * 这是核心API，允许Q应用执行任意Node.js代码
 */
ipcMain.handle('node-execute', async (event, options: {
  appId: string;
  appName: string;
  code: string;
  timeout?: number;
}) => {
  const parentWindow = BrowserWindow.fromWebContents(event.sender) || undefined;

  return executeNodeCode({
    appId: options.appId,
    appName: options.appName,
    code: options.code,
    timeout: options.timeout || 30000,
    parentWindow
  });
});

/**
 * 检查代码需要的权限（不执行）
 */
ipcMain.handle('node-check-permissions', async (_event, code: string) => {
  return checkCodePermissions(code);
});

/**
 * 获取所有权限定义
 */
ipcMain.handle('node-get-permissions', async () => {
  return PERMISSIONS;
});

/**
 * 获取官方应用的默认权限
 */
ipcMain.handle('node-get-official-permissions', async (_event, appId: string) => {
  return OFFICIAL_APP_PERMISSIONS[appId] || [];
});

/**
 * 检查应用是否有某个权限
 */
ipcMain.handle('node-has-permission', async (_event, appId: string, permissionId: string) => {
  return permissionManager.hasPermission(appId, permissionId);
});

/**
 * 获取应用的所有已授权权限
 */
ipcMain.handle('node-get-app-permissions', async (_event, appId: string) => {
  return permissionManager.getAppPermissions(appId);
});

/**
 * 撤销应用的所有权限
 */
ipcMain.handle('node-revoke-permissions', async (_event, appId: string) => {
  permissionManager.revokeAppPermissions(appId);
  return { success: true };
});

/**
 * 检查是否为官方应用
 */
ipcMain.handle('node-is-official-app', async (_event, appId: string) => {
  return permissionManager.isOfficialApp(appId);
});
