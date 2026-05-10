/**
 * ====================================================================
 *  🎨 MCP Paint Client — Simulates what an AI does behind the scenes
 * ====================================================================
 *
 * When you chat with an AI and it decides to use a tool,
 * THIS is what happens (you're watching the AI's internal logic):
 *
 *   1. AI connects to the MCP server
 *   2. AI asks "What tools do you have?"  (ListTools)
 *   3. AI picks the right tool for your request
 *   4. AI calls the tool with the right arguments  (CallTool)
 *   5. AI gets the result and shows it to you
 *
 * Run this to see the magic:
 *   node client.js
 *
 * Then check the 'output/' folder for generated images!
 * ====================================================================
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

// -----------------------------------------------------------------
// 1. CREATE THE MCP CLIENT (like an AI would internally)
// -----------------------------------------------------------------
const client = new Client(
  {
    name: "mcp-paint-client",
    version: "1.0.0",
  },
  {
    capabilities: {},
  }
);

// -----------------------------------------------------------------
// 2. CONNECT TO THE SERVER
// -----------------------------------------------------------------
// The AI spawns the server as a child process and talks to it
// via standard input/output (stdio).
// This is exactly how Claude Desktop or any MCP host works.

const transport = new StdioClientTransport({
  command: "node",
  args: ["server.js"],
});

console.log("\n[MCP Client] Connecting to MCP Paint Server...\n");
await client.connect(transport);

// -----------------------------------------------------------------
// 3. DISCOVER TOOLS (the AI asks "What can you do?")
// -----------------------------------------------------------------
console.log("[MCP Client] AI says: 'What tools do you have?'\n");

const { tools } = await client.listTools();

console.log("[MCP Client] Server responded with " + tools.length + " tools:\n");
for (const tool of tools) {
  console.log("  TOOL: " + tool.name);
  console.log("         " + tool.description);
  const props = tool.inputSchema?.properties;
  if (props) {
    console.log("         Expects parameters: " + Object.keys(props).join(", "));
  }
  console.log("");
}

// -----------------------------------------------------------------
// 4. CALL TOOLS (the AI executes actions)
// -----------------------------------------------------------------

// --- Demo 1: Generate a real image ---
console.log("[Demo 1] User says: 'Draw a red rectangle and a blue circle'");
console.log("[MCP Client] AI decides to call: generate_image\n");

const drawResult = await client.callTool({
  name: "generate_image",
  arguments: {
    canvasWidth: 500,
    canvasHeight: 400,
    backgroundColor: "#F0F0F0",
    filename: "demo-shapes.png",
    shapes: [
      {
        type: "rectangle",
        x: 50,
        y: 50,
        width: 180,
        height: 120,
        color: "#FF0000",
        fill: true,
        fillColor: "#FFCCCC",
        lineWidth: 4,
      },
      {
        type: "circle",
        x: 300,
        y: 150,
        width: 100,
        height: 100,
        color: "#0066FF",
        fill: true,
        fillColor: "#CCE5FF",
      },
      {
        type: "line",
        x: 50,
        y: 300,
        x2: 450,
        y2: 100,
        color: "#00AA00",
        lineWidth: 5,
      },
    ],
  },
});

console.log("[MCP Client] Tool result:\n" + drawResult.content[0].text + "\n");

// --- Demo 2: Open Paint ---
console.log("[Demo 2] User says: 'Open MS Paint for me'");
console.log("[MCP Client] AI decides to call: paint_automation\n");

const paintResult = await client.callTool({
  name: "paint_automation",
  arguments: {
    action: "open",
  },
});

console.log("[MCP Client] Tool result:\n" + paintResult.content[0].text + "\n");

// -----------------------------------------------------------------
// 5. CLEAN UP
// -----------------------------------------------------------------
await transport.close();

console.log("=".repeat(60));
console.log("DEMO COMPLETE!");
console.log("");
console.log("What just happened (the MCP flow):");
console.log("  1. Client (simulating AI) connected to MCP server");
console.log("  2. Client discovered 2 tools (ListTools)");
console.log("  3. Client called generate_image -> PNG file created!");
console.log("  4. Client called paint_automation -> MS Paint opened!");
console.log("");
console.log("Key insight: You write the tools ONCE,");
console.log("the AI figures out WHEN and HOW to use them.");
console.log("=".repeat(60));
