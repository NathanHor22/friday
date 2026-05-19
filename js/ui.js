/**
 * ===========================================
 * UI MODULE
 * ===========================================
 * Handles all DOM manipulation and rendering
 * 
 * PRINCIPLES USED:
 * - Template Literals: Clean HTML generation
 * - Event Delegation: Efficient event handling
 * - Functional Programming: Pure render functions
 */

const UI = {
  /**
   * RENDER CALENDAR VIEW
   * Creates time-slot based calendar (8am - 8pm)
   * Shows scheduled tasks in their time slots
   */
  renderCalendar() {
    const calendarView = document.getElementById('calendarView');
    const todaysTasks = Tasks.getTodaysTasks();

    // If no tasks today
    if (todaysTasks.length === 0) {
      calendarView.innerHTML = `
        <div class="empty-state">
          No scheduled tasks for today
        </div>
      `;
      return;
    }

    // Generate time slots (8am to 8pm)
    const hours = [];
    for (let hour = 8; hour <= 20; hour++) {
      hours.push(hour);
    }

    // Build HTML for each hour
    const slotsHTML = hours.map(hour => {
      // Format time label
      const period = hour >= 12 ? 'pm' : 'am';
      const displayHour = hour > 12 ? hour - 12 : hour;
      const timeLabel = `${displayHour}:00 ${period}`;

      // Find tasks in this hour
      const tasksInHour = todaysTasks.filter(task => {
        const taskHour = new Date(task.startTime).getHours();
        return taskHour === hour;
      });

      // Build task cards HTML
      const tasksHTML = tasksInHour.map(task => {
        const start = new Date(task.startTime);
        const end = new Date(task.endTime);
        
        const startTime = start.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });
        
        const endTime = end.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });

        return `
          <div class="calendar-event ${task.status}" 
               data-task-id="${task.id}"
               onclick="UI.handleCalendarEventClick('${task.id}')">
            <div class="calendar-event-title">${task.title}</div>
            <div class="calendar-event-time">${startTime} - ${endTime}</div>
          </div>
        `;
      }).join('');

      return `
        <div class="time-slot">
          <div class="time-label">${timeLabel}</div>
          <div class="time-content">
            ${tasksHTML}
          </div>
        </div>
      `;
    }).join('');

    calendarView.innerHTML = slotsHTML;
  },

  /**
   * RENDER KANBAN BOARD
   * Updates all three columns with current tasks
   */
  renderKanban() {
    // Get tasks for each status
    const backlogTasks = Tasks.getTasksByStatus('backlog');
    const progressTasks = Tasks.getTasksByStatus('in_progress');
    const doneTasks = Tasks.getTasksByStatus('done');

    // Render each column
    this.renderKanbanColumn('backlogColumn', backlogTasks);
    this.renderKanbanColumn('progressColumn', progressTasks);
    this.renderKanbanColumn('doneColumn', doneTasks);

    // Update stats
    this.updateTaskStats();
  },

  /**
   * RENDER SINGLE KANBAN COLUMN
   * Generates HTML for tasks in one column
   * 
   * @param {string} columnId - DOM element ID
   * @param {Array} tasks - Tasks to render
   */
  renderKanbanColumn(columnId, tasks) {
    const column = document.getElementById(columnId);

    if (tasks.length === 0) {
      column.innerHTML = `
        <div class="empty-state">
          No tasks
        </div>
      `;
      return;
    }

    const tasksHTML = tasks.map(task => this.createTaskCardHTML(task)).join('');
    column.innerHTML = tasksHTML;
  },

  /**
   * CREATE TASK CARD HTML
   * Template for a single task card
   * 
   * @param {Object} task - Task object
   * @returns {string} - HTML string
   */
  createTaskCardHTML(task) {
    // Format time if scheduled
    let timeDisplay = '';
    if (task.startTime) {
      const start = new Date(task.startTime);
      timeDisplay = `
        <span class="task-time">
          ${start.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
          })}
        </span>
      `;
    }

    return `
      <div class="task-card" 
           draggable="true" 
           data-task-id="${task.id}"
           data-status="${task.status}">
        <div class="task-card-header">
          <div class="task-card-title">${task.title}</div>
          <div class="task-card-actions">
            <button class="btn-small" 
                    onclick="UI.handleDeleteTask('${task.id}')" 
                    title="Delete task">
              ✕
            </button>
          </div>
        </div>
        <div class="task-card-meta">
          <span class="priority-badge ${task.priority}">${task.priority}</span>
          ${timeDisplay}
        </div>
      </div>
    `;
  },

  /**
   * UPDATE TASK STATS
   * Updates the count badges in header
   */
  updateTaskStats() {
    const stats = Tasks.getStats();
    
    document.getElementById('backlogCount').textContent = stats.backlog;
    document.getElementById('progressCount').textContent = stats.inProgress;
    document.getElementById('doneCount').textContent = stats.done;
  },

  /**
   * ADD CHAT MESSAGE
   * Appends message to chat window
   * 
   * @param {string} role - 'user' or 'assistant'
   * @param {string} message - Message text
   */
  addChatMessage(role, message) {
    const chatMessages = document.getElementById('chatMessages');
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    
    const avatar = role === 'user' ? '👤' : '🤖';
    
    messageDiv.innerHTML = `
      <div class="message-avatar">${avatar}</div>
      <div class="message-content">
        <p>${message}</p>
      </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    
    // Auto-scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
  },

  /**
   * SHOW TYPING INDICATOR
   * Shows that Friday is "thinking"
   */
  showTypingIndicator() {
    const chatMessages = document.getElementById('chatMessages');
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message assistant';
    typingDiv.id = 'typing-indicator';
    
    typingDiv.innerHTML = `
      <div class="message-avatar">🤖</div>
      <div class="message-content">
        <div class="typing-indicator">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    `;
    
    chatMessages.appendChild(typingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  },

  /**
   * HIDE TYPING INDICATOR
   * Removes typing animation
   */
  hideTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) {
      indicator.remove();
    }
  },

  /**
   * UPDATE SYNC STATUS
   * Shows online/offline/syncing status
   * 
   * @param {string} status - 'online', 'offline', 'syncing'
   */
  updateSyncStatus(status) {
    const syncStatus = document.getElementById('syncStatus');
    
    syncStatus.className = `sync-status ${status}`;
    
    const statusText = {
      online: '●',
      offline: '●',
      syncing: '●'
    };
    
    syncStatus.textContent = statusText[status] || '●';
    syncStatus.title = status;
  },

  /**
   * UPDATE LLM STATUS
   * Shows if local LLM is connected
   * 
   * @param {string} status - 'ready', 'disconnected', 'thinking'
   */
  updateLLMStatus(status) {
    const llmStatus = document.getElementById('llmStatus');
    
    const statusConfig = {
      ready: { text: '⚡ Ready', class: '' },
      disconnected: { text: '⚠️ LLM Offline', class: 'disconnected' },
      thinking: { text: '🤔 Thinking...', class: 'thinking' }
    };
    
    const config = statusConfig[status] || statusConfig.ready;
    llmStatus.textContent = config.text;
    llmStatus.className = `llm-status ${config.class}`;
  },

  /**
   * UPDATE CURRENT DATE
   * Shows today's date in calendar header
   */
  updateCurrentDate() {
    const dateElement = document.getElementById('currentDate');
    const today = new Date();
    
    const formatted = today.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    dateElement.textContent = formatted;
  },

  /**
   * EVENT HANDLERS
   * These handle user interactions
   */

  handleCalendarEventClick(taskId) {
    const task = Storage.getTask(taskId);
    if (!task) return;
    
    // Show task details or edit modal (future feature)
    console.log('Clicked task:', task);
  },

  handleDeleteTask(taskId) {
    // Confirm before deleting
    if (!confirm('Delete this task?')) {
      return;
    }
    
    Tasks.deleteTask(taskId);
    this.renderKanban();
    this.renderCalendar();
    
    UI.addChatMessage('assistant', 'Task deleted.');
  },

  /**
   * REFRESH ALL VIEWS
   * Re-renders everything
   */
  refreshAll() {
    this.renderCalendar();
    this.renderKanban();
    this.updateCurrentDate();
    this.updateTaskStats();
  }
};
