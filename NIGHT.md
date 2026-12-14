# Lavoro della notte

Stato al 14 dicembre, ore 1. Un blocco si chiude quando le sue verifiche passano; poi commit e push su `main`, e si passa al successivo.

| | Blocco | Cosa si vede alla fine | Change e attività |
| --- | --- | --- | --- |
| A | Contratto in CI | Ogni push prova il server contro un OpenTodo vero | `connect-to-opentodo` 3.3 |
| B | Dati di casa, lettura | Persone, faccende, ambiti e spesa letti da OpenTodo | 4.1 |
| C | Dati di casa, modifiche | Prendo, restituisco, spunto: una volta sola anche in due insieme | 4.2, 4.3, 4.4 |
| D | Aggiornamento dal vivo | Il tablet segue il telefono entro due secondi | 4.5, 4.6 |
| E | Primo avvio | Codice, scelta dello spazio, anteprima, creazione delle liste | 5.2 |
| F | Schermate vere | Dall'installazione vuota a Oggi, dal telefono | 6.1, 6.2, 6.3 |
| G | Installazione | Immagine, Compose con i due server, guida, sicurezza | 5.3, 5.4 |
| H | Spesa senza rete | Una spesa intera in aereo, senza voci perse | Tappa 3, change da scrivere |
| I | Ruoli e visibilità | Ruoli con nomi liberi; una sorpresa resta tale | Tappa 4, change da scrivere |
| J | Notifiche | Solo quelle utili, senza dettagli sullo schermo bloccato | Tappa 4, change da scrivere |

A–G completano la tappa 2 e vengono prima. H, I e J in quest'ordine, se resta notte. Se avanza ancora: rilettura critica di tutto il codice e delle schermate.

## Dipende dal proprietario

- **Demo online (5.5):** un token API di Coolify in `~/.config/opentodofamily/coolify.env`. Appena c'è, la demo passa davanti agli altri blocchi.
- La prova in casa e l'iPhone vero (6.4): di giorno. Non bloccano il resto.

## Regole

- Push solo su questo repository, solo con i controlli verdi. Nessuna release.
- Nessuna modifica al repository OpenTodo, nessun uso di dati o account veri.
- Un'attività si spunta solo se la sua verifica è passata davvero.
- Dopo due tentativi diversi scrivo qui il problema, lascio l'attività aperta e passo a un blocco che non ne dipende.

## Diario

**14 dicembre, ore 1.** Prototipo finito, tranne la demo online: 78 prove sulle regole, 44 nel browser, anche contro il container. Stile rifatto vicino a OpenTodo: suoi colori, icone Lucide ovunque, anche per le persone. Server: avvio, permessi, token cifrati, client di OpenTodo, ingresso con password, secondo fattore o token; ogni scenario provato contro un OpenTodo vero.

**14 dicembre, ore 1:30.** Chiusi A–F. Le faccende, gli ambiti, le persone e la spesa si leggono e si cambiano in OpenTodo, ognuno con il proprio accesso. Le prove girano contro l'immagine pubblicata di OpenTodo 1.18.0, anche nella CI; ogni notte contro la più recente. Con 5.000 faccende finite una lettura costa 0,2 secondi. Le schermate vere vanno dal server vuoto a Oggi; otto prove nel browser, con due telefoni, un tablet e OpenTodo spento e riacceso.

Le prove hanno trovato due difetti, corretti: il server non creava la sua cartella dei dati, e una modifica fatta in OpenTodo nei primi secondi poteva non arrivare al tablet.

Aggiunte non previste: modificare e rimuovere faccende, ambiti e persone; «Ogni mese»; faccende comuni da toccare quando la casa è nuova.

**14 dicembre, ore 1:50.** Chiuso G. Immagine di 24 MB, senza root e in sola lettura. `compose.yaml` avvia i due server; seguita la guida `docs/install.md` da zero fino a una faccenda presa (qui con la porta 8090, perché la 8080 era occupata). `SECURITY.md` dice cosa è protetto e cosa no. Scrivendola è emerso che lo schermo condiviso poteva cambiare ambiti e persone: ora il server lo rifiuta, con una prova.

**14 dicembre, ore 2:45.** Chiuso H, la spesa senza rete: l'app si apre senza segnale, si aggiunge e si spunta, e tutto si salva una volta sola al ritorno. Provato con un giro intero (dieci cose prese, app chiusa, una voce aggiunta da casa nel frattempo), con l'accesso scaduto e con un'altra persona sullo stesso telefono. L'app si può installare. Resta la prova in un negozio vero.

