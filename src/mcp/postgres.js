import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import pg from 'pg';
import * as dotenv from 'dotenv';
dotenv.config();

const pool = new pg.Pool({
  host: process.env.POSTGRES_HOST,
  port: process.env.POSTGRES_PORT,
  database: process.env.POSTGRES_DB,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  ssl: { rejectUnauthorized: false }
});

const server = new Server(
  { name: 'postgres_db', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'discover_schema',
      description: 'Get all table names and columns — call this FIRST before any query',
      inputSchema: {
        type: 'object',
        properties: {
          table_filter: { type: 'string' }
        }
      }
    },
    {
      name: 'execute_query',
      description: 'Run a read-only SELECT query',
      inputSchema: {
        type: 'object',
        required: ['sql'],
        properties: {
          sql:    { type: 'string' },
          params: { type: 'array' }
        }
      }
    }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === 'discover_schema') {
    const result = await pool.query(`
      SELECT table_name, column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'public'
      ORDER BY table_name, ordinal_position
    `);
    return { content: [{ type: 'text', text: JSON.stringify(result.rows) }] };
  }

  if (name === 'execute_query') {
    if (!/^SELECT/i.test(args.sql.trim())) {
      throw new Error('SECURITY: Only SELECT statements are permitted');
    }
    const result = await pool.query(args.sql, args.params || []);
    return { content: [{ type: 'text', text: JSON.stringify(result.rows) }] };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);