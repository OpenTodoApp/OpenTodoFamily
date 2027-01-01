# OpenTodoFamily: piano finale

14 dicembre 2026, aggiornato il 15

**La casa è di tutti. Anche il ricordarsene.**

Una webapp semplice per chi vive insieme. Usa un workspace di OpenTodo: chi vuole tutto apre OpenTodo, gli altri aprono Family, e vedono le stesse cose.

## 1. Cosa abbiamo deciso

| Tema | Decisione |
| --- | --- |
| Prodotto | App separata e facoltativa, con un suo indirizzo scelto dall'admin |
| Dati | Nel workspace OpenTodo creato dall'admin. Family conserva solo accessi, token e configurazione (cambia: vedi «Family da sola») |
| Famiglia | Un gruppo che cambia nel tempo. Nessun numero prestabilito di adulti o bambini, nessun genere |
| Ruoli | Configurabili: nome libero e permessi scelti dalla famiglia |
| Dispositivi | Prima il telefono; sul tablet condiviso è la stessa app con più spazio |
| Aspetto | Direzione B, "calda": volti e colori delle persone in primo piano |
| Stack | Go, SQLite, React, TypeScript, Vite, Tailwind, Dexie; un container |
| Strumenti | CLI, MCP, API e Home Assistant sono quelli di OpenTodo |
| Licenza | AGPL-3.0. Repository locale finché la tappa 2 non funziona |
| Lingue | Codice, commit e documentazione in inglese. App in italiano e inglese |

## 2. Principi

1. **Un problema alla volta.** Il primo avvio porta alla spesa o a tre faccende.
2. **Le cose si prendono, non si ricevono.** Una faccenda nasce "di chiunque".
3. **Si cede tutto, anche il ricordarsene.**
4. **Niente colpa.** Niente rosso, classifiche o serie da non interrompere.
5. **L'app propone, una persona conferma.**
6. **Si può sempre andare via.** I dati restano in OpenTodo, leggibili.

Una funzione che non alleggerisce qualcuno resta fuori.

## 3. Versione 1

### Oggi
- Cosa tocca a me, cosa è di chiunque, cosa c'è più tardi.
- "Lo prendo io", "Non riesco oggi", Annulla.
- Faccende di una persona, a turno o di chiunque. Frequenze fisse o elastiche.
- "Fatto significa…", facoltativo.

I turni usano quelli di OpenTodo tra persone con account. Tra persone senza account arrivano dopo.

### Spesa
- Più voci in una volta: "latte, 6 uova e pane".
- Corsie riordinabili, nessun doppione.
- In negozio: schermo acceso dove il browser lo permette, voci prese in fondo, funziona senza rete.

### Ambiti
- Una parte della casa: Cucina, Animali, Bucato.
- La tiene una persona, più persone o chiunque.
- Chi la tiene riceve faccende e promemoria. "Passa a…" trasferisce tutto, se l'altra persona accetta.
- Facoltativi: all'inizio c'è solo "Casa".

### Persone e ruoli
- Con o senza account: nome, disegno, colore.
- Un ruolo è un nome più dei permessi: gestire persone e ruoli, modificare faccende, approvare premi.
- All'inizio nessun ruolo. Chi ne aggiunge uno può partire da Adulto, Bambino o Ospite e cambiare tutto.
- Almeno una persona con account può sempre gestire.
- Immagini grandi o testo: lo sceglie la persona, non il ruolo.

### Visibilità
- Per lista: solo io, alcuni, tutti.
- Il tablet condiviso mostra solo ciò che vedono tutti.

### Notifiche
- Un riepilogo al giorno e "tocca a te". Mai su una cosa già fatta.

## 4. Versione 1.1

### Pasti e ricette (fatti), turni e «sono via» (fatti)
- Una riga in Oggi: "Stasera: pasta al forno · cucina Sam".
- Propone i piatti di casa, partendo da quelli che mancano da un po'.
- Ingredienti nella spesa, dopo aver tolto quelli che ci sono già.
- Settimana facoltativa. "Avanzi" e "pizza fuori" sono risposte valide.

