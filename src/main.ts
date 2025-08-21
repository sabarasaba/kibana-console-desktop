import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { startServer } from './server';

let mainWindow: BrowserWindow | null = null;
let serverInstance: any = null;

async function createWindow() {
  const iconPath = path.join(__dirname, '..', 'src', 'icon.icns');
  
  console.log('Platform:', process.platform);
  console.log('Icon path:', iconPath);
  console.log('Icon exists:', fs.existsSync(iconPath));
  
  const windowOptions: any = {
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  };
  
  // Only set icon if file exists
  if (fs.existsSync(iconPath)) {
    windowOptions.icon = iconPath;
  }
  
  mainWindow = new BrowserWindow(windowOptions);

  // Force set the dock icon on macOS
  if (process.platform === 'darwin' && fs.existsSync(iconPath)) {
    const { nativeImage } = require('electron');
    const image = nativeImage.createFromPath(iconPath);
    app.dock.setIcon(image);
    console.log('Dock icon set:', iconPath);
  }

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  serverInstance = await startServer();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (serverInstance) {
    serverInstance.close();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('get-server-url', () => {
  return 'http://localhost:3001';
});

const getConnectionFilePath = () => {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'elasticsearch-connection.json');
};

ipcMain.handle('save-connection', async (event, connectionInfo) => {
  try {
    const filePath = getConnectionFilePath();
    if (connectionInfo === null) {
      // Delete the file if connectionInfo is null
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } else {
      await fs.promises.writeFile(filePath, JSON.stringify(connectionInfo, null, 2));
    }
    return true;
  } catch (error) {
    console.error('Failed to save connection:', error);
    return false;
  }
});

ipcMain.handle('get-connection', async () => {
  try {
    const filePath = getConnectionFilePath();
    if (fs.existsSync(filePath)) {
      const data = await fs.promises.readFile(filePath, 'utf-8');
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    console.error('Failed to load connection:', error);
    return null;
  }
});

ipcMain.handle('test-connection', async (event, connectionInfo) => {
  try {
    const protocol = connectionInfo.useSSL ? 'https' : 'http';
    const url = `${protocol}://${connectionInfo.host}:${connectionInfo.port}`;
    
    const headers: any = {
      'Content-Type': 'application/json'
    };
    
    if (connectionInfo.useApiKey && connectionInfo.apiKey) {
      headers['Authorization'] = `ApiKey ${connectionInfo.apiKey}`;
    } else if (connectionInfo.username && connectionInfo.password) {
      const credentials = Buffer.from(`${connectionInfo.username}:${connectionInfo.password}`).toString('base64');
      headers['Authorization'] = `Basic ${credentials}`;
    }
    
    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(5000)
    });
    
    return response.ok || response.status === 401;
  } catch (error) {
    console.error('Connection test failed:', error);
    return false;
  }
});