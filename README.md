# SEP 2026/2027 – Online parking sistem + Payment Service Provider

Projekat iz predmeta **Sistemi elektronskog plaćanja** (dvočlani tim).

## Struktura

```
.
├── parking/
│   ├── backend/        NestJS  :3001  – zone, vozila, parking sesije, obračun cene, produženje, obaveštenja
│   └── frontend/       React   :5173  – korisnička aplikacija
├── psp/
│   ├── core/           NestJS  :3002  – klijenti (prodavci), transakcije, registracija plug-inova
│   ├── frontend/       React   :5174  – izbor načina plaćanja + PSP Dashboard (klijent / admin)
│   └── plugins/        kartica, QR, PayPal, kripto – svaki način plaćanja je poseban plug-in
├── bank/
│   ├── backend/        NestJS  :3003  – Acquirer banka: PAYMENT_URL, rezervacija sredstava, IPS QR
│   ├── frontend/       React   :5175  – forma za plaćanje karticom / prikaz QR koda
│   └── mobile/         Expo           – mobilna aplikacija banke kupca (skeniranje QR koda)
├── docs/               arhitektura, dijagrami, podela zadataka
└── docker-compose.yml  PostgreSQL baze (po jedna za parking, PSP i banku)
```

## Tehnologije

| Deo | Tehnologija |
|---|---|
| Bekend | Node.js 24 LTS, NestJS, TypeScript |
| Frontend | React + Vite + TypeScript |
| Mobilna | React Native (Expo) |
| Baza | PostgreSQL 17 (Docker) |
| CI | GitHub Actions (build + testovi na svaki push/PR) |

## Pokretanje lokalno

Potrebno: **Node.js 24 LTS** (dolazi sa npm 11 – stariji npm 10 puca pri instalaciji), Docker. Provera: `node -v` i `npm -v`.

```bash
# 1. baze
docker compose up -d

# 2. svaki servis u svom terminalu (primer za parking)
cd parking/backend && npm install && cp .env.example .env && npm run start:dev
cd parking/frontend && npm install && cp .env.example .env && npm run dev
```

Provera: `http://localhost:3001/api/health` vraća `{"status":"ok"}`, a frontend na `http://localhost:5173` prikazuje zeleni status bekenda.
Isto važi za PSP (`3002` / `5174`) i banku (`3003` / `5175`).

## Podela zadataka

Vidi [docs/podela-zadataka.md](docs/podela-zadataka.md).

## Git pravila

- `main` je uvek ispravan – **ne radi se direktno na main**.
- Za svaki zadatak nova grana: `feature/parking-sesije`, `feature/kartica-forma`, `fix/luhn-validacija`...
- Kad je gotovo → Pull Request → druga članica pregleda → merge.
- Commit poruke kratko i jasno: `parking: obračun cene po zoni`.
- **Nikad** ne komitovati `.env`, ključeve, lozinke ni sertifikate (PCI DSS). Primeri idu u `.env.example`.

```bash
git checkout main && git pull
git checkout -b feature/naziv-zadatka
# ... rad ...
git add . && git commit -m "parking: kratak opis"
git push -u origin feature/naziv-zadatka
# pa na GitHub-u: Compare & pull request
```
