# Kibana Console Desktop

A desktop version of the Kibana Console that runs as a standalone Electron app. This provides a native desktop experience for interacting with Elasticsearch clusters without needing to run Kibana.

<img width="1405" height="873" alt="Screenshot 2025-08-22 at 13 55 58" src="https://github.com/user-attachments/assets/86f67df4-e38b-4842-8098-533de503c6fc" />

## What it does

The app wraps the Kibana Console (one-console variant) in an Electron shell, giving you:

* A native desktop application for writing and executing Elasticsearch queries
* Direct connection to any Elasticsearch cluster
* Support for both Basic authentication and API keys
* SSL/TLS connection support
* All the familiar features from the web version of the Console

## Development setup

Install dependencies:
```bash
yarn install
```

Build and run in development mode:
```bash
yarn dev
```

This will start the app with developer tools enabled.

## Building for production

Build the application:
```bash
yarn build
```

Create distributable packages:
```bash
# Build for current platform
yarn dist

# Build specifically for macOS
yarn dist:mac

# Build for Windows
yarn dist:win

# Build for Linux
yarn dist:linux
```

The built applications will be in the `release/` folder.

## How it works

The application consists of two main parts:

**Main Process** (`src/main.ts`)
* Creates the Electron window
* Handles IPC communication for saving/loading connection settings
* Tests connections to Elasticsearch

**Renderer Process** (`src/renderer/`)
* Connection screen for entering Elasticsearch credentials
* The actual Console interface (from OneConsole)
* Handles the UI and user interactions

**Server** (`src/server.ts`)
* Express server that proxies requests to Elasticsearch
* Handles authentication and SSL connections
* Serves the Console spec definitions

When you start the app, it shows a connection screen where you enter your Elasticsearch details. After connecting, it loads the full Console interface that communicates with your cluster through the proxy server.

## Project structure

```
src/
├── main.ts              # Electron main process
├── preload.ts           # Preload script for IPC
├── server.ts            # Express proxy server
├── icon.icns            # App icon (macOS format)
└── renderer/
    ├── app.tsx          # Main React app
    ├── app.css          # Styles
    └── ConnectionScreen.tsx  # Login form

one-console-dist/        # OneConsole distribution files
dist/                    # Compiled TypeScript
renderer/                # Built renderer files
release/                 # Final app packages
```

## Configuration

Connection settings are automatically saved to your system's user data directory and restored when you restart the app. You can disconnect and change connections through the app interface.

The app supports connecting to:
* Local Elasticsearch instances
* Elasticsearch Service
* Self managed clusters
* Any Elasticsearch compatible API

Both username/password and API key authentication methods are supported.
