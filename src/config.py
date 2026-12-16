import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent

DATA_URL = "https://data.loda.gov.ua/dataset/6d4e06f5-f065-4010-8fbe-d911406d44d8/resource/e560f42b-a323-4676-95e5-48cef258c24e/download/2kv2026_shelter_internet.csv"

RAW_DATA_PATH = PROJECT_ROOT / "data" / "raw" / "dataset.csv"
FALLBACK_DATA_PATH = PROJECT_ROOT / "data" / "fallback" / "dataset.csv"
PROCESSED_DATA_PATH = PROJECT_ROOT / "data" / "processed" / "dataset_clean.csv"
FIGURES_DIR = PROJECT_ROOT / "reports" / "figures"

DEFAULT_DATABASE_PATH = PROJECT_ROOT / "data" / "project.db"
DATABASE_URL = os.environ.get("DATABASE_URL", f"sqlite:///{DEFAULT_DATABASE_PATH.as_posix()}")

RAW_TABLE = "raw_institutions"
CLEAN_TABLE = "clean_institutions"
