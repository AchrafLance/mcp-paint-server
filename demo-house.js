/**
 * ====================================================================
 *  🏠 Demo: Generate a house picture + open it in MS Paint
 * ====================================================================
 *
 * This script simulates what an AI does when you say:
 *   "Draw a house with a sun, a roof, and label it 'My House!'"
 *
 * It calls the MCP Paint Server to:
 *   1. Generate a real PNG image with multiple shapes
 *   2. Open the result in MS Paint
 *
 * Run it:
 *   node demo-house.js
 *
 * Then check the 'output/' folder!
 * ====================================================================
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const client = new Client({ name: "demo-client", version: "1.0.0" }, { capabilities: {} });

const transport = new StdioClientTransport({
  command: "node",
  args: ["server.js"],
});

console.log("\n[House Demo] Connecting to MCP Paint Server...\n");
await client.connect(transport);

// -----------------------------------------------------------------
// Step 1: Generate a house scene
// -----------------------------------------------------------------
console.log("[House Demo] Asking the Paint server to draw a house scene...\n");

const result = await client.callTool({
  name: "generate_image",
  arguments: {
    canvasWidth: 600,
    canvasHeight: 400,
    backgroundColor: "#87CEEB",  // Sky blue
    filename: "my-house.png",
    shapes: [
      // Sun (yellow circle in the top-right)
      { type: "circle", x: 480, y: 30, width: 60, height: 60, color: "#FFD700", fill: true, fillColor: "#FFD700" },

      // Ground (green rectangle at the bottom)
      { type: "rectangle", x: 0, y: 300, width: 600, height: 100, color: "#228B22", fill: true, fillColor: "#228B22", lineWidth: 0 },

      // House body (beige rectangle)
      { type: "rectangle", x: 200, y: 150, width: 200, height: 150, color: "#8B4513", fill: true, fillColor: "#DEB887" },

      // Roof (two lines forming a triangle)
      { type: "line", x: 180, y: 150, x2: 300, y2: 60, color: "#A52A2A", lineWidth: 4 },
      { type: "line", x: 300, y: 60, x2: 420, y2: 150, color: "#A52A2A", lineWidth: 4 },

      // Door (brown rectangle)
      { type: "rectangle", x: 270, y: 220, width: 50, height: 80, color: "#8B4513", fill: true, fillColor: "#8B4513" },

      // Window (blue rectangle)
      { type: "rectangle", x: 215, y: 180, width: 40, height: 40, color: "#0000FF", fill: true, fillColor: "#ADD8E6" },

      // Label (white text at the top)
      { type: "text", x: 200, y: 50, text: "My House!", color: "#FFFFFF", fontSize: 32 },
    ],
    openInPaint: false,  // Change to true to auto-open in Paint
  },
});

console.log("[House Demo] Server response:\n" + result.content[0].text + "\n");

// -----------------------------------------------------------------
// Step 2: Open the image in MS Paint
// -----------------------------------------------------------------
console.log("[House Demo] Opening the image in MS Paint...\n");

const outputPath = join(__dirname, "output", "my-house.png");
const paintResult = await client.callTool({
  name: "paint_automation",
  arguments: {
    action: "open_file",
    filePath: outputPath,
  },
});

console.log("[House Demo] " + paintResult.content[0].text + "\n");

await transport.close();
console.log("[House Demo] Done! Check your MS Paint window. The image is also at: " + outputPath);