**Difetto serio trovato e corretto:** chi entrava da un secondo dispositivo veniva scollegato da tutti entro 10 secondi. C'era dal blocco F; i test precedenti finivano troppo presto per vederlo. Ora c'è una prova apposta.

**14 dicembre, blocco I, prima parte: i ruoli.** Nome libero e due permessi: persone e ruoli, faccende e ambiti. Senza ruoli tutti possono tutto, come prima. Chi possiede lo spazio può sempre gestire; lo schermo condiviso fa solo ciò che possono fare tutti. Decide il server: ogni azione vietata è provata contro un OpenTodo vero.

Deciso: all'inizio nessun ruolo; chi ne aggiunge uno può partire da Adulto, Bambino o Ospite.

**Resta del blocco I:** la visibilità, cioè la sorpresa. Servono liste oltre alla spesa, e condividerle chiede la password: la change è da scrivere. Poi J, le notifiche.

I test sull'app intera lasciavano file in `/tmp` fino a riempirlo: un commit è partito con quel giro fallito per questo. Rifatto dopo la pulizia: verde. Ora i test puliscono da soli.

**14 dicembre, blocco I, seconda parte: scritta, non costruita.** La change `lists-for-some` descrive le liste che vedono solo alcuni. Provato su OpenTodo 1.18.0: una lista non condivisa è invisibile anche a chi possiede lo spazio; condividerla chiede la password; con il nostro token non si può sapere chi la vede, quindi il tablet mostra solo ciò che Family stessa ha condiviso con tutti.

Deciso: una valigia non sta nella spesa. La seconda voce della barra diventa «Liste»: la Spesa è la prima e si apre subito, le altre accanto.

**14 dicembre, blocco I chiuso: le liste e la sorpresa.** Una lista la vede solo chi l'ha fatta, alcuni o tutti. Provato con due telefoni e un tablet su un OpenTodo vero: gli altri non trovano traccia, nemmeno nell'avviso che fa aggiornare gli schermi. Condividere chiede la password una volta per lista; se si interrompe a metà, torna indietro. Da una lista, e ora anche dalla Spesa, si può togliere una cosa. Resta J, le notifiche.

**14 dicembre, blocco J costruito: le notifiche.** Tre sole: qualcuno ti chiede di occuparti di un ambito, qualcuno ti risponde, e una volta al giorno se hai faccende, all'ora che scegli. Non nominano nessuno e niente; spente finché una persona non le attiva sul suo telefono; mai sul tablet. Prima di inviare, il server rilegge la casa: se è già risolto, tace. Nessuna dipendenza nuova. Provate contro un OpenTodo vero e un servizio push finto che decifra i messaggi. **Non provate:** i servizi veri di Apple, Google e Mozilla, e un iPhone con l'app chiusa (3.1, con il proprietario; serve https).

**14 dicembre, rilettura.** Riletto il server e la parte web che parla con lui; guardate le schermate principali, telefono e tablet. Un difetto vero: una configurazione lasciata a metà teneva aperta la sessione con password oltre i quindici minuti promessi in `SECURITY.md`. Ora il server la chiude da solo, e un test lo controlla. Non c'è altro da costruire per la versione 1: restano le prove dal vivo (iPhone, negozio, casa), la demo su Coolify e la pubblicazione, tutte con il proprietario.

**14 dicembre, mattina: le Impostazioni** (change `settings`, chiesta dal proprietario). Una schermata vera, anche nella demo, che si apre dal proprio volto in alto o da Casa: chi ha fatto l'accesso, OpenTodo (indirizzo, versione, se risponde), notifiche, aspetto chiaro o scuro, lingua, dispositivi, versione, link, Buy me a coffee e GitHub Sponsors. L'indirizzo di OpenTodo ora si dà nell'app, alla prima configurazione o dopo, e la casa si può scollegare. Deciso: per cambiarlo serve un codice nuovo dal log del server, perché chi sceglie l'indirizzo riceve l'accesso di tutti. Il tablet condiviso non mostra né account né collegamento. Versione: 0.1.0 con il commit; non è una release.

**14 dicembre: versione per computer.** Da 1024 px in su la barra sta a sinistra, come sul tablet, e Oggi, Spesa e Casa usano due colonne. **Demo:** l'accesso a Coolify funziona, ma il token non può creare applicazioni su quel server (serve un amministratore): la crea il proprietario, poi la pubblico io.

