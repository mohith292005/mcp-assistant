import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { WebClient } from '@slack/web-api';
import * as dotenv from 'dotenv';
dotenv.config();

const slack = new WebClient(process.env.SLACK_BOT_TOKEN);

const server = new Server(
  { name: 'slack_communications', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'post_report',
      description: 'Post a formatted report to a Slack channel',
      inputSchema: {
        type: 'object',
        required: ['channel', 'title', 'summary', 'metrics'],
        properties: {
          channel:   { type: 'string' },
          title:     { type: 'string' },
          summary:   { type: 'string' },
          metrics:   { type: 'array', items: { type: 'object' } },
          sheet_url: { type: 'string' }
        }
      }
    }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === 'post_report') {
    const metricsText = args.metrics
      .map(m => `*${m.label}:* ${m.value} ${m.trend || ''}`)
      .join('\n');

    await slack.chat.postMessage({
      channel: args.channel,
      blocks: [
        { type: 'header', text: { type: 'plain_text', text: `📊 ${args.title}` } },
        { type: 'section', text: { type: 'mrkdwn', text: args.summary } },
        { type: 'divider' },
        { type: 'section', text: { type: 'mrkdwn', text: metricsText } },
        ...(args.sheet_url ? [{
          type: 'actions',
          elements: [{
            type: 'button',
            text: { type: 'plain_text', text: 'View Full Report →' },
            url: args.sheet_url
          }]
        }] : [])
      ]
    });
    return { content: [{ type: 'text', text: `✅ Report posted to ${args.channel}` }] };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);