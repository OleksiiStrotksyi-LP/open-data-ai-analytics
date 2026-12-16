from functools import cache
from pathlib import Path

import pandas as pd
from sqlalchemy import (
    BigInteger, Column, Double, Enum, ForeignKey, Integer, MetaData, String, Table, Text,
    create_engine, delete, insert, select,
)
from sqlalchemy.engine import Engine

from config import CLEAN_TABLE, DATABASE_URL, RAW_TABLE

SQLITE_PREFIX = "sqlite:///"

SOURCE_COLUMNS = [
    "Community", "School", "TypeOfInstitution", "Ownership", "EDRPOU", "EDEBO", "ISUO",
    "AvailabilityOfShelter", "InternetInShelter", "SpeedOfTrafficInTheShelter", "Wi-FiInShelter",
]

Identifier = BigInteger().with_variant(Integer, "sqlite")
OwnershipType = Enum("Комунальна", "Приватна", "Державна", name="ownership_type")
ShelterType = Enum(
    "власне", "орендоване", "власне та орендоване", "відсутнє", "не вказано", name="shelter_type",
)
Availability = Enum("так", "ні", "частково", "не вказано", name="availability")
InstitutionKind = Enum(
    "школа", "дошкільний заклад", "позашкільний заклад", "інший", name="institution_kind",
)

metadata = MetaData()

Table(
    RAW_TABLE, metadata,
    Column("id", Identifier, primary_key=True),
    *(Column(name, Text) for name in SOURCE_COLUMNS),
)

Table(
    CLEAN_TABLE, metadata,
    Column("id", Identifier, primary_key=True),
    Column("raw_id", BigInteger, ForeignKey(f"{RAW_TABLE}.id"), nullable=False),
    Column("Community", Text, nullable=False, index=True),
    Column("School", Text, nullable=False),
    Column("TypeOfInstitution", Text, nullable=False),
    Column("Ownership", OwnershipType, nullable=False),
    Column("EDRPOU", String(16)),
    Column("EDEBO", String(16)),
    Column("ISUO", String(16)),
    Column("AvailabilityOfShelter", ShelterType, nullable=False),
    Column("InternetInShelter", Availability, nullable=False),
    Column("SpeedOfTrafficInTheShelter", Double),
    Column("Wi-FiInShelter", Availability, nullable=False),
    Column("InstitutionKind", InstitutionKind, nullable=False, index=True),
)


@cache
def get_engine() -> Engine:
    if DATABASE_URL.startswith(SQLITE_PREFIX):
        Path(DATABASE_URL.removeprefix(SQLITE_PREFIX)).parent.mkdir(parents=True, exist_ok=True)
    return create_engine(DATABASE_URL, pool_pre_ping=True)


def database_name() -> str:
    return get_engine().url.render_as_string(hide_password=True)


def recreate_tables() -> None:
    with get_engine().begin() as connection:
        metadata.drop_all(connection)
        metadata.create_all(connection)
    print(f"Створено таблиці {', '.join(metadata.tables)} ({database_name()})")


def write_table(df: pd.DataFrame, name: str) -> None:
    table = metadata.tables[name]
    rows = df.astype(object).where(df.notna(), None).to_dict("records")
    with get_engine().begin() as connection:
        connection.execute(delete(table))
        connection.execute(insert(table), rows)
    print(f"Записано в таблицю {name}: {len(rows)} рядків ({database_name()})")


def read_table(name: str) -> pd.DataFrame:
    table = metadata.tables[name]
    with get_engine().connect() as connection:
        df = pd.read_sql(select(table).order_by(table.c.id), connection, index_col="id")
    print(f"Прочитано з таблиці {name}: {len(df)} рядків ({database_name()})")
    return df