**14 dicembre: la demo è online,** su https://demo-family.open-todo.app. L'applicazione l'ha creata il proprietario in Coolify; corretto il Dockerfile (`/demo/Dockerfile`), pubblicata, e provata con i test del browser sul sito vero. Coolify la collega a GitHub. 5.5 si spunta quando il proprietario l'ha aperta da un telefono vero.

**14 dicembre: le sezioni delle liste** (change `sections-of-lists`, chiesta dal proprietario). Le corsie della Spesa si aggiungono, si rinominano, si tolgono e si ordinano; lo stesso per le sezioni di ogni altra lista, e sono le stesse in OpenTodo. Nove corsie sono pronte all'inizio; una tolta non torna. «Altro» non è più una sezione, ma il posto di ciò che non ne ha: così togliere una corsia non perde niente. Chi vede una lista può cambiarne le sezioni, anche dal tablet, perché si annulla.

**Demo:** ogni visitatore aveva già una casa sua, tenuta solo nel suo browser e nuova ogni giorno; la scritta in alto non lo diceva, ora sì, e una prova lo controlla con due visitatori. Una sandbox con un server vero, come quella di OpenTodo, servirebbe solo per mostrare due dispositivi insieme: non costruita, decide il proprietario.

**14 dicembre:** la pagina di accesso dice di quale OpenTodo chiede l'account, quando ha un indirizzo visibile da fuori; un nome interno a Docker non si mostra a nessuno.

**14 dicembre:** «Uno schermo per tutta la casa» si sceglieva all'accesso e non si cambiava più: sbagliato, e lo ha fatto notare il proprietario. Ora all'accesso e all'installazione non si chiede niente; in Impostazioni c'è «Questo dispositivo è per: Me / Tutta la casa». Verso la casa è subito; per tornare di una persona serve un accesso nuovo, perché in cucina può esserci chiunque e le liste private di chi l'ha configurato non devono aprirsi.

**14 dicembre: le persone della casa** (change `people-of-the-home`, decisa con il proprietario). Due tipi di persone, un posto solo, Casa: chi ha un account OpenTodo si sceglie tra i membri dello spazio, chi non ce l'ha riceve un nome e un disegno. Un membro è in casa solo se qualcuno lo aggiunge; la prima volta serve la password di chi possiede lo spazio, perché OpenTodo non lascia condividere liste con un token. Si può togliere qualcuno (esce subito da ogni dispositivo, il suo account resta), invitare con un link, e dare un account a chi non ne aveva: faccende, ambiti, ruolo e disegno restano suoi.

Deciso: chi è in casa lo tiene Family e non OpenTodo, perché lì chi è stato tolto potrebbe rimettersi da solo. Le case che c'erano già tengono tutti. L'invito è solo un link, non anche un'email: va bene con e senza account. Limite: chi è stato tolto vede ancora le liste dentro OpenTodo.

**14 dicembre: la cena e le ricette** (change `dinner-and-recipes`, la prima delle tre funzioni chieste dal proprietario prima della pubblicazione). Oggi dice cosa c'è per cena e chi cucina; se nessuno ha deciso, un tocco propone i piatti di casa, da quello che manca da più tempo. «Avanzi» e «Cena fuori» valgono. Gli ingredienti vanno nella spesa insieme, senza quelli che ci sono già. Un posto nuovo nella barra, Cena: sette giorni e le ricette.

Deciso: una cena è un'attività con un giorno nella lista «Cena» di OpenTodo, una ricetta è una nota lì. Si appartengono per nome, quindi un piatto non ha bisogno di una ricetta. Le note scritte a mano in OpenTodo si leggono e, se qui si aggiunge un ingrediente, il resto resta com'era. Non è servito cambiare OpenTodo. Le case che c'erano già ricevono la lista quando chi possiede lo spazio rientra, o con «Creala». Limite: una cena che si ripete (pizza ogni venerdì) si fa e si toglie solo in OpenTodo; qui la si può sostituire per un giorno.

