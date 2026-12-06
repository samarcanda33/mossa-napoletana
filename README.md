# Mossa Napoletana

Scacchi a distanza per due giocatori: **Santo C.** contro **Alessio C.**

App web installabile (PWA) su computer e cellulare, con regole FIDE complete, partita salvata online, storico, statistiche, migliori mosse, tempi di risposta, suoni e avvisi di turno.

## Come installarla

- **Android (Chrome):** apri il link e tocca *Installa l'app* (oppure menu ⋮ > *Installa app*).
- **iPhone/iPad (Safari):** apri il link, tocca *Condividi* > *Aggiungi alla schermata Home*.
- **Computer (Chrome o Edge):** apri il link e clicca l'icona di installazione nella barra degli indirizzi.

L'app si aggiorna da sola: ogni volta che si apre scarica l'ultima versione pubblicata qui.

## File

- `index.html` – l'app
- `motore.js` – regole degli scacchi e valutazione delle mosse
- `firebase-config.js` – collegamento al database condiviso (Firebase Firestore)
- `firestore.rules` – regole di sicurezza da incollare in Firebase
- `sw.js`, `manifest.webmanifest` – installazione e aggiornamenti automatici
