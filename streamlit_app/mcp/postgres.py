import psycopg2
import json
import os
import ssl

def get_connection():
    return psycopg2.connect(
        host=os.environ['POSTGRES_HOST'],
        port=os.environ['POSTGRES_PORT'],
        dbname=os.environ['POSTGRES_DB'],
        user=os.environ['POSTGRES_USER'],
        password=os.environ['POSTGRES_PASSWORD'],
        sslmode='require'
    )

def discover_schema():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        SELECT table_name, column_name, data_type
        FROM information_schema.columns
        WHERE table_schema = 'public'
        ORDER BY table_name, ordinal_position
    """)
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return json.dumps([
        {"table": r[0], "column": r[1], "type": r[2]}
        for r in rows
    ])

def execute_query(sql, params=None):
    if not sql.strip().upper().startswith('SELECT'):
        raise Exception('SECURITY: Only SELECT statements are permitted')
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(sql, params or [])
    columns = [desc[0] for desc in cur.description]
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return json.dumps([dict(zip(columns, row)) for row in rows])

# Tool definitions for the orchestrator
TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "postgres__discover_schema",
            "description": "Get all table names and columns — call this FIRST before any query",
            "parameters": {"type": "object", "properties": {}}
        }
    },
    {
        "type": "function",
        "function": {
            "name": "postgres__execute_query",
            "description": "Run a read-only SELECT query on the database",
            "parameters": {
                "type": "object",
                "required": ["sql"],
                "properties": {
                    "sql": {"type": "string"},
                    "params": {"type": "array"}
                }
            }
        }
    }
]

def call_tool(tool_name, args):
    if tool_name == "postgres__discover_schema":
        return discover_schema()
    elif tool_name == "postgres__execute_query":
        return execute_query(args.get("sql"), args.get("params"))
    raise Exception(f"Unknown tool: {tool_name}")