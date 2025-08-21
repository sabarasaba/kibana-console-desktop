import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import {
  EuiProvider,
  EuiPageTemplate,
  EuiSelect,
  EuiFlexGroup,
  EuiFlexItem,
  EuiText,
  EuiButton,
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

export const makeHttpRequest = async (path: string, options: any = {}) => {
  const serverUrl = await window.electronAPI.getServerUrl();
  const url = `${serverUrl}${path}`;
  let response = null;
  let body = null;

  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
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

function App() {
  const [selectedLanguage, setSelectedLanguage] = useState(getInitialLanguage());
  const [isConnected, setIsConnected] = useState(false);
  const [connectionInfo, setConnectionInfo] = useState<ConnectionInfo | null>(null);
  const [savedConnection, setSavedConnection] = useState<ConnectionInfo | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  React.useEffect(() => {
    // Always start with the connection screen
    // Load saved connection to pre-fill the form, but don't auto-connect
    window.electronAPI.getConnection().then(async (saved) => {
      if (saved) {
        setSavedConnection(saved);
        console.log('Found saved connection, but requiring explicit login');
      }
    });
  }, []);

  const handleConnect = async (connection: ConnectionInfo) => {
    const success = await window.electronAPI.testConnection(connection);
    if (success) {
      await window.electronAPI.saveConnection(connection);

      // Update server with connection info
      const serverUrl = await window.electronAPI.getServerUrl();
      await fetch(`${serverUrl}/api/console/update_connection`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(connection),
      });

      // Start transition
      setIsTransitioning(true);
      
      // Wait for fade out animation to complete
      setTimeout(() => {
        setConnectionInfo(connection);
        setIsConnected(true);
        setIsTransitioning(false);
      }, 300); // Match the fade out duration
    } else {
      throw new Error('Failed to connect to Elasticsearch');
    }
  };

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLanguage = e.target.value;
    localStorage.setItem('console-language', newLanguage);
    setSelectedLanguage(newLanguage);
    window.location.reload();
  };

  const http = {
    get: async (path: string, options?: any) => {
      return await makeHttpRequest(path, {
        method: 'GET',
        ...options,
      });
    },

    post: async (path: string, body?: any, options?: any) => {
      return await makeHttpRequest(path, {
        method: 'POST',
        body: JSON.stringify(body),
        ...options,
      });
    }
  };

  if (!isConnected) {
    return (
      <EuiProvider colorMode="light">
        <div className={`app-container ${isTransitioning ? 'fade-out' : ''}`}>
          <ConnectionScreen onConnect={handleConnect} savedConnection={savedConnection} />
        </div>
      </EuiProvider>
    );
  }

  return (
    <EuiProvider colorMode="light">
      <div className={`app-container ${isTransitioning ? 'fade-out' : ''}`}>
        <EuiPageTemplate
          restrictWidth={false}
          bottomBorder={bottomBorder}
          offset={0}
          grow={false}
        >
        <EuiPageTemplate.Header
          iconType="logoElastic"
          pageTitle="Kibana Console"
          paddingSize="m"
          rightSideItems={[
            <EuiButton
              key="disconnect"
              size="s"
              onClick={async () => {
                // Start transition
                setIsTransitioning(true);
                localStorage.removeItem('elasticsearch-connection');
                // Clear the saved connection from electron store
                await window.electronAPI.saveConnection(null);
                // Clear server connection info
                const serverUrl = await window.electronAPI.getServerUrl();
                await fetch(`${serverUrl}/api/console/update_connection`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(null),
                });

                // Wait for fade out animation to complete
                setTimeout(() => {
                  setIsConnected(false);
                  setConnectionInfo(null);
                  setIsTransitioning(false);
                }, 300); // Match the fade out duration
              }}
            >
              Disconnect
            </EuiButton>
          ]}
        />

        <EuiPageTemplate.Section paddingSize='none'>
          <OneConsole
            lang={selectedLanguage}
            http={http}
            stackVersion="9.0.0"
          />
        </EuiPageTemplate.Section>
      </EuiPageTemplate>
      </div>
    </EuiProvider>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(<App />);