### Stelle, spente all'inizio
- **Insieme**, proposto per primo: tutte verso un obiettivo comune.
- **Personali** (change `chore-points`, deciso il 21 dicembre): una casa le accende in Impostazioni. Ogni faccenda vale
  da 1 a 10 stelle (1 se nessuno lo dice), e le stelle vanno a chi la fa. Ognuno vede le sue e quelle degli altri:
  questa settimana, questo mese, in tutto, nell'ordine della casa. Ovunque: telefono, computer, tablet di casa, app.
- Il valore si decide prima. Dal 24 dicembre (change `stars-by-hand`) una persona può anche darle a mano, per qualcosa
  fuori dalla lista, o toglierne se il conto è sbagliato, dicendo perché. L'app da sola non ne toglie mai. Nessuna classifica e nessun importo nell'app: una paghetta
  resta fuori da Family.
- **Premi, spenti all'inizio** (change `rewards`, deciso il 24 dicembre): il listino della casa, con un prezzo in stelle;
  si chiede, qualcun altro dice di sì, le stelle si scalano. Le stelle di chi si sceglie possono aspettare un sì (change
  `stars-wait-for-a-yes`), e la casa può dare loro un nome (`stars-own-name`).

### Poi
- Quindici minuti a settimana: cosa pesa, cosa passa di mano.
- "Non ci sono" e turni tra persone senza account.
- Link senza account per chi aiuta ogni tanto.

### Le prossime, in ordine (14 dicembre, dopo l'analisi di un concorrente)

La regola non cambia: una funzione entra se toglie un pensiero a qualcuno, si capisce senza spiegazioni e vive in ciò che OpenTodo ha già.

| | Cosa | Perché |
| --- | --- | --- |
| 1 | **Oggi più chiara** ✓: la giornata in una riga, le faccende subito sotto | Era la schermata più usata e la più affollata |
| 2 | **Il tablet a riposo** ✓: ora, prossimo impegno, cena, chi fa cosa, leggibili dalla porta | La bacheca da parete, senza una schermata in più da imparare |
| 3 | **Una cosa alla volta** ✓: le proprie faccende una per una, a tutto schermo, con «Fatto» e «Dopo» | Per chi si perde davanti a un elenco, grande o piccolo. Niente timer |
| 4 | **I prossimi giorni** ✓: appuntamenti, pasti, faccende e date di una settimana, insieme | Oggi risponde a «cosa c'è», non a «com'è la settimana» |
| 5 | **Facce vere** ✓: foto e più disegni | Chiesto da chi la usa |
| 6 | **L'aspetto della casa** ✓: nome, temi, immagine di sfondo | Ogni casa è diversa |
| 7 | **Liste che si riusano** ✓: una valigia si rimette da fare con un tocco | Si rifà a ogni viaggio |
| 8 | **Chi accompagna, chi riprende** ✓: da un appuntamento si sceglie chi porta e chi va a prendere. Diventano due faccende di quel giorno | È la domanda che in famiglia si fa ogni mattina. Con le faccende funziona già tutto: Oggi, «Chi può?», avvisi, OpenTodo |

Con ✓ quelle fatte. «Chi accompagna» è l'ultima perché parte dagli appuntamenti, e una casa vera li ha solo quando esce un OpenTodo che condivide i calendari (PR #2959).

**Da capire prima, con chi ne ha bisogno:** due case per gli stessi figli (giorni, scambi, consegne: è un prodotto dentro il prodotto, e tocca chi vede cosa); orario di scuola (per ora un calendario esterno basta); scheda per le emergenze (dati sulla salute: prima va deciso chi li legge e come si proteggono); compilare da una foto (serve un modello, che non può essere obbligatorio né esterno).

**No, anche se altri le hanno:** prova fotografica, solleciti, serie di giorni e classifiche, che trasformano la casa in un controllo; tempo davanti allo schermo misurato dall'app; password e documenti, per cui esistono strumenti fatti apposta; chat e spese, come già deciso.

### Le prossime versioni (15 dicembre, dopo le prime due case che la provano)

Prima l'affidabilità, poi l'installazione ovunque, poi il resto. La prova in una casa vera (tappa 5) va avanti insieme, e può cambiare l'ordine di ciò che viene dopo la 0.3.

