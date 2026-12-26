# Portion mit Supabase

[Änderungsverlauf auf GitHub](CHANGELOG.md)

Der Gastmodus speichert lokal. Angemeldete Nutzer speichern ihre Daten getrennt in Supabase. Der Wechsel vom Gastkonto ist freiwillig. Die Übernahme entfernt die lokale Kopie erst nach bestätigtem Upload. Keine E-Mail-Wiederherstellung. Der Admin sieht Kontonamen und Registrierungsdaten und kann Registrierungen schließen. Die Tagebücher sind per RLS geschützt.

## Entwicklung und Veröffentlichung

Für das bestehende Projekt `portion-kalorientracker` bleiben die Variablen `VITE_SUPABASE_URL` und `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel. Lokal können sie in `.env.local` gesetzt werden. Ohne diese Angaben läuft der Gastmodus. Die Migration und die Funktion `portion-register` sind bereits auf Supabase eingerichtet.

Vor jedem Push mit Node 24 die Befehle `npm ci`, `npm test`, `node tests/registration.mjs` und `npm run build` ausführen. Das GitHub-Repository `oleheinsohn/Portion` ist mit dem Vercel-Projekt `portion-kalorientracker` verbunden. Änderungen auf `main` sind für die automatische Veröffentlichung auf [Portion](https://portion-kalorientracker.vercel.app) vorgesehen. Der Build lädt das geprüfte KI-Modell bei Bedarf herunter.

# Portion

Deutscher Kalorientracker für Handy und Desktop. Die Web-App läuft unter [portion-kalorientracker.vercel.app](https://portion-kalorientracker.vercel.app).

## Benutzung

1. Über das Zahnrad lassen sich Kalorien und Makronährstoffe einstellen. Die Startwerte sind Beispiele.
2. Unter „KI-Fotoscan“ ein einzelnes Gericht mittig fotografieren oder ein Foto aus der Galerie wählen. Einen Vorschlag auswählen und die Menge prüfen. Die KI erkennt eine Lebensmittelklasse. Sie wiegt das Essen nicht und kann weder Zutaten noch Öl zuverlässig bestimmen. Mehrere Bestandteile einzeln eintragen.
3. Unter „Barcode scannen“ den Strichcode waagerecht in die Kamera halten, ein Barcode-Foto auswählen oder die Nummer eintippen. Bei fehlenden Angaben die Werte pro 100 g bzw. 100 ml von der Verpackung übernehmen.
4. Über das Plus neben einer Mahlzeit Lebensmittel suchen oder eigene Angaben eingeben. Auf einen gespeicherten Eintrag tippen, um ihn zu ändern oder zu löschen.
5. Die Statistik zeigt den gewählten Tag und die sechs Tage davor. Der Durchschnitt berücksichtigt nur Tage mit Einträgen.

Die Kamera benötigt HTTPS oder localhost und eine Browserfreigabe. Im Gastmodus bleiben Daten im Browser. Beim Löschen der Websitedaten gehen Gastdaten verloren.

## Entwicklung

Benötigt werden Node.js 24 und npm. Im entpackten Projektverzeichnis ausführen.

```sh
npm ci
npm test
npm run dev
```

`npm run build` erzeugt die Website in `dist`. `npm run preview` startet eine Vorschau. Die lokale Entwicklung und die statische Vorschau können den Produktabruf direkt an Open Food Facts senden. In Vercel läuft dafür die Funktion `api/product.js` mit einem öffentlichen Cache für Produktdaten. Diese Funktion erhält die Nummer des Barcodes. Der Produktabruf überträgt keine Bilder oder Tagebucheinträge. Für den KI-Scan sind keine API-Schlüssel erforderlich.

Prüfe nach dem Push unter „Deployments“ in Vercel, ob der Commit auf `main` den Status „Ready“ für „Production“ erreicht hat. Zugangsdaten bleiben außerhalb des Repositorys. Die Serverfunktion `api/product.js` gehört zur Veröffentlichung und ist im statischen Ordner `dist` allein nicht enthalten.

## Modell und Daten

- Für den ersten Fotoscan lädt der Browser rund 100 MB, einschließlich ONNX Runtime. Das Modell arbeitet lokal. Die Gewichte im kompakten Quellcodearchiv werden beim ersten Start bzw. Build durch `scripts/prepare.mjs` von [Xenova/clip-vit-base-patch32](https://huggingface.co/Xenova/clip-vit-base-patch32) geladen und mit dem SHA-256-Wert der getesteten Fassung verglichen. Die Browser-App bezieht sie anschließend vom App-Host. Siehe die MIT-Lizenzdateien unter `public`.
- Die 122 Lebensmittelvorschläge in `src/food.js` sind bearbeitbare Näherungswerte mit typischen Mengen. Die Suche enthält zusätzlich 7.090 Datensätze mit deutschen Bezeichnungen und vollständigen Werten für Energie, Protein, verfügbare Kohlenhydrate und Fett. Quelle ist das Max Rubner-Institut (2025), Bundeslebensmittelschlüssel 4.0, [DOI](https://doi.org/10.25826/Data20251217-134202-0), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de). Für `public/bls.json` wurden Spalten ausgewählt, umgeordnet und auf höchstens zwei Dezimalstellen gerundet.
- Barcode-Daten stammen von [Open Food Facts](https://world.openfoodfacts.org/data) und stehen unter ODbL. Datenbestand und Angaben können unvollständig sein. Abweichungen anhand der Packung korrigieren.
- Die Bilderkennung vergleicht ein CLIP-Bildembedding mit vorberechneten Textvektoren. Bei geänderten Klassen oder geänderter Reihenfolge die Dateien `tokenizer.json`, `tokenizer_config.json` und `onnx/text_model_quantized.onnx` aus demselben Modellordner in ein gemeinsames lokales Verzeichnis herunterladen. Danach `node scripts/vectors.mjs PFAD_ZUM_VERZEICHNIS` aufrufen. Bei geänderten Modell- oder Vektordateien die Dateinamen in App und Cache-Regeln versionieren.
- Abhängigkeiten und Versionen sind in `package-lock.json` festgehalten. Für die Barcode-Erkennung wird ZXing genutzt.

## Prüfungen

`npm test` prüft GTIN-Prüfziffern, Portionsrechnung, Nährwertumwandlung, Datumswechsel und die Zuordnung der Vektoren. Weitere Browserprüfungen liefen für Fotoanalyse, Barcode-Foto, simulierten Kamerastream, Eintragsbearbeitung, Ziele und Wochenstatistik. Keine Tests an einer physischen Handykamera.

## Sicherheitsupdate

Die zugelassene Webadresse für Browser-Registrierungen ist https://portion-kalorientracker.vercel.app. Bei einem Domainwechsel muss auch die Freigabe in der Supabase-Funktion angepasst werden. Die Vorschau per npm run preview lädt die Browserregeln aus vercel.json. Sie enthalten die spezifische Projekt-URL für Supabase. Diese Regeln bei einem Projektwechsel mit anpassen.

Prüfungen mit npm test und node tests/registration.mjs ausführen. Die Registrierungsprüfung ist ein isolierter Test mit simulierter Serverumgebung. Die öffentliche Projektkennung ist für den Browser vorgesehen. Die Datenbank kontrolliert den Zugriff per RLS. Adminrechte werden ausschließlich in der Datenbank zugeordnet.

Nach einer Passwortänderung fordert Portion die Abmeldung der anderen Sitzungen an. Bereits ausgestellte Zugriffstoken können bis zum Ablauf weiter gelten. Beim Gerätewechsel auf gemeinsam genutzten Geräten abmelden. Gastdaten bleiben ohne Konto im Browser. Admin-Zugangsdaten gehören nicht ins Projekt.

## Eigene Lebensmittel

Unter „Lebensmittel erstellen“ lassen sich Standardportion, übliche Mahlzeit und Nährwerte pro Portion oder pro 100 g bzw. 100 ml speichern. Das Plus neben einer Vorlage erfasst eine Portion am ausgewählten Tagebuchdatum. Beim Aufruf aus einer Mahlzeit hat diese Vorrang. Tippen auf den Namen öffnet den Eintrag zur Anpassung. Der Stift bearbeitet die Vorlage. Gespeicherte Einträge bleiben unabhängig.

Vorlagen liegen im Feld saved des bestehenden Tagebuchs. Ältere Tagebücher benötigen keine Migration. Gastvorlagen werden beim ausdrücklich bestätigten Umzug ins Konto mit übernommen.