**14 dicembre: dalla cena ai pasti** (change `meals-and-recipes`, che prende il posto di `dinner-and-recipes`; chiesto dal proprietario). La casa decide quali pasti organizzare: si parte con colazione, pranzo e cena, e in Impostazioni si aggiungono (merenda, o un nome proprio), si ordinano, si rinominano e si tolgono. In OpenTodo sono le sezioni della lista «Pasti»: non è servito cambiarlo. Ogni giorno mostra in righe ciò che è deciso e in una riga sola ciò che manca. Le proposte partono dai piatti già mangiati a quel pasto, così la colazione non comincia con le lasagne. Una lista «Cena» di prima diventa «Pasti» quando chi possiede lo spazio rientra, e tutto quello che c'era resta, come cena. Tolto un pasto, quello che era previsto resta visibile senza pasto.

**14 dicembre: i turni e «sono via»** (change `turns-and-being-away`). Una faccenda che si ripete può girare fra due o più persone, anche senza account. Chi la fa ha avuto il suo turno, anche se non toccava a lui. Se hanno tutti un account, i turni sono quelli di OpenTodo e funzionano anche a server spento; altrimenti l'ordine è scritto nel campo «Turni» e ci pensa Family. Chi è via sceglie due date: i suoi turni passano al prossimo, ciò che fa solo lui diventa di chiunque, e al ritorno torna tutto da sé. Per chi non ha un account lo può dire chiunque, anche dal tablet. Limite: un periodo alla volta, e gli ambiti non si spostano.

**14 dicembre: due difetti trovati da un controllo fallito su GitHub.** In una lista appena creata, quello che si stava scrivendo spariva nel momento in cui il server le dava il suo nome; e una lista nuova per tutti a volte apriva la Spesa, se la notizia arrivava prima della risposta. C'erano da quando ci sono le liste. Corretti, ognuno con una prova che senza la correzione fallisce.

