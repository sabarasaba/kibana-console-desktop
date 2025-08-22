import express, { Request, Response } from 'express';
import cors from 'cors';
import * as path from 'path';

const { createSpecDefinitionsLoader } = require(path.join(__dirname, '..', 'one-console-dist', 'server', 'index.js'));

export function startServer() {
  return new Promise((resolve) => {
    const app = express();
    const PORT = 3001;

    app.use(cors());
    app.use(express.json());

    const autocompleteEntities = {
      'mappings': {},
      'aliases': {},
      'dataStreams': {},
      'legacyTemplates': {},
      'indexTemplates': {},
      'componentTemplates': {}
    };

    // Store multiple connections indexed by connection ID
    const connections: Map<string, any> = new Map();

    const loader = createSpecDefinitionsLoader('9.0', 'stack');
    const specs = loader.loadDefinitions();

    app.get('/api/console/api_server', (req: Request, res: Response) => {
      console.log('GET /api/console/spec_definitions');
      res.json({ es: specs });
    });

    app.get('/api/console/es_config', (req: Request, res: Response) => {
      console.log('GET /api/console/es_config');
      const connectionId = req.headers['x-connection-id'] as string;
      const connectionInfo = connectionId ? connections.get(connectionId) : null;
      
      if (connectionInfo) {
        const protocol = connectionInfo.useSSL ? 'https' : 'http';
        const host = `${protocol}://${connectionInfo.host}:${connectionInfo.port}`;
        res.json({ host });
      } else {
        res.json({ host: 'http://localhost:9200' });
      }
    });
    
    app.post('/api/console/update_connection', (req: Request, res: Response) => {
      console.log('POST /api/console/update_connection');
      const connectionId = req.headers['x-connection-id'] as string;
      
      if (connectionId) {
        if (req.body === null) {
          // Remove connection when null is sent
          connections.delete(connectionId);
          console.log(`Removed connection: ${connectionId}`);
        } else {
          // Store or update connection
          connections.set(connectionId, req.body);
          console.log(`Updated connection: ${connectionId}`, req.body);
        }
      }
      
      res.json({ success: true });
    });

    app.get('/api/console/autocomplete_entities', (req: Request, res: Response) => {
      console.log('GET /api/console/autocomplete_entities');
      setTimeout(() => {
        res.json(autocompleteEntities);
      }, 150);
    });

    // Handle both GET and POST proxy requests
    const proxyHandler = async (req: Request, res: Response) => {
      console.log(`${req.method} /api/console/proxy`);
      console.log('Query params:', req.query);
      console.log('Body:', req.body);
      
      const connectionId = req.headers['x-connection-id'] as string;
      console.log('Connection ID:', connectionId);
      
      try {
        // The Console sends the request details in the body.query object
        let uri = '/';
        let method = 'GET';
        let data = null;
        
        if (req.body && req.body.query) {
          // New format from Console
          uri = req.body.query.path || '/';
          method = req.body.query.method || 'GET';
          data = req.body.body || null;
        } else if (req.query.uri) {
          // Fallback to query params
          uri = (req.query.uri as string) || '/';
          method = (req.query.method as string) || 'GET';
          data = req.body;
        }
        
        // Get the connection info for this specific tab
        let connectionInfo = connectionId ? connections.get(connectionId) : null;
        
        if (!connectionInfo) {
          // Use default connection if none is set
          connectionInfo = {
            host: 'localhost',
            port: '9200',
            useSSL: false
          };
          console.log('Using default connection info');
        } else {
          console.log('Using connection info for ID:', connectionId, connectionInfo);
        }
        
        // Build the Elasticsearch URL
        const protocol = connectionInfo.useSSL ? 'https' : 'http';
        const esUrl = `${protocol}://${connectionInfo.host}:${connectionInfo.port}${uri}`;
        
        console.log('Proxying to:', esUrl, 'Method:', method);
        
        // Build headers
        const headers: any = {
          'Content-Type': 'application/json',
        };
        
        if (connectionInfo.useApiKey && connectionInfo.apiKey) {
          headers['Authorization'] = `ApiKey ${connectionInfo.apiKey}`;
        } else if (connectionInfo.username && connectionInfo.password) {
          const credentials = Buffer.from(`${connectionInfo.username}:${connectionInfo.password}`).toString('base64');
          headers['Authorization'] = `Basic ${credentials}`;
        }
        
        // Prepare the body for the request
        let requestBody = undefined;
        if (method !== 'GET' && method !== 'HEAD' && method !== 'DELETE') {
          if (data) {
            // If data is already a string (JSON), use it as is
            requestBody = typeof data === 'string' ? data : JSON.stringify(data);
          }
        }
        
        // Make the request to Elasticsearch
        const esResponse = await fetch(esUrl, {
          method: method,
          headers,
          body: requestBody,
        });
        
        const responseText = await esResponse.text();
        
        // Set proxy response headers
        res.set({
          'Content-Type': 'application/json',
          'x-console-proxy-status-code': esResponse.status.toString(),
          'x-console-proxy-status-text': esResponse.statusText
        });
        
        // Try to parse as JSON, otherwise return as text
        try {
          const jsonResponse = JSON.parse(responseText);
          res.status(esResponse.status).json(jsonResponse);
        } catch {
          res.status(esResponse.status).send(responseText);
        }
        
      } catch (error) {
        console.error('Proxy error:', error);
        res.set({
          'x-console-proxy-status-code': '500',
          'x-console-proxy-status-text': 'Internal Server Error'
        });
        res.status(500).json({ 
          error: error instanceof Error ? error.message : 'Proxy request failed' 
        });
      }
    };

    app.get('/api/console/proxy', proxyHandler);
    app.post('/api/console/proxy', proxyHandler);

    const server = app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      resolve(server);
    });
  });
}