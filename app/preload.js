const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('dd',{
  get:()=>ipcRenderer.invoke('settings'),
  painting:name=>ipcRenderer.invoke('painting',name),
  save:settings=>ipcRenderer.invoke('save',settings),
  history:()=>ipcRenderer.invoke('episode-history'),
  saveHistory:history=>ipcRenderer.invoke('save-episode-history',history),
});
window.addEventListener('pointerdown', event => {
  if (event.isTrusted) ipcRenderer.send('saver-pointer-down');
}, { capture: true });
