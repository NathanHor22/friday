/**
 * ===========================================
 * DRAG & DROP MODULE
 * ===========================================
 * Enables dragging tasks between kanban columns
 * 
 * HOW IT WORKS:
 * 1. User grabs task card (dragstart event)
 * 2. Drags over column (dragover event)
 * 3. Drops in new column (drop event)
 * 4. Task status updates
 */

const DragDrop = {
  /**
   * Currently dragging task
   * Stored here so drop handler knows what was dragged
   */
  draggedTask: null,

  /**
   * INITIALIZE
   * Sets up event listeners for drag and drop
   * Uses event delegation for efficiency
   */
  init() {
    const kanbanBoard = document.querySelector('.kanban-board');
    
    // Event delegation: Listen on parent, handle child events
    kanbanBoard.addEventListener('dragstart', (e) => {
      if (e.target.classList.contains('task-card')) {
        this.handleDragStart(e);
      }
    });

    kanbanBoard.addEventListener('dragend', (e) => {
      if (e.target.classList.contains('task-card')) {
        this.handleDragEnd(e);
      }
    });

    // Allow drop on columns
    const columns = document.querySelectorAll('.column-content');
    columns.forEach(column => {
      // Prevent default to allow drop
      column.addEventListener('dragover', (e) => {
        e.preventDefault();
        column.classList.add('drag-over');
      });

      column.addEventListener('dragleave', (e) => {
        column.classList.remove('drag-over');
      });

      column.addEventListener('drop', (e) => {
        e.preventDefault();
        this.handleDrop(e, column);
      });
    });
  },

  /**
   * DRAG START HANDLER
   * Fires when user starts dragging a task
   * 
   * @param {Event} e - Drag event
   */
  handleDragStart(e) {
    const taskCard = e.target;
    const taskId = taskCard.dataset.taskId;
    
    // Store task info
    this.draggedTask = {
      id: taskId,
      element: taskCard
    };

    // Visual feedback
    taskCard.classList.add('dragging');
    
    // Set data for Firefox compatibility
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', taskCard.innerHTML);
  },

  /**
   * DRAG END HANDLER
   * Cleanup after drag completes
   * 
   * @param {Event} e - Drag event
   */
  handleDragEnd(e) {
    e.target.classList.remove('dragging');
    
    // Remove drag-over class from all columns
    document.querySelectorAll('.column-content').forEach(col => {
      col.classList.remove('drag-over');
    });
  },

  /**
   * DROP HANDLER
   * Fires when task is dropped in a column
   * 
   * @param {Event} e - Drop event
   * @param {HTMLElement} column - Target column
   */
  handleDrop(e, column) {
    column.classList.remove('drag-over');

    if (!this.draggedTask) return;

    // Get new status from column data attribute
    const newStatus = column.dataset.column;
    const taskId = this.draggedTask.id;

    // Update task status
    const updated = Tasks.updateStatus(taskId, newStatus);

    if (updated) {
      // Refresh UI
      UI.renderKanban();
      UI.renderCalendar();

      // Friday acknowledges the move
      const statusNames = {
        'backlog': 'Backlog',
        'in_progress': 'In Progress',
        'done': 'Done'
      };
      
      UI.addChatMessage('assistant', 
        `Moved "${updated.title}" to ${statusNames[newStatus]}.`
      );
    }

    // Clear dragged task
    this.draggedTask = null;
  }
};
