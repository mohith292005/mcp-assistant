# MCP Enterprise AI Assistant

> Enterprise-grade AI orchestrator — connects PostgreSQL, Google Sheets, HubSpot, and Slack via the Model Context Protocol (MCP) to automate multi-step business workflows using natural language.

## 🚀 Live Demo

**[Try it live → mcp-enterprise-assistant.streamlit.app](https://mcp-assistant-gjwrt9ga2dntptnezhmakm.streamlit.app/)**

![Node.js](https://img.shields.io/badge/Node.js-24.x-339933?style=flat&logo=node.js&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat&logo=python&logoColor=white)
![Streamlit](https://img.shields.io/badge/Streamlit-1.39-FF4B4B?style=flat&logo=streamlit&logoColor=white)
![MCP](https://img.shields.io/badge/MCP-Model_Context_Protocol-6366F1?style=flat)
![OpenRouter](https://img.shields.io/badge/OpenRouter-LLM_API-7C3AED?style=flat)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=flat&logo=postgresql&logoColor=white)
![Slack](https://img.shields.io/badge/Slack-Bot_API-4A154B?style=flat&logo=slack&logoColor=white)

---

## Overview

MCP Enterprise AI Assistant is a full-stack AI orchestrator that lets you control your entire business data stack using plain English. Instead of manually querying databases, exporting spreadsheets, and posting Slack updates, you just type a single sentence and the assistant handles everything automatically.

It uses the **Model Context Protocol (MCP)** to connect Claude AI to live enterprise services, executing multi-step workflows with automatic schema discovery, data synthesis, and downstream dispatch.

**The result: complex multi-system workflows completed in seconds with one natural language request.**

---

## Features

- **Master Orchestrator** — Claude AI plans and coordinates multi-step workflows across all connected services
- **Dynamic Schema Discovery** — Always queries live database schema before writing SQL, never assumes table structure
- **4-Phase Execution** — Intent Mapping → Data Retrieval → Synthesis → Dispatch
- **Auto Model Fallback** — Automatically switches to next available model if rate limits hit
- **PostgreSQL Integration** — Read-only safe queries with SSL support via Neon cloud
- **Google Sheets Reports** — Writes structured tabular reports directly to spreadsheet tabs
- **Slack Alerts** — Posts formatted reports with metrics to any Slack channel
- **HubSpot CRM** — Pulls deals, contacts, and pipeline data
- **Chat UI** — Clean Streamlit interface with quick action buttons and chat history
- **REST API** — Express backend so any frontend can connect

---

## Tech Stack

| Layer | Technology |
|---|---|
| AI Orchestrator | Claude via OpenRouter API |
| Tool Protocol | Model Context Protocol (MCP) |
| Backend API | Node.js + Express |
| Database | PostgreSQL on Neon (cloud) |
| CRM | HubSpot Private App API |
| Spreadsheets | Google Sheets API v4 |
| Messaging | Slack Bot API |
| UI | Streamlit |

---

## Project Structure

```
mcp-enterprise-assistant/
├── src/
│   ├── orchestrator.js        ← Master Orchestrator (main brain)
│   ├── api.js                 ← Express REST API server
│   ├── mcp/
│   │   ├── postgres.js        ← PostgreSQL MCP server
│   │   ├── hubspot.js         ← HubSpot CRM MCP server
│   │   ├── sheets.js          ← Google Sheets MCP server
│   │   └── slack.js           ← Slack MCP server
├── streamlit_app/
│   └── app.py                 ← Streamlit chat UI
├── credentials/               ← Google service account (never committed)
├── .env                       ← API keys (never committed)
├── .env.example               ← Safe template for setup
├── index.js                   ← CLI entry point
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.11+
- OpenRouter API key → [openrouter.ai](https://openrouter.ai)
- Neon PostgreSQL → [neon.tech](https://neon.tech)
- Google Cloud Service Account → [console.cloud.google.com](https://console.cloud.google.com)
- Slack Bot Token → [api.slack.com/apps](https://api.slack.com/apps)

### 1. Clone the repository

```bash
git clone https://github.com/mohith292005/mcp-enterprise-assistant.git
cd mcp-enterprise-assistant
```

### 2. Install Node.js dependencies

```bash
npm install
```

### 3. Install Python dependencies

```bash
pip install streamlit requests
```

### 4. Configure environment variables

Copy the example file and fill in your keys:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# LLM
OPENROUTER_API_KEY=sk-or-your-key-here
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_MODEL=qwen/qwen3-next-80b-a3b-instruct:free

# PostgreSQL (Neon)
POSTGRES_HOST=ep-your-host.neon.tech
POSTGRES_PORT=5432
POSTGRES_DB=neondb
POSTGRES_USER=neondb_owner
POSTGRES_PASSWORD=your_password

# Google Sheets
GOOGLE_SERVICE_ACCOUNT_JSON=./credentials/google-service-account.json
GOOGLE_SPREADSHEET_ID=your_spreadsheet_id

# Slack
SLACK_BOT_TOKEN=xoxb-your-token
SLACK_REPORT_CHANNEL=your-channel-id
```

### 5. Add Google credentials

Place your Google service account JSON file at:
```
credentials/google-service-account.json
```

Then share your Google Sheet with the service account email found inside the JSON file.

### 6. Start the API server

```bash
node src/api.js
```

Server runs at `http://localhost:3000`

### 7. Start the Streamlit UI

In a second terminal:

```bash
streamlit run streamlit_app/app.py
```

Dashboard runs at `http://localhost:8501`

---

## How It Works

```
User Natural Language Request
          ↓
Master Orchestrator (Claude AI)
          ↓ Phase 1 — Intent Mapping
Identifies which MCP servers are needed
          ↓ Phase 2 — Data Retrieval
Discovers schema → queries PostgreSQL / HubSpot
          ↓ Phase 3 — Synthesis
Computes totals, growth rates, anomalies
          ↓ Phase 4 — Dispatch
Writes to Google Sheets → Posts to Slack
          ↓
Final Summary → User
```

---

## Example Requests

```
Analyze orders from the database and post a summary report to Slack

Get all deals from HubSpot and write them to Google Sheets

Pull only pending orders and alert the team on Slack

Show top customers by revenue from the database

Analyze revenue trends and post report to Slack
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/chat` | Send a natural language request |
| `GET` | `/health` | Health check |

### Example Request

```bash
curl -X POST http://localhost:3000/chat \
     -H "Content-Type: application/json" \
     -d '{"message": "Analyze orders and post to Slack"}'
```

### Example Response

```json
{
  "response": "✅ Analysis complete. 5 orders totaling $27,450.49. Report written to Google Sheets and posted to Slack."
}
```

---

## Connected Services

| Service | Purpose | Status |
|---|---|---|
| 🐘 PostgreSQL (Neon) | Business data storage | ✅ Live |
| 📊 Google Sheets | Report generation | ✅ Live |
| 💬 Slack | Team alerts | ✅ Live |
| 🟠 HubSpot CRM | Sales pipeline data | 🔧 Optional |

---

## Roadmap

- [ ] Deploy to Streamlit Cloud
- [ ] Add scheduled daily reports
- [ ] Add login / authentication
- [ ] Add Gmail MCP server
- [ ] Add Notion MCP server
- [ ] Add conversation memory
- [ ] File upload support (CSV analysis)
- [ ] Jira MCP server

---

## Author

**Mohith**
GitHub: [@mohith292005](https://github.com/mohith292005)
