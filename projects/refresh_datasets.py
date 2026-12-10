"""Download public datasets and rebuild the static dashboard extracts."""
import csv
import io
import json
import os
import re
import urllib.parse
import urllib.request
import zipfile
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / "datasets"
WA = "https://data.wa.gov/resource/"
RETAIL = "https://archive.ics.uci.edu/static/public/352/online+retail.zip"
SERVICE = "https://archive.ics.uci.edu/static/public/498/incident+management+process+enriched+event+log.zip"
INSURANCE = "https://huggingface.co/datasets/mabilton/fremtpl2/resolve/main/"

def download(url):
    print("Reading", url, flush=True)
    if url.startswith(WA):
        # Windows curl uses the operating system trust store for the DOL endpoint.
        import subprocess
        return subprocess.check_output(["curl.exe" if os.name == "nt" else "curl", "--fail", "--silent", "--show-error", "--max-time", "65", url])
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Portfolio data refresh"}), timeout=55) as response:
        return response.read()

def csv_rows(data):
    return csv.DictReader(io.StringIO(data.decode("utf-8-sig"), newline=""))

def archive_file(url, extension):
    with zipfile.ZipFile(io.BytesIO(download(url))) as archive:
        return archive.read(next(name for name in archive.namelist() if name.lower().endswith(extension)))

def extract(name, columns, rows, **metadata):
    rows = list(rows)
    assert rows and all(len(row) == len(columns) for row in rows)
    buffer = io.StringIO(newline="")
    writer = csv.writer(buffer)
    writer.writerow(columns)
    writer.writerows(rows)
    (OUTPUT / (name + ".csv")).write_bytes(buffer.getvalue().encode("utf-8"))
    (OUTPUT / (name + ".json")).write_text(json.dumps({"asOf": datetime.now(timezone.utc).date().isoformat(), "columns": columns, "rows": rows, **metadata}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(name, len(rows), flush=True)

def ev():
    query = {"$select": "state,county,ev_type,count(*) as vehicles", "$group": "state,county,ev_type", "$limit": 50000}
    snapshot = json.loads(download(WA + "f6w7-q2d2.json?" + urllib.parse.urlencode(query)))
    counties = [(row.get("county", "Unknown"), "BEV" if "Battery" in row["ev_type"] else "PHEV", int(row["vehicles"])) for row in snapshot if row.get("state") == "WA"]
    history = list(csv_rows(download(WA + "d886-d5q2.csv?$limit=50000")))
    # Each source row already represents a statewide month-end count.
    totals = []
    for row in history:
        month = row["date"][:7]
        bev = int(row["battery_electric_vehicle"])
        phev = int(row["plug_in_hybrid_electric"])
        assert bev + phev == int(row["electric_vehicle_total"]), month
        totals.append((month, bev, phev))
    assert len({row[0] for row in totals}) == len(totals)
    extract("ev-history", ["month", "bev", "phev"], sorted(totals))
    extract("ev-counties", ["county", "type", "vehicles"], sorted(counties))

CATEGORY_RULES = [
    ("Bags & storage", r"\b(BAG|BAGS|BOX|BOXES|BASKET|STORAGE)\b"),
    ("Kitchen & tableware", r"\b(MUG|CUP|PLATE|BOWL|CAKE|TEA|NAPKIN|JUG)\b"),
    ("Lighting & candles", r"\b(CANDLE|CANDLES|LANTERN|LIGHT|HOLDER)\b"),
    ("Stationery & gifts", r"\b(CARD|CARDS|NOTEBOOK|PENCIL|PEN|WRAP|GIFT|STICKER)\b"),
    ("Home & seasonal", r"\b(HEART|CHRISTMAS|DECORATION|FRAME|CUSHION|CLOCK)\b"),
]
def retail():
    from openpyxl import load_workbook
    workbook = load_workbook(io.BytesIO(archive_file(RETAIL, ".xlsx")), read_only=True, data_only=True)
    lines = workbook.active.values
    assert tuple(next(lines))[:6] == ("InvoiceNo", "StockCode", "Description", "Quantity", "InvoiceDate", "UnitPrice")
    totals = Counter()
    for invoice, code, description, quantity, date, price, _, country in lines:
        if not invoice or str(invoice).upper().startswith("C") or not date or not quantity or quantity <= 0 or not price or price <= 0:
            continue
        if not re.fullmatch(r"[0-9]{5}[A-Z]{0,2}", str(code).upper()):
            continue
        category = next((name for name, pattern in CATEGORY_RULES if re.search(pattern, str(description).upper())), "Other merchandise")
        key = (date.date().isoformat(), str(invoice), category, country or "Unknown")
        totals[key] += int((Decimal(str(price)) * quantity * 100).quantize(Decimal("1")))
    extract("retail", ["date", "order", "category", "country", "pence"], [(*key,value) for key,value in sorted(totals.items())])

def insurance():
    policies = {}
    for row in csv_rows(download(INSURANCE + "freMTPL2freq.csv")):
        row = {key.lower(): value for key,value in row.items()}
        policies[int(float(row["idpol"]))] = (row["vehbrand"], row["region"])
    rows = []
    for row in csv_rows(download(INSURANCE + "freMTPL2sev.csv")):
        row = {key.lower(): value for key,value in row.items()}
        amount = Decimal(row["claimamount"])
        if amount > 0:
            brand, region = policies.get(int(float(row["idpol"])), ("Unknown", "Unknown"))
            rows.append((brand,region,int((amount * 100).quantize(Decimal("1")))))
    extract("insurance", ["brand", "region", "amountHundredths"], rows)

def service():
    def parse(value):
        try:
            return datetime.strptime(value, "%d/%m/%Y %H:%M")
        except ValueError:
            return None
    opened, resolved, latest = {}, {}, {}
    for row in csv_rows(archive_file(SERVICE, ".csv")):
        incident = row["number"]
        start, end = parse(row["opened_at"]), parse(row["resolved_at"])
        if start:
            opened[incident] = min(start, opened.get(incident,start))
        if end:
            resolved[incident] = max(end, resolved.get(incident,end))
        try:
            update = int(row["sys_mod_count"])
        except ValueError:
            update = -1
        if incident not in latest or update >= latest[incident][0]:
            latest[incident] = (update,row["priority"],row["made_sla"])
    rows = []
    print("SLA values",Counter(c for _,_,c in latest.values()), flush=True)
    for incident, (_,priority,sla) in sorted(latest.items()):
        start, end = opened.get(incident), resolved.get(incident)
        minutes = int((end-start).total_seconds() // 60) if start and end and end >= start else None
        rows.append((start.date().isoformat() if start else "", priority if priority != "?" else "Unknown", int(bool(end)), minutes, {"true":1,"false":0}.get(sla.lower())))
    extract("service", ["opened", "priority", "resolved", "minutes", "slaMet"],rows)

if __name__ == "__main__":
    import sys
    OUTPUT.mkdir(exist_ok=True)
    jobs = {"ev": ev, "retail": retail, "insurance": insurance, "service": service}
    with ThreadPoolExecutor() as pool:
        results = [(name, pool.submit(jobs[name])) for name in (sys.argv[1:] or jobs)]
        failures = []
        for name, result in results:
            try:
                result.result()
            except Exception as error:
                print(name, repr(error), flush=True)
                failures.append(name)
        if failures:
            raise SystemExit("Failed: " + ", ".join(failures))
