---
title: HA CarChager ID
description: Et Home Assistant-kort til elbil og fælles ladestander.
---

## HA CarChager ID

Et eksperimentelt Home Assistant-kort til at vise en bil, dens batteri og forbindelsen til en fælles ladestander.

Kortet styrer ikke bilen eller ladestanderen. Strømanimationen vises kun, når bilens forbindelses-entitet er sand, og ladestanderens status viser aktiv opladning.

## Installation via HACS

1. Åbn HACS og vælg **Custom repositories** i menuen med de tre prikker.
2. Tilføj `https://github.com/koburg/HA-CarChager-ID` som et **Dashboard**-repository.
3. Find **HA CarChager ID**, og download den seneste version.
4. Genindlæs browseren. Kontrollér under **Indstillinger → Dashboards → Ressourcer**, at kortets JavaScript-ressource er tilføjet, og tilføj den som JavaScript-modul, hvis den mangler. HACS viser ressourcens adresse.
5. Redigér et dashboard, tilføj kortet **HA CarChager ID**, og vælg dets indstillinger i den visuelle editor.

Se [HACS' vejledning til brugerdefinerede repositories](https://hacs.xyz/docs/faq/custom_repositories/) og [Home Assistants vejledning om kortressourcer](https://contributors.home-assistant.io/frontend/custom-ui/resources/).

## Indstillinger

- Vælg bilens navn og et bilbillede fra Home Assistants medier, eller angiv en billedadresse, for eksempel en SVG-fil i Home Assistants `www`-mappe med en tilsvarende `/local/`-adresse.
- Tilpas bilbilledets størrelse med skyderen fra 50 til 150 %. Standardværdien på 120 % bevarer det eksisterende udseende, og ladestikket følger billedet.
- Vælg eventuelt dit eget logo fra medier eller angiv en logoadresse. Bilbilleder og logoer er ikke inkluderet.
- Vælg bilens batteri-entitet samt eventuelt rækkevidde, ladeeffekt og tid til mål.
- Vælg en separat forbindelses-entitet for hver bil samt den fælles laders status-entitet. `on` eller `true` betyder forbundet; `off` eller `false` betyder ikke forbundet. Ukendte værdier vises som ukendt.
- Vælg **Easee** som ladestandertype, hvis status-entiteten kommer fra Easee-integrationen. Ellers vælg **Standard**.
- For standardladere: Lad den aktive ladetilstand være tom for at bruge `charging`, `on` eller `true`, eller angiv den præcise aktive tilstand. I Easee-tilstand bruges altid `charging`.
- Vælg grønt, hvidt eller intet omrids, ladestanderens side og ladestikkets vandrette og lodrette placering. Ladestanderen placeres 15 pixels fra kortets kant. Bilen flyttes væk fra laderen, og ladestikket følger bilens placering inden for kortets kanter; kablet følger ladestikket.

En fælles lader kan ikke i sig selv afgøre, hvilken bil der er tilsluttet. Hver bil skal have sin egen korrekte forbindelses-entitet; hvis flere af dem fejlagtigt er sande, kan flere kort vise opladning.

Medievælgeren åbner Home Assistants mediebibliotek, herunder undermapper. Læg først dine billeder i **Medier → Mine medier**, som beskrevet i [Home Assistants vejledning](https://www.home-assistant.io/more-info/local-media/add-media/). Kortet bruger det valgte medie frem for en eventuel billedadresse; slå **Brug det valgte mediebillede** eller **Brug det valgte medielogo** fra for at vende tilbage til adressen. Hvis et medie ikke kan hentes, viser kortet en fejl og forsøger igen.

I Easee-tilstand vises laderens status separat. `disconnected` betyder, at ingen bil vises som forbundet. `awaiting_authorization`, `awaiting_start`, `ready_to_charge`, `completed` og `charging` kan kun vise bilen som forbundet, når bilens egen forbindelses-entitet også er sand. Andre, ukendte eller utilgængelige ladertilstande giver ukendt forbindelse, medmindre bilens egen entitet er falsk. Se [Easee-integrationens beskrivelse af status-entiteten](https://github.com/nordicopen/easee_hass/tree/v2026.11.0#easee-ev-charger-component-for-home-assistant).

Omridset følger billedets gennemsigtighed og kan også følge skygger. Brug billeder og logoer, du har ret til at anvende.
