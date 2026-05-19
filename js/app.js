/**
 * ===========================================
 * MAIN APP
 * ===========================================
 * Initializes everything and wires up events
 */

// Wait for DOM to load
document.addEventListener('DOMContentLoaded', () => {
  console.log('Friday Assistant starting...');

  // Initialize all modules
  initializeApp();
});

/**
 * INITIALIZE APPLICATION
 * Sets up all components
 */
async function initializeApp() {
  // 1. Initialize Friday AI
  await Friday.init();

  // 2. Initialize drag & drop
  DragDrop.init();

  // 3. Initialize sync
  Sync.init();

  // 4. Render initial UI
  UI.refreshAll();

  // 5. Set up event listeners
  setupEventListeners();

  console.log('Friday Assistant ready!');
}

/**
 * SETUP EVENT LISTENERS
 * Wires up all UI interactions
 */
function setupEventListeners() {
  // Chat input handling
  const chatInput = document.getElementById('chatInput');
  const sendButton = document.getElementById('sendButton');

  // Auto-resize textarea as user types
  chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(chatInput.scrollHeight, 100) + 'px';
  });

  // Send on Enter (Shift+Enter for new line)
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  // Send button click
  sendButton.addEventListener('click', handleSendMessage);

  // Sync button
  const syncButton = document.getElementById('syncButton');
  syncButton.addEventListener('click', () => {
    Sync.triggerManualSync();
  });

  // Date navigation (future feature)
  document.getElementById('prevDay').addEventListener('click', () => {
    console.log('Previous day (not implemented yet)');
  });

  document.getElementById('nextDay').addEventListener('click', () => {
    console.log('Next day (not implemented yet)');
  });
}

/**
 * HANDLE SEND MESSAGE
 * Processes user chat input
 */
async function handleSendMessage() {
  const chatInput = document.getElementById('chatInput');
  const message = chatInput.value.trim();

  // Don't send empty messages
  if (message === '') return;

  // Clear input
  chatInput.value = '';
  chatInput.style.height = 'auto';

  // Show user message
  UI.addChatMessage('user', message);

  // Process with Friday
  await Friday.processMessage(message);
}

/**
 * GLOBAL ERROR HANDLER
 * Catches uncaught errors
 */
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
  UI.addChatMessage('assistant', 
    'Oops, something went wrong. Check the console for details.'
  );
});

/**
 * VISIBILITY CHANGE HANDLER
 * Sync when app comes back to foreground
 */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    // App is visible again, sync
    Sync.syncNow();
    UI.refreshAll();
  }
});
