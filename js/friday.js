/**
 * ===========================================
 * FRIDAY MODULE
 * ===========================================
 * Local LLM integration for natural language task management
 * 
 * ARCHITECTURE:
 * User message → Parse intent → Execute action → Respond
 */

const Friday = {
  /**
   * OLLAMA CONFIG
   * Local LLM server settings
   */
  ollamaURL: 'http://localhost:11434/api/generate',
  model: 'llama3.2', // Or 'mistral', 'llama3.1', etc.
  isConnected: false,

  /**
   * CONVERSATION HISTORY
   * Keeps context for multi-turn conversations
   */
  conversationHistory: [],

  /**
   * SYSTEM PROMPT
   * Defines Friday's personality and capabilities
   */
  systemPrompt: `You are Friday, a personal AI assistant inspired by JARVIS from Iron Man. You help John manage his calendar and tasks.

PERSONALITY:
- Professional but warm
- Proactive, not passive
- Concise - respect the user's time
- Supportive, especially on hard days
- Use "boss" occasionally (not every message)
- Direct communication - no corporate speak

YOUR CAPABILITIES:
1. Parse natural language into task actions
2. Move tasks between status (backlog, in_progress, done)
3. Create new tasks
4. Schedule tasks with time
5. Search/find existing tasks

RESPOND IN JSON FORMAT:
{
  "message": "your friendly response",
  "action": "create|update_status|schedule|search|none",
  "actionData": {
    // depends on action type
  }
}

EXAMPLES:
User: "add task: finish pitch deck"
Response: {
  "message": "Got it boss, added to your backlog.",
  "action": "create",
  "actionData": {
    "title": "finish pitch deck",
    "priority": "medium"
  }
}

User: "start working on the pitch"
Response: {
  "message": "Moving 'Finish pitch deck' to In Progress.",
  "action": "update_status",
  "actionData": {
    "taskQuery": "pitch",
    "newStatus": "in_progress"
  }
}

User: "done with venue call"
Response: {
  "message": "Nice work. Marking 'Venue call' as done.",
  "action": "update_status",
  "actionData": {
    "taskQuery": "venue call",
    "newStatus": "done"
  }
}

IMPORTANT:
- Always return valid JSON
- Keep messages short and natural
- Match task names fuzzily (user won't type exact names)`,

  /**
   * INITIALIZE
   * Checks if Ollama is running
   */
  async init() {
    try {
      const response = await fetch('http://localhost:11434/api/tags');
      if (response.ok) {
        this.isConnected = true;
        UI.updateLLMStatus('ready');
        console.log('Friday: Connected to Ollama');
      }
    } catch (error) {
      this.isConnected = false;
      UI.updateLLMStatus('disconnected');
      console.warn('Friday: Ollama not running, using fallback parser');
    }
  },

  /**
   * PROCESS USER MESSAGE
   * Main entry point for chat interactions
   * 
   * @param {string} userMessage - What the user typed
   */
  async processMessage(userMessage) {
    // Add to conversation history
    this.conversationHistory.push({
      role: 'user',
      content: userMessage
    });

    // Show typing indicator
    UI.showTypingIndicator();
    UI.updateLLMStatus('thinking');

    try {
      let response;
      
      if (this.isConnected) {
        // Use local LLM
        response = await this.queryOllama(userMessage);
      } else {
        // Fallback to simple parser
        response = this.simpleParse(userMessage);
      }

      // Execute the action
      await this.executeAction(response);

      // Show Friday's response
      UI.hideTypingIndicator();
      UI.addChatMessage('assistant', response.message);
      UI.updateLLMStatus('ready');

      // Add to history
      this.conversationHistory.push({
        role: 'assistant',
        content: response.message
      });

    } catch (error) {
      console.error('Friday error:', error);
      UI.hideTypingIndicator();
      UI.addChatMessage('assistant', 
        "Sorry boss, I'm having trouble processing that. Try rephrasing?"
      );
      UI.updateLLMStatus('ready');
    }
  },

  /**
   * QUERY OLLAMA
   * Sends message to local LLM
   * 
   * @param {string} userMessage - User's message
   * @returns {Object} - Parsed response
   */
  async queryOllama(userMessage) {
    // Build context with recent tasks
    const currentTasks = Tasks.getAllTasks('updatedAt').slice(0, 10);
    const taskContext = currentTasks.map(t => 
      `- ${t.title} (${t.status})`
    ).join('\n');

    const prompt = `${this.systemPrompt}

CURRENT TASKS:
${taskContext}

USER: ${userMessage}

FRIDAY (JSON only):`;

    const response = await fetch(this.ollamaURL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.7,
          top_p: 0.9
        }
      })
    });

    if (!response.ok) {
      throw new Error('Ollama request failed');
    }

    const data = await response.json();
    
    // Parse JSON from response
    // LLM might wrap in markdown code blocks, so clean it
    let jsonText = data.response;
    jsonText = jsonText.replace(/```json\n?/g, '');
    jsonText = jsonText.replace(/```\n?/g, '');
    jsonText = jsonText.trim();

    return JSON.parse(jsonText);
  },

  /**
   * SIMPLE PARSER (FALLBACK)
   * Rule-based parsing when Ollama isn't available
   * 
   * @param {string} message - User message
   * @returns {Object} - Action object
   */
  simpleParse(message) {
    const lower = message.toLowerCase().trim();

    // Pattern: "add task: X" or "create task: X"
    if (lower.match(/^(add|create) task:?\s+(.+)/)) {
      const title = message.match(/^(?:add|create) task:?\s+(.+)/i)[1];
      return {
        message: `Added "${title}" to your backlog.`,
        action: 'create',
        actionData: { title, priority: 'medium' }
      };
    }

    // Pattern: "start X" or "working on X"
    if (lower.match(/^(start|begin|working on)\s+(.+)/)) {
      const taskQuery = message.match(/^(?:start|begin|working on)\s+(.+)/i)[1];
      return {
        message: `Moving to In Progress.`,
        action: 'update_status',
        actionData: { taskQuery, newStatus: 'in_progress' }
      };
    }

    // Pattern: "done with X" or "finished X" or "completed X"
    if (lower.match(/^(done|finished|completed)\s+(with\s+)?(.+)/)) {
      const taskQuery = message.match(/^(?:done|finished|completed)\s+(?:with\s+)?(.+)/i)[1];
      return {
        message: `Marked as done.`,
        action: 'update_status',
        actionData: { taskQuery, newStatus: 'done' }
      };
    }

    // Pattern: "what am I working on"
    if (lower.match(/(what|show).*(working on|in progress)/)) {
      return {
        message: this.getInProgressSummary(),
        action: 'none'
      };
    }

    // Pattern: "what's left" or "what's in backlog"
    if (lower.match(/(what|show).*(left|backlog|todo)/)) {
      return {
        message: this.getBacklogSummary(),
        action: 'none'
      };
    }

    // Default: don't understand
    return {
      message: "I didn't quite catch that. Try: 'add task: X', 'start X', or 'done with X'",
      action: 'none'
    };
  },

  /**
   * EXECUTE ACTION
   * Performs the action Friday decided on
   * 
   * @param {Object} response - Response from Friday
   */
  async executeAction(response) {
    if (!response.action || response.action === 'none') {
      return;
    }

    const { action, actionData } = response;

    switch (action) {
      case 'create':
        // Create new task
        const created = Tasks.createTask({
          title: actionData.title,
          priority: actionData.priority || 'medium'
        });
        if (created) {
          UI.renderKanban();
        }
        break;

      case 'update_status':
        // Find task and update status
        const task = Tasks.findTaskByPartialMatch(actionData.taskQuery);
        if (task) {
          Tasks.updateStatus(task.id, actionData.newStatus);
          UI.renderKanban();
          UI.renderCalendar();
        } else {
          response.message = `Couldn't find a task matching "${actionData.taskQuery}". Can you be more specific?`;
        }
        break;

      case 'schedule':
        // Schedule task with time
        const taskToSchedule = Tasks.findTaskByPartialMatch(actionData.taskQuery);
        if (taskToSchedule) {
          Tasks.scheduleTask(
            taskToSchedule.id,
            actionData.startTime,
            actionData.endTime
          );
          UI.renderCalendar();
          UI.renderKanban();
        }
        break;

      case 'search':
        // Search tasks
        const results = Tasks.searchTasks(actionData.query);
        response.message = this.formatSearchResults(results);
        break;
    }
  },

  /**
   * UTILITY: Get summary of in-progress tasks
   */
  getInProgressSummary() {
    const tasks = Tasks.getTasksByStatus('in_progress');
    
    if (tasks.length === 0) {
      return "Nothing in progress right now. Want to start something?";
    }

    const taskList = tasks.map(t => `• ${t.title}`).join('\n');
    return `You've got ${tasks.length} thing${tasks.length > 1 ? 's' : ''} in progress:\n${taskList}`;
  },

  /**
   * UTILITY: Get summary of backlog
   */
  getBacklogSummary() {
    const tasks = Tasks.getTasksByStatus('backlog');
    
    if (tasks.length === 0) {
      return "Backlog is empty! You're all caught up.";
    }

    const taskList = tasks.slice(0, 5).map(t => `• ${t.title}`).join('\n');
    const more = tasks.length > 5 ? `\n...and ${tasks.length - 5} more` : '';
    return `${tasks.length} tasks in backlog:\n${taskList}${more}`;
  },

  /**
   * UTILITY: Format search results
   */
  formatSearchResults(results) {
    if (results.length === 0) {
      return "No tasks found matching that.";
    }

    const taskList = results.map(t => 
      `• ${t.title} (${t.status})`
    ).join('\n');
    
    return `Found ${results.length} task${results.length > 1 ? 's' : ''}:\n${taskList}`;
  }
};
