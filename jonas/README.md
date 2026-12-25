# Jonas-Seite verschlüsseln

GitHub Pages bietet keinen serverseitigen Passwortschutz. Dieses Setup verschlüsselt die komplette HTML-Datei vor der Veröffentlichung mit AES-256-GCM; im Pages-Verzeichnis liegt danach nur noch der Chiffretext. Das Passwort wird lokal abgefragt und weder gespeichert noch veröffentlicht.

Voraussetzung ist eine installierte Node.js-LTS-Version. Prüfe im Terminal mit `node --version`, dass der echte Node.js-Laufzeitbefehl gefunden wird.

Einmalig vor dem Veröffentlichen aus dem Repository-Stammverzeichnis ausführen:

```powershell
node scripts\encrypt-jonas.mjs
```

Zum späteren Bearbeiten zuerst lokal entschlüsseln, `jonas\source.html` ändern und anschließend erneut verschlüsseln:

```powershell
node scripts\encrypt-jonas.mjs --decrypt
node scripts\encrypt-jonas.mjs
```

`source.html` wird ignoriert und darf nicht veröffentlicht werden. Die Verschlüsselung schützt neue Pages-Auslieferungen; frühere Klartextversionen in der Git-Historie bleiben davon unberührt.
