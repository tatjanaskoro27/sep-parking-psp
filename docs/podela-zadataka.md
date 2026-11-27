# Podela zadataka – dvočlani tim

Po specifikaciji (Kontrolne tačke). Upišite ko je student 1, a ko student 2.

- **Student 1:** _______________
- **Student 2:** _______________

## KT1 – 15 bodova

| Ko | Zadatak | Gde u repou |
|---|---|---|
| zajedno | Dizajn sistema, model podataka, dijagrami sekvenci | `docs/` |
| student 1 | PSP Dashboard – klijentski i administratorski portal | `psp/frontend`, `psp/core` |
| student 1 | Aktiviranje parking sesije | `parking/backend` |
| student 1 | Plaćanje putem QR koda (IPS NBS generator + validator, konverzija u RSD, mobilna app) | `psp/plugins/qr`, `bank/*`, `bank/mobile` |
| student 2 | Implementacija parking sistema | `parking/*` |
| student 2 | Plaćanje karticom i validacija forme (Luhn, MM/YY, logo kartica, jednokratna i vremenski ograničena forma) | `psp/plugins/card`, `bank/*` |

## KO – 35 bodova

| Ko | Zadatak |
|---|---|
| student 1 | Produženje parking sesije, obaveštenja o isteku, PayPal, specijalni slučajevi **6 i 7** |
| student 2 | Kriptovaluta, specijalni slučajevi **1, 2, 3, 4, 5 i 8** |
| svaka po 2 | Testiranje performansi (4 scenarija) |
| zajedno | Bezbednost – PCI DSS (zahtevi 3, 4, 7, 8 + MFA preko Authenticator-a, 10), visoka dostupnost i skaliranje PSP-a, min. 2 računara / cloud, HTTPS |

## Specijalni slučajevi (podsetnik)

1. promena iznosa tokom plaćanja
2. provera statusa kad servis nije dostupan
3. korisnik slučajno odustane (zatvori tab, izgubi internet)
4. dvostruko plaćanje (dupli klik)
5. kašnjenje potvrde – naknadna provera statusa bez oslanjanja na redirect
6. istovremeno produženje iste sesije
7. istek parkinga tokom plaćanja produženja
8. konkurentno plaćanje na isti / sa istog računa

## Testovi performansi (podsetnik)

1. 2000+ korisnika istovremeno plaća karticom
2. jedan klijent preoptereti PSP – ostali klijenti rade normalno (treba **još jedan klijent** pored parkinga, npr. mini webshop)
3. namerno spor endpoint parking servisa za ažuriranje statusa
4. otkaz instance PSP-a pa banke tokom 2000+ transakcija + skripta koja proverava da nema izgubljenih ni duplih naplata

Za svaki: tabela – kada nastaje problem, koja komponenta je ugrožena, koji mehanizam rešava.
