import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import {
  EuiProvider,
  EuiPageTemplate,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiIcon,
  EuiButtonIcon,
  EuiText,
} from '@elastic/eui';
import './app.css';
import { ConnectionScreen, ConnectionInfo } from './ConnectionScreen';

const { OneConsole } = require('../../one-console-dist/react/index.js');

declare global {
  interface Window {
    electronAPI: {
      getServerUrl: () => Promise<string>;
      saveConnection: (connectionInfo: ConnectionInfo | null) => Promise<void>;
      getConnection: () => Promise<ConnectionInfo | null>;
      testConnection: (connectionInfo: ConnectionInfo) => Promise<boolean>;
    };
  }
}

const bottomBorder = 'extended';

const languageOptions = [
  { value: 'en', text: 'English' },
  { value: 'fr-FR', text: 'French' },
  { value: 'ja-JP', text: 'Japanese' },
  { value: 'zh-CN', text: 'Chinese' },
];

const getInitialLanguage = () => {
  const storedLang = localStorage.getItem('console-language');
  return storedLang && languageOptions.find(opt => opt.value === storedLang) ? storedLang : 'en';
};

export const makeHttpRequest = async (path: string, options: any = {}, connectionId?: string) => {
  const serverUrl = await window.electronAPI.getServerUrl();
  const url = `${serverUrl}${path}`;
  let response = null;
  let body = null;

  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(connectionId ? { 'X-Connection-Id': connectionId } : {}),
      },
      ...options,
    });
  } catch (err: any) {
    throw new Error(`${err.message} (path: ${path})`);
  }

  const contentType = response.headers.get('Content-Type') || '';

  if (contentType.includes('application/json')) {
    body = await response.json();
  } else {
    body = await response.text();
  }

  // Return the format Console expects: { response, body }
  return {
    response: response,
    body: body
  };
};

interface ConsoleTab {
  id: string;
  name: string;
  connection?: ConnectionInfo;
}

