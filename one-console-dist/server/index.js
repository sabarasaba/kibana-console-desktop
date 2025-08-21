/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ 383:
/***/ ((module) => {

module.exports = require("fs");

/***/ }),

/***/ 410:
/***/ ((module) => {

module.exports = require("glob");

/***/ }),

/***/ 1:
/***/ ((module) => {

module.exports = require("normalize-path");

/***/ }),

/***/ 3:
/***/ ((module) => {

module.exports = require("path");

/***/ })

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/compat get default export */
/******/ 	(() => {
/******/ 		// getDefaultExport function for compatibility with non-harmony modules
/******/ 		__webpack_require__.n = (module) => {
/******/ 			var getter = module && module.__esModule ?
/******/ 				() => (module['default']) :
/******/ 				() => (module);
/******/ 			__webpack_require__.d(getter, { a: getter });
/******/ 			return getter;
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/define property getters */
/******/ 	(() => {
/******/ 		// define getter functions for harmony exports
/******/ 		__webpack_require__.d = (exports, definition) => {
/******/ 			for(var key in definition) {
/******/ 				if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 					Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 				}
/******/ 			}
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	(() => {
/******/ 		__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	(() => {
/******/ 		// define __esModule on exports
/******/ 		__webpack_require__.r = (exports) => {
/******/ 			if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
/******/ 				Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 			}
/******/ 			Object.defineProperty(exports, '__esModule', { value: true });
/******/ 		};
/******/ 	})();
/******/ 	
/************************************************************************/
var __webpack_exports__ = {};
// ESM COMPAT FLAG
__webpack_require__.r(__webpack_exports__);

// EXPORTS
__webpack_require__.d(__webpack_exports__, {
  ConsoleSpecDefinitionsLoader: () => (/* reexport */ ConsoleSpecDefinitionsLoader),
  createSpecDefinitionsLoader: () => (/* reexport */ createSpecDefinitionsLoader),
  createSpecDefinitionsLoaderWithAdapter: () => (/* reexport */ createSpecDefinitionsLoaderWithAdapter)
});

;// external "@babel/runtime/helpers/defineProperty"
const defineProperty_namespaceObject = require("@babel/runtime/helpers/defineProperty");
var defineProperty_default = /*#__PURE__*/__webpack_require__.n(defineProperty_namespaceObject);
;// external "lodash"
const external_lodash_namespaceObject = require("lodash");
;// ./server/server_utils.ts

/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the "Elastic License
 * 2.0", the "GNU Affero General Public License v3.0 only", and the "Server Side
 * Public License v 1"; you may not use this file except in compliance with, at
 * your election, the "Elastic License 2.0", the "GNU Affero General Public
 * License v3.0 only", or the "Server Side Public License, v 1".
 */



// Webpack's non-bundled require function

/**
 * Server-side utility for loading Console spec definitions
 * This allows external consumers to generate spec definitions on their server
 */
class ConsoleSpecDefinitionsLoader {
  constructor(config) {
    defineProperty_default()(this, "name", 'es');
    defineProperty_default()(this, "globalRules", {});
    defineProperty_default()(this, "endpoints", {});
    this.config = config;
  }

  /**
   * Load and merge all spec definitions from JSON and JS files
   * Returns the same format as the Kibana SpecDefinitionsService
   */
  loadDefinitions() {
    const jsonDefinitions = this.loadJSONDefinitionsFiles();

    // Add all endpoints based on availability
    Object.keys(jsonDefinitions).forEach(endpoint => {
      const description = jsonDefinitions[endpoint];
      const shouldAddEndpoint = this.shouldAddEndpoint(description);
      if (shouldAddEndpoint) {
        this.addEndpointDescription(endpoint, description);
      }
    });

    // Load JavaScript-based definitions
    this.loadJSDefinitions();
    return this.asJson();
  }

  /**
   * Add global autocomplete rules
   */
  addGlobalAutocompleteRules(parentNode, rules) {
    this.globalRules[parentNode] = rules;
  }

  /**
   * Add endpoint description
   */
  addEndpointDescription(endpoint, description = {}) {
    let copiedDescription = {};
    if (this.endpoints[endpoint]) {
      copiedDescription = {
        ...this.endpoints[endpoint]
      };
    }

    // Add URL params for index patterns
    let urlParamsDef;
    const patterns = Array.isArray(description.patterns) ? description.patterns : description.patterns ? [description.patterns] : [];
    patterns.forEach(pattern => {
      if (pattern.indexOf('{index}') >= 0) {
        urlParamsDef = urlParamsDef || {};
        urlParamsDef.ignore_unavailable = '__flag__';
        urlParamsDef.allow_no_indices = '__flag__';
        urlParamsDef.expand_wildcards = ['open', 'closed'];
      }
    });
    if (urlParamsDef) {
      description.url_params = {
        ...description.url_params,
        ...copiedDescription.url_params
      };
      description.url_params = {
        ...urlParamsDef,
        ...description.url_params
      };
    }
    Object.assign(copiedDescription, description);

    // Set defaults
    if (!copiedDescription.patterns) copiedDescription.patterns = [endpoint];
    if (!copiedDescription.methods) copiedDescription.methods = ['GET'];
    this.endpoints[endpoint] = copiedDescription;
  }

  /**
   * Export definitions in the same format as Kibana's SpecDefinitionsService
   */
  asJson() {
    return {
      name: this.name,
      globals: this.globalRules,
      endpoints: this.endpoints
    };
  }
  loadJSONDefinitionsFiles() {
    const {
      fs,
      definitionsPath,
      stackVersion
    } = this.config;

    // Construct the versioned path: {definitionsPath}/{stackVersion}/json
    const versionedPath = fs.join(definitionsPath, stackVersion, 'json');

    // Load files from different folders
    const generatedPattern = fs.normalizePath(fs.join(versionedPath, 'generated', '*.json'));
    const overridePattern = fs.normalizePath(fs.join(versionedPath, 'overrides', '*.json'));
    const manualPattern = fs.normalizePath(fs.join(versionedPath, 'manual', '*.json'));
    const generatedFiles = fs.globSync(generatedPattern);
    const overrideFiles = fs.globSync(overridePattern);
    const manualFiles = fs.globSync(manualPattern);
    const jsonDefinitions = {};

    // Load generated files and merge with overrides
    generatedFiles.forEach(file => {
      const overrideFile = overrideFiles.find(f => fs.basename(f) === fs.basename(file));
      const loadedDefinition = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (overrideFile) {
        const overrideDefinition = JSON.parse(fs.readFileSync(overrideFile, 'utf8'));
        (0,external_lodash_namespaceObject.merge)(loadedDefinition, overrideDefinition);
      }
      this.addToJsonDefinitions({
        loadedDefinition,
        jsonDefinitions
      });
    });

    // Add manual definitions
    manualFiles.forEach(file => {
      const loadedDefinition = JSON.parse(fs.readFileSync(file, 'utf8'));
      this.addToJsonDefinitions({
        loadedDefinition,
        jsonDefinitions
      });
    });
    return jsonDefinitions;
  }
  addToJsonDefinitions({
    loadedDefinition,
    jsonDefinitions
  }) {
    Object.entries(loadedDefinition).forEach(([endpointName, endpointDescription]) => {
      // Handle duplicate endpoint names
      if (jsonDefinitions[endpointName]) {
        jsonDefinitions[`${endpointName}${Date.now()}`] = endpointDescription;
      } else {
        jsonDefinitions[endpointName] = endpointDescription;
      }
    });
  }
  shouldAddEndpoint(description) {
    const {
      endpointsAvailability = 'stack'
    } = this.config;

    // If no availability specified, include by default
    if (!description.availability) {
      return true;
    }
    return Boolean(description.availability[endpointsAvailability]);
  }
  loadJSDefinitions() {
    try {
      const {
        fs,
        definitionsPath,
        stackVersion
      } = this.config;

      // Look for compiled JavaScript files (TypeScript files are compiled during webpack build)
      const jsIndexPath = fs.join(definitionsPath, stackVersion, 'js', 'index.js');

      // Check if compiled JS file exists
      try {
        fs.readFileSync(jsIndexPath, 'utf8');
      } catch (jsError) {
        console.warn(`No compiled JS definitions found for stack version ${stackVersion}`);
        console.warn(`Expected: ${jsIndexPath}`);
        console.warn('Make sure the webpack build process compiled TypeScript definitions to JavaScript.');
        return;
      }

      // Require the compiled JS definitions file
      // Use __non_webpack_require__ to bypass webpack bundling for dynamic requires
      const jsLoaders = require(jsIndexPath);
      const specLoaders = jsLoaders.jsSpecLoaders;
      if (Array.isArray(specLoaders)) {
        specLoaders.forEach(loader => {
          try {
            loader(this);
          } catch (error) {
            console.error(`Error loading JS spec definition:`, error);
          }
        });
      } else {
        console.warn(`jsSpecLoaders is not an array in the loaded module`);
      }
    } catch (error) {
      console.error('Error loading JS definitions:', error);
    }
  }
}

/**
 * Create a loader with bundled console definitions (Node.js only)
 * This is the simplest way to load definitions - no file system adapter needed
 */
function createSpecDefinitionsLoader(stackVersion, endpointsAvailability = 'stack') {
  const path = __webpack_require__(3);
  const fs = __webpack_require__(383);
  const glob = __webpack_require__(410);
  const normalizePath = __webpack_require__(1);

  // Path to bundled console definitions (relative to this file)
  const definitionsPath = path.join(__dirname, 'console_definitions');
  return new ConsoleSpecDefinitionsLoader({
    definitionsPath,
    stackVersion,
    endpointsAvailability,
    fs: {
      readFileSync: fs.readFileSync,
      globSync: glob.sync,
      normalizePath,
      join: path.join,
      basename: path.basename
    }
  });
}

/**
 * Create a loader with custom file system adapter
 * Use this for non-Node.js environments or custom file reading logic
 */
function createSpecDefinitionsLoaderWithAdapter(definitionsPath, stackVersion, fs, endpointsAvailability = 'stack') {
  return new ConsoleSpecDefinitionsLoader({
    definitionsPath,
    stackVersion,
    endpointsAvailability,
    fs
  });
}
;// ./server/index.ts
/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the "Elastic License
 * 2.0", the "GNU Affero General Public License v3.0 only", and the "Server Side
 * Public License v 1"; you may not use this file except in compliance with, at
 * your election, the "Elastic License 2.0", the "GNU Affero General Public
 * License v3.0 only", or the "Server Side Public License, v 1".
 */


var __webpack_export_target__ = exports;
for(var i in __webpack_exports__) __webpack_export_target__[i] = __webpack_exports__[i];
if(__webpack_exports__.__esModule) Object.defineProperty(__webpack_export_target__, "__esModule", { value: true });
/******/ })()
;
//# sourceMappingURL=index.js.map