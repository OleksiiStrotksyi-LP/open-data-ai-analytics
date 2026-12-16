from functools import cache
from pathlib import Path

import pandas as pd
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine

from config import DATABASE_URL

SQLITE_PREFIX = "sqlite:///"


@cache
def get_engine() -> Engine:
    if DATABASE_URL.startswith(SQLITE_PREFIX):
        Path(DATABASE_URL.removeprefix(SQLITE_PREFIX)).parent.mkdir(parents=True, exist_ok=True)
    return create_engine(DATABASE_URL)


def database_name() -> str:
    return get_engine().url.render_as_string(hide_password=True)


def write_table(df: pd.DataFrame, table: str) -> None:
    df.to_sql(table, get_engine(), if_exists="replace", index=False)
    print(f"Записано в таблицю {table}: {len(df)} рядків ({database_name()})")


def read_table(table: str) -> pd.DataFrame:
    df = pd.read_sql_table(table, get_engine())
    print(f"Прочитано з таблиці {table}: {len(df)} рядків ({database_name()})")
    return df
