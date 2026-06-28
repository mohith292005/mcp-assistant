import os
import json
import requests
from datetime import datetime
from mcp import postgres, sheets, slack

# All tools combined
ALL_TOOLS = postgres.TOOLS + sheets.TOOLS + slack.TOOLS

SYSTEM_PROMPT = f"""
You are the Master Orchestrator of an enterprise MCP-Powered AI Assistant.

## AVAILABLE TOOLS
- postgres__discover_schema  → always call this FIRST before any SQL
- postgres__execute_query    → run SELECT queries only
- sheets__write_report       → write rows to Google Sheets
- slack__post_report         → post report to Slack

## STRICT RULES
1. ALWAYS call postgres__discover_schema before writing any SQL.
2. Execute steps sequentially.
3. NEVER output passwords or tokens.
4. If a tool errors, stop and explain clearly.
5. Today is {datetime.now().strftime('%Y-%m-%d')}.

## EXECUTION PHASES
Phase 1 - Intent Mapping   : identify which tools are needed
Phase 2 - Data Retrieval   : discover schema then query data
Phase 3 - Synthesis        : compute totals, rates, rankings
Phase 4 - Dispatch         : write to Sheets then post to Slack

Always use sheet_name = "Sheet1" and channel = the SLACK_REPORT_CHANNEL env var.
"""

MODELS = [
    os.environ.get('OPENROUTER_MODEL', 'qwen/qwen3-next-80b-a3b-instruct:free'),
    'qwen/qwen3-next-80b-a3b-instruct:free',
    'google/gemma-4-31b-it:free',
    'meta-llama/llama-3.3-70b-instruct:free',
    'openai/gpt-oss-120b:free',
    'openai/gpt-oss-20b:free',
    'qwen/qwen3-coder:free',
]

def call_openrouter(messages, tools, model_index=0):
    if model_index >= len(MODELS):
        return {"error": {"message": "All models exhausted. Add OpenRouter credits or wait for free tier reset."}}

    model = MODELS[model_index]
    print(f"🤖 Using model: {model}")

    res = requests.post(
        "https://openrouter.ai/api/v1/chat/completions",
        headers={
            "Authorization": f"Bearer {os.environ['OPENROUTER_API_KEY']}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost",
            "X-Title": "MCP Enterprise Assistant"
        },
        json={
            "model": model,
            "max_tokens": 1024,
            "tools": tools,
            "messages": messages
        },
        timeout=60
    )
    data = res.json()

    if data.get("error", {}).get("code") in [402, 502, 429]:
        print(f"⚠️ Model {model} unavailable, trying next...")
        return call_openrouter(messages, tools, model_index + 1)

    return data

def call_tool(tool_name, args):
    if tool_name.startswith("postgres__"):
        return postgres.call_tool(tool_name, args)
    elif tool_name.startswith("sheets__"):
        return sheets.call_tool(tool_name, args)
    elif tool_name.startswith("slack__"):
        return slack.call_tool(tool_name, args)
    raise Exception(f"Unknown tool: {tool_name}")

def orchestrate(user_request, progress_callback=None):
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": user_request}
    ]

    while True:
        response = call_openrouter(messages, ALL_TOOLS)

        if "error" in response:
            return f"❌ {response['error']['message']}"

        choice = response["choices"][0]
        message = choice["message"]

        messages.append({
            "role": "assistant",
            "content": message.get("content"),
            "tool_calls": message.get("tool_calls")
        })

        if message.get("content") and progress_callback:
            progress_callback(message["content"])

        if choice["finish_reason"] == "stop" or not message.get("tool_calls"):
            return message.get("content", "✅ Workflow complete")

        for tool_call in message.get("tool_calls", []):
            tool_name = tool_call["function"]["name"]
            args = json.loads(tool_call["function"]["arguments"])

            if progress_callback:
                progress_callback(f"🛠️ Calling `{tool_name}`...")

            try:
                result = call_tool(tool_name, args)
            except Exception as e:
                result = f"ERROR: {str(e)}"

            messages.append({
                "role": "tool",
                "tool_call_id": tool_call["id"],
                "content": result
            })