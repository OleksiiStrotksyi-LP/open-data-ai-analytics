FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

RUN useradd --create-home --uid 1000 app

WORKDIR /app

COPY docker/data_research/requirements.txt .
RUN pip install -r requirements.txt

COPY src/config.py src/database.py src/data_research.py src/

USER app

CMD ["python", "src/data_research.py"]
