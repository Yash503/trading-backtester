"""Download one US symbol for private CSV import."""
import argparse
import csv
import json
import os
import re
from datetime import datetime, timedelta
from urllib.parse import urlencode
from urllib.request import urlopen
from zoneinfo import ZoneInfo

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("symbol")
args = parser.parse_args()
symbol = args.symbol.upper()
if not re.fullmatch(r"[A-Z][A-Z0-9.-]{0,14}", symbol):
    parser.error("Use a US ticker such as AAPL.")
now = datetime.now(ZoneInfo("America/New_York"))
end = now.date() - timedelta(days=int(now.hour < 18))
query = urlencode({"api_token": os.environ.get("EODHD_TOKEN", "demo"),
                   "from": "1990-01-01", "to": end, "period": "d", "fmt": "json"})
try:
    with urlopen(f"https://eodhd.com/api/eod/{symbol}.US?{query}", timeout=45) as response:
        rows = json.load(response)
    keys = ["date", "open", "close", "adjusted_close"]
    values = [[row[key] for key in keys] for row in rows]
    if not values:
        raise ValueError()
except Exception:
    raise SystemExit("History unavailable. Check network, ticker and EODHD_TOKEN access.") from None
path = f"{symbol}-{now.strftime('%Y%m%d-%H%M%S')}.csv"
with open(path, "x", newline="") as output:
    writer = csv.writer(output)
    writer.writerow(keys)
    writer.writerows(values)
print(path, len(values), "rows", min(values)[0], "through", max(values)[0])
