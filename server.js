/**
 * ====================================================================
 *  🎨 MCP Paint Server — Let AI draw images and control MS Paint
 * ====================================================================
 *
 * WHAT IS THIS?
 * ------------
 * This is a Model Context Protocol (MCP) server.
 * It exposes "tools" that an AI (Claude, Copilot, etc.) can discover
 * and call automatically.
 *
 * HOW IT WORKS:
 * ------------
 *   [You] --chat--> [AI] --MCP--> [This Server] --code--> [PNG file]
 *                                                          +--> [MS Paint]
 *
 * The AI:
 *   1. Connects to this server
 *   2. Asks "What tools do you have?"  (ListTools)
 *   3. Picks the right tool based on your request
 *   4. Calls it with the right arguments  (CallTool)
 *   5. Gets the result and tells you about it
 *
 * You just write the tool ONCE — the AI figures out the rest.
 *
 * RUN IT:
 *   node server.js       (standalone mode, waits for AI to connect)
 *   node client.js       (demo mode, simulates what an AI does)
 *   node demo-house.js   (generates a house picture + opens in Paint)
 * ====================================================================
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { createCanvas } from "canvas";
import { writeFileSync, mkdirSync, existsSync } from "fs";
import { exec } from "child_process";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const OUTPUT_DIR = join(__dirname, "output");

// Ensure output directory exists
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

// -----------------------------------------------------------------
// 1. CREATE THE MCP SERVER
// -----------------------------------------------------------------
const server = new Server(
  {
    name: "mcp-paint-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {}, // This tells the AI: "I have tools you can call!"
    },
  }
);

// -----------------------------------------------------------------
// 2. DEFINE OUR TOOLS
// -----------------------------------------------------------------
// Each tool has:
//   name:        The ID the AI uses to call it
//   description: Tells the AI WHAT it does and WHEN to use it
//   inputSchema: Describes the parameters (the AI fills these in)

const GENERATE_IMAGE_TOOL = {
  name: "generate_image",
  description:
    "Generate an actual PNG image file with shapes drawn on it. " +
    "Use this when the user wants to create, draw, or design something visually. " +
    "Can draw rectangles, circles, lines, and text on a canvas. " +
    "Saves the image to the 'output/' folder and optionally opens it in MS Paint.",
  inputSchema: {
    type: "object",
    properties: {
      shapes: {
        type: "array",
        description:
          "Array of shapes to draw (order matters - later shapes go on top). " +
          "Each shape needs at least: type, x, y",
        items: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: ["rectangle", "circle", "line", "text"],
              description: "Type of shape to draw",
            },
            x: { type: "number", description: "X position (pixels from left)" },
            y: { type: "number", description: "Y position (pixels from top)" },
            width: { type: "number", description: "Width (for rectangle/circle)" },
            height: { type: "number", description: "Height (for rectangle/circle)" },
            x2: { type: "number", description: "End X (for line)" },
            y2: { type: "number", description: "End Y (for line)" },
            text: { type: "string", description: "Text content (for text type)" },
            fontSize: { type: "number", description: "Font size in px", default: 24 },
            color: { type: "string", description: "Stroke/line color as hex", default: "#000000" },
            fill: { type: "boolean", description: "Whether to fill the shape", default: false },
            fillColor: { type: "string", description: "Fill color as hex", default: "#FFFFFF" },
            lineWidth: { type: "number", description: "Stroke width in px", default: 3 },
          },
          required: ["type", "x", "y"],
        },
      },
      canvasWidth: { type: "number", description: "Canvas width in pixels", default: 800 },
      canvasHeight: { type: "number", description: "Canvas height in pixels", default: 600 },
      backgroundColor: { type: "string", description: "Background color as hex", default: "#FFFFFF" },
      filename: { type: "string", description: "Output filename", default: "artwork.png" },
      openInPaint: {
        type: "boolean",
        description: "Open the result in MS Paint automatically",
        default: false,
      },
    },
    required: ["shapes"],
  },
};

const PAINT_AUTOMATION_TOOL = {
  name: "paint_automation",
  description:
    "Launch MS Paint or open an image file in Paint. " +
    "Use this when the user wants to actually interact with the " +
    "Microsoft Paint application window on their Windows PC.",
  inputSchema: {
    type: "object",
    properties: {
      action: {
        type: "string",
        enum: ["open", "open_file"],
        description:
          "'open' = launch a blank Paint canvas. " +
          "'open_file' = open a specific image file in Paint.",
      },
      filePath: {
        type: "string",
        description: "Full path to an image file (only needed for 'open_file')",
      },
    },
    required: ["action"],
  },
};

// -----------------------------------------------------------------
// 3. TELL THE AI WHAT TOOLS ARE AVAILABLE
// -----------------------------------------------------------------
// This handler runs when the AI connects and asks "What can you do?"

server.setRequestHandler(ListToolsRequestSchema, async () => {
  console.error("[MCP Server] AI is discovering available tools...");
  return {
    tools: [GENERATE_IMAGE_TOOL, PAINT_AUTOMATION_TOOL],
  };
});

// -----------------------------------------------------------------
// 4. HANDLE TOOL CALLS (the AI actually asking us to do something)
// -----------------------------------------------------------------
// This handler runs when the AI decides to call one of our tools.

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  console.error("[MCP Server] AI called tool: '" + name + "'", args);

  switch (name) {

    // ================================================================
    // TOOL: generate_image - Actually creates a real PNG file!
    // ================================================================
    case "generate_image": {
      try {
        const {
          shapes,
          canvasWidth = 800,
          canvasHeight = 600,
          backgroundColor = "#FFFFFF",
          filename = "artwork.png",
          openInPaint = false,
        } = args;

        // Create the canvas
        const canvas = createCanvas(canvasWidth, canvasHeight);
        const ctx = canvas.getContext("2d");

        // Background
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // Draw each shape
        for (const s of shapes) {
          ctx.strokeStyle = s.color || "#000000";
          ctx.lineWidth = s.lineWidth || 3;

          switch (s.type) {
            case "rectangle":
              if (s.fill) {
                ctx.fillStyle = s.fillColor || "#FFFFFF";
                ctx.fillRect(s.x, s.y, s.width || 100, s.height || 100);
              }
              ctx.strokeRect(s.x, s.y, s.width || 100, s.height || 100);
              break;

            case "circle":
              const radius = Math.min(s.width || 100, s.height || 100) / 2;
              const cx = s.x + radius;
              const cy = s.y + radius;
              ctx.beginPath();
              ctx.arc(cx, cy, radius, 0, Math.PI * 2);
              if (s.fill) {
                ctx.fillStyle = s.fillColor || "#FFFFFF";
                ctx.fill();
              }
              ctx.stroke();
              break;

            case "line":
              ctx.beginPath();
              ctx.moveTo(s.x, s.y);
              ctx.lineTo(s.x2 || s.x + 100, s.y2 || s.y + 100);
              ctx.stroke();
              break;

            case "text":
              ctx.font = (s.fontSize || 24) + "px Arial";
              ctx.fillStyle = s.color || "#000000";
              ctx.fillText(s.text || "", s.x, s.y);
              break;
          }
        }

        // Save to file
        const outputPath = join(OUTPUT_DIR, filename);
        const buffer = canvas.toBuffer("image/png");
        writeFileSync(outputPath, buffer);

        let result = "Generated image saved to: " + outputPath + "\n";
        result += "Canvas: " + canvasWidth + "x" + canvasHeight + "\n";
        result += "Shapes drawn: " + shapes.length + "\n";
        result += "Preview: " + filename;

        // Optionally open in MS Paint
        if (openInPaint) {
          exec('start mspaint "' + outputPath + '"', (err) => {
            if (err) console.error("[MCP Server] Failed to open Paint:", err.message);
          });
          result += "\n(Opened in MS Paint!)";
        }

        return {
          content: [{ type: "text", text: result }],
        };
      } catch (err) {
        return {
          isError: true,
          content: [{ type: "text", text: "Error generating image: " + err.message }],
        };
      }
    }

    // ================================================================
    // TOOL: paint_automation - Launch and control MS Paint
    // ================================================================
    case "paint_automation": {
      try {
        const { action, filePath } = args;

        if (action === "open") {
          exec("start mspaint", (err) => {
            if (err) console.error("[MCP Server] Failed to open Paint:", err.message);
          });
          return {
            content: [{ type: "text", text: "MS Paint launched! You can now draw manually, or ask me to generate an image and open it in Paint." }],
          };
        } else if (action === "open_file") {
          if (!filePath) {
            return { isError: true, content: [{ type: "text", text: "filePath is required for 'open_file' action" }] };
          }
          exec('start mspaint "' + filePath + '"', (err) => {
            if (err) console.error("[MCP Server] Failed to open Paint:", err.message);
          });
          return {
            content: [{ type: "text", text: "Opened " + filePath + " in MS Paint!" }],
          };
        }

        return { isError: true, content: [{ type: "text", text: "Unknown action: " + action }] };
      } catch (err) {
        return {
          isError: true,
          content: [{ type: "text", text: "Error: " + err.message }],
        };
      }
    }

    default:
      return {
        isError: true,
        content: [{ type: "text", text: "Unknown tool: " + name }],
      };
  }
});

// -----------------------------------------------------------------
// 6. START THE SERVER
// -----------------------------------------------------------------
// The StdioServerTransport means this server communicates
// via standard input/output — the simplest way for an AI to talk to it.

const transport = new StdioServerTransport();

console.error("=".repeat(60));
console.error("[MCP Paint Server is RUNNING]");
console.error("   AI can now call these tools:");
console.error("   1. generate_image     - Creates PNG image files on your PC");
console.error("   2. paint_automation   - Launches & controls MS Paint");
console.error("=".repeat(60));
console.error("   Output folder: " + OUTPUT_DIR);
console.error("   How to test:  node client.js   or   node demo-house.js");
console.error("=".repeat(60));

await server.connect(transport);
