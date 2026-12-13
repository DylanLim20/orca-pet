// Preload for the Skins pop-up: see who is out, switch, bring out, put away, change the order.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('skins', {
  onState: (cb) => ipcRenderer.on('skins-state', (_e, state) => cb(state)),
  choose: (id) => ipcRenderer.send('skins-choose', String(id)),
  add: (id) => ipcRenderer.send('skins-add', String(id)),
  remove: (id) => ipcRenderer.send('skins-remove', String(id)),
  order: (ids) => ipcRenderer.send('skins-order', ids.map(String)),
  close: () => ipcRenderer.send('skins-close')
});
