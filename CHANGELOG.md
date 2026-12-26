# Änderungen an Portion

Die neuesten Änderungen stehen oben. [Alle Commits auf GitHub](https://github.com/oleheinsohn/Portion/commits/main/)

## 27. Dezember 2026

### Pop-ups nach unten wegwischen

- Dialoge und Kalender lassen sich an der Kopfzeile oder auf freien Flächen nach unten ziehen. Bei Dialogen funktioniert das auch auf dem abgedunkelten Hintergrund. Kurze und abgebrochene Gesten lassen das Fenster zurückgleiten.
- Bei gescrolltem Inhalt bleibt die Wischgeste zum Scrollen verfügbar. Die Kopfzeile schließt weiterhin. Eingabefelder und Schaltflächen sowie laufende Speichervorgänge sind von der Schließgeste ausgenommen.
- Das Wegwischen des Kalenders im Formular schließt nur den Kalender. Die Geste funktioniert auch mit der Maus und berücksichtigt reduzierte Bewegung.

### Einstellungen aus dem Zahnrad öffnen

- Das Zahnrad bleibt über der abgedunkelten Seite an seinem Platz und lässt sich auch bei geöffneten Einstellungen antippen. Das Fenster wächst beim Öffnen aus der Mitte des Zahnrads und zieht sich beim Schließen dorthin zurück.
- Die halbe Drehung bleibt mit dem Öffnen synchron. Auf schmalen Bildschirmen bleibt oben Platz für das Zahnrad, während sich der Inhalt unabhängig scrollen lässt. Die Einstellung für reduzierte Bewegung wird berücksichtigt.

### Drehendes Zahnrad beim Öffnen der Einstellungen

- Das Zahnrad dreht sich beim Öffnen im Uhrzeigersinn um eine halbe Umdrehung. Die Drehung läuft synchron mit dem Fenster über 215 ms und entfällt bei reduzierter Bewegung.

### Scrollbalken synchron zum Seitenwechsel ausblenden

- Der Scrollbalken von Tagebuch, Statistik und Lebensmitteln bleibt am rechten Bildschirmrand. Beim Wischen und beim Antippen eines Tabs blendet er sich im Takt der Seitenbewegung aus. Ein vollständiger Wechsel dauert weiterhin 340 ms.
- Beim vertikalen Scrollen erscheint der Balken wieder und blendet sich nach einer kurzen Pause aus. Die Inhaltsbreite und die Scrollposition jeder Seite bleiben erhalten.
- Am Desktop lässt sich der Balken mit der Maus ziehen. Bei erzwungenen Systemfarben bleibt der native Scrollbalken verfügbar.

## 26. Dezember 2026

### Flüssigere Übergänge im Tagebuch und in der Navigation

- Beim Wischen folgt die grüne Tab-Markierung der Seitenbewegung direkt, auch bei Richtungswechseln und abgebrochenen Gesten. Am Seitenrand federt die Ansicht sanft zurück. Die bisherige Kurve und die Dauer von 340 ms für vollständige Wechsel bleiben erhalten.
- Restkalorien, verzehrte Kalorien und Makros zählen synchron mit den Fortschrittsanzeigen. Bei unterbrochenen Animationen bleibt der gespeicherte Endwert sichtbar. Erreichte Ziele erhalten einen gezeichneten Haken und die Makrobalken einen kurzen Lichtreflex.
- Dialoge schließen nach erfolgreichem Speichern mit einem weichen Übergang. Unterseiten gleiten beim Öffnen und Zurückgehen aus der jeweiligen Richtung herein.
- Schnelle Folgetipps setzen an der laufenden Bewegung an. Abgebrochene Berührungen erzeugen keine zusätzliche Tippwelle.

### Sichtbares Tippfeedback und animierte Tageswerte

- Beim Tippen erscheint am Berührungspunkt eine kurze Welle. Bedienelemente in älteren Browsern ohne separate Skalierung blenden beim Loslassen kurz ab. Die neuen Effekte berücksichtigen reduzierte Bewegung.
- Beim Eintragen zählen die verzehrten Kalorien und die drei Makrowerte zum neuen Stand. Bei der Schnelleingabe aus „Lebensmittel“ beginnen Zähler und Fortschrittsbalken zeitversetzt, damit sie beim Wechsel ins Tagebuch sichtbar sind.
- Auch auf schmalen Displays bis 380 Pixel sind alle vier animierten Zielhaken sichtbar. Winzige Rechenungenauigkeiten bei Dezimalwerten verhindern die Zielerkennung nicht mehr.
- Neue Einträge blenden beim Auslaufen der Bestätigung kein zweites Mal ein. Statusmeldungen blockieren auch bei reduzierter Bewegung keine Bedienelemente.

### Animiertes Tagebuch und Ziele

- Neue Mahlzeiteneinträge gleiten kurz ins Tagebuch und werden dezent hervorgehoben. Kalorienring, Makrobalken und Wertanzeigen reagieren auf den gespeicherten Eintrag.
- Beim Überschreiten eines Tagesziels (Kalorien, Eiweiß, Kohlenhydrate oder Fett) erscheint eine animierte Zielmarkierung und eine Meldung. Bereits erreichte Ziele werden nicht bei jedem weiteren Eintrag erneut animiert; ein reiner Datumswechsel löst keine Erfolgsmeldung aus.
- Alle antippbaren Bedienelemente erhalten eine kurze Druck-/Loslassreaktion. Bestehende Wisch- und Dialoganimationen bleiben erhalten; die neuen Effekte berücksichtigen reduzierte Bewegung.

### Portion als App installieren

- In den Einstellungen gibt es eine neue Installationsoption. Unterstützte Browser öffnen den nativen Installationsdialog; für iPhone/iPad sowie andere Browser werden bei Bedarf passende Schritte angezeigt.
- Portion startet vom Homescreen aus als eigenständige Web-App ohne Browserleiste, mit dem bestehenden Portion-Symbol.
- Der schlanke Service Worker lädt die aktuelle Anwendung aus dem Netz und zeigt bei fehlender Verbindung einen Hinweis. Er speichert weder Nutzerdaten noch das KI-Modell im Cache; eine vollständige Offline-Nutzung ist nicht eingeführt.

### Ursprüngliche Wischkurve

- Seitenwechsel und Tab-Markierung starten wieder direkt und bremsen zum Ziel hin sanft ab. Die Dauer für einen vollständigen Wechsel bleibt bei 340 ms.

### Schnellere Seitenwechsel

- Seiten und grüne Tab-Markierung gleiten in 340 statt 490 ms zum Ziel. Die sanfte Beschleunigung und das Abbremsen bleiben erhalten. Nach dem Wischen verkürzt sich die Restdauer je nach Strecke.

### Ursprüngliches Tempo für Seitenwechsel

- Ein vollständiger Wechsel dauert wieder 490 statt 392 Millisekunden. Nach dem Loslassen richtet sich die Dauer nach dem verbleibenden Weg.
- Die grüne Markierung wechselt ebenfalls in 490 Millisekunden den Tab. Das sanfte Beschleunigen und Abbremsen bleibt erhalten.

### Änderungsverlauf auf GitHub

- Die bisherigen GitHub-Updates sind hier zusammengefasst und in der README verlinkt.
- Die Projektanleitung beschreibt, wie künftige Änderungen im Commit und in dieser Datei dokumentiert werden.

### Sanftere Seitenwechsel · f230ea1

- Die Seiten beschleunigen sanft, erreichen in der Mitte die höchste Geschwindigkeit und bremsen vor dem Ziel ab.
- Die grüne Tab-Markierung nutzt dieselbe Bewegungskurve. Ein vollständiger Wechsel dauert weiterhin 392 Millisekunden.

### Kalender direkt am Datumsfeld · 4965767

- Der Kalender öffnet sich ohne zusätzliche Abdunklung direkt am Datumsfeld. Bei knappem Platz weicht er nach oben aus.
- Ein Tipp daneben oder Escape schließt die Auswahl. Das geöffnete Mahlzeitenformular bleibt erhalten.

### Neuer Kalender und schnellere Navigation · 604b9d2

- Tagebuch, Statistik und Mahlzeitenformular verwenden eine gemeinsame Monatsansicht mit Montag als Wochenbeginn, Monats- und Jahresauswahl sowie einer Heute-Taste.
- Punkte markieren Tage mit Einträgen. Die Tastatur unterstützt Pfeiltasten und Bild auf/ab.
- Die Wischanimation läuft 25 % schneller. Ihre Dauer sank von 490 auf 392 Millisekunden.

### Geladene Seiten beim Wischen · dd85b5f

- Alle drei Seiten bleiben nebeneinander geladen und bewegen sich gemeinsam mit dem Finger.
- Jede Seite behält ihre eigene Scrollposition. Der Suchtext bleibt beim Tabwechsel erhalten.
- Die erweiterte Lebensmittelliste wird erst bei Bedarf geladen. Seitliches Gleiten ist standardmäßig aktiv.

### Navigation am unteren Rand · d37dc8b

- Die Navigation bleibt auf allen Bildschirmbreiten unten. Eine grüne Markierung gleitet zum ausgewählten Tab.
- Unter Einstellungen → Seitenwechsel lässt sich die Animation an die Systemeinstellung anpassen oder dauerhaft aktivieren.

### Wischgesten · eb25780

- Tagebuch, Statistik und Lebensmittel lassen sich durch Wischen oder Antippen wechseln.
- Kurze und abgebrochene Gesten kehren zur Ausgangsseite zurück. Vertikales Scrollen bleibt möglich.

### Automatische Veröffentlichung · d16b62b

- Die README beschreibt die Veröffentlichung über den Hauptbranch und die Prüfung des Produktionsbuilds auf Vercel.

### Erster Stand auf GitHub · 7fdf6fa und 46fd105

- Das Projekt enthält das Ernährungstagebuch, Tagesziele, Makronährstoffe und die Wochenstatistik.
- Lebensmittel lassen sich suchen, manuell erfassen, als Vorlage speichern, per Barcode abrufen oder lokal per Foto schätzen.
- Gastmodus, Supabase-Konten und Adminbereich sind enthalten.
- Die Fotoanalyse läuft in unterstützten Browsern im Hintergrund. Suchindex und wiederverwendeter Bildspeicher entlasten die Oberfläche.
- Dialoge und Hintergrund blenden sich gemeinsam aus. Lokale Zugangsdaten und Build-Dateien sind von Git ausgeschlossen.
