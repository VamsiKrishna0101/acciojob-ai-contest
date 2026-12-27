import { createMCPClient } from "@ai-sdk/mcp";
import type { ToolSet } from "ai";
import { env } from "../env.js";
import type { createGate } from "./agent.gate.js";
import { addReasons, type ReasonsFor } from "./agent.reasons.js";

const MCP_URL = env.MCP_URL ?? `http://127.0.0.1:${env.PORT}/mcp`;

/**
 * Connects to our own MCP server exactly as Claude or Cursor would, with the
 * user's own token. The gate stands in front of every call, and dishes get the reasons
 * that make them fit this user.
 */
export async function connectTools(token: string, check: ReturnType<typeof createGate>, user: ReasonsFor) {
  const client = await createMCPClient({
    transport: { type: "http", url: MCP_URL, headers: { Authorization: `Bearer ${token}` } },
  });

  const mcpTools: ToolSet = await client.tools();
  const tools: ToolSet = {};
  const results: unknown[] = [];
  for (const [name, tool] of Object.entries(mcpTools)) {
    tools[name] = {
      ...tool,
      toModelOutput: undefined,
      execute: async (input: unknown, options: any) => {
        const decision = check(name, (input ?? {}) as Record<string, unknown>, results);
        if ("blocked" in decision) return { error: decision.blocked };
        const result = unwrap(await tool.execute!(decision.input, options));
        addReasons(result, user);
        results.push(result);
        return result;
      },
    } as ToolSet[string];
  }
  return { tools, close: () => client.close() };
}

/** MCP wraps each result in an envelope. The model and the UI only need the data. */
function unwrap(result: any): unknown {
  if (result?.structuredContent) return result.structuredContent;
  const text = result?.content?.[0]?.text;
  try {
    return JSON.parse(text);
  } catch {
    return { error: { code: "TOOL_FAILED", message: String(text ?? "The tool returned nothing.") } };
  }
}
