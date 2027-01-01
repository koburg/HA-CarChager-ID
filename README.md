---
title: HA CarChager ID
description: Et Home Assistant-kort til elbil og fælles ladestander.
---

## HA CarChager ID

Et eksperimentelt Home Assistant-kort til at vise en bil, dens batteri og forbindelsen til en fælles ladestander. Version 0.1.0 er en første testversion; den visuelle editor og installationen er endnu ikke verificeret i en rigtig Home Assistant-installation.

Kortet styrer ikke bilen eller ladestanderen. Strømanimationen vises kun, når bilens forbindelses-entitet er sand, og ladestanderens status viser aktiv opladning.

## Installation via HACS

1. Åbn HACS og vælg **Custom repositories** i menuen med de tre prikker.
2. Tilføj `https://github.com/koburg/HA-CarChager-ID` som et **Dashboard**-repository.
3. Find **HA CarChager ID**, og download version 0.1.0.
4. Genindlæs browseren. Kontrollér under **Indstillinger → Dashboards → Ressourcer**, at kortets JavaScript-ressource er tilføjet, og tilføj den som JavaScript-modul, hvis den mangler. HACS viser ressourcens adresse.
5. Redigér et dashboard, tilføj kortet **HA CarChager ID**, og vælg dets indstillinger i den visuelle editor.

Se [HACS' vejledning til brugerdefinerede repositories](https://hacs.xyz/docs/faq/custom_repositories/) og [Home Assistants vejledning om kortressourcer](https://contributors.home-assistant.io/frontend/custom-ui/resources/).

## Indstillinger

- Vælg bilens navn og adressen på et bilbillede, for eksempel en SVG-fil i Home Assistants `www`-mappe med en tilsvarende `/local/`-adresse.
- Vælg eventuelt adressen på dit eget logo. Bilbilleder og logoer er ikke inkluderet.
- Vælg bilens batteri-entitet samt eventuelt rækkevidde, ladeeffekt og tid til mål.
- Vælg en separat forbindelses-entitet for hver bil samt den fælles laders status-entitet. `on` eller `true` betyder forbundet; `off` eller `false` betyder ikke forbundet. Ukendte værdier vises som ukendt.
- Lad den aktive ladetilstand være tom for at bruge `charging`, `on` eller `true`, eller angiv den præcise aktive tilstand.
- Vælg grønt, hvidt eller intet omrids, ladestanderens side og ladestikkets vandrette og lodrette placering. Kablet følger ladestikket.

En fælles lader kan ikke i sig selv afgøre, hvilken bil der er tilsluttet. Hver bil skal have sin egen korrekte forbindelses-entitet; hvis flere af dem fejlagtigt er sande, kan flere kort vise opladning.

Omridset følger billedets gennemsigtighed og kan også følge skygger. Brug billeder og logoer, du har ret til at anvende.
