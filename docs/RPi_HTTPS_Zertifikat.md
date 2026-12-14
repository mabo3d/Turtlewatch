# RPi-HTTPS-Zertifikat für Turtlewatch

Dieser Schritt wird vor der iPad-PWA-Abnahme durchgeführt. Der Raspberry Pi soll unter beiden Namen erreichbar sein:

```text
https://turtlewatch.local:8765
https://192.168.0.70:8765
```

## Anforderungen

- Das Serverzertifikat enthält als Subject Alternative Names mindestens `turtlewatch.local` und `192.168.0.70`.
- Die lokale Zertifizierungsstelle wird einmalig auf dem iPad installiert und unter **Einstellungen > Allgemein > Info > Zertifikatvertrauenseinstellungen** vollständig aktiviert.
- Private Schlüssel werden nicht in GitHub, im ZIP-Archiv oder in der PWA gespeichert.
- Zertifikate und Schlüssel liegen ausschließlich auf dem RPi und werden in einer lokalen Sicherung geschützt.
- Erneuerung erfolgt vor Ablauf oder nach Änderung von Hostname/IP; normale App-Updates benötigen keine erneute iPad-Installation.

## Geplanter Ablauf auf dem RPi

1. RPi-Hostname auf `turtlewatch` setzen und mDNS/Avahi aktivieren.
2. Eine lokale CA und ein Serverzertifikat mit SAN für Hostname und IP erzeugen.
3. CA-Zertifikat geschützt auf das iPad übertragen und dort als vertrauenswürdig aktivieren.
4. FastAPI/Uvicorn ausschließlich über HTTPS auf Port `8765` starten.
5. Safari-Aufruf über `https://turtlewatch.local:8765` prüfen.
6. PWA-Installation über **Teilen > Zum Home-Bildschirm** prüfen.
7. Service Worker, verschlüsselten Gerätespeicher und Flugmodus testen.

Die konkreten OpenSSL-/Uvicorn-Befehle werden erst im RPi-Arbeitsschritt mit dem tatsächlichen Dienstkonto und den realen Zertifikatspfaden festgelegt. Selbstsignierte Zertifikate sind hier nur für das abgeschottete lokale Netz vorgesehen.

