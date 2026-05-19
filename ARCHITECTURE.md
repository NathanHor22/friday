# Friday Assistant - Architecture Guide

## System Overview

```
┌──────────────────────────────────────────────────────────────┐
│                     FRIDAY ASSISTANT                         │
│                                                              │
│  ┌────────────────┐         ┌────────────────┐             │
│  │   Desktop App  │◄───────►│   Phone App    │             │
│  │   (Browser)    │  Sync   │   (PWA)        │             │
│  └────────────────┘         └────────────────┘             │
│         │                            │                      │
│         │                            │                      │
│         ▼                            ▼                      │
│  ┌────────────────────────────────────────┐               │
│  │        localStorage (5-10MB)           │               │
│  │     { tasks: [...], lastSync: ... }    │               │
│  └────────────────────────────────────────┘               │
│         │                            │                      │
│         └──────────┬─────────────────┘                     │
│                    ▼                                        │
│         ┌────────────────────┐                             │
│         │   Sync Server      │                             │
│         │   (Node.js)        │                             │
│         │   Port 3000        │                             │
│         └────────────────────┘                             │
│                    │                                        │
│                    ▼                                        │
│         ┌────────────────────┐                             │
│         │  sync-data.json    │                             │
│         │  (Master Copy)     │                             │
│         └────────────────────┘                             │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│                    LOCAL LLM (Optional)                      │
│  ┌────────────────┐                                         │
│  │     Ollama     │                                         │
│  │  Port 11434    │                                         │
│  │                │                                         │
│  │  - Llama 3.2   │                                         │
│  │  - Mistral     │                                         │
│  │  - Llama 3.1   │                                         │
│  └────────────────┘                                         │
└──────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Creating a Task (via Chat)

```
User types: "add task: finish pitch deck"
         │
         ▼
┌────────────────────┐
│   Chat Input       │  User message captured
│   (app.js)         │
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Friday Module    │  Processes message
│   (friday.js)      │
└─────────┬──────────┘
          │
          ├──► If Ollama running:
          │    └─► Send to local LLM
          │         └─► Get structured response
          │
          └──► If Ollama offline:
               └─► Use fallback parser
                    └─► Regex pattern matching
          │
          ▼
┌────────────────────┐
│   Parse Response   │  Extract action + data
│                    │  action: "create"
│                    │  actionData: { title, priority }
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Tasks Module     │  Business logic
│   (tasks.js)       │
│                    │
│   createTask()     │  • Generate UUID
│                    │  • Validate data
│                    │  • Add timestamps
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Storage Module   │  Persistence
│   (storage.js)     │
│                    │
│   addTask()        │  • Read from localStorage
│                    │  • Append new task
│                    │  • Save back
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   UI Module        │  Rendering
│   (ui.js)          │
│                    │
│   renderKanban()   │  • Create HTML
│                    │  • Update DOM
│                    │  • Update stats
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Sync Module      │  Device sync
│   (sync.js)        │
│                    │
│   syncNow()        │  • POST to server
│                    │  • Merge response
│                    │  • Update if needed
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Friday Response  │  Chat feedback
│                    │
│   "Added to        │  Confirmation message
│    your backlog."  │
└────────────────────┘
```

### 2. Moving Task Status (via Drag)

```
User drags card from Backlog → In Progress
         │
         ▼
┌────────────────────┐
│   Drag Handler     │  dragstart event
│   (drag-drop.js)   │
│                    │
│   • Store task ID  │
│   • Add visual     │
│     feedback       │
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Drop Handler     │  drop event
│   (drag-drop.js)   │
│                    │
│   • Get column     │
│   • Get task ID    │
│   • Call Tasks     │
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Tasks Module     │
│   (tasks.js)       │
│                    │
│   updateStatus()   │  • Find task
│                    │  • Change status
│                    │  • Set timestamp
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Storage Module   │
│   (storage.js)     │
│                    │
│   updateTask()     │  • Find in array
│                    │  • Merge updates
│                    │  • Save
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   UI Module        │
│   (ui.js)          │
│                    │
│   renderKanban()   │  Re-render board
│   renderCalendar() │  Update schedule
└────────────────────┘
```

### 3. Syncing Between Devices

```
Phone: Task created
         │
         ▼
┌────────────────────┐
│   localStorage     │  Saved locally
│   (Phone)          │
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Sync Timer       │  Every 10 seconds
│   (sync.js)        │
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   POST /sync       │  Send local data
│   to Server        │
│                    │
│   Body: {          │
│     tasks: [...],  │
│     lastSync: ...  │
│   }                │
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Sync Server      │  Merge algorithm
│   (Node.js)        │
│                    │
│   mergeData()      │  • For each task:
│                    │    • Compare timestamps
│                    │    • Keep newest
│                    │  • Save to file
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Response         │  Return merged data
│                    │
│   Body: {          │
│     tasks: [...],  │
│     lastSync: ...  │
│   }                │
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│   Phone Updates    │  If remote newer:
│   localStorage     │  • Save merged data
│                    │  • Re-render UI
└────────────────────┘
          │
          ▼
