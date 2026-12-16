FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

RUN useradd --create-home --uid 1000 app

WORKDIR /app

COPY docker/data_load/requirements.txt .
RUN pip install -r requirements.txt

COPY src/config.py src/database.py src/data_load.py src/
COPY data/fallback/dataset.csv data/fallback/
RUN mkdir -p data/raw && chown app:app data/raw

USER app

CMD ["python", "src/data_load.py"]
