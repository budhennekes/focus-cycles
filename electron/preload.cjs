const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('focusCyclesBridge', {
  isElectron: true,
  platform: process.platform,
  loadStore: () => ipcRenderer.invoke('store:load'),
  saveStore: (store) => ipcRenderer.invoke('store:save', store),
  getDataPath: () => ipcRenderer.invoke('store:data-path'),
  updateTrayTitle: (title) => ipcRenderer.invoke('tray:update-title', title),
  notify: (title, body) => ipcRenderer.invoke('app:notify', { title, body }),
  setWindowMode: (mode, miniLayout) =>
    ipcRenderer.invoke('window:set-mode', mode, miniLayout),
  showMiniHud: (miniLayout) => ipcRenderer.invoke('mini:show', miniLayout),
  hideMiniHud: (restoreMain) => ipcRenderer.invoke('mini:hide', restoreMain),
  setMiniOnMinimize: (enabled) => ipcRenderer.invoke('mini:set-on-minimize', enabled),
  sendHudAction: (action, payload) =>
    ipcRenderer.invoke('hud:action', { action, payload }),
  setAlwaysOnTop: (enabled) => ipcRenderer.invoke('window:set-always-on-top', enabled),
  getAlwaysOnTop: () => ipcRenderer.invoke('window:get-always-on-top'),
  saveTextFile: (defaultFilename, content) =>
    ipcRenderer.invoke('file:save-text', { defaultFilename, content }),
  openMainWindow: (command) => ipcRenderer.invoke('window:open-main', command),
  hidePopover: () => ipcRenderer.invoke('popover:hide'),
  onStoreUpdated: (listener) => {
    const handler = (_event, store) => listener(store);
    ipcRenderer.on('store:updated', handler);
    return () => ipcRenderer.removeListener('store:updated', handler);
  },
  onMenuCommand: (listener) => {
    const handler = (_event, command) => listener(command);
    ipcRenderer.on('menu:command', handler);
    return () => ipcRenderer.removeListener('menu:command', handler);
  },
  onHudAction: (listener) => {
    const handler = (_event, data) => listener(data?.action, data?.payload);
    ipcRenderer.on('hud:action', handler);
    return () => ipcRenderer.removeListener('hud:action', handler);
  },
});
