import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import * as dotenv from 'dotenv';
dotenv.config();

// ─── Connect to a single MCP server ──────────────────────────
async function connectMCPServer(name, scriptPath) {
  const client = new Client(
    { name: `orchestrator-${name}`, version: '1.0.0' },
    { capabilities: {} }
  );
  const transport = new StdioClientTransport({
    command: 'node',
    args: [scriptPath]
  });
  await client.connect(transport);
  const { tools } = await client.listTools();
  console.log(`✅ Connected to ${name} — ${tools.length} tools available`);
  return { client, tools };
}

// ─── OpenRouter API call (plain fetch) ───────────────────────
// ─── Fallback model list ──────────────────────────────────────
const MODELS = [
  process.env.OPENROUTER_MODEL,
  'qwen/qwen3-next-80b-a3b-instruct:free',
  'google/gemma-4-31b-it:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'openai/gpt-oss-120b:free',
  'openai/gpt-oss-20b:free',
  'qwen/qwen3-coder:free',
];

// ─── OpenRouter API call with auto-fallback ───────────────────
async function callOpenRouter(messages, tools, modelIndex = 0) {
  if (modelIndex >= MODELS.length) {
    return { error: { message: 'All models exhausted. Add OpenRouter credits or wait for free tier reset.' } };
  }

  const model = MODELS[modelIndex];
  console.log(`🤖 Using model: ${model}`);

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://localhost',
      'X-Title': 'MCP Enterprise Assistant'
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      tools,
      messages
    })
  });

  const data = await res.json();

  // Auto-retry with next model on rate limit or credit errors
  if (data.error?.code === 402 || data.error?.code === 502 || data.error?.code === 429) {
    console.log(`⚠️  Model ${model} unavailable (${data.error.code}), trying next...`);
    return callOpenRouter(messages, tools, modelIndex + 1);
  }

  return data;
}

// ─── System Prompt ────────────────────────────────────────────
const SYSTEM_PROMPT = `
You are the Master Orchestrator of an enterprise MCP-Powered AI Assistant.

## TOOL NAMING CONVENTION
Tools are prefixed with their server name:
- "postgres__discover_schema"
- "postgres__execute_query"
- "hubspot__get_deals"
- "hubspot__get_contacts"
- "sheets__write_report"
- "slack__post_report"

## STRICT OPERATIONAL RULES
1. ALWAYS call postgres__discover_schema before writing any SQL query.
2. Execute steps sequentially — use output from step N as input to step N+1.
3. NEVER output raw passwords, tokens, or connection strings.
4. If any tool returns an error, STOP and clearly explain what went wrong.
5. Today's date is ${new Date().toISOString().split('T')[0]}.

## EXECUTION PHASES
Phase 1 — Intent Mapping   : Identify which servers are needed and in what order.
Phase 2 — Data Retrieval   : Discover schema first, then query data precisely.
Phase 3 — Synthesis        : Compute totals, growth rates, anomalies from raw data.
Phase 4 — Dispatch         : Write to Google Sheets, then post summary to Slack.

## RESPONSE FORMAT
For each step output:
🧠 Thought Process — what you are doing and why
🛠️  Tool Call — which tool you are calling
📊 Result — what you got back (summarized)
✅ Final Summary — human readable conclusion at the end
## SLACK CONFIG
Always use channel ID "C0BDPF4KTNW" for Slack — never use channel names.
## SHEETS CONFIG  
Always use sheet name "Sheet1" — never use other tab names.
`;

// ─── Main Orchestration Loop ──────────────────────────────────
export async function orchestrate(userRequest) {
  console.log('\n═══════════════════════════════════════');
  console.log('🧠 NEW REQUEST:', userRequest);
  console.log('═══════════════════════════════════════\n');

  // 1. Connect all MCP servers
  console.log('🔌 Connecting to MCP servers...\n');
  const servers = {
    postgres: await connectMCPServer('postgres', './src/mcp/postgres.js'),
    hubspot:  await connectMCPServer('hubspot',  './src/mcp/hubspot.js'),
    sheets:   await connectMCPServer('sheets',   './src/mcp/sheets.js'),
    slack:    await connectMCPServer('slack',    './src/mcp/slack.js'),
  };

  // 2. Flatten all tools with server prefix
  const allTools = Object.entries(servers).flatMap(([serverName, { tools }]) =>
    tools.map(tool => ({
      name: `${serverName}__${tool.name}`,
      description: tool.description,
      input_schema: tool.inputSchema
    }))
  );

  console.log(`\n🛠️  Total tools available: ${allTools.length}`);
  console.log(allTools.map(t => `   • ${t.name}`).join('\n'));
  console.log('\n');

  // 3. Format tools for OpenAI-style API
  const formattedTools = allTools.map(t => ({
    type: 'function',
    function: {
      name: t.name,
      description: t.description,
      parameters: t.input_schema
    }
  }));

  // 4. Agentic loop
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userRequest }
  ];

  while (true) {
    const response = await callOpenRouter(messages, formattedTools);

    if (response.error) {
      console.error('❌ API Error:', response.error);
      return response.error.message;
    }

    const choice = response.choices[0];
    const message = choice.message;

    // Add assistant response to history
    messages.push({
      role: 'assistant',
      content: message.content,
      tool_calls: message.tool_calls
    });

    // Print any text Claude outputs
    if (message.content) {
      console.log('\n🤖 Orchestrator:\n', message.content);
    }

    // Done — no more tool calls
    if (choice.finish_reason === 'stop' || !message.tool_calls?.length) {
      console.log('\n✅ WORKFLOW COMPLETE\n');
      return message.content;
    }

    // Execute each tool call
    for (const toolCall of message.tool_calls) {
      const [serverName, ...toolParts] = toolCall.function.name.split('__');
      const toolName = toolParts.join('__');
      const { client } = servers[serverName];
      const args = JSON.parse(toolCall.function.arguments);

      console.log(`\n🛠️  Calling: ${serverName} → ${toolName}`);
      console.log('   Input:', JSON.stringify(args, null, 2));

      try {
        const result = await client.callTool({ name: toolName, arguments: args });
        const resultText = result.content[0].text;
        console.log('   Result:', resultText.slice(0, 300));

        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: resultText
        });
      } catch (err) {
        console.error(`   ❌ Error:`, err.message);
        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: `ERROR: ${err.message}`
        });
      }
    }
  }
}