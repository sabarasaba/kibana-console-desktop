import React, { useState } from 'react';
import {
  EuiButton,
  EuiFieldText,
  EuiFieldPassword,
  EuiForm,
  EuiFormRow,
  EuiSpacer,
  EuiPanel,
  EuiTitle,
  EuiText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSwitch,
  EuiCallOut,
  EuiLoadingSpinner,
  EuiIcon,
} from '@elastic/eui';

interface ConnectionScreenProps {
  onConnect: (connectionInfo: ConnectionInfo) => void;
  savedConnection?: ConnectionInfo | null;
}

export interface ConnectionInfo {
  name?: string;
  host: string;
  port: string;
  username?: string;
  password?: string;
  useSSL: boolean;
  apiKey?: string;
  useApiKey: boolean;
}

export const ConnectionScreen: React.FC<ConnectionScreenProps> = ({ onConnect, savedConnection }) => {
  const [name, setName] = useState(savedConnection?.name || '');
  const [host, setHost] = useState(savedConnection?.host || 'localhost');
  const [port, setPort] = useState(savedConnection?.port || '9200');
  const [username, setUsername] = useState(savedConnection?.username || '');
  const [password, setPassword] = useState(savedConnection?.password || '');
  const [useSSL, setUseSSL] = useState(savedConnection?.useSSL || false);
  const [apiKey, setApiKey] = useState(savedConnection?.apiKey || '');
  const [useApiKey, setUseApiKey] = useState(savedConnection?.useApiKey || false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = async () => {
    setError(null);
    setIsConnecting(true);

    try {
      const connectionInfo: ConnectionInfo = {
        name: name || `${host}:${port}`,
        host,
        port,
        useSSL,
        useApiKey,
      };

      if (useApiKey) {
        if (!apiKey) {
          throw new Error('API Key is required when using API Key authentication');
        }
        connectionInfo.apiKey = apiKey;
      } else {
        // Only set username and password if they have values
        if (username) connectionInfo.username = username;
        if (password) connectionInfo.password = password;
      }

      await onConnect(connectionInfo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed');
      setIsConnecting(false);
    }
  };

  const isValid = () => {
    if (!host || !port) return false;
    if (useApiKey) {
      return !!apiKey;
    }
    // Require both username and password for basic auth
    return !!(username && password);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && isValid() && !isConnecting) {
      handleConnect();
    }
  };

  return (
    <EuiFlexGroup justifyContent="center" alignItems="center" style={{ minHeight: '100vh' }}>
      <EuiFlexItem grow={false} style={{ width: '500px' }}>
        <EuiPanel paddingSize="xl">
          <EuiFlexGroup alignItems="center" gutterSize="s">
            <EuiFlexItem grow={false}>
              <EuiIcon type="logoElasticsearch" size="xl" />
            </EuiFlexItem>
            <EuiFlexItem>
              <EuiTitle size="m">
                <h2>Connect to Elasticsearch</h2>
              </EuiTitle>
            </EuiFlexItem>
          </EuiFlexGroup>

          <EuiSpacer size="m" />
          
          <EuiText size="s" color="subdued">
            <p>Enter your Elasticsearch cluster connection details</p>
          </EuiText>

          <EuiSpacer size="l" />

          {error && (
            <>
              <EuiCallOut title="Connection failed" color="danger" iconType="error">
                <p>{error}</p>
              </EuiCallOut>
              <EuiSpacer size="m" />
            </>
          )}

          <EuiForm component="form">
            <EuiFormRow label="Connection Name">
              <EuiFieldText
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Cluster"
                disabled={isConnecting}
              />
            </EuiFormRow>

            <EuiSpacer size="s" />

            <EuiFlexGroup>
              <EuiFlexItem>
                <EuiFormRow label="Host" helpText="Elasticsearch host address">
                  <EuiFieldText
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                    placeholder="localhost"
                    disabled={isConnecting}
                  />
                </EuiFormRow>
              </EuiFlexItem>
              <EuiFlexItem grow={false} style={{ width: '150px' }}>
                <EuiFormRow label="Port" helpText="Default: 9200">
                  <EuiFieldText
                    value={port}
                    onChange={(e) => setPort(e.target.value)}
                    placeholder="9200"
                    disabled={isConnecting}
                  />
                </EuiFormRow>
              </EuiFlexItem>
            </EuiFlexGroup>

            <EuiSpacer size="m" />

            <EuiFormRow>
              <EuiSwitch
                label="Use SSL/TLS"
                checked={useSSL}
                onChange={(e) => setUseSSL(e.target.checked)}
                disabled={isConnecting}
              />
            </EuiFormRow>

            <EuiSpacer size="s" />

            <EuiFormRow>
              <EuiSwitch
                label="Use API Key authentication"
                checked={useApiKey}
                onChange={(e) => setUseApiKey(e.target.checked)}
                disabled={isConnecting}
              />
            </EuiFormRow>

            {useApiKey ? (
              <EuiFormRow label="API Key" helpText="Your Elasticsearch API key">
                <EuiFieldPassword
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  type="dual"
                  disabled={isConnecting}
                />
              </EuiFormRow>
            ) : (
              <>
                <EuiFormRow label="Username" fullWidth>
                  <EuiFieldText
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={isConnecting}
                    onKeyPress={handleKeyPress}
                    fullWidth
                  />
                </EuiFormRow>

                <EuiFormRow label="Password" fullWidth>
                  <EuiFieldPassword
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type="dual"
                    disabled={isConnecting}
                    onKeyPress={handleKeyPress}
                    fullWidth
                  />
                </EuiFormRow>
              </>
            )}

            <EuiSpacer size="l" />

            <EuiButton
              fill
              onClick={handleConnect}
              disabled={!isValid() || isConnecting}
              fullWidth
            >
              {isConnecting ? (
                <>
                  <EuiLoadingSpinner size="m" /> Connecting...
                </>
              ) : (
                'Connect'
              )}
            </EuiButton>
          </EuiForm>
        </EuiPanel>
      </EuiFlexItem>
    </EuiFlexGroup>
  );
};