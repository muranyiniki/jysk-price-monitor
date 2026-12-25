# JYSK Price Monitor

Automatikus árfigyelő, amely ellenőrzi egy JYSK termék árát, és Discordon értesítést küld.

## Technológiák
- JavaScript (Node.js)
- Puppeteer
- GitHub Actions
- Discord Webhook

## Működés
1. A GitHub Actions elindítja a scriptet.
2. A Puppeteer megnyitja a termékoldalt, és kiolvassa az árat.
3. A script összeveti az alapárral, és árcsökkenés esetén értesít.

## Futtatás helyben (PowerShell)
    npm install
    $env:DISCORD_WEBHOOK_URL="a-sajat-webhook-url"
    node index.js

## Beállítások
A termék URL-je (`FOTEL_URL`) és az alapár (`ALAP_AR`) az `index.js` elején módosítható.

*Tanulási célú hobbiprojekt, nem áll kapcsolatban a JYSK-kel.*
