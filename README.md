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

## Kubernetes

[k8s/deployment.yaml](k8s/deployment.yaml) definiert den Namespace `spiele`, den PVC `doom-data`, das Deployment `doom-web`, einen ClusterIP-Service und den Ingress `doom.b.eumel.de`.

Das Manifest ist auf den bestehenden Cluster zugeschnitten: StorageClass `local-path`, Ingress-Klasse `nginx`, cert-manager mit ClusterIssuer `letsencrypt` und OAuth über `oauth.b.eumel.de`. Für andere Cluster diese Werte und die Domain anpassen. Der Zugriffsschutz muss auch `/DOOM.WAD` abdecken.

**Erstinstallation:** Vor dem Start des Web-Pods die Datei `DOOM.WAD` im Stammverzeichnis des PVC `doom-data` bereitstellen. Das Deployment bindet sie als einzelne Datei per `subPath` schreibgeschützt ein. Bei einem neuen Cluster zuerst Namespace und PVC aus den ersten beiden YAML-Dokumenten anlegen und das Volume über einen temporären Pod befüllen.

**Deployment aktualisieren:** Bei vorhandenem, befülltem PVC im Repository ausführen:

```bash
kubectl apply -f k8s/deployment.yaml
kubectl -n spiele rollout status deployment/doom-web
kubectl -n spiele get pods,svc,ingress,pvc
```

Für einen lokalen Test ohne Ingress: `kubectl -n spiele port-forward svc/doom-web 8080:80`.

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
