# DOOM im Browser

[Spielen (OAuth-Anmeldung)](https://doom.b.eumel.de/) · [Alle Cheatcodes](CHEAT.md) · [Docker-Builds](https://github.com/eumelnet/doom/actions/workflows/docker.yml)

Diese Browserfassung lädt die drei Episoden der registrierten DOOM-Version aus deiner `DOOM.WAD`. Die JavaScript-Engine basiert auf [@reinbert/doom-ts](https://www.npmjs.com/package/@reinbert/doom-ts). Grafik, Soundeffekte und Musik laufen im Browser. Ein DOS-Emulator ist nicht erforderlich.

**Die Spieldaten sind weder im Repository noch im Container-Image enthalten.** Du brauchst eine eigene `DOOM.WAD`. Der Browser lädt diese Datei beim Spielstart vollständig vom Webserver.

## Lokal spielen

Du brauchst Python 3 und einen aktuellen Browser. Lege die WAD wie folgt neben dem geklonten Repository ab. Unter Linux ist die Großschreibung wichtig.

```text
Arbeitsverzeichnis/
├── DOOM/
│   └── DOOM.WAD
└── doom/             # dieses Repository
    ├── start.py
    ├── index.html
    └── browser.js
```

Im Repository `python3 start.py` ausführen. Dann [http://127.0.0.1:8080/](http://127.0.0.1:8080/) öffnen, Episode und Schwierigkeit wählen und **Spiel starten** anklicken. Das fertige `browser.js` ist eingecheckt. Zum Beenden des Servers `Strg+C` drücken.

## Steuerung

| Taste | Aktion |
| --- | --- |
| `↑` / `↓` | Vorwärts / rückwärts |
| `←` / `→` | Drehen |
| `,` / `.` | Seitwärts bewegen |
| `Umschalt` | Rennen |
| `Strg` links | Schießen |
| `Leertaste` | Türen öffnen und Schalter betätigen |
| `1` bis `7` | Waffe wählen |
| `Tab` | Karte öffnen oder schließen |
| `Esc` | Spielmenü |

Wenn die Tastatur nicht reagiert, ins Spielfeld klicken. [CHEAT.md](CHEAT.md) enthält alle Codes für Ausrüstung, Power-ups, Karten, Level und Musik.

## Docker

Mit der oben gezeigten Verzeichnisstruktur im Repository ausführen:

```bash
docker run --rm --name doom-web \
  -p 127.0.0.1:8080:8080 \
  --mount "type=bind,src=$(realpath ../DOOM/DOOM.WAD),dst=/usr/share/nginx/html/DOOM.WAD,readonly" \
  ghcr.io/eumelnet/doom:v1.0.0
```

Die Datei muss für den Nginx-Prozess im Container lesbar sein. Das Spiel ist unter [http://127.0.0.1:8080/](http://127.0.0.1:8080/) erreichbar.

## Kubernetes mit Helm

**Zusätzlich zum Image erforderlich:** `DOOM.WAD`. Für den automatischen Start auf `https://doom.b.eumel.de` liest ein Init-Container die Originaldaten aus dem privaten Repository [spiele-data](https://github.com/eumelnet/spiele-data). Er prüft SHA-256, ergänzt fehlende Dateien im PVC `doom-data` und bricht bei abweichenden Dateien ab. Der Webserver hat nur Lesezugriff auf die Daten.

Im Checkout von `spiele-data` einmal pro Cluster [Namespace und Secret einrichten](https://github.com/eumelnet/spiele-data#neuer-cluster). Dann im selben Checkout:

```sh
sh deploy.sh doom
kubectl -n spiele rollout status deployment/doom-web
```

Das Skript verwendet `webapp` 0.2.0 mit `common.yaml` und `helm/doom.yaml`. Es setzt `local-path`, nginx-Ingress, OAuth und den ClusterIssuer `letsencrypt` voraus. Das [bisherige Manifest](k8s/deployment.yaml) bleibt als Alternative für manuell befüllte PVCs. Nicht parallel zum Helm-Release anwenden.

## Entwicklung und Releases

`game.js` verbindet die Engine mit der Oberfläche in `index.html`. `synth.js` erzeugt die Instrumente für die Musik über Web Audio. Nach Änderungen am JavaScript mit Node.js 24 das Browser-Bundle neu erstellen:

```bash
npm ci
npm run build
python3 start.py
```

`browser.js` wird von esbuild erzeugt. Änderungen an den Quellen zusammen mit dem aktualisierten Bundle einchecken. Für einen kurzen Funktionstest das erste Level regulär beenden und über die Statistik ins zweite wechseln. Ein Sprung per `IDCLEV12` überspringt genau diesen Übergang.

Die [GitHub Action](.github/workflows/docker.yml) baut bei Pull Requests und manuellen Starts das Image zur Prüfung. Pushes auf `main`, `master` oder Tags mit Präfix `v` veröffentlichen Images auf GHCR. Der Standardbranch erhält `latest`, ein Git-Tag wie `v1.0.0` den gleichnamigen Image-Tag.

Für ein Release die Versionskennung der Skript-URL in `index.html` und den Image-Tag in `k8s/deployment.yaml` gemeinsam aktualisieren. Nach dem Push des Tags den erfolgreichen Build abwarten und das Manifest wie oben anwenden. Die Versionskennung erscheint im Spielkopf und sorgt dafür, dass der Browser das neue Skript lädt.
