# Friday Personal Assistant

Your AI-powered calendar and task manager. Works offline, syncs between devices, with personality.

## Features

- 📅 **Calendar View** - See your schedule in time slots
- 📋 **Kanban Board** - Drag tasks between Backlog → In Progress → Done
- 🤖 **Friday AI** - Natural language task management
- 💾 **Offline First** - Works without internet
- 🔄 **Device Sync** - Desktop ↔ Phone synchronization
- 🎯 **Zero Dependencies** - Just HTML, CSS, vanilla JavaScript

## Installation

### Prerequisites

1. **Node.js** (for sync server)
   - Download from https://nodejs.org
   - Version 18+ recommended

2. **Ollama** (optional, for AI features)
   - Download from https://ollama.com
   - Install model: `ollama pull llama3.2`

### Desktop Setup

```bash
# 1. Navigate to project folder
cd calendar-assistant

# 2. Install dependencies
npm init -y
npm install express cors

# 3. Start sync server
node sync-server.js

# 4. Open in browser
# Visit: http://localhost:3000
```

### Phone Setup

```bash
# 1. Find your desktop's IP address
# Windows: Open cmd, run 'ipconfig'
# Mac: Open terminal, run 'ifconfig'
# Look for something like 192.168.1.100

# 2. Make sure phone is on same WiFi as desktop

# 3. Open phone browser, visit:
http://YOUR_DESKTOP_IP:3000

# Example: http://192.168.1.100:3000

# 4. Add to home screen
# Browser will prompt: "Add to Home Screen"
# Now it's an app icon!
```

### Ollama Setup (Optional)

```bash
# 1. Install Ollama
# Download from https://ollama.com

# 2. Pull a model
ollama pull llama3.2

# 3. Start server (if not auto-started)
ollama serve

# That's it! Friday will detect Ollama automatically
```

## Usage

### Creating Tasks

**Via Chat:**
```
"add task: finish pitch deck"
"create task: call venue"
"need to review budget"
```

**Result:** Task appears in Backlog column

### Moving Tasks

**Via Chat:**
```
"start working on pitch deck"
"working on the venue call"
"begin budget review"
```

**Result:** Task moves to In Progress

**Via Drag:**
- Just drag the card between columns

### Completing Tasks

**Via Chat:**
```
"done with pitch deck"
"finished venue call"
"completed budget review"
```

**Result:** Task moves to Done

### Scheduling Tasks

**Via Chat:**
```
"schedule pitch deck work for tomorrow 10am"
"meeting at 2pm today"
"venue call Friday 3pm"
```

**Result:** Task appears in calendar view + scheduled

### Queries

```
"what am I working on?"
"what's in my backlog?"
"what's left to do?"
```

## File Structure

```
calendar-assistant/
├── index.html              # Main app
├── styles.css              # All styling
├── manifest.json           # PWA config
│
├── js/
│   ├── storage.js          # localStorage management
│   ├── tasks.js            # Task business logic
│   ├── ui.js               # DOM rendering
│   ├── drag-drop.js        # Kanban drag & drop
│   ├── friday.js           # AI integration
│   ├── sync.js             # Device synchronization
│   └── app.js              # Main initialization
│
├── sync-server.js          # Node.js sync server
├── sync-data.json          # Auto-generated data file
└── README.md               # This file
```

## How It Works

### Architecture

```
┌─────────────────┐
│  Browser (PWA)  │
│  ├─ HTML/CSS    │
│  ├─ JavaScript  │
│  └─ localStorage│
└────────┬────────┘
         │
         ├─────────────► Local LLM (Ollama)
         │               └─ Natural language parsing
         │
         └─────────────► Sync Server (Node.js)
                         └─ Device synchronization
```

### Data Flow

```
User types: "start pitch deck"
     ↓
Friday AI parses intent
     ↓
Finds matching task (fuzzy search)
     ↓
Updates task status to "in_progress"
     ↓
Saves to localStorage
     ↓
Syncs to server (if online)
     ↓
Re-renders UI
     ↓
Friday responds: "Moving to In Progress"
```

### Sync Strategy

1. **Desktop** runs sync server
2. **Phone** connects to desktop IP
3. Both devices poll server every 10 seconds
4. Conflicts resolved by timestamp (newest wins)
5. Works offline - syncs when reconnected

## Customization

### Change Sync Interval

Edit `js/sync.js`:
```javascript
this.syncInterval = setInterval(() => {
  this.syncNow();
}, 10000); // Change 10000 to desired milliseconds
```

### Change LLM Model

Edit `js/friday.js`:
```javascript
model: 'llama3.2', // Change to 'mistral', 'llama3.1', etc.
```

### Customize Personality

Edit `systemPrompt` in `js/friday.js` to change Friday's personality.

### Add More Priorities

Edit `tasks.js` and add to `validPriorities` array.

## Troubleshooting

### "Ollama not running"
- Start Ollama: `ollama serve`
- Check if running: `ollama list`
- Friday works without Ollama (uses fallback parser)

### "Can't sync between devices"
- Check both devices on same WiFi
- Verify desktop IP address
- Make sure sync server is running: `node sync-server.js`
- Check firewall isn't blocking port 3000

### "Tasks not saving"
- Check browser console for errors
- Try clearing localStorage: `localStorage.clear()`
- Export data first: Settings → Export

### "Drag and drop not working"
- Make sure you're clicking and holding on the card
- Try refreshing the page

## Development

### Running Locally

```bash
# Start sync server
node sync-server.js

# Open in browser
open http://localhost:3000
```

### Making Changes

1. Edit files directly
2. Refresh browser to see changes
3. No build step needed (vanilla JS)

### Adding Features

- **New task property**: Update `tasks.js` → `createTask()`
- **New Friday command**: Update `friday.js` → `simpleParse()`
- **New UI section**: Update `index.html` + `styles.css` + `ui.js`

## Code Principles Used

- **Separation of Concerns**: Each module has one job
- **DRY (Don't Repeat Yourself)**: Reusable functions
- **Modularity**: Independent files that work together
- **Progressive Enhancement**: Works without AI, better with it
- **Offline First**: localStorage before network
- **Event Delegation**: Efficient event handling

## License

MIT - Use it however you want!

## Credits

Built for John (Nathan Hor) at Synapze Sdn Bhd
Inspired by JARVIS from Iron Man

---

**Need help?** Check the comments in each .js file - they explain everything!