**Stato al 15 dicembre:** della 0.3 sono fatti 1, 2, 3 (manca la prova su un iPad vero), 4 e 5; il 6 chiede una persona. Della 0.4 sono superati i tre ostacoli e ci sono i modelli per tutte e diciassette le piattaforme, avviati nella CI come li avvierebbe ciascuna dove si può; nessuno è ancora stato provato su una piattaforma vera. Il punto 4 ha trovato due difetti veri, ora corretti: con i calendari spenti in OpenTodo l'app non diceva niente, e un appuntamento spostato perdeva le sue faccende perché OpenTodo gli cambia id.

**0.3: ci si può fidare**

| | Cosa | È fatta quando |
| --- | --- | --- |
| 1 | **Le faccende spuntate non si perdono** (change `chores-without-network`) | Una spunta fatta senza rete, con l'app chiusa subito dopo, arriva al ritorno della rete, una volta sola e con l'ora giusta |
| 2 | **Le liste non mostrano tutto il passato:** solo le cose spuntate di recente, il resto con «Mostra tutte». «Usa di nuovo» continua a riprenderle tutte | Una lista con centinaia di cose spuntate si apre corta |
| 3 | **L'icona salvata apre la pagina da cui è stata salvata**, per esempio Pasti | Provato su un iPad vero |
| 4 | **I calendari con un OpenTodo rilasciato** (1.21.1) | Le prove dal vivo girano nella CI: chiude `calendars-in-today` 3.1 e `who-takes-who-picks-up` 1.3 |
| 5 | **L'aggiornamento di una casa in uso** | La CI apre con la versione nuova i dati di una casa collegata, fatti da quella precedente |
| 6 | **Notifiche su un iPhone vero, tablet a riposo su un tablet vero** | Provati da una persona: chiude `connect-to-opentodo` 6.4 e `few-notifications` 3.1 |

**0.4: si installa ovunque**

Prima tre ostacoli, che altrimenti tornerebbero in ogni negozio di app:

1. **Cartelle:** con una cartella del server al posto del volume l'app può fermarsi con `permission denied`. Deve funzionare, o dire esattamente cosa fare.
2. **Codice di installazione:** oggi è solo nei log. Deve potersi scegliere tra le impostazioni della piattaforma.
3. **Indirizzo:** oggi serve prima dell'avvio. Va capito se si può chiedere alla prima apertura senza indebolire il controllo dell'origine.

Poi i modelli, partendo da quelli che OpenTodo ha già in `deploy/`, con un controllo in CI che li tenga alla versione giusta:

| | Piattaforme |
| --- | --- |
| Prima | Unraid, Home Assistant, CasaOS e ZimaOS |
| Poi | Umbrel, TrueNAS, Runtipi, Synology, Portainer |
| Infine | Cosmos, Podman, Dokploy, Easypanel, CapRover, Helm, Railway, Render, Fly.io |

Coolify c'è già. Un modello conta come fatto quando qualcuno ha installato l'app su quella piattaforma seguendo solo la guida. Entrare nei loro cataloghi dipende da chi li gestisce, e inviare l'app a un catalogo chiede ogni volta il sì dell'utente.

**Dopo:** link per chi aiuta ogni tanto (fatto il 15 dicembre: change `a-link-for-helpers`), poi la 1.0 dopo due settimane normali in una casa vera. I turni tra persone senza account c'erano già da `turns-and-being-away`.

**Il tablet in cucina:** Family sta accanto al Display Mode di OpenTodo e non lo sostituisce. Chi lo preferisce per le faccende dei bambini lo tiene, e usa Family per pasti e spesa. Se ne riparla quando sappiamo cosa fa meglio.

### Le prossime cinque (15 dicembre: interfaccia ed esperienza prima di tutto)

Da una ricerca su cosa le famiglie lodano e lamentano in Skylight, Hearth, Cozi, OurHome, Sweepy, AnyList, Mealie e Grocy (recensioni, articoli, Hacker News), dalle schermate di Family su telefono e tablet, e da quello che ha scritto chi la prova. Restano fuori, come già deciso: punti che comprano premi (cambiato il 24 dicembre, sezione 4), serie di giorni, classifiche, prova fotografica, solleciti.

