import { Code, MousePointer2, Plug, SquareTerminal, type LucideIcon } from "lucide-react";

export type AppName = "claude-code" | "cursor" | "vscode" | "other";

/** What GET /auth/apps returns. */
export type ConnectedApp = {
  id: string;
  app: AppName;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
};

type Setup = {
  name: string;
  Icon: LucideIcon;
  /** Where the text below goes. */
  where: string;
  settings?: (url: string, token: string) => string;
  /** What to do when the text is in its place. */
  then: string;
};

const json = (value: object) => JSON.stringify(value, null, 2);
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/**
 * How each app is connected. All of them keep the token in the user's own settings: a file in a
 * project could end up on GitHub. The backend knows the same names: APPS in auth.types.ts.
 */
export const APPS: Record<AppName, Setup> = {
  "claude-code": {
    name: "Claude Code",
    Icon: SquareTerminal,
    where: "Run this in a terminal",
    settings: (url, token) =>
      `claude mcp add --scope user --transport http twiggy ${url} --header "Authorization: Bearer ${token}"`,
    then: "Start claude in any folder",
  },
  cursor: {
    name: "Cursor",
    Icon: MousePointer2,
    where: "Put this in the file .cursor/mcp.json in your home folder",
    settings: (url, token) => json({ mcpServers: { twiggy: { url, headers: bearer(token) } } }),
    then: "Open Cursor and turn on twiggy in its MCP settings",
  },
  vscode: {
    name: "VS Code",
    Icon: Code,
    where: "Press Ctrl+Shift+P, choose “MCP: Open User Configuration” and put this in the file",
    settings: (url, token) => json({ servers: { twiggy: { type: "http", url, headers: bearer(token) } } }),
    then: "Press Start, which appears above twiggy in that file",
  },
  other: {
    name: "Other app",
    Icon: Plug,
    where: "Give your app this address and token",
    then: "Open your app. It needs to support MCP over HTTP",
  },
};
