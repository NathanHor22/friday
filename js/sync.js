/**
 * ===========================================
 * SYNC MODULE
 * ===========================================
 * Handles syncing between desktop and phone
 * 
 * STRATEGY:
 * - Desktop runs sync server (separate Node.js file)
 * - Phone polls desktop for changes
 * - Conflict resolution: last-write-wins
 */

const Sync = {
  /**
   * SYNC SERVER CONFIG
   * Change this to your desktop's local IP
   * Find it: Windows (ipconfig), Mac/Linux (ifconfig)
   */
  serverURL: 'http://localhost:3000/sync',
  
  /**
   * SYNC STATE
   */
  isSyncing: false,
  syncInterval: null,
  autoSyncEnabled: true,

  /**
   * INITIALIZE
   * Starts auto-sync if enabled
   */
  init() {
    // Try initial sync
    this.syncNow();

    // Auto-sync every 10 seconds
    if (this.autoSyncEnabled) {
      this.syncInterval = setInterval(() => {
        this.syncNow();
      }, 10000);
    }

    // Sync before page closes
    window.addEventListener('beforeunload', () => {
      this.syncNow();
    });
  },

  /**
   * SYNC NOW
   * Pushes local changes and pulls remote changes
   */
  async syncNow() {
    if (this.isSyncing) return;

    this.isSyncing = true;
    UI.updateSyncStatus('syncing');

    try {
      // Get local data
      const localData = Storage.getData();

      // Send to server
      const response = await fetch(this.serverURL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localData),
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });

      if (!response.ok) {
        throw new Error('Sync failed');
      }

      // Get merged data from server
      const remoteData = await response.json();

      // Check if remote has newer data
      if (remoteData.lastSync > localData.lastSync) {
        // Merge and save
        this.mergeData(localData, remoteData);
        UI.refreshAll();
      }

      UI.updateSyncStatus('online');

    } catch (error) {
      // Offline or server not reachable
      UI.updateSyncStatus('offline');
      console.log('Sync offline, working locally');
    } finally {
      this.isSyncing = false;
    }
  },

  /**
   * MERGE DATA
   * Combines local and remote data
   * Conflict resolution: newest wins
   * 
   * @param {Object} local - Local data
   * @param {Object} remote - Remote data
   */
  mergeData(local, remote) {
    // Create map of local tasks by ID
    const localMap = new Map();
    local.tasks.forEach(task => {
      localMap.set(task.id, task);
    });

    // Merge remote tasks
    const merged = [];

    // Add all remote tasks
    remote.tasks.forEach(remoteTask => {
      const localTask = localMap.get(remoteTask.id);

      if (!localTask) {
        // New task from remote, add it
        merged.push(remoteTask);
      } else if (remoteTask.updatedAt > localTask.updatedAt) {
        // Remote is newer, use it
        merged.push(remoteTask);
      } else {
        // Local is newer or same, keep local
        merged.push(localTask);
      }

      // Remove from map (processed)
      localMap.delete(remoteTask.id);
    });

    // Add remaining local tasks (not in remote)
    localMap.forEach(localTask => {
      merged.push(localTask);
    });

    // Save merged data
    Storage.saveTasks(merged);
  },

  /**
   * MANUAL SYNC TRIGGER
   * Called by sync button
   */
  triggerManualSync() {
    this.syncNow();
    UI.addChatMessage('assistant', 'Syncing...');
  }
};
