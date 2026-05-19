/**
 * ===========================================
 * SYNC SERVER
 * ===========================================
 * Simple Node.js server for syncing between devices
 * 
 * RUN THIS ON YOUR DESKTOP:
 * node sync-server.js
 * 
 * Then access from phone at:
 * http://YOUR_DESKTOP_IP:3000
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Storage file
const DATA_FILE = path.join(__dirname, 'sync-data.json');

// Middleware
app.use(cors()); // Allow cross-origin requests
app.use(express.json()); // Parse JSON bodies
app.use(express.static(__dirname)); // Serve static files

/**
 * LOAD DATA FROM FILE
 * Returns stored data or empty structure
 */
function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const json = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(json);
    }
  } catch (error) {
    console.error('Error loading data:', error);
  }
  
  // Default structure
  return {
    tasks: [],
    lastSync: null
  };
}

/**
 * SAVE DATA TO FILE
 * Writes data to disk
 */
function saveData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving data:', error);
    return false;
  }
}

/**
 * SYNC ENDPOINT
 * POST /sync
 * 
 * Receives client data, merges with server data, returns merged result
 */
app.post('/sync', (req, res) => {
  const clientData = req.body;
  const serverData = loadData();

  console.log(`Sync request from ${req.ip}`);
  console.log(`Client tasks: ${clientData.tasks.length}`);
  console.log(`Server tasks: ${serverData.tasks.length}`);

  // Merge data (same logic as client-side merge)
  const merged = mergeData(serverData, clientData);

  // Save merged data
  saveData(merged);

  // Return merged data to client
  res.json(merged);
});

/**
 * MERGE DATA
 * Combines server and client data
 * Newest version wins for conflicts
 */
function mergeData(server, client) {
  const serverMap = new Map();
  server.tasks.forEach(task => {
    serverMap.set(task.id, task);
  });

  const merged = {
    tasks: [],
    lastSync: Date.now()
  };

  // Process client tasks
  client.tasks.forEach(clientTask => {
    const serverTask = serverMap.get(clientTask.id);

    if (!serverTask) {
      // New task from client
      merged.tasks.push(clientTask);
    } else if (clientTask.updatedAt > serverTask.updatedAt) {
      // Client is newer
      merged.tasks.push(clientTask);
    } else {
      // Server is newer or same
      merged.tasks.push(serverTask);
    }

    serverMap.delete(clientTask.id);
  });

  // Add remaining server tasks
  serverMap.forEach(serverTask => {
    merged.tasks.push(serverTask);
  });

  return merged;
}

/**
 * HEALTH CHECK ENDPOINT
 * GET /health
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

/**
 * START SERVER
 */
app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔═══════════════════════════════════════════╗
║   Friday Sync Server Running              ║
║                                           ║
║   Desktop: http://localhost:${PORT}          ║
║   Phone:   http://YOUR_IP:${PORT}            ║
║                                           ║
║   Find your IP:                           ║
║   Windows: ipconfig                       ║
║   Mac/Linux: ifconfig                     ║
╚═══════════════════════════════════════════╝
  `);
});
