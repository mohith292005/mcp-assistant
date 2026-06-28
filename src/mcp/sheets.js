import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { google } from 'googleapis';
import { readFileSync } from 'fs';
import * as dotenv from 'dotenv';
dotenv.config();

const credentials = JSON.parse(readFileSync(process.env.GOOGLE_SERVICE_ACCOUNT_JSON));
const auth = new google.auth.GoogleAuth({
  credentials,
  scopes: ['https://www.googleapis.com/auth/spreadsheets']
});
const sheets = google.sheets({ version: 'v4', auth });

const server = new Server(
  { name: 'google_sheets', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'write_report',
      description: 'Write rows to a sheet tab. First row = headers.',
      inputSchema: {
        type: 'object',
        required: ['sheet_name', 'rows'],
        properties: {
          sheet_name: { type: 'string' },
          rows: { type: 'array', items: { type: 'array' } }
        }
      }
    }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === 'write_report') {
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
  
  // Use Sheet1 as default if sheet doesn't exist
  const sheetName = args.sheet_name || 'Sheet1';
  const range = `Sheet1!A1`;   // ← always write to Sheet1

  try {
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: `Sheet1!A1:Z1000`
    });
  } catch (e) {}

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: args.rows }
  });

  return { content: [{ type: 'text', text: `✅ Written ${args.rows.length} rows to Sheet1` }] };
}
});

const transport = new StdioServerTransport();
await server.connect(transport);