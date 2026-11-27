# Arhitektura sistema (početni predlog)

> Ovo je polazna tačka za KT1 (dizajn sistema, model podataka, dijagrami sekvenci). Menjajte slobodno.

## Komponente

```mermaid
flowchart LR
    U([Korisnik]) --> PF[Parking frontend<br/>React :5173]
    PF --> PB[Parking backend<br/>NestJS :3001]
    PB -- "init transakcije<br/>(API_KEY, AMOUNT, CURRENCY,<br/>MERCHANT_ORDER_ID...)" --> PSP[PSP core<br/>NestJS :3002]
    U -- redirect --> PSPF[PSP frontend<br/>izbor plaćanja + Dashboard :5174]
    PSPF --> PSP
    PSP --> CARD[Plug-in: kartica]
    PSP --> QR[Plug-in: QR]
    PSP --> PP[Plug-in: PayPal]
    PSP --> CR[Plug-in: kripto]
    CARD --> BANK[Banka / Acquirer<br/>NestJS :3003]
    QR --> BANK
    BANK --> BF[Banka frontend<br/>forma za karticu / QR :5175]
    MOB[Mobilna app banke<br/>Expo] --> BANK
    PP --> PAYPAL[(PayPal sandbox)]
    CR --> CHAIN[(Testnet)]
    PSP -- "asinhrono: status transakcije" --> PB
```

## Tok plaćanja karticom (skraćeno)

```mermaid
sequenceDiagram
    actor K as Kupac
    participant P as Parking sistem
    participant S as PSP
    participant B as Banka (Acquirer)

    K->>P: zona + vozilo + trajanje
    P->>P: obračun cene, kreiranje parking naloga (PENDING)
    P->>S: init (API_KEY, AMOUNT, CURRENCY, MERCHANT_ORDER_ID, MERCHANT_TIMESTAMP)
    S-->>P: redirect URL ka PSP-u
    K->>S: bira "kartica"
    S->>B: MERCHANT_ID, AMOUNT, CURRENCY, STAN, PSP_TIMESTAMP
    B-->>S: PAYMENT_URL, PAYMENT_ID
    K->>B: PAN, SECURITY_CODE, CARD_HOLDER_NAME, MM/YY
    B->>B: Luhn, provera sredstava, rezervacija
    B->>S: status, STAN, GLOBAL_TRANSACTION_ID, ACQUIRER_TIMESTAMP
    S->>P: status (asinhrono)
    P->>P: aktivira parking sesiju SAMO ako je SUCCESS
    S-->>K: redirect na SUCCESS / FAILED / ERROR URL
```

## Otvorena pitanja za KT1

- Koji podaci iz tabele 1 se šalju u svakom zahtevu, a koje PSP čuva po klijentu (SUCCESS/FAILED/ERROR URL, MERCHANT_ID)?
- Pravilo za produženje koje se plati tik pred istek, a potvrda stigne posle isteka.
- Idempotentnost (dvostruki klik, ponovljen webhook) – idempotency key po MERCHANT_ORDER_ID.
- Kako PSP registruje plug-inove bez gašenja (service registry, dinamička konfiguracija).
- Komunikacija: HTTPS (mTLS / HMAC potpis između PSP-a i banke).
- Konkurentno plaćanje sa istog računa (zaključavanje reda / optimistic locking u banci).
