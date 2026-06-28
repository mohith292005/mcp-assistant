import os
import json
import requests

def post_report(channel, title, summary, metrics, sheet_url=None):
    token = os.environ['SLACK_BOT_TOKEN']
    channel = os.environ.get('SLACK_REPORT_CHANNEL', channel)

    metrics_text = "\n".join([
        f"*{m.get('label')}:* {m.get('value')} {m.get('trend', '')}"
        for m in metrics
    ])

    blocks = [
        {"type": "header", "text": {"type": "plain_text", "text": f"📊 {title}"}},
        {"type": "section", "text": {"type": "mrkdwn", "text": summary}},
        {"type": "divider"},
        {"type": "section", "text": {"type": "mrkdwn", "text": metrics_text}},
    ]

    if sheet_url:
        blocks.append({
            "type": "actions",
            "elements": [{
                "type": "button",
                "text": {"type": "plain_text", "text": "View Full Report →"},
                "url": sheet_url
            }]
        })

    res = requests.post(
        "https://slack.com/api/chat.postMessage",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        json={"channel": channel, "blocks": blocks}
    )
    data = res.json()
    if not data.get("ok"):
        raise Exception(f"Slack error: {data.get('error')}")
    return f"✅ Report posted to Slack"

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "slack__post_report",
            "description": "Post a formatted report to a Slack channel",
            "parameters": {
                "type": "object",
                "required": ["channel", "title", "summary", "metrics"],
                "properties": {
                    "channel":   {"type": "string"},
                    "title":     {"type": "string"},
                    "summary":   {"type": "string"},
                    "metrics":   {"type": "array", "items": {"type": "object"}},
                    "sheet_url": {"type": "string"}
                }
            }
        }
    }
]

def call_tool(tool_name, args):
    if tool_name == "slack__post_report":
        return post_report(
            args.get("channel"),
            args.get("title"),
            args.get("summary"),
            args.get("metrics", []),
            args.get("sheet_url")
        )
    raise Exception(f"Unknown tool: {tool_name}")