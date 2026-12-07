# Garima Raksha

Garima Raksha is a mobile-first English and Hindi app for checking photos for signs of manipulation and finding reporting guidance. This build provides the bilingual placeholder and a FastAPI health endpoint. AI assistance was used to build and check this work package.

## Local setup

Use Python 3.14, uv and Node.js 24. For the Windows CUDA environment and installation headroom, see the [S1 report](reports/spikes/S1.md).

```powershell
uv sync --locked --extra cuda
npm --prefix app ci --no-audit --no-fund
uv run --no-sync uvicorn service.gateway.main:app --no-access-log
```

In a separate terminal, run `npm --prefix app run dev` for the placeholder at `/` and `/hi/`. To preview the production PWA on localhost, run `npm --prefix app run build` and `python -m http.server 3000 --bind 127.0.0.1 --directory app/out`.

## Checks

```powershell
uv run --no-sync ruff check .
uv run --no-sync ruff format --check .
uv run --no-sync pytest
npm --prefix app run lint
gitleaks git --no-banner --redact=100 --log-opts="--all" .
./tool/orrery.ps1 env-check --report reports/g0/G0.md
```

Orrery writes the [G0 report](reports/g0/G0.md) and a JSON companion. It exits with 2 while required evidence is pending.
