// Proves to the official MCP registry (registry.modelcontextprotocol.io) that Hobwell controls hobwell.co.uk, so the
// MCP server can be listed as uk.co.hobwell/hobwell (see server.json). Only the public key is here, by design: the
// private key is kept outside the repository and used only by mcp-publisher. To rotate, add the new record on its
// own line, publish with the new key, then remove the old line.
const RECORDS = ['v=MCPv1; k=ed25519; p=0EWJXMlKPz6z95BhE9Zdc89TgAOZzSV2tFuqjexudpU=']

export function GET() {
  return new Response(`${RECORDS.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  })
}
