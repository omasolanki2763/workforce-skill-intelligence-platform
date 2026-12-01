# Single-service deploy: React build + Express API + Python engines in one container.
# Uses the light Python deps (no torch) so it fits a 512 MB free instance;
# engines fall back to local mode / Gemini when heavy NLP libs are absent.

# ---- 1. Build the React frontend ----
FROM node:20-slim AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci --no-audit --no-fund
COPY client/ ./
ENV VITE_API_URL=/api
RUN npm run build

# ---- 2. Runtime: Node + Python ----
FROM node:20-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-venv \
 && rm -rf /var/lib/apt/lists/*
ENV VIRTUAL_ENV=/opt/venv
RUN python3 -m venv $VIRTUAL_ENV
ENV PATH="$VIRTUAL_ENV/bin:$PATH" \
    PYTHON_CMD=python \
    NODE_ENV=production

WORKDIR /app
COPY python/requirements-deploy.txt python/
RUN pip install --no-cache-dir -r python/requirements-deploy.txt

COPY server/package*.json server/
RUN cd server && npm ci --omit=dev --no-audit --no-fund

COPY server/ server/
COPY python/ python/
COPY data/ data/
COPY --from=client /app/client/dist client/dist

WORKDIR /app/server
EXPOSE 8000
CMD ["node", "server.js"]
