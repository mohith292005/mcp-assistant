import json
import os
from google.oauth2 import service_account
from googleapiclient.discovery import build

def get_service():
    # On Streamlit Cloud, credentials come from secrets
    if 'GOOGLE_SERVICE_ACCOUNT_JSON' in os.environ:
        import json as j
        creds_dict = j.loads(os.environ['GOOGLE_SERVICE_ACCOUNT_JSON'])
    else:
        with open(os.environ.get('GOOGLE_CREDENTIALS_PATH',
                  './credentials/google-service-account.json')) as f:
            creds_dict = json.load(f)

    creds = service_account.Credentials.from_service_account_info(
        creds_dict,
        scopes=['https://www.googleapis.com/auth/spreadsheets']
    )
    return build('sheets', 'v4', credentials=creds)

def write_report(sheet_name, rows):
    service = get_service()
    spreadsheet_id = os.environ['GOOGLE_SPREADSHEET_ID']
    range_ = f"Sheet1!A1"

    try:
        service.spreadsheets().values().clear(
            spreadsheetId=spreadsheet_id,
            range="Sheet1!A1:Z1000"
        ).execute()
    except:
        pass

    service.spreadsheets().values().update(
        spreadsheetId=spreadsheet_id,
        range=range_,
        valueInputOption='USER_ENTERED',
        body={'values': rows}
    ).execute()

    return f"✅ Written {len(rows)} rows to Sheet1"

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "sheets__write_report",
            "description": "Write rows to Google Sheets. First row = headers.",
            "parameters": {
                "type": "object",
                "required": ["sheet_name", "rows"],
                "properties": {
                    "sheet_name": {"type": "string"},
                    "rows": {"type": "array", "items": {"type": "array"}}
                }
            }
        }
    }
]

def call_tool(tool_name, args):
    if tool_name == "sheets__write_report":
        return write_report(args.get("sheet_name", "Sheet1"), args.get("rows", []))
    raise Exception(f"Unknown tool: {tool_name}")