import { mcpTools } from '@/lib/mcp'

// OpenAPI 3.1 for /api/agent/<tool>, built from the MCP tool definitions (lib/mcp.ts) so the two never drift apart.
type Prop = { type?: string; description?: string; enum?: readonly string[] }

export function GET() {
  const paths = Object.fromEntries(
    mcpTools.map(tool => {
      const props = tool.inputSchema.properties as unknown as Record<string, Prop>
      const required = new Set<string>(('required' in tool.inputSchema ? tool.inputSchema.required : []) as string[])
      return [
        `/api/agent/${tool.name.replace(/_/g, '-')}`,
        {
          get: {
            operationId: tool.name.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()),
            summary: tool.title,
            description: tool.description,
            parameters: Object.entries(props).map(([name, p]) => ({
              name,
              in: 'query',
              required: required.has(name),
              description: p.description ?? '',
              schema: { type: p.type === 'number' ? 'number' : p.type === 'boolean' ? 'boolean' : 'string', ...(p.enum ? { enum: [...p.enum] } : {}) },
            })),
            responses: {
              '200': { description: 'The result, with a plain-English message and a hobwell.co.uk link to give the user.', content: { 'application/json': { schema: { type: 'object', properties: { message: { type: 'string' } }, additionalProperties: true } } } },
              '400': { description: 'Not possible with these inputs; the message says why.', content: { 'application/json': { schema: { type: 'object', properties: { error: { type: 'string' }, message: { type: 'string' } } } } } },
              '429': { description: 'Rate limited. Try again in a few minutes.' },
            },
          },
        },
      ]
    }),
  )
  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'Hobwell: UK home repairs, checked',
      version: '1.1.0',
      description: 'Check a UK limited company on the Companies House register, judge a quote for a common home job, find ID- and insurance-checked tradespeople near a UK postcode, and prepare a job request the homeowner sends themselves. Read-only, free, no key. Always give the user the hobwell.co.uk link in each result. Also available as an MCP server at https://hobwell.co.uk/mcp.',
      contact: { name: 'Hobwell', email: 'hello@hobwell.co.uk', url: 'https://hobwell.co.uk/developers' },
      termsOfService: 'https://hobwell.co.uk/rules',
    },
    servers: [{ url: 'https://hobwell.co.uk' }],
    paths,
  }
  return Response.json(spec, { headers: { 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*' } })
}
