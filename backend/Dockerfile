FROM dhi.io/python:3.11-slim-bookworm

ENV DEBIAN_FRONTEND=noninteractive

# Instalacja zależności systemowych i aktualizacja pakietów (najpierw aktualizujemy system aby załatać luki)
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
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
COPY --chown=app:app ./app ./

USER app

EXPOSE 8000


# CMD ["ls", "-la"]
CMD ["fastapi", "dev", "./app/main.py", "--host", "0.0.0.0", "--port", "8000"]
