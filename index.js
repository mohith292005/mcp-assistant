import * as dotenv from 'dotenv';
dotenv.config();
import { orchestrate } from './src/orchestrator.js';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('╔═══════════════════════════════════════╗');
console.log('║   🤖 MCP Enterprise Assistant Ready   ║');
console.log('╚═══════════════════════════════════════╝');
console.log('\nExample requests:');
console.log('  → Analyze orders from the database and post a report to Slack');
console.log('  → Get all deals from HubSpot and write them to Google Sheets');
console.log('\nType your request below:\n');

rl.on('line', async (input) => {
  if (!input.trim()) return;
  try {
    await orchestrate(input.trim());
  } catch (err) {
    console.error('❌ Orchestrator error:', err.message);
  }
  console.log('\n─────────────────────────────────────');
  console.log('Ready for next request:\n');
});