function App() {
  const [selectedLanguage, setSelectedLanguage] = useState(getInitialLanguage());
  const [tabs, setTabs] = useState<ConsoleTab[]>([
    { id: 'tab-initial', name: 'New Connection' }
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('tab-initial');
  const [savedConnection, setSavedConnection] = useState<ConnectionInfo | null>(null);

  useEffect(() => {
    // Load saved connection to pre-fill the form
    window.electronAPI.getConnection().then(async (saved) => {
      if (saved) {
        setSavedConnection(saved);
      }
    });
  }, []);

  const handleConnect = async (tabId: string, connection: ConnectionInfo) => {
    const success = await window.electronAPI.testConnection(connection);
    if (success) {
      // Update server with connection info for this tab
      const serverUrl = await window.electronAPI.getServerUrl();
      await fetch(`${serverUrl}/api/console/update_connection`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Connection-Id': tabId,
        },
        body: JSON.stringify(connection),
      });

      // Update the tab with connection info
      setTabs(prevTabs => prevTabs.map(tab => 
        tab.id === tabId 
          ? { ...tab, name: connection.name || `${connection.host}:${connection.port}`, connection }
          : tab
      ));
    } else {
      throw new Error('Failed to connect to Elasticsearch');
    }
  };

  const addNewTab = () => {
    const newTabId = `tab-${Date.now()}`;
    const newTab: ConsoleTab = {
      id: newTabId,
      name: 'New Connection'
    };
    setTabs(prevTabs => [newTab, ...prevTabs]);
    setActiveTabId(newTabId);
  };

  const closeTab = async (tabId: string) => {
    const tabToClose = tabs.find(tab => tab.id === tabId);
    
    // If tab has a connection, disconnect it
    if (tabToClose?.connection) {
      const serverUrl = await window.electronAPI.getServerUrl();
      await fetch(`${serverUrl}/api/console/update_connection`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Connection-Id': tabId,
        },
        body: JSON.stringify(null),
      });
    }

    const newTabs = tabs.filter(tab => tab.id !== tabId);
    setTabs(newTabs);

    // If we closed the active tab, switch to another one
    if (activeTabId === tabId && newTabs.length > 0) {
      setActiveTabId(newTabs[newTabs.length - 1].id);
    }
  };

  const createHttpForTab = (tabId: string) => ({
    get: async (path: string, options?: any) => {
      return await makeHttpRequest(path, {
        method: 'GET',
        ...options,
      }, tabId);
    },

    post: async (path: string, body?: any, options?: any) => {
      return await makeHttpRequest(path, {
        method: 'POST',
        body: JSON.stringify(body),
        ...options,
      }, tabId);
    }
  });

  const activeTab = tabs.find(tab => tab.id === activeTabId);
  const canCloseTab = tabs.length > 1;

  const tabStyle = (isSelected: boolean) => ({
    width: '100%',
    padding: '12px 16px',
    cursor: 'pointer',
    backgroundColor: isSelected ? '#f5f7fa' : 'transparent',
    borderLeft: isSelected ? '3px solid #006bb4' : '3px solid transparent',
    borderTop: 'none',
    borderRight: 'none',
    borderBottom: '1px solid #d3dae6',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: isSelected ? '#f5f7fa' : '#fafbfd',
    }
  });

  return (
    <EuiProvider colorMode="light">
      <div className="app-container" style={{ height: '100vh', overflow: 'hidden' }}>
        <EuiFlexGroup gutterSize="none" style={{ height: '100%' }}>
          <EuiFlexItem grow={false} style={{ width: '150px', height: '100%' }}>
            <EuiPanel 
              paddingSize="none" 
              hasShadow={false}
              style={{ 
                height: '100%', 
                borderRight: '1px solid #d3dae6',
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <div 
                style={{
                  ...tabStyle(false),
                  borderTop: 'none',
                  borderBottom: '1px solid #d3dae6',
                  justifyContent: 'center'
                }}
                onClick={addNewTab}
              >
                <EuiIcon type="plus" size="m" />
              </div>
              <div style={{ flex: 1, overflowY: 'auto' }}>
                {tabs.map((tab) => (
                  <div
                    key={tab.id}
                    style={tabStyle(tab.id === activeTabId)}
                    onClick={() => setActiveTabId(tab.id)}
                  >
                    <EuiFlexGroup gutterSize="s" alignItems="center">
                      <EuiFlexItem grow={false}>
                        {tab.connection && (
                          <EuiIcon type="check" size="s" color="success" />
                        )}
                      </EuiFlexItem>
                      <EuiFlexItem>
                        <EuiText size="s" style={{ 
                          overflow: 'hidden', 
                          textOverflow: 'ellipsis', 
                          whiteSpace: 'nowrap' 
                        }}>
                          {tab.name}
                        </EuiText>
                      </EuiFlexItem>
                    </EuiFlexGroup>
                    {canCloseTab && (
                      <EuiButtonIcon
                        iconType="cross"
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          closeTab(tab.id);
                        }}
                        aria-label={`Close ${tab.name}`}
                        size="xs"
                        color="text"
                      />
                    )}
                  </div>
                ))}
              </div>
            </EuiPanel>
          </EuiFlexItem>
          
          <EuiFlexItem style={{ height: '100%', overflow: 'auto' }}>
            {activeTab && (
              activeTab.connection ? (
                <div key={activeTab.id} style={{ height: '100%' }}>
                  <OneConsole
                    lang={selectedLanguage}
                    http={createHttpForTab(activeTab.id)}
                    stackVersion="9.0.0"
                  />
                </div>
              ) : (
                <ConnectionScreen 
                  onConnect={(connection) => handleConnect(activeTab.id, connection)} 
                  savedConnection={savedConnection}
                />
              )
            )}
          </EuiFlexItem>
        </EuiFlexGroup>
      </div>
    </EuiProvider>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(<App />);