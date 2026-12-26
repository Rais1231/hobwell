import { mcpTools } from '@/lib/mcp'

// A discovery card for the MCP server, so clients and directories that look at /.well-known/mcp.json find /mcp.
export function GET() {
  return Response.json(
    {
      name: 'uk.co.hobwell/hobwell',
      title: 'Hobwell: UK home repairs, checked',
      description: 'Check UK companies and quotes, find ID- and insurance-checked tradespeople near a postcode, and prepare job requests homeowners send themselves.',
      version: '1.1.0',
      websiteUrl: 'https://hobwell.co.uk/developers',
      remotes: [{ type: 'streamable-http', url: 'https://hobwell.co.uk/mcp' }],
      openapi: 'https://hobwell.co.uk/openapi.json',
      tools: mcpTools.map(t => ({ name: t.name, title: t.title })),
      authentication: 'none',
      contact: 'hello@hobwell.co.uk',
    },
    { headers: { 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*' } },
  )
}
