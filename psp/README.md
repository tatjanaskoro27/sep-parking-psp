# PSP – Payment Service Provider

- `core/` – NestJS servis: registracija klijenata (prodavaca), API ključevi, transakcije, rutiranje ka plug-inovima
- `frontend/` – React: stranica za izbor načina plaćanja + PSP Dashboard (klijentski i admin portal)
- `plugins/` – po jedan plug-in za svaki način plaćanja; ugovor je u `core/src/plugins/payment-plugin.interface.ts`
