import streamlit as st
import requests
import json
from datetime import datetime

# ── Page Config ──────────────────────────────────────────────
st.set_page_config(
    page_title="MCP Enterprise Assistant",
    page_icon="🤖",
    layout="wide"
)

# ── Custom CSS ────────────────────────────────────────────────
st.markdown("""
<style>
    .main { background-color: #0e1117; }
    .stTextInput input { border-radius: 20px; }
    .chat-message {
        padding: 1rem;
        border-radius: 10px;
        margin: 0.5rem 0;
    }
    .user-message {
        background-color: #1e3a5f;
        text-align: right;
    }
    .assistant-message {
        background-color: #1a1a2e;
    }
</style>
""", unsafe_allow_html=True)

# ── Header ────────────────────────────────────────────────────
st.title("🤖 MCP Enterprise Assistant")
st.caption("Powered by Claude AI · PostgreSQL · HubSpot · Google Sheets · Slack")
st.divider()

# ── API Config ────────────────────────────────────────────────
API_URL = "http://localhost:3000/chat"

# ── Session State ─────────────────────────────────────────────
if "messages" not in st.session_state:
    st.session_state.messages = []

# ── Sidebar ───────────────────────────────────────────────────
with st.sidebar:
    st.header("⚡ Quick Actions")
    
    examples = [
        "Analyze orders from the database and post a summary to Slack",
        "Get all deals from HubSpot and write them to Google Sheets",
        "Pull pending orders and alert the team on Slack",
        "Show top customers by revenue from the database",
        "Analyze revenue trends and post report to Slack"
    ]
    
    st.markdown("**Try these:**")
    for example in examples:
        if st.button(example, use_container_width=True):
            st.session_state.pending_input = example

    st.divider()
    
    if st.button("🗑️ Clear Chat", use_container_width=True):
        st.session_state.messages = []
        st.rerun()

    st.divider()
    st.markdown("**Connected Services:**")
    st.markdown("🟢 PostgreSQL (Neon)")
    st.markdown("🟢 Google Sheets")
    st.markdown("🟢 Slack")
    st.markdown("🟡 HubSpot")

# ── Chat History ──────────────────────────────────────────────
for msg in st.session_state.messages:
    with st.chat_message(msg["role"]):
        st.markdown(msg["content"])
        if "time" in msg:
            st.caption(msg["time"])

# ── Chat Input ────────────────────────────────────────────────
pending = st.session_state.get("pending_input", "")
if pending:
    st.session_state.pending_input = ""
    prompt = pending
else:
    prompt = st.chat_input("Ask me anything about your data...")

if prompt:
    # Show user message
    st.session_state.messages.append({
        "role": "user",
        "content": prompt,
        "time": datetime.now().strftime("%H:%M")
    })
    with st.chat_message("user"):
        st.markdown(prompt)

    # Call API
    with st.chat_message("assistant"):
        with st.spinner("🧠 Orchestrating workflow..."):
            try:
                res = requests.post(API_URL, json={"message": prompt}, timeout=120)
                data = res.json()

                if "error" in data:
                    response = f"❌ Error: {data['error']}"
                else:
                    response = data["response"]

            except requests.exceptions.ConnectionError:
                response = "❌ Cannot connect to the MCP backend. Make sure `node src/api.js` is running."
            except Exception as e:
                response = f"❌ Unexpected error: {str(e)}"

        st.markdown(response)
        st.session_state.messages.append({
            "role": "assistant",
            "content": response,
            "time": datetime.now().strftime("%H:%M")
        })