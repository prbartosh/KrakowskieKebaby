FROM python:3.11-slim-bullseye

# Instalacja zależności systemowych i aktualizacja pakietów
RUN apt-get update && apt-get upgrade -y && apt-get install -y libpq-dev gcc && apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY ./app ./app

RUN useradd app
USER app

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
