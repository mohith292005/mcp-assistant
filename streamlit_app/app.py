import streamlit as st
from datetime import datetime
import os, sys

# Load secrets into env on Streamlit Cloud
for key, val in st.secrets.items():
    os.environ[key] = str(val)

sys.path.insert(0, os.path.dirname(__file__))
from orchestrator import orchestrate

# ── Page Config ──────────────────────────────────────────────
st.set_page_config(
    page_title="MCP Enterprise Assistant",
    page_icon="🤖",
    layout="wide"
)

st.markdown("""
<style>
    .stChatMessage { border-radius: 10px; }
</style>
""", unsafe_allow_html=True)

# ── Header ────────────────────────────────────────────────────
st.title("🤖 MCP Enterprise Assistant")
st.caption("Powered by Claude AI · PostgreSQL · Google Sheets · Slack")
st.divider()

# ── Sidebar ───────────────────────────────────────────────────
with st.sidebar:
    st.header("⚡ Quick Actions")
    examples = [
        "Analyze orders from the database and post a summary to Slack",
        "Pull pending orders and alert the team on Slack",
        "Show top customers by revenue from the database",
        "Analyze revenue trends and write report to Google Sheets",
    ]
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

# ── Session State ─────────────────────────────────────────────
if "messages" not in st.session_state:
    st.session_state.messages = []

# ── Chat History ──────────────────────────────────────────────
for msg in st.session_state.messages:
    with st.chat_message(msg["role"]):
        st.markdown(msg["content"])

# ── Input ─────────────────────────────────────────────────────
pending = st.session_state.pop("pending_input", None)
prompt = pending or st.chat_input("Ask me anything about your data...")

if prompt:
    st.session_state.messages.append({"role": "user", "content": prompt})
    with st.chat_message("user"):
        st.markdown(prompt)

    with st.chat_message("assistant"):
        status = st.status("🧠 Orchestrating workflow...", expanded=True)
        updates = []

        def progress(msg):
            updates.append(msg)
            status.write(msg)

        result = orchestrate(prompt, progress_callback=progress)
        status.update(label="✅ Complete!", state="complete", expanded=False)
        st.markdown(result)

    st.session_state.messages.append({"role": "assistant", "content": result})