| | Cosa | Perché | È fatta quando |
| --- | --- | --- | --- |
| 1 | **Il tablet in cucina, per tutti** (change `the-kitchen-tablet-for-everyone`): sullo schermo condiviso una colonna per persona, grande, nell'ordine che la casa sceglie; le richieste non stanno più in cima; si tocca la propria faccia e si fanno le proprie faccende una alla volta, in un ordine fisso, ciascuna con un disegno | Chi la prova tiene il Display Mode per i bambini: «svegli l'iPad, tocchi, e ognuno trova la sua sezione a lettere grandi». Skylight ha fatto un apparecchio apposta che mostra un passo alla volta | Un bambino che non sa ancora leggere bene trova e finisce le sue faccende sul tablet senza aiuto |
| 2 | **La spesa nel negozio:** l'ordine delle corsie del proprio negozio, «le solite cose» con un tocco, «Sam sta facendo la spesa», togliere più cose insieme, aggiunte veloci che non salvano mai mezza parola | Quello per cui AnyList è lodata e Cozi criticata | Una spesa vera fatta con una mano, senza tornare indietro tra le corsie |
| 3 | **La cena che si cucina:** la cena di oggi apre la sua ricetta a passi grandi, con lo schermo acceso; prima di mettere gli ingredienti nella spesa si tolgono quelli che ci sono già | È l'abitudine che resta dopo la seconda settimana (Cozi, Mealie) | Una cena cucinata dal tablet senza toccare il telefono |
| 4 | **Da lontano, di giorno e di notte:** il tablet a riposo con lettere più grandi, la cena, il prossimo appuntamento e, se l'admin lo accende, il tempo delle prossime ore; di notte scuro e attenuato invece che solo spento | Orologio, tempo per la giacca e cena sono ciò che si guarda; lo schermo troppo luminoso di notte è la lamentela più comune | Si legge da tre metri; di notte non illumina la cucina |
| 5 | **La prima settimana, per tutta la casa:** un avvio guidato con le faccende comuni già pronte, un codice QR sul tablet per entrare dal telefono senza scrivere un indirizzo, schermate vuote che dicono cosa fare, lettere grandi per i nonni | Hearth è criticata per l'installazione; Cozi funziona quando nonni e babysitter entrano facilmente | Un partner non tecnico entra e spunta la prima faccenda in due minuti |

Il tempo (4) chiede un servizio esterno, per esempio Open-Meteo: solo se l'admin lo accende, spento di base, con il luogo scelto da lui.

**Stato al 15 dicembre:** la 1 è costruita (commit `b745ed1`, non ancora rilasciata); manca la prova con un bambino su un tablet vero.

### Dopo le cinque (15 dicembre)

Proposte dopo la 1, sulla stessa ricerca e su ciò che il piano aveva lasciato indietro. Scelta per prima la 9.

| | Cosa | È fatta quando |
| --- | --- | --- |
| 6 | **La settimana, in un'occhiata** (change `the-thinking-counts`, fase C): la domenica sera e il lunedì una scheda in Oggi, sul telefono di ognuno, con due forme, «fare» e «pensare», senza numeri né nomi; una frase sulla casa; «Prendo io qualcosa» e «Grazie». Nessuna riunione, niente da fare; sparisce da sola, si spegne. Mai sul tablet | Chi portava il peso dice che è più leggero, e nessuno dice di essersi sentito giudicato |
| 7 | **Domani, la sera:** dopo cena il tablet a riposo mostra domani: chi porta chi, cosa preparare, il primo impegno, la colazione | Nessuno chiede la sera «cosa c'è domani?» |
| 8 | **Ad alta voce:** un tocco legge la faccenda, solo con le voci del dispositivo; lettere più grandi per dispositivo | Un bambino o un nonno finisce senza chiedere cosa c'è scritto |
| 9 | **Stelle, insieme** (change `stars-together`): un solo barattolo che ogni faccenda fatta riempie, verso qualcosa scelto insieme; una spunta, una stella; nessun nome nel barattolo | Una casa lo accende e il barattolo si riempie in una settimana, senza che nessuno chieda chi ha messo di più |
| 10 | **Subito, su un tablet economico:** meno codice al primo caricamento | Si apre in meno di un secondo su un tablet vecchio, il primo caricamento sotto i 105 KB |

