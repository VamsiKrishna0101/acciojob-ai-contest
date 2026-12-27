import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpHandler } from "@modelcontextprotocol/server";
import type { Request, Response } from "express";
import * as authService from "../auth/auth.service.js";
import { bearerToken, currentUserId } from "../middleware/auth.js";
import { createMcpServer } from "./mcp.tools.js";

// Streamable HTTP without sessions: every request carries its own bearer token
// and gets its own server object, so users can never share state.
const handler = toNodeHandler(
  createMcpHandler(({ authInfo }) => {
    const userId = authInfo?.extra?.userId;
    if (typeof userId !== "string") throw new Error("MCP request without a user.");
    return createMcpServer(userId);
  }),
);

export async function handle(req: Request, res: Response) {
  const token = bearerToken(req)!;
  await authService.noteAppUse(token);
  const auth = {
    token,
    clientId: "twiggy-user",
    scopes: [],
    extra: { userId: currentUserId(req) },
  };
  // req.body was already read by express.json(), so it is passed along.
  await handler(Object.assign(req, { auth }), res, req.body);
}
