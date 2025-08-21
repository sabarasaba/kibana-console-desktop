import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  getServerUrl: () => ipcRenderer.invoke('get-server-url'),
  saveConnection: (connectionInfo: any) => ipcRenderer.invoke('save-connection', connectionInfo),
  getConnection: () => ipcRenderer.invoke('get-connection'),
  testConnection: (connectionInfo: any) => ipcRenderer.invoke('test-connection', connectionInfo)
});