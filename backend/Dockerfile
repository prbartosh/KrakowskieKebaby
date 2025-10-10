FROM python:3.11-slim-bullseye

# Instalacja zależności systemowych i aktualizacja pakietów
RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq-dev gcc \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app


COPY requirements.txt .
RUN python -m pip install --upgrade pip \
    && python -m pip install --no-cache-dir -r requirements.txt

# create non-root user and make /app owned by that user
RUN useradd --create-home --shell /bin/bash --user-group app \
  && chown -R app:app /app

  # copy app sources and set ownership (safe even if user already exists)
COPY --chown=app:app ./app ./app

USER app

EXPOSE 8000


CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
