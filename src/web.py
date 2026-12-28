import os
from time import perf_counter

import pandas as pd
from flask import Flask, Response, g, jsonify, request, send_from_directory
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Histogram, generate_latest
from sqlalchemy.exc import SQLAlchemyError

from config import CLEAN_TABLE, FIGURES_DIR, PROJECT_ROOT, RAW_TABLE
from database import read_table

WEB_DIR = PROJECT_ROOT / "web"

REQUESTS = Counter("http_requests_total", "Number of HTTP requests", ["method", "endpoint", "status"])
DURATION = Histogram("http_request_duration_seconds", "Duration of HTTP requests in seconds", ["endpoint"])

app = Flask(__name__, static_folder=str(WEB_DIR), static_url_path="")


@app.before_request
def start_timer():
    g.started = perf_counter()


@app.after_request
def record_request(response: Response) -> Response:
    endpoint = request.endpoint or "unknown"
    if endpoint != "metrics":
        REQUESTS.labels(request.method, endpoint, response.status_code).inc()
        DURATION.labels(endpoint).observe(perf_counter() - g.started)
    return response


def table_response(table: str):
    try:
        df = read_table(table)
    except SQLAlchemyError:
        df = pd.DataFrame()
    if df.empty:
        message = f"Таблиця {table} порожня або недоступна. Спочатку запустіть модулі обробки даних."
        return jsonify(error=message), 503
    return Response(df.to_json(orient="records", force_ascii=False), mimetype="application/json")


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.get("/api/raw")
def raw_institutions():
    return table_response(RAW_TABLE)


@app.get("/api/clean")
def clean_institutions():
    return table_response(CLEAN_TABLE)


@app.get("/api/figures")
def figures():
    if not FIGURES_DIR.exists():
        return jsonify([])
    return jsonify(sorted(path.name for path in FIGURES_DIR.glob("*.png")))


@app.get("/figures/<path:name>")
def figure(name: str):
    return send_from_directory(FIGURES_DIR, name)


@app.get("/metrics")
def metrics():
    return Response(generate_latest(), content_type=CONTENT_TYPE_LATEST)


if __name__ == "__main__":
    app.run(host=os.environ.get("HOST", "127.0.0.1"), port=int(os.environ.get("PORT", "8080")))
