# Quick Start Guide - Friday Assistant

Get up and running in 5 minutes.

## Prerequisites

- Node.js installed (https://nodejs.org)
- A modern browser (Chrome, Firefox, Safari, Edge)
- Optional: Ollama for AI features (https://ollama.com)

## Setup (Desktop)

### Step 1: Extract Files

```bash
# Extract the archive
tar -xzf calendar-assistant.tar.gz
cd calendar-assistant
```

### Step 2: Install Dependencies

```bash
# Install Node.js packages
npm install
```

### Step 3: Start Server

```bash
# Start the sync server
npm start
```

You should see:
```
╔═══════════════════════════════════════════╗
║   Friday Sync Server Running              ║
║                                           ║
║   Desktop: http://localhost:3000          ║
║   Phone:   http://YOUR_IP:3000            ║
╚═══════════════════════════════════════════╝
```

### Step 4: Open in Browser

Visit: **http://localhost:3000**

You should see Friday Assistant!

## Setup (Phone)

### Step 1: Find Your Desktop IP

**Windows:**
```bash
ipconfig
# Look for "IPv4 Address" under your WiFi adapter
# Example: 192.168.1.100
```

**Mac/Linux:**
```bash
ifconfig
# Look for "inet" under en0 or wlan0
# Example: 192.168.1.100
```

### Step 2: Connect from Phone

1. Make sure phone is on **same WiFi** as desktop
2. Open browser on phone
3. Visit: `http://YOUR_IP:3000`
   - Example: `http://192.168.1.100:3000`

### Step 3: Install as App

1. Browser will show prompt: **"Add to Home Screen"**
2. Tap "Add"
3. Now it's an app icon!

## Optional: Setup Ollama (AI)

### Step 1: Install Ollama

Download from: https://ollama.com

### Step 2: Pull Model

```bash
# Recommended: Llama 3.2 (2GB, fast)
ollama pull llama3.2

# Alternative: Mistral (4GB, better quality)
ollama pull mistral
```

### Step 3: Start Ollama

```bash
ollama serve
```

That's it! Friday will automatically detect Ollama.

## Quick Test

### Test 1: Create a Task

In the chat box, type:
```
add task: test my setup
```

You should see:
- Friday responds: "Added to your backlog"
- Task appears in Backlog column

### Test 2: Move Task

Type:
```
start test
```

You should see:
- Friday responds: "Moving to In Progress"
- Task moves to In Progress column

### Test 3: Complete Task

Type:
```
done with test
```

You should see:
- Friday responds: "Marked as done"
- Task moves to Done column

### Test 4: Sync (if phone connected)

1. Create task on desktop
2. Wait 10 seconds
3. Check phone - task should appear

## Troubleshooting

### "Cannot GET /"

**Problem:** Server not started

**Fix:**
```bash
cd calendar-assistant
npm start
```

### "npm: command not found"

**Problem:** Node.js not installed

**Fix:** Download from https://nodejs.org

### Phone can't connect

**Problem:** Wrong IP or not on same WiFi

**Fix:**
1. Confirm phone on same WiFi as desktop
2. Double-check IP address
3. Try disabling firewall temporarily

### "Ollama not running"

**Problem:** Ollama not started

**Fix:**
```bash
ollama serve
```

**Note:** App works fine without Ollama (uses fallback parser)

### Tasks not saving

**Problem:** localStorage disabled or quota exceeded

**Fix:**
1. Enable cookies in browser
2. Clear old data: Open console, type `localStorage.clear()`

## Commands Cheat Sheet

### Creating Tasks
```
add task: finish pitch deck
create task: call venue
need to review budget
```

### Moving Tasks
```
start pitch deck
working on venue call
begin budget review
```

### Completing Tasks
```
done with pitch deck
finished venue call
completed budget review
```

### Scheduling
```
meeting at 2pm today
venue call tomorrow 10am
pitch review Friday 3pm
```

### Queries
```
what am I working on?
what's in backlog?
what's left?
```

## Next Steps

1. **Read the README** for full documentation
2. **Check ARCHITECTURE.md** to understand how it works
3. **Explore the code** - everything is commented
4. **Customize** - change colors, personality, features

## Support

- **Issues:** Check browser console for errors
- **Questions:** Read the comments in each .js file
- **Features:** Modify the code - it's yours!

Enjoy using Friday! 🚀
