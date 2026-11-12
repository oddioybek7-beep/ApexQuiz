// Oyna (renderer) faqat shu cheklangan funksiyalarni ko'radi.
// Server kaliti va fayl tizimi oynaga hech qachon berilmaydi.
const { contextBridge, ipcRenderer } = require('electron');

function listen(channel, cb) {
  const h = (_e, data) => cb(data);
  ipcRenderer.on(channel, h);
  return () => ipcRenderer.removeListener(channel, h);
}

contextBridge.exposeInMainWorld('apex', {
  server: {
    start: () => ipcRenderer.invoke('server:start'),
    stop: () => ipcRenderer.invoke('server:stop'),
    restart: () => ipcRenderer.invoke('server:restart'),
    state: () => ipcRenderer.invoke('server:state'),
    retryTunnel: () => ipcRenderer.invoke('tunnel:retry'),
    unlock: () => ipcRenderer.invoke('server:unlock'),
    onAlert: cb => listen('server:alert', cb),
    onUpdate: cb => listen('server:update', cb),
    onCrash: cb => listen('server:crash', cb),
  },
  game: {
    create: (title, questions, timer) => ipcRenderer.invoke('game:create', { title, questions, timer }),
    state: pin => ipcRenderer.invoke('game:state', pin),
    next: pin => ipcRenderer.invoke('game:next', pin),
    settings: (pin, timer) => ipcRenderer.invoke('game:settings', pin, timer),
    end: pin => ipcRenderer.invoke('game:end', pin),
  },
  tests: {
    list: () => ipcRenderer.invoke('tests:list'),
    add: (name, level) => ipcRenderer.invoke('tests:add', { name, level }),
    get: id => ipcRenderer.invoke('tests:get', id),
    save: test => ipcRenderer.invoke('tests:save', test),
    remove: id => ipcRenderer.invoke('tests:remove', id),
  },
});
