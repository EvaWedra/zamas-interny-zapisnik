# ZAMAS interný zápisník

Klikateľný PWA prototyp internej aplikácie pre **ZAMAS masérsku školu**.

Aplikácia slúži ako spoločný zápisník, úlohovník a pripomienkovač pre pobočky:

- Vrútky
- Košice

## Čo aplikácia obsahuje

- denný prehľad úloh
- oddelenie úloh podľa pobočky
- role hlavný admin a používateľ
- prístup používateľov iba do povolených pobočiek
- sekcie úloh pre týždeň, nákup, opravy, úlohy a poznámky
- priority úloh
- štítky
- komentáre
- možnosť pridať fotku k úlohe
- opakované úlohy
- archív s filtrovaním
- notifikačné centrum
- PWA manifest a ikona na plochu telefónu

## Ako otvoriť aplikáciu

Po nasadení na GitHub Pages bude aplikácia dostupná ako webová stránka cez HTTPS adresu.

V mobile potom:

- iPhone Safari: **Zdieľať -> Pridať na plochu**
- Android Chrome: **Menu -> Pridať na plochu / Inštalovať aplikáciu**

## Ako spustiť lokálne

V priečinku aplikácie spustite:

```bash
python3 -m http.server 4173
```

Potom otvorte:

```text
http://127.0.0.1:4173/
```

## GitHub Pages

Odporúčané nastavenie v GitHube:

1. Otvoriť repozitár.
2. Ísť do **Settings**.
3. Otvoriť **Pages**.
4. Source nastaviť na **Deploy from a branch**.
5. Branch zvoliť **main**.
6. Folder zvoliť **/root**.
7. Uložiť.

GitHub potom vytvorí verejný link v tvare:

```text
https://pouzivatel.github.io/zamas-interny-zapisnik/
```

## Dôležité obmedzenie prototypu

Toto je statický prototyp. Dáta sa teraz ukladajú iba v prehliadači konkrétneho zariadenia cez `localStorage`.

Pre ostrú prevádzku treba doplniť:

- prihlasovanie používateľov
- databázu spoločnú pre tím
- skutočné e-mailové pozvánky
- serverové oprávnenia podľa pobočiek
- skutočné push notifikácie
