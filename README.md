# 🎨 MCP Paint Server

> **Let AI draw images and control MS Paint** — a hands-on tutorial for learning the **Model Context Protocol (MCP)**.

## What is this?

This is a **working MCP server** that exposes tools an AI can call. When you tell an AI "draw a red rectangle," the AI:

1. Discovers this server has a `generate_image` tool
2. Calls it with your parameters (position, size, color)
3. The server creates an actual PNG file on your computer
4. *(Optional)* Opens it in MS Paint

**You write the tool ONCE. The AI figures out WHEN and HOW to use it.**

---

## How MCP Works (The Big Picture)

```
┌─────────────────────────────────────────────────────┐
│                   YOUR PC                            │
│                                                      │
│  ┌──────────┐   MCP Protocol    ┌────────────────┐  │
│  │   AI     │ ◄──────────────►  │  MCP Server    │  │
│  │ (Client) │                   │  (this code)   │  │
│  └──────────┘                   └────────┬───────┘  │
│       │                                  │          │
│       │ "Draw a house"                   │ createCanvas()
│       │                       ┌──────────▼───────┐  │
│       └──────────────────────►│  PNG image file  │  │
│                               └──────────────────┘  │
│                                      │              │
│                                      ▼              │
│                               ┌──────────┐         │
│                               │ MS Paint │         │
│                               └──────────┘         │
└─────────────────────────────────────────────────────┘
```

### The 5-Step MCP Flow

| Step | What happens |
|------|-------------|
| 1. **Connect** | AI spawns the MCP server and connects via stdio |
| 2. **ListTools** | AI asks: *"What can you do?"* — server lists its tools |
| 3. **Pick tool** | AI matches your request to the right tool |
| 4. **CallTool** | AI calls the tool with your parameters |
| 5. **Result** | Server does the work and returns the result |

---

## Project Structure

```
mcp-paint-server/
├── server.js          # 🖥️ The MCP server — exposes tools the AI can call
├── client.js          # 🤖 Simulates what an AI does internally
├── demo-house.js      # 🏠 Demo: generates a house image + opens in Paint
├── package.json       # Project config & dependencies
├── output/            # 📂 Generated images land here
│   └── (your images)
└── README.md          # 📖 This file
```

## Quick Start

### Prerequisites

- **Node.js** v18+ ([download](https://nodejs.org/))
- **Windows** (for MS Paint automation — the image generation works on any OS)
- **Git** ([download](https://git-scm.com/))

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Run the client demo (simulates AI discovering & calling tools)
npm run client

# 3. Run the house demo (generates a real image + opens MS Paint)
npm run demo
```

### What You'll See

**`npm run client`** — Watch the MCP flow in action:

```
[MCP Client] AI says: 'What tools do you have?'

  TOOL: generate_image
         Generate an actual PNG image file...
  TOOL: paint_automation
         Launch MS Paint or open an image file...

[Demo 1] User says: 'Draw a red rectangle and a blue circle'
  → AI calls generate_image → PNG created!
[Demo 2] User says: 'Open MS Paint for me'
  → AI calls paint_automation → Paint launched!
```

**`npm run demo`** — Generates a house scene and opens it in Paint:

```
[House Demo] Asking the Paint server to draw a house scene...
Generated image saved to: /output/my-house.png
Canvas: 600x400
Shapes drawn: 8
Opening the image in MS Paint...
Opened in MS Paint!
```

Check the `output/` folder for your generated images!

---

## The Tools (What the AI Can Do)

### 1. `generate_image` — Create PNG images

Draws shapes (rectangles, circles, lines, text) on a canvas and saves as PNG.

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `shapes` | array | *required* | Array of shapes to draw |
| `canvasWidth` | number | 800 | Canvas width in pixels |
| `canvasHeight` | number | 600 | Canvas height in pixels |
| `backgroundColor` | string | "#FFFFFF" | Background color (hex) |
| `filename` | string | "artwork.png" | Output filename |
| `openInPaint` | boolean | false | Open result in MS Paint |

Each shape object:

| Property | Type | Description |
|----------|------|-------------|
| `type` | string | `rectangle`, `circle`, `line`, or `text` |
| `x`, `y` | number | Position (required) |
| `width`, `height` | number | Size |
| `color` | string | Stroke color (hex, e.g. `#FF0000`) |
| `fill`, `fillColor` | boolean, string | Fill the shape |
| `lineWidth` | number | Stroke width |
| `text`, `fontSize` | string, number | For text shapes |
| `x2`, `y2` | number | End point (for lines) |

### 2. `paint_automation` — Control MS Paint

| Action | Description |
|--------|-------------|
| `open` | Launch a blank MS Paint canvas |
| `open_file` | Open an image file in Paint (`filePath` required) |

---

## Going Further: Controlling REAL Apps

The same MCP pattern works for ANY application with an API:

| App | How to control it |
|-----|------------------|
| **🎨 Photoshop** | [Photoshop API](https://developer.adobe.com/photoshop/) / UXP Scripting |
| **🎬 After Effects** | [ExtendScript](https://extendscript.docsforadobe.dev/) / COM automation |
| **📊 Excel** | [Office.js](https://learn.microsoft.com/en-us/office/dev/add-ins/) / COM automation |
| **🖌️ Blender** | [Blender Python API](https://docs.blender.org/api/current/) (`bpy`) |
| **🪟 Any Windows app** | [Win32 API](https://learn.microsoft.com/en-us/windows/win32/api/) via `node-ffi` or `pywin32` |

**The pattern is always the same:** replace the canvas drawing code in `generate_image` with the appropriate API calls for your target app.

---

## Key Concepts Summary

| Term | Meaning |
|------|---------|
| **MCP** | Model Context Protocol — a standard way for AI to call tools |
| **Server** | Your code that exposes tools (this project) |
| **Client** | The AI that discovers and calls tools |
| **Tool** | A function the AI can invoke (like `generate_image`) |
| **ListTools** | The AI asking "what can you do?" |
| **CallTool** | The AI saying "do this thing with these arguments" |

## Learn More

- [Model Context Protocol Specification](https://modelcontextprotocol.io/)
- [MCP SDK (Node.js)](https://github.com/modelcontextprotocol/sdk)
- [canvas (node-canvas)](https://github.com/Automattic/node-canvas)
- [MS Paint Keyboard Shortcuts](https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-microsoft-paint-2a0c0d8d-7b3c-4f0e-8c8d-6c6b7f3e3c9a)

---

> Built to learn MCP. Contributions welcome! 🚀
