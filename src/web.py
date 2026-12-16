import os

import pandas as pd
from flask import Flask, Response, jsonify, send_from_directory
from sqlalchemy.exc import SQLAlchemyError

from config import CLEAN_TABLE, FIGURES_DIR, PROJECT_ROOT, RAW_TABLE
from database import read_table

WEB_DIR = PROJECT_ROOT / "web"

app = Flask(__name__, static_folder=str(WEB_DIR), static_url_path="")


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


if __name__ == "__main__":
    app.run(host=os.environ.get("HOST", "127.0.0.1"), port=int(os.environ.get("PORT", "8080")))
