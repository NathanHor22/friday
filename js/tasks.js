/**
 * ===========================================
 * TASKS MODULE
 * ===========================================
 * Business logic for task management
 * 
 * PRINCIPLES USED:
 * - Separation of Concerns: Storage vs Logic
 * - UUID for unique IDs (prevents conflicts)
 * - Immutability: Never modify original objects
 * - Validation: Check data before saving
 */

const Tasks = {
  /**
   * GENERATE UNIQUE ID
   * Creates a UUID (Universally Unique Identifier)
   * Example: "a3d2f8e1-4b5c-6d7e-8f9a-0b1c2d3e4f5a"
   * 
   * WHY UUID?
   * - Guaranteed unique (collision probability: ~0%)
   * - No central counter needed (works offline)
   * - Works across devices (no sync conflicts)
   * 
   * @returns {string} - UUID v4
   */
  generateId() {
    // Modern browsers have crypto.randomUUID()
    if (crypto.randomUUID) {
      return crypto.randomUUID();
    }
    
    // Fallback for older browsers
    // Format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  },

  /**
   * CREATE NEW TASK
   * Validates input and creates task object
   * 
   * @param {Object} taskData - { title, priority?, startTime?, endTime? }
   * @returns {Object|null} - Created task or null if invalid
   */
  createTask(taskData) {
    // Validation: Title is required
    if (!taskData.title || taskData.title.trim() === '') {
      console.error('Task title is required');
      return null;
    }

    // Build task object with defaults
    const task = {
      id: this.generateId(),
      title: taskData.title.trim(),
      status: 'backlog', // Always starts in backlog
      priority: taskData.priority || 'medium', // Default to medium
      
      // Optional fields
      startTime: taskData.startTime || null,
      endTime: taskData.endTime || null,
      description: taskData.description || '',
      
      // Timestamps for tracking
      createdAt: Date.now(),
      updatedAt: Date.now(),
      completedAt: null
    };

    // Validate priority
    const validPriorities = ['high', 'medium', 'low'];
    if (!validPriorities.includes(task.priority)) {
      task.priority = 'medium';
    }

    // Save to storage
    const success = Storage.addTask(task);
    
    return success ? task : null;
  },

  /**
   * UPDATE TASK STATUS
   * Moves task between kanban columns
   * 
   * @param {string} taskId - UUID of task
   * @param {string} newStatus - 'backlog', 'in_progress', or 'done'
   * @returns {Object|null} - Updated task or null if failed
   */
  updateStatus(taskId, newStatus) {
    // Validate status
    const validStatuses = ['backlog', 'in_progress', 'done'];
    if (!validStatuses.includes(newStatus)) {
      console.error(`Invalid status: ${newStatus}`);
      return null;
    }

    // Prepare update object
    const updates = {
      status: newStatus,
      updatedAt: Date.now()
    };

    // If moving to done, set completion timestamp
    if (newStatus === 'done') {
      updates.completedAt = Date.now();
    }

    // If moving out of done, clear completion timestamp
    if (newStatus !== 'done') {
      updates.completedAt = null;
    }

    // Update in storage
    const success = Storage.updateTask(taskId, updates);
    
    // Return updated task
    return success ? Storage.getTask(taskId) : null;
  },

  /**
   * SCHEDULE TASK
   * Adds time information to a task
   * Also moves to in_progress if not already there
   * 
   * @param {string} taskId - UUID of task
   * @param {string} startTime - ISO timestamp
   * @param {string} endTime - ISO timestamp
   * @returns {Object|null} - Updated task or null if failed
   */
  scheduleTask(taskId, startTime, endTime) {
    // Validate times
    const start = new Date(startTime);
    const end = new Date(endTime);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      console.error('Invalid date format');
      return null;
    }

    if (end <= start) {
      console.error('End time must be after start time');
      return null;
    }

    // Get current task
    const task = Storage.getTask(taskId);
    if (!task) {
      console.error(`Task ${taskId} not found`);
      return null;
    }

    // Prepare updates
    const updates = {
      startTime: startTime,
      endTime: endTime,
      updatedAt: Date.now()
    };

    // If task is in backlog, move to in_progress when scheduling
    if (task.status === 'backlog') {
      updates.status = 'in_progress';
    }

    // Update in storage
    const success = Storage.updateTask(taskId, updates);
    
    return success ? Storage.getTask(taskId) : null;
  },

  /**
   * UPDATE TASK PRIORITY
   * Changes task priority level
   * 
   * @param {string} taskId - UUID of task
   * @param {string} priority - 'high', 'medium', or 'low'
   * @returns {Object|null} - Updated task or null if failed
   */
  updatePriority(taskId, priority) {
    // Validate priority
    const validPriorities = ['high', 'medium', 'low'];
    if (!validPriorities.includes(priority)) {
      console.error(`Invalid priority: ${priority}`);
      return null;
    }

    const success = Storage.updateTask(taskId, {
      priority: priority,
      updatedAt: Date.now()
    });

    return success ? Storage.getTask(taskId) : null;
  },

  /**
   * DELETE TASK
   * Removes task permanently
   * 
   * @param {string} taskId - UUID of task
   * @returns {boolean} - true if successful
   */
  deleteTask(taskId) {
    // Confirm task exists
    const task = Storage.getTask(taskId);
    if (!task) {
      console.warn(`Task ${taskId} not found`);
      return false;
    }

    return Storage.deleteTask(taskId);
  },

  /**
   * GET ALL TASKS
   * Returns all tasks, optionally sorted
   * 
   * @param {string} sortBy - 'createdAt', 'updatedAt', 'priority', 'title'
   * @returns {Array} - Sorted array of tasks
   */
  getAllTasks(sortBy = 'createdAt') {
    let tasks = Storage.getTasks();

    // Sort based on parameter
    switch (sortBy) {
      case 'createdAt':
        // Newest first
        tasks.sort((a, b) => b.createdAt - a.createdAt);
        break;
      
      case 'updatedAt':
        // Most recently updated first
        tasks.sort((a, b) => b.updatedAt - a.updatedAt);
        break;
      
      case 'priority':
        // High → Medium → Low
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        tasks.sort((a, b) => {
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        });
        break;
      
      case 'title':
        // Alphabetical
        tasks.sort((a, b) => a.title.localeCompare(b.title));
        break;
      
      default:
        // No sorting
        break;
    }

    return tasks;
  },

  /**
   * GET TASKS BY STATUS
   * Returns tasks in specific kanban column
   * 
   * @param {string} status - 'backlog', 'in_progress', 'done'
   * @returns {Array} - Filtered tasks
   */
  getTasksByStatus(status) {
    return Storage.getTasksByStatus(status);
  },

  /**
   * GET TODAY'S TASKS
   * Returns tasks scheduled for today
   * 
   * @returns {Array} - Tasks with startTime today
   */
  getTodaysTasks() {
    return Storage.getTodaysTasks();
  },

  /**
   * SEARCH TASKS
   * Finds tasks matching search query
   * Searches in title and description
   * 
   * @param {string} query - Search term
   * @returns {Array} - Matching tasks
   */
  searchTasks(query) {
    const tasks = Storage.getTasks();
    const searchTerm = query.toLowerCase().trim();

    if (searchTerm === '') {
      return tasks;
    }

    return tasks.filter(task => {
      // Search in title
      const titleMatch = task.title.toLowerCase().includes(searchTerm);
      
      // Search in description
      const descMatch = task.description && 
                        task.description.toLowerCase().includes(searchTerm);
      
      return titleMatch || descMatch;
    });
  },

  /**
   * GET TASK STATS
   * Calculates counts for each status
   * Used for dashboard/stats display
   * 
   * @returns {Object} - { backlog, inProgress, done, total }
   */
  getStats() {
    const tasks = Storage.getTasks();

    return {
      backlog: tasks.filter(t => t.status === 'backlog').length,
      inProgress: tasks.filter(t => t.status === 'in_progress').length,
      done: tasks.filter(t => t.status === 'done').length,
      total: tasks.length
    };
  },

  /**
   * FIND TASK BY FUZZY MATCH
   * Searches for task using partial/fuzzy matching
   * Used by Friday to find tasks from natural language
   * 
   * Example: "pitch" matches "Finish Game UX pitch deck"
   * 
   * @param {string} query - Partial task name
   * @returns {Object|null} - Best matching task or null
   */
  findTaskByPartialMatch(query) {
    const tasks = Storage.getTasks();
    const searchTerm = query.toLowerCase().trim();

    // First try: Exact match
    let match = tasks.find(task => 
      task.title.toLowerCase() === searchTerm
    );
    
    if (match) return match;

    // Second try: Starts with query
    match = tasks.find(task => 
      task.title.toLowerCase().startsWith(searchTerm)
    );
    
    if (match) return match;

    // Third try: Contains query
    match = tasks.find(task => 
      task.title.toLowerCase().includes(searchTerm)
    );
    
    if (match) return match;

    // Fourth try: Word match
    // "pitch deck" matches "Game UX pitch deck work"
    const queryWords = searchTerm.split(' ');
    match = tasks.find(task => {
      const titleLower = task.title.toLowerCase();
      return queryWords.every(word => titleLower.includes(word));
    });

    return match || null;
  },

  /**
   * CHECK FOR CONFLICTS
   * Detects if new task would overlap with existing scheduled tasks
   * 
   * @param {string} startTime - ISO timestamp
   * @param {string} endTime - ISO timestamp
   * @param {string} excludeTaskId - Optional: Task ID to exclude from check
   * @returns {Array} - Array of conflicting tasks
   */
  checkTimeConflicts(startTime, endTime, excludeTaskId = null) {
    const tasks = Storage.getTasks();
    const newStart = new Date(startTime);
    const newEnd = new Date(endTime);

    return tasks.filter(task => {
      // Skip if no schedule
      if (!task.startTime || !task.endTime) return false;

      // Skip if this is the task being edited
      if (task.id === excludeTaskId) return false;

      // Skip done tasks
      if (task.status === 'done') return false;

      const taskStart = new Date(task.startTime);
      const taskEnd = new Date(task.endTime);

      // Check for overlap
      // Overlap occurs if: newStart < taskEnd AND newEnd > taskStart
      return newStart < taskEnd && newEnd > taskStart;
    });
  }
};

/**
 * ===========================================
 * USAGE EXAMPLES
 * ===========================================
 * 
 * // Create task
 * const task = Tasks.createTask({
 *   title: 'Finish pitch deck',
 *   priority: 'high'
 * });
 * 
 * // Move to in progress
 * Tasks.updateStatus(task.id, 'in_progress');
 * 
 * // Schedule it
 * Tasks.scheduleTask(
 *   task.id,
 *   '2026-05-20T14:00:00',
 *   '2026-05-20T16:00:00'
 * );
 * 
 * // Mark as done
 * Tasks.updateStatus(task.id, 'done');
 * 
 * // Get stats
 * const stats = Tasks.getStats();
 * console.log(`${stats.done} tasks completed!`);
 */
