import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import * as dotenv from 'dotenv';
dotenv.config();

const HUBSPOT_BASE = 'https://api.hubapi.com';
const headers = {
  Authorization: `Bearer ${process.env.HUBSPOT_API_KEY}`,
  'Content-Type': 'application/json'
};

const server = new Server(
  { name: 'hubspot_crm', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'get_deals',
      description: 'Fetch deals from HubSpot CRM pipeline',
      inputSchema: {
        type: 'object',
        properties: {
          stage: { type: 'string' },
          limit: { type: 'number' }
        }
      }
    },
    {
      name: 'get_contacts',
      description: 'Fetch contacts with engagement data',
      inputSchema: {
        type: 'object',
        properties: {
          limit: { type: 'number' }
        }
      }
    }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === 'get_deals') {
    const filters = args.stage
      ? [{ propertyName: 'dealstage', operator: 'EQ', value: args.stage }]
      : [];

    const res = await fetch(`${HUBSPOT_BASE}/crm/v3/objects/deals/search`, {
      method: 'POST', headers,
      body: JSON.stringify({
        filterGroups: filters.length ? [{ filters }] : [],
        properties: ['dealname', 'amount', 'dealstage', 'closedate'],
        limit: args.limit || 50
      })
    });
    const data = await res.json();
    const safe = data.results?.map(d => ({
      id: d.id,
      name: d.properties.dealname,
      amount: d.properties.amount,
      stage: d.properties.dealstage,
      closeDate: d.properties.closedate
    }));
    return { content: [{ type: 'text', text: JSON.stringify(safe || []) }] };
  }

  if (name === 'get_contacts') {
    const res = await fetch(
      `${HUBSPOT_BASE}/crm/v3/objects/contacts?limit=${args.limit || 50}&properties=firstname,lastname,lifecyclestage`,
      { headers }
    );
    const data = await res.json();
    const safe = data.results?.map(c => ({
      id: c.id,
      name: `${c.properties.firstname || ''} ${c.properties.lastname || ''}`.trim(),
      lifecycleStage: c.properties.lifecyclestage
    }));
    return { content: [{ type: 'text', text: JSON.stringify(safe || []) }] };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);