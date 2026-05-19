/**
 * ===========================================
 * STORAGE MODULE
 * ===========================================
 * Handles all data persistence using localStorage
 * 
 * PRINCIPLES USED:
 * - Single Responsibility: Only handles storage, nothing else
 * - DRY (Don't Repeat Yourself): Reusable functions
 * - Error Handling: Gracefully handles storage failures
 * 
 * WHY LOCALSTORAGE?
 * - Built into every browser
 * - Persists when you close the browser
 * - Synchronous (no async complexity for now)
 * - ~5-10MB storage (more than enough for tasks)
 */

const Storage = {
  /**
   * STORAGE KEY
   * This is the "file name" where we save everything
   * All data lives under this one key
   */
  KEY: 'friday_assistant_data',

  /**
   * GET ALL DATA
   * Retrieves everything from localStorage
   * Returns empty object if nothing saved yet
   * 
   * @returns {Object} - { tasks: [], lastSync: timestamp }
   */
  getData() {
    try {
      // localStorage.getItem() returns a JSON string or null
      const data = localStorage.getItem(this.KEY);
      
      // If nothing saved yet, return default structure
      if (!data) {
        return {
          tasks: [],
          lastSync: null
        };
      }
      
      // Parse JSON string back into JavaScript object
      return JSON.parse(data);
      
    } catch (error) {
      // If something breaks (corrupted data, etc), log and return empty
      console.error('Failed to load data from storage:', error);
      return {
        tasks: [],
        lastSync: null
      };
    }
  },

  /**
   * SAVE ALL DATA
   * Writes everything to localStorage
   * 
   * @param {Object} data - { tasks: [], lastSync: timestamp }
   * @returns {boolean} - true if successful, false otherwise
   */
  saveData(data) {
    try {
      // Convert JavaScript object to JSON string
      const jsonString = JSON.stringify(data);
      
      // Save to localStorage
      localStorage.setItem(this.KEY, jsonString);
      
      return true;
      
    } catch (error) {
      // Common failure: Storage quota exceeded (5-10MB limit)
      console.error('Failed to save data to storage:', error);
      return false;
    }
  },

  /**
   * GET ALL TASKS
   * Convenience method - just returns the tasks array
   * 
   * @returns {Array} - Array of task objects
   */
  getTasks() {
    const data = this.getData();
    return data.tasks || [];
  },

  /**
   * SAVE ALL TASKS
   * Convenience method - saves just the tasks array
   * 
   * @param {Array} tasks - Array of task objects
   * @returns {boolean} - true if successful
   */
  saveTasks(tasks) {
    const data = this.getData();
    data.tasks = tasks;
    data.lastSync = Date.now(); // Update sync timestamp
    return this.saveData(data);
  },

  /**
   * GET SINGLE TASK BY ID
   * Finds and returns one task
   * 
   * @param {string} taskId - UUID of the task
   * @returns {Object|null} - Task object or null if not found
   */
  getTask(taskId) {
    const tasks = this.getTasks();
    return tasks.find(task => task.id === taskId) || null;
  },

  /**
   * ADD NEW TASK
   * Adds a task to the array and saves
   * 
   * @param {Object} task - Task object with all properties
   * @returns {boolean} - true if successful
   */
  addTask(task) {
    const tasks = this.getTasks();
    tasks.push(task);
    return this.saveTasks(tasks);
  },

  /**
   * UPDATE EXISTING TASK
   * Finds task by ID and replaces it
   * 
   * @param {string} taskId - UUID of task to update
   * @param {Object} updates - Properties to update
   * @returns {boolean} - true if successful
   */
  updateTask(taskId, updates) {
    const tasks = this.getTasks();
    
    // Find the task by ID
    const index = tasks.findIndex(task => task.id === taskId);
    
    // If not found, return false
    if (index === -1) {
      console.warn(`Task ${taskId} not found`);
      return false;
    }
    
    // Merge updates into existing task
    // Spread operator (...) merges objects: {...old, ...new}
    tasks[index] = {
      ...tasks[index],
      ...updates,
      updatedAt: Date.now() // Always update timestamp
    };
    
    return this.saveTasks(tasks);
  },

  /**
   * DELETE TASK
   * Removes task from array
   * 
   * @param {string} taskId - UUID of task to delete
   * @returns {boolean} - true if successful
   */
  deleteTask(taskId) {
    const tasks = this.getTasks();
    
    // Filter out the task to delete
    // Array.filter() creates new array without matching items
    const filtered = tasks.filter(task => task.id !== taskId);
    
    return this.saveTasks(filtered);
  },

  /**
   * GET TASKS BY STATUS
   * Returns only tasks matching a specific status
   * 
   * @param {string} status - 'backlog', 'in_progress', or 'done'
   * @returns {Array} - Filtered array of tasks
   */
  getTasksByStatus(status) {
    const tasks = this.getTasks();
    return tasks.filter(task => task.status === status);
  },

  /**
   * GET TASKS FOR TODAY
   * Returns tasks scheduled for today
   * 
   * @returns {Array} - Tasks with startTime today
   */
  getTodaysTasks() {
    const tasks = this.getTasks();
    const today = new Date().toDateString();
    
    return tasks.filter(task => {
      // Skip tasks without scheduled time
      if (!task.startTime) return false;
      
      // Compare dates (ignoring time)
      const taskDate = new Date(task.startTime).toDateString();
      return taskDate === today;
    });
  },

  /**
   * CLEAR ALL DATA
   * Nuclear option - wipes everything
   * Used for testing or reset functionality
   * 
   * @returns {boolean} - true if successful
   */
  clearAll() {
    try {
      localStorage.removeItem(this.KEY);
      return true;
    } catch (error) {
      console.error('Failed to clear storage:', error);
      return false;
    }
  },

  /**
   * GET LAST SYNC TIMESTAMP
   * Used by sync module to track when last sync happened
   * 
   * @returns {number|null} - Timestamp or null
   */
  getLastSync() {
    const data = this.getData();
    return data.lastSync;
  },

  /**
   * EXPORT DATA
   * Returns all data as JSON string for backup
   * User can save this to a file
   * 
   * @returns {string} - JSON string of all data
   */
  exportData() {
    const data = this.getData();
    return JSON.stringify(data, null, 2); // Pretty print with 2 spaces
  },

  /**
   * IMPORT DATA
   * Restores data from JSON string
   * Used for backup restore or moving to new device
   * 
   * @param {string} jsonString - JSON data to import
   * @returns {boolean} - true if successful
   */
  importData(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      
      // Validate structure
      if (!data.tasks || !Array.isArray(data.tasks)) {
        throw new Error('Invalid data structure');
      }
      
      return this.saveData(data);
      
    } catch (error) {
      console.error('Failed to import data:', error);
      return false;
    }
  }
};

/**
 * ===========================================
 * USAGE EXAMPLES
 * ===========================================
 * 
 * // Get all tasks
 * const tasks = Storage.getTasks();
 * 
 * // Add new task
 * Storage.addTask({
 *   id: '123',
 *   title: 'Finish pitch deck',
 *   status: 'backlog',
 *   priority: 'high'
 * });
 * 
 * // Update task status
 * Storage.updateTask('123', { status: 'in_progress' });
 * 
 * // Get tasks in progress
 * const inProgress = Storage.getTasksByStatus('in_progress');
 * 
 * // Delete task
 * Storage.deleteTask('123');
 */
