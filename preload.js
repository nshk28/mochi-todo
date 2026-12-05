const { contextBridge, ipcRenderer } = require('electron');

const SEND = ['state:save', 'buddy:settings', 'buddy:summon','mode:toggle', 'note:hide', 'note:resize','stats', 'task-done', 'celebrate', 'buddy:ignore', 'buddy:done', 'confetti:done'];
const INVOKE = ['state:get'];
const LISTEN = ['glass', 'mode', 'visit', 'buddy-settings', 'dismiss'];

contextBridge.exposeInMainWorld('mochi', {
  send: (ch, data) => { if (SEND.includes(ch)) ipcRenderer.send(ch, data); },
  invoke: (ch, data) => (INVOKE.includes(ch) ? ipcRenderer.invoke(ch, data) : Promise.reject(new Error('blocked'))),
  on: (ch, fn) => { if (LISTEN.includes(ch)) ipcRenderer.on(ch, (_e, data) => fn(data)); },
});
