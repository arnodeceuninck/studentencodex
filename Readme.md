# studentencodex
Een statische website voor verschillende codices van Antwerpen. 

Het is een statische site gemaakt met het Jekyll framework. De site is te vinden op https://arnodeceuninck.github.io/studentencodex/.

Alle liederen van de oude rode codex zijn te vinden (en indien nodig te bewerken) in de `_rodex_oud` folder, die van de Antwerpse codex in de `_antwerpse` folder. 

De bestanden beginnen telkens met een paar keywords, met daaronder een blok markdown. De teksten zijn dus telkens geschreven in markdown. Jekyll zet dit dan om naar html (en een json die gebruikt kan worden voor de mobiele app).

Enkele dingen waar je rekening mee moet houden:
- Als de keywords een aanhalingsteken bevatten, moet je heel het keyword tussen aanhalingstekens zetten en indien nodig het aanhalingsteken ook escapen (dus `\"` ipv `"`). Bv. 'title: 't Ros Beyaert' -> 'title: "'t Ros Beyaert"' (escapen is hier niet nodig om dat ' een ander aanhalingsteken is dan ").
- Nieuwe alineas in markdown worden aangegeven met twee lege regels. Eén lege regel geeft dus geen nieuwe alinea!
- Nieuwe regels in markdown worden ofwel aangegeven met één lege regel tussen, ofwel twee spaties op het einde van de voorgaande regel. Het scriptje `automation/space_addr/convert.py` voegt dit overal toe waar dat niet het geval is. 

## Lokaal draaien
Om de site lokaal te draaien, moet je eerst Jekyll installeren. Dit kan je doen met `gem install jekyll bundler`. Daarna kan je de site lokaal draaien met `bundle exec jekyll serve`. De site is dan te vinden op http://localhost:4000/studentencodex/. Dit genereert de nodiges statische bestanden, waaronder de `codices.json` die gebruikt wordt door de mobiele app.

Als je naar github pusht, wordt de site automatisch gegenereerd en gepusht naar de `gh-pages` branch.

## Mobiele app
Er bestaat ook een mobiele app, gemaakt in Flutter. Hiervoor moet je de gegenereerde `codices.json` in de assets folder van de app repo zetten. 

De repo van de app: https://github.com/arnodeceuninck/studentencodex-app

## TODO's
- Antwerpse codex: Alle liedjes vanaf p. 515
- Nummering: het refrein reset de nummering. Nummers staan wel juist in de markdown files, maar markdown nummert bv. 9. ook vanzelf en past het cijfer dus aan.

## Liedjes toevoegen
Gewoon een nieuw bestand toevoegen, bv. in de `_antwerpse` folder. Neem een kijkje naar de andere bestanden in die folder om te weten hoe je het bestand moet opbouwen. 

## Andere codices toevoegen
Als je een andere codices wil toevoegen, maak je een nieuwe folder `_{codex_naam}` en voeg je deze ook toe in de `_config.yml` file. Vergeet ook niet `codices.json` en `_layouts/home.html` (het menu en de lijst) aan te passen. In de mobiele app ga je ook nog iets klein moeten aanpassen. 

## Uitzicht
De website volgt het uitzicht van de mobiele app: dezelfde rode balk, hetzelfde menu om een codex te kiezen, dezelfde lijst en dezelfde liedpagina. De kleuren en maten staan in `assets/css/style.css`, de pagina's in `_layouts`. Verander je iets aan het uitzicht van de app, pas het dan hier ook aan.

## Zoekfunctie
Zoekt net als de app in de titel, het paginanummer en de tekst. De teksten komen uit `codices.json` (ongeveer 230 kB gecomprimeerd) en worden pas opgehaald als iemand begint te zoeken.

## Zonder internet
`sw.js` (een service worker) bewaart de site en `codices.json` op het toestel. Op een iPhone kan je de site op je beginscherm zetten en als app gebruiken, zie de pagina `/iphone/`.

- Liederen aanpassen of toevoegen gaat zoals altijd: push naar GitHub. Elke publicatie krijgt een nieuw versienummer, en toestellen halen de nieuwe versie op zodra ze internet hebben en de codex openen. Reken op een tiental minuten na het pushen.
- Voeg je een nieuw bestand toe aan de site zelf (geen lied), zet het dan ook bij `FILES` in `sw.js`.
- Zonder internet wordt een lied ingevuld in `lied.html`. Die gebruikt dezelfde layout als de gewone liedpagina, `_layouts/song.html`.