┌────────────────────┐
│   Desktop Polls    │  Desktop fetches
│   Server           │  Gets new task
│                    │  Updates UI
└────────────────────┘
```

## Module Responsibilities

### storage.js (Data Layer)
```javascript
// WHAT IT DOES:
- Reads/writes localStorage
- CRUD operations on tasks
- Data validation
- Import/export

// WHAT IT DOESN'T DO:
- UI rendering
- Business logic
- Network requests
```

### tasks.js (Business Logic)
```javascript
// WHAT IT DOES:
- Task creation with validation
- Status management
- Scheduling logic
- Search and filtering
- Conflict detection

// WHAT IT DOESN'T DO:
- Storage operations (calls storage.js)
- UI updates (calls ui.js)
```

### ui.js (Presentation Layer)
```javascript
// WHAT IT DOES:
- DOM manipulation
- HTML generation
- Event handlers
- Visual updates

// WHAT IT DOESN'T DO:
- Data storage
- Business rules
- Network requests
```

### friday.js (AI Integration)
```javascript
// WHAT IT DOES:
- LLM communication
- Intent parsing
- Natural language understanding
- Fallback rule-based parsing

// WHAT IT DOESN'T DO:
- Direct task manipulation (calls tasks.js)
- Storage (calls storage.js)
```

### drag-drop.js (Interaction)
```javascript
// WHAT IT DOES:
- Drag and drop events
- Visual feedback
- Column detection

// WHAT IT DOESN'T DO:
- Task updates (calls tasks.js)
- Storage
```

### sync.js (Network Layer)
```javascript
// WHAT IT DOES:
- HTTP requests to server
- Polling mechanism
- Merge algorithm
- Conflict resolution

// WHAT IT DOESN'T DO:
- Direct storage access (calls storage.js)
- UI updates (calls ui.js)
```

### app.js (Orchestration)
```javascript
// WHAT IT DOES:
- Initialize all modules
- Wire up event listeners
- Global error handling
- Lifecycle management

// WHAT IT DOESN'T DO:
- Implement features (delegates to modules)
```

## Key Design Patterns

### 1. Separation of Concerns
Each module has ONE job. Never mix storage with UI or business logic with networking.

### 2. Dependency Injection
Modules don't directly instantiate dependencies:
```javascript
// BAD
function updateTask() {
  const ui = new UI();
  ui.render();
}

// GOOD
function updateTask() {
  UI.render(); // UI is global, injected at load
}
```

### 3. Event-Driven Architecture
Modules communicate via events, not direct calls when possible.

### 4. Offline-First
```
Try local → Success → Done
         → Fail → Queue for sync
```

### 5. Progressive Enhancement
```
Base: Works without AI (rule-based parser)
Enhanced: Works with AI (LLM parsing)
```

## Performance Considerations

### localStorage Access
- Reading: ~0.1ms
- Writing: ~1-5ms
- Limit: 5-10MB

### Sync Frequency
- Every 10 seconds when active
- Only when tab is visible
- Debounced to prevent spam

### LLM Response Time
- Llama 3.2 (3B): ~2 seconds
- Llama 3.1 (8B): ~4 seconds
- Network latency: ~50-100ms

### DOM Updates
- Virtual DOM not needed (small app)
- Direct manipulation is fine
- Batch updates in renderAll()

## Security Considerations

### XSS Prevention
```javascript
// BAD - vulnerable to XSS
div.innerHTML = userInput;

// GOOD - escaped
div.textContent = userInput;
```

### CORS
Server allows all origins for local development.
Production should whitelist specific origins.

### Data Validation
All user input validated before storage.

### No Sensitive Data
Don't store passwords, API keys, or tokens in localStorage.

## Future Enhancements

### 1. Service Worker
For true offline mode and background sync.

### 2. IndexedDB
For larger data storage (>10MB).

### 3. WebRTC
For peer-to-peer sync (no server needed).

### 4. Push Notifications
For reminders even when app closed.

### 5. Recurring Tasks
Weekly, monthly repeating tasks.

### 6. Multiple Projects
Organize tasks into separate workspaces.

### 7. Collaboration
Share tasks with other users.

## Debugging Tips

### Enable Verbose Logging
```javascript
// In app.js
localStorage.setItem('DEBUG', 'true');
```

### View Storage
```javascript
// In browser console
console.log(Storage.getData());
```

### Test Sync
```javascript
// In browser console
Sync.syncNow();
```

### Simulate Offline
```javascript
// In sync.js, temporarily set:
serverURL: 'http://fake-url-that-doesnt-exist'
```

### Clear Data
```javascript
// In browser console
Storage.clearAll();
location.reload();
```