**14 dicembre: i calendari della casa e il README.** «Cosa c'è oggi?» ha bisogno di OpenTodo: un calendario lì appartiene a una persona sola, e l'accesso limitato a uno spazio non ne legge nessuno. Proposta aperta, senza codice: [OpenTodo #2959](https://github.com/OpenTodoApp/OpenTodo/pull/2959), una persona condivide un suo calendario con uno spazio e solo lei ne vede l'indirizzo. Tre scelte sono del proprietario; qui non è cominciato niente. Il README è nuovo; le immagini si rifanno con `npm run pictures` dall'app vera, e quella animata mostra un telefono e il tablet sullo stesso server. Facendole: sugli schermi larghi i pasti di oggi ora stanno in una riga, così le faccende salgono.

**14 dicembre: i calendari in Oggi** (change `calendars-in-today`, la terza funzione chiesta dal proprietario). Oggi dice cosa c'è, a che ora e di chi: «15:30 Dentista» con il volto di Bo, anche in cucina. In Impostazioni si aggiunge un calendario con il suo indirizzo e si dice di chi è, o che è di tutti. Solo lettura. Il proprietario ha confermato le tre scelte, quindi la parte di OpenTodo è costruita nella [#2959](https://github.com/OpenTodoApp/OpenTodo/pull/2959). **Finché quella non è unita e pubblicata, nelle case non si vede:** con OpenTodo fino alla 1.20.0 l'app non parla di calendari. Provato con i due OpenTodo, quello pubblicato e quello della #2959; la CI prova solo il primo (3.1 resta aperta).

Deciso: di chi è un calendario lo tiene Family, perché in OpenTodo non vorrebbe dire niente. L'indirizzo non arriva mai a un telefono e non resta su questo server. Un calendario che non si legge al primo tentativo non si aggiunge, e il modulo lo dice con l'indirizzo ancora scritto. Non provati: calendari veri di Google, Apple e Outlook.

**14 dicembre: un difetto trovato prima che uscisse.** Il prossimo OpenTodo non dice più la sua versione a chi non ha un account. Family lo prendeva per «qui non c'è un OpenTodo», e una casa nuova non si sarebbe potuta collegare. Ora lo accetta, e mostra la versione a chi è entrato.

**14 dicembre:** `compose.yaml` e la CI passano da OpenTodo 1.18.0 a 1.20.0, che corregge problemi di sicurezza. Provate tutte le prove contro la 1.20.0; la 1.18 resta la minima. La casa locale usa la 1.20.0, con una copia dei dati di prima.

**Blog:** articolo su OpenTodoFamily con un video di 46 secondi, girato dall'app vera con OpenTodo 1.20.0 (OpenTodoWebsite #229; si rifà con `scripts/posts/opentodofamily.mjs`). Girandolo è uscito un difetto: su un tablet da cucina la colonna della terza persona era tagliata. Corretto.

**0.1.0, la prima release**, voluta dall'utente. Immagine `ghcr.io/opentodoapp/opentodofamily` per amd64 e arm64 (24,6 MB), pubblicata da un tag su `main` dopo tutta la CI. Installata da zero seguendo la guida, senza login a GitHub: due server su un indirizzo di casa, casa collegata nel browser, contenitore rifatto, ancora tutti dentro. arm64 è partita in emulazione, non su un Raspberry Pi vero. Per la prossima: versione in `web/package.json`, voce in `CHANGELOG.md`, tag `vX.Y.Z`.

**14 dicembre: le settimane dei pasti** (change `weeks-of-meals`, chiesta dall'utente, che ha scelto la versione A di un prototipo). Pasti mostra una settimana da lunedì a domenica: un giorno libero occupa una riga sul telefono, e dove c'è spazio è una tabella che sta in una schermata del tablet. Un giorno si sposta, si copia o si svuota in un colpo, una settimana si copia o si svuota, sempre con un solo Annulla. Si pianifica fino a quattro settimane avanti, si sfoglia fino a un anno indietro, e «Rifai questa settimana» riempie solo i pasti liberi. Le ricette hanno una vista a parte.

Deciso: le settimane finite si leggono e si copiano, non si cambiano. Spostare su un giorno occupato scambia i due; copiare non sovrascrive mai. Se qualcuno cambia un pasto nel frattempo, il suo resta. Le settimane più vecchie di due si chiedono al server solo quando qualcuno le apre, quindi serve la rete. Non è servito cambiare OpenTodo. Limite: un pasto che si ripete in OpenTodo si cambia solo lì. Il JavaScript è a 117,1 KB su 120: i temi dovranno starci.

**14 dicembre: il piano delle pulizie** (change `cleaning-plan`, chiesta dall'utente e provata prima con un prototipo). Casa chiede quali stanze, cosa e ogni quanto, chi. Le stanze pronte propongono cosa pulire, le prime date si distribuiscono su quattro settimane, e tutto il piano si toglie con un solo Annulla. Ogni stanza dice «A posto» o quante cose ci sono da fare, e da quanto non si fa ognuna. Sotto una faccenda, Oggi dice la stanza.

Deciso: una stanza è un ambito, quindi non c'è niente di nuovo da capire e OpenTodo non cambia. Il conto riparte da quando una cosa è fatta; con un giorno delle pulizie invece si va a settimane intere, o il sabato scivolerebbe. Le faccende seguono chi si occupa della stanza, a turno se sono in tanti, ma quella data apposta a qualcuno resta sua. Togliendo una stanza si sceglie se tenere le faccende. Il modulo «Nuovo ambito» non c'è più: lo stesso fa il piano con una stanza sola.

Il peso: il primo caricamento era salito a 123,6 KB su 120. Ora si scarica una lingua sola, e gli altri schermi subito dopo Oggi: 111 KB, e 138 in tutto (limite 160). Facendolo è uscita una trappola: un testo si chiamava `then`, e una promessa lo scambiava per una funzione.

**14 dicembre: le date** (change `dates-to-look-forward-to`, chiesta dall'utente e provata prima con un prototipo). «Compleanno di Luce, compie 8 anni · Tra 12 giorni». Oggi mostra al massimo due date entro due settimane, il tablet tre entro un mese, Casa tutte. Può aggiungerle chiunque. Da un compleanno si apre una lista per il regalo con tutti già scelti tranne chi compie gli anni. Una settimana prima arriva un avviso, una volta sola, e mai a chi compie gli anni; non dice di chi è, perché si legge a telefono bloccato.

Deciso: non una lista nuova in OpenTodo, come avevo proposto, ma una sezione «Date» della lista Persone. Una lista nuova avrebbe chiesto la password di chi possiede lo spazio in ogni casa già collegata; così funziona subito. L'anno di nascita sta in un campo, perché il giorno dell'attività è sempre il prossimo. Il 29 febbraio diventa il 28 negli anni che non lo hanno. Chi ha scelto «Mai» per l'avviso del giorno riceve quello dei compleanni alle nove. Limite: chi torna alla 0.1.0 vedrebbe le date tra le persone. Il JavaScript è a 114 KB su 120, 143 su 160 in tutto.

**14 dicembre: le guide** (chieste dall'utente). In `docs/`: installare con Docker, installare con Coolify, usare l'app, cosa c'è in OpenTodo, tenere il server, cosa fare se qualcosa non va. «Guida» nelle Impostazioni porta lì. Il file Compose per Coolify è stato provato con l'immagine 0.1.0 e un dominio inventato (parte, è sano, un nuovo avvio tiene i dati), poi dall'utente sul suo Coolify: parte ed è sano. Restano da confermare lì il dominio e il collegamento della casa.

**14 dicembre: Pulizie nella barra** (change `cleaning-in-the-bar`, chiesta dall'utente, che aveva cercato il piano in Oggi senza trovarlo). Un posto nuovo prima di Pasti: cosa c'è da pulire oggi, i prossimi giorni e le stanze, che si spostano lì da Casa. Le stesse cose restano in Oggi e si spuntano da entrambe le parti. Deciso: ci sta tutto ciò che appartiene a una stanza o a un ambito, quindi anche il gatto se c'è l'ambito Animali. Casa resta con le persone, le date e le impostazioni.

**Coolify:** l'utente ha collegato il repository e Coolify ha preso `compose.yaml`, che è per un computer di casa e si ferma senza `.env`. Ora c'è `coolify.yaml`, che costruisce l'app dal codice di `main`, e la guida lo dice.

**14 dicembre: Oggi più chiara** (change `a-clearer-today`, dopo una revisione dell'interfaccia e un prototipo scelto dall'utente: B sul telefono, A sul tablet). Sul telefono la prima faccenda era a 929 pixel su 844; ora «Tocca a te» comincia a 456. La giornata è una riga: prossimo appuntamento, cena, eventi di tutto il giorno. Da 1024 pixel le faccende stanno a sinistra e la giornata a destra. Una stanza dice una volta sola chi se ne occupa. «Si ripete» è in vista. Il verde pieno è solo per le azioni.

Diverso dal prototipo: «Prossimi giorni» resta in Oggi per le faccende senza stanza, perché con il solo domani una cosa di giovedì non si vedrebbe da nessuna parte; «Chiedi a Kai» compare quando passo la mia, mentre chi gestisce le faccende assegna come già fa il piano. I test hanno trovato due difetti prima di chi la usa: l'Annulla coperto dal foglio della stanza, e la giornata che si piegava mentre si sceglieva la prima cena.

**Un test incostante su GitHub** («OpenTodo goes away and comes back»): spegneva OpenTodo prima che la faccenda fosse salvata. L'app faceva bene a perderla; ora il test aspetta la risposta.

**Concorrente:** l'utente ha portato un'analisi. Cosa prendere, cosa rimandare e cosa no è in `PLAN.md`, sezione 4.

**Tre funzioni nuove** (14 dicembre, change `one-thing-at-a-time`, `the-next-days`, `the-tablet-at-rest`).

- **Una alla volta:** con due o più faccende proprie, una per schermata: «Fatto», «Dopo», «Oggi non riesco», e Annulla. «Dopo» cambia solo l'ordine su quello schermo. Niente timer.
- **Prossimi giorni:** dal calendario in alto in Oggi, sette giorni con date, appuntamenti, pasti e faccende.
- **Il tablet a riposo:** dopo tre minuti ora, prossimo impegno, cena, e chi ha cosa. Un tocco risveglia e non spunta niente. Resta acceso dalle 6 alle 22, ma solo su https; si spegne in Impostazioni. Se la casa è grande e il tablet piccolo, tutto si rimpicciolisce finché ci sta. **Non provato su un tablet vero.**

Il primo caricamento è sceso da 115,5 a 114,5 KB: i fogli delle faccende e dei pasti arrivano dopo. Il limite del totale è salito da 160 a 180 KB, perché le schermate nuove sono codice in più; quello che conta per chi apre l'app, 120 KB al primo caricamento, non è cambiato.

**La CI di «Oggi più chiara» era rossa:** una prova passava solo di mattina. Ora l'ora è fissa, e ho rifatto tutte le prove della demo in quattro fusi orari (6:00, 1:00, 8:00 e 16:00): passano.

**Facce vere** (change `real-faces`). Una foto al posto del disegno, e 48 disegni invece di 24. La foto si sposta e si ingrandisce in un cerchio con dita, mouse o frecce; dal telefono esce solo il quadrato ritagliato (256 pixel), senza luogo né data dello scatto. Sta nel database di questo server, cifrata, non in OpenTodo: chi perde quel database la sceglie di nuovo. Chi non ha fatto l'accesso riceve un 401. Chi esce dalla casa perde anche la foto, e Annulla la riporta.

Il foglio di una persona era diventato troppo pieno: ora la faccia in cima apre una vista sua. Non provato: una foto scattata da un iPhone vero (formato HEIC), che Safari dovrebbe consegnare come JPEG.

**L'aspetto della casa** (change `the-look-of-the-home`). Dieci colori, uguali per tutti i dispositivi; chiaro o scuro resta di ciascuno. Un'immagine, velata dietro al titolo di ogni schermata e a tutto schermo sul tablet a riposo. Dietro a tutta la pagina l'ho scartata: perché le scritte grigie restino leggibili servirebbe un velo di oltre il 92%. Una prova calcola il contrasto di ogni colore, e del titolo sopra una foto tutta bianca e tutta nera: sempre almeno 4,5.

Il nome della casa resta quello del workspace in OpenTodo: cambiarlo qui lo cambierebbe là. Il primo caricamento è a 119,5 KB su 120: la prossima cosa che lo tocca deve prima togliere qualcosa.

**Coolify:** l'installazione dell'utente (`todo-family.open-todo.app`) ora risponde. In `docs/coolify.md` ho aggiunto la porta interna 8080, che gli avevo consigliato; non ho la conferma che sia stata quella a risolvere.

**Liste che si riusano, e un finale** (change `lists-used-again`, `a-good-end`). «Usa di nuovo» rimette da fare tutto quello che era spuntato, con un solo Annulla e anche senza rete: OpenTodo riapre già da sé una cosa che torna in lista, quindi sul server non è cambiato niente. La spunta di una faccenda si vede piena per un quinto di secondo prima che la riga vada via; sulle liste no, perché in negozio si spunta in fretta. A giornata finita, le facce di chi ha fatto qualcosa, senza numeri. Il breve colpo di vibrazione non l'ho sentito: serve un telefono vero, e su iPhone Safari non lo permette.

**Chi accompagna, chi riprende** (change `who-takes-who-picks-up`). Toccando un appuntamento si sceglie chi accompagna e chi riprende; diventano due faccende di quel giorno, con l'ora letta dall'appuntamento. Se l'appuntamento cambia giorno le faccende lo seguono, anche con l'app chiusa, salvo quella che qualcuno ha spostato a mano. Se l'appuntamento sparisce le faccende restano: non si distingue «annullato» da «troppo lontano». Il legame sta nel nostro database, non in OpenTodo.

Provato con due dispositivi contro l'OpenTodo della PR #2959 e contro la 1.20.0, dove i calendari non ci sono e non cambia niente. Nella CI la parte con i calendari si salta finché quella PR non è in una versione rilasciata (punto 1.3 aperto). Dove qualcuno ha un ruolo che non può cambiare le faccende, il tablet condiviso mostra e non cambia: è la regola che c'era già.

La CI del commit sull'aspetto della casa era rossa per una prova: se la cena arriva mentre Oggi è già aperta, la giornata resta aperta, e la prova aspettava di aprirla. Corretta. Primo caricamento da 119,7 a 118,5 KB, spostando fuori le impostazioni dei calendari.

**Il piano della sezione 4 è finito.** Aspettano l'utente: la 0.2.0, e la PR #2959.

**Dopo la pubblicazione:** CI rossa per una prova che ricaricava la pagina appena spuntata una faccenda. Riprodotta rallentando la rete: la spunta non era ancora partita. La prova ora aspetta il server. Nell'app, una richiesta già partita arriva anche se si chiude subito; **resta un limite:** se prima ne aspettano altre, con una rete lenta quelle dopo si perdono, perché solo le liste si tengono sul telefono. Corretto anche un errore nuovo: una faccenda appena nata da un appuntamento e spuntata subito avrebbe perso la spunta.

## Versione 0.2.0

Rilasciata il 14 dicembre, con il sì dell'utente: immagine per amd64 e arm64, Compose e note. Provato l'avvio della nuova immagine sulla cartella fatta dalla 0.1.0 pubblicata, ma di una casa non ancora collegata. La PR #2959 di OpenTodo era in conflitto con `main` per un file generato: aggiornata. Unirla e rilasciare OpenTodo aspetta una conferma esplicita.