**Fatto il 15 dicembre, prima di «Anche pensare conta»:** Storybook in `web/` (`npm run storybook`) con introduzione e principi, fondamenta (colori, lettere, spazi, icone, movimento), componenti di `src/ui` e tutte le schermate; le schermate usano ora gli stessi pezzi (sezioni, righe, stati vuoti, pulsanti tondi). Ogni storia passa le regole WCAG 2.2 AA in chiaro e in scuro, anche in CI.

**«Anche pensare conta»** (change `the-thinking-counts`): chi ha voluto l'app finisce spesso ad assegnare, ricordare e fare il resto. Tre fasi:
- **A, fatta il 15 dicembre:** «aiuto» non si dice mai per la parte di una persona di casa (un test lo controlla); da mezzogiorno una faccenda di chiunque ancora libera è proposta a una sola persona, chi ne ha fatte meno nelle due settimane, con «Ci pensi tu?», «Lo faccio io» e «Oggi no», solo sul suo telefono; chi ha detto «Oggi non riesco» non se la vede riproporre.
- **B, fatta il 16 dicembre:** «Una settimana a testa»: un ambito passa da solo a un'altra persona ogni lunedì, anche con l'app chiusa.
- **C, fatta il 16 dicembre:** la scheda della settimana (la 6), con «Prendo io qualcosa» (una proposta a chi tiene l'ambito) e «Grazie» (detto una volta nell'Oggi dell'altro). Per il «pensare» serve che OpenTodo dica chi ha creato un'attività (`created_by`): pull request in OpenTodo; con un OpenTodo più vecchio la scheda non compare.

**Deciso il 21 dicembre:** le stelle personali (sezione 4) si fanno, spente di base, senza premi né soldi nell'app (change
`chore-points`, issue #18, proposta di tioan). Per le case che le accendono valgono meno tre regole: «una spunta, una
stella» del barattolo, «mai un numero accanto a un nome» e «niente da raccogliere» alla fine delle proprie faccende.

**Deciso il 24 dicembre:** i premi tornano, chiesti da chi usa l'app con due bambini e scelti dal maintainer tra tre
prototipi: il listino della casa, con il sì di un'altra persona. Insieme: il sì anche per le faccende fatte, il nome delle
stelle, e le faccende solo in certi giorni, saltando le vacanze scolastiche (`school-days`). Valgono per chiunque viva
insieme, non solo con bambini, e sono spenti finché una casa non li accende.

### Le app native (17 dicembre)

Un'app OpenTodoFamily per iPhone, iPad e Android, costruita come quelle di OpenTodo: la webapp resta il motore, le schermate di ogni giorno sono native (SwiftUI e Compose), il resto è la webapp dentro una cornice nativa. Change ombrello `native-apps`.

| | Cosa |
| --- | --- |
| 1 | **Le cornici** (`app-shells`): la webapp dal server di casa, primo avvio inquadrando il QR del tablet, il tablet di casa (schermo acceso negli orari scelti, scuro di notte, blocco sull'app), notifiche, «Condividi» verso una lista; TestFlight e Play dalla CI |
| 2 | **Il ponte** (`app-bridge`): viste e intenti, sul contratto di OpenTodo |
| 3 | **Schermate native**, una alla volta: barra, Spesa, Oggi, Oggi condiviso e il tablet a riposo, Pasti |

Ogni schermata nativa si sceglie prima: due o tre prototipi cliccabili, sceglie il maintainer, la scelta va nello Storybook sotto «Native», poi si costruisce. Notifiche senza un servizio nostro: UnifiedPush su Android, su iPhone quella del giorno locale e le altre con l'aggiornamento in background (fino a un'ora).

### Family da sola (deciso il 1 gennaio 2027)

**I dati di una casa vivono sempre in Family**, come Read tiene i suoi, e OpenTodo è qualcosa che una persona collega. Così
Family può crescere a modo suo e chi non usa OpenTodo non deve installarlo. Sostituisce la regola «i dati di casa stanno in
OpenTodo», che vale per le case collegate finché non si spostano.

| | Cosa |
| --- | --- |
| 1 | **Una casa nuova ha bisogno solo di Family** (change `family-on-its-own`): archivio e account propri. Le case collegate restano come sono |
| 2 | **Le case di oggi si spostano:** Family copia la casa da OpenTodo quando qualcuno lo chiede; in OpenTodo non si tocca niente |
| 3 | **Si collega il proprio OpenTodo**, ognuno il suo: le proprie faccende compaiono lì, e una spunta vale da tutte e due le parti |

Si perde l'accesso di API, MCP, riga di comando e Home Assistant di OpenTodo a spesa, pasti e ricette. Se serve un'API di
Family si decide dopo averlo chiesto a chi la usa.

## 5. Più avanti e mai

**Più avanti, se servono:** testo, email, foto o voce da confermare; ricette da un link; più case per la stessa persona (scelta del 23 dicembre 2026: un'opzione spenta di base, dopo il calendario di casa e i passi in ordine). Gli altri calendari restano in sola lettura. L'AI solo con un fornitore scelto dall'admin, spenta di base.

**Mai:** dispensa, budget, posizione delle persone, chat, carte e paghette dentro l'app, assistente autonomo. Le stelle
personali non hanno importi: se una casa ci lega una paghetta, lo fa fuori da Family.

## 6. Dove stanno i dati in OpenTodo

| In Family | In OpenTodo |
| --- | --- |
| Casa | Workspace |
| Faccende | Un progetto "Faccende", condiviso con tutti |
| Ambito | Una sezione di "Faccende" |
| Chi tiene un ambito | Una voce senza data nella sezione "Chi tiene cosa": titolo, cosa comprende, persona |
| Persona con account | Membro del workspace; assegnatario vero delle faccende |
| Persona senza account | Una voce nel progetto "Persone"; campo "Chi" sulle faccende |
| Ruoli e permessi | Progetto "Persone", modificabile solo da chi gestisce; un gruppo del workspace per la visibilità |
| Spesa | Lista riutilizzabile, corsie come sezioni |
| Altre liste | Un progetto ciascuna, condiviso con chi la vede |
| Pasti | Progetto "Pasti": una sezione per pasto, una voce con data; le ricette sono note |
| Stelle personali | Campo numerico "Stelle" su "Faccende" (1-10, vuoto = 1), copiato da OpenTodo su ogni giorno fatto; il conto per persona si somma dalle faccende fatte, non si salva; l'interruttore è configurazione di Family |
| Stelle, insieme | Una voce senza data nella sezione "Stelle" di "Faccende": titolo = l'obiettivo, campo "Stelle" = quante; le stelle si contano dalle faccende fatte da quando c'è |

## 7. Architettura

    Telefono / tablet    PWA React + Dexie
            | HTTPS, cookie di sessione
    OpenTodoFamily       Go + SQLite
            | REST, un token per persona limitato al workspace
    OpenTodo             tutti i dati di casa

Le persone entrano con email e password di OpenTodo. Il tablet usa un account proprio, per esempio "Cucina". Con solo SSO o passkey, per ora, si incolla un token.

### Cosa hanno mostrato le prove
Su un server OpenTodo temporaneo:

| Risultato | Conseguenza |
| --- | --- |
| Login da server a server e token limitato per persona funzionano | Nessun CORS, e il nome di chi agisce è quello giusto |
| Un membro può prendere e lasciare una faccenda | "Lo prendo io" è un'assegnazione vera |
| Il token limitato **non può** condividere liste, creare gruppi o invitare | Queste azioni chiedono di nuovo la password. Family apre una sessione, agisce e la chiude, senza conservare un token più potente |
| Le liste non condivise restano invisibili, anche a chi possiede il workspace | "Tutti tranne…" si appoggia a OpenTodo |
| Due spunte di fila completano due volte, anche con frequenza elastica | Ogni spunta porta la data vista; il server le mette in fila e scarta la seconda |
| Il token limitato non può usare le rotte delle singole occorrenze | Vedi sotto |

Gli ambiti sono sezioni e non progetti per questo: così crearne uno non chiede la password.

### Una piccola modifica a OpenTodo, consigliata
Permettere ai token limitati di usare `/tasks/{id}/occurrences/{date}/…`. Serve a due cose:
- scartare le doppie spunte anche quando una arriva da OpenTodo;
- prendere **solo la faccenda di oggi**. Cambiando la serie, chi prende "Piatti" oggi se la ritrova anche domani.

Passa da OpenSpec, come ogni modifica a OpenTodo. Finché non c'è, o per le frequenze elastiche che quella rotta non accetta, è Family a rimettere la faccenda "di chiunque" dopo la spunta.

## 8. Sicurezza

- Token cifrati su disco, mai inviati al browser. La chiave sta fuori dal database.
- Password usata e dimenticata: mai salvata, mai nei log.
- Cookie `HttpOnly`, `Secure`, `SameSite`; controllo dell'origine; limite ai tentativi; disconnessione per dispositivo.
- Ogni rotta richiede l'accesso, salvo eccezioni dichiarate. Un test le controlla tutte.
- Visibilità e permessi decisi dal server, non dall'interfaccia.
- Chiamate solo all'OpenTodo configurato e, per le notifiche, ai servizi push dei browser, senza contenuti leggibili da loro.
- CSP rigida, nessuna risorsa esterna, nessuna telemetria.
- Container senza root, filesystem in sola lettura.

**Limite dichiarato:** chi ha un account può aprire OpenTodo, dove valgono solo lettura e modifica per progetto. I permessi più fini valgono in Family.

## 9. Codice e CI/CD

- Un solo modulo parla con OpenTodo. Ogni bug corretto lascia un test. Ogni dipendenza si giustifica.
- Spec OpenSpec per le funzioni, non per ogni correzione.
- Conventional Commits controllati sul titolo della PR; solo squash merge; SemVer automatico.
- `main` protetto e sempre rilasciabile.

| Quando | Controlli |
| --- | --- |
| A ogni PR, sotto i 5 minuti | Formato, lint, tipi, test Go e web, contratto con un OpenTodo vero, segreti |
| Dalla tappa 3 | Playwright su telefono e tablet, accessibilità, screenshot, peso della pagina |
| Ogni notte | Contratto con OpenTodo minimo supportato, ultimo e `main` |
| Prima di pubblicare | CodeQL, `govulncheck`, scansione immagine, firma, SBOM, threat model |

Un rilascio parte solo quando una persona approva la sua PR. L'admin decide quando aggiornare.

## 10. Tappe

| | Cosa | Si va avanti se |
| --- | --- | --- |
| **1** | Prototipo con dati finti: Oggi, Spesa, passaggio di un ambito | Chi non l'ha mai visto aggiunge il latte e prende una faccenda senza aiuto |
| **2** | Filo completo: login, "Lo prendo io", Oggi di OpenTodo, tablet. CI di base | La stessa faccenda è giusta in tutti e tre i posti, anche con doppio tocco |
| **3** | Spesa vera, anche senza rete | Una spesa intera in un negozio, senza chat e senza voci perse |
| **4** | Persone, ruoli, ambiti, visibilità, notifiche | Una sorpresa resta tale su tablet, notifiche e conteggi |
| **5** | Due settimane normali in una casa vera | Vedi sotto |
| **6** | Pubblicazione della versione 1 | Installazione riuscita seguendo solo la guida |

Le tappe 2, 3 e 4 possono procedere prima della prova in casa, che resta obbligatoria per pubblicare.

Ogni tappa è una o più change OpenSpec in `openspec/changes/`. Si scrive per intero solo quella che sta per iniziare; le altre quando la tappa precedente è superata. La prima è `prototype-today-and-shopping`.

Da provare già nella tappa 2, perché può cambiare il piano: **notifiche su un iPhone vero**, con Family sulla schermata Home e l'app chiusa.

## 11. Come capiamo se funziona

Chiedendo alle persone, senza telemetria, dopo due settimane:
- almeno due persone la usano, oltre a chi l'ha installata;
- più di una persona aggiunge e prende faccende;
- la spesa non passa più dalla chat;
- qualcuno dice: "non devo più ricordarlo io".

Se la usa solo chi l'ha installata, ci fermiamo e capiamo perché prima di aggiungere funzioni.
