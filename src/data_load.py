import csv
import io
import os
import sys
import zipfile

import pandas as pd
import requests

from config import DATA_URL, FALLBACK_DATA_PATH, RAW_DATA_PATH, RAW_TABLE
from database import recreate_tables, write_table

ENCODINGS = ("utf-8-sig", "cp1251")
DELIMITERS = ";,\t|"
FALLBACK_ENV = "DATA_LOAD_FALLBACK"


def download(url: str) -> bytes:
    print(f"Завантаження даних з {url} ...")
    response = requests.get(url, timeout=120)
    response.raise_for_status()
    content = response.content

    if zipfile.is_zipfile(io.BytesIO(content)):
        with zipfile.ZipFile(io.BytesIO(content)) as archive:
            csv_files = [n for n in archive.namelist() if n.lower().endswith(".csv")]
            if not csv_files:
                raise ValueError("В архіві немає CSV-файлів")
            print(f"Розпаковано {csv_files[0]} з архіву")
            content = archive.read(csv_files[0])

    print(f"Отримано {len(content) / 1024:.1f} KB")
    return content


def download_or_fallback(url: str) -> bytes:
    try:
        return download(url)
    except requests.RequestException as error:
        if os.environ.get(FALLBACK_ENV) != "1" or not FALLBACK_DATA_PATH.exists():
            raise
        print(f"::warning::Портал недоступний ({error}). Використано резервну копію даних.")
        print(f"Читання резервної копії: {FALLBACK_DATA_PATH}")
        return FALLBACK_DATA_PATH.read_bytes()


def decode(content: bytes) -> str:
    for encoding in ENCODINGS:
        try:
            text = content.decode(encoding)
            print(f"Кодування: {encoding}")
            return text
        except UnicodeDecodeError:
            continue
    raise ValueError(f"Не вдалося декодувати файл ({', '.join(ENCODINGS)})")


def parse_csv(text: str) -> pd.DataFrame:
    sample = text[:10_000]
    try:
        sep = csv.Sniffer().sniff(sample, delimiters=DELIMITERS).delimiter
    except csv.Error:
        sep = ";" if sample.count(";") > sample.count(",") else ","
    print(f"Роздільник: {sep!r}")
    return pd.read_csv(io.StringIO(text), sep=sep, dtype=str)


def main() -> None:
    if DATA_URL.startswith("PASTE"):
        sys.exit("Вкажіть DATA_URL у src/config.py")

    df = parse_csv(decode(download_or_fallback(DATA_URL)))

    RAW_DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(RAW_DATA_PATH, index=False)
    print(f"\nЗбережено: {RAW_DATA_PATH}")
    recreate_tables()
    write_table(df, RAW_TABLE)

    print(f"Рядків: {len(df)}, колонок: {df.shape[1]}\n")
    print(df.head().to_string())


if __name__ == "__main__":
    main()
