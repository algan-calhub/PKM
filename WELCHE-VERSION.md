# Notion-Clone - Installations-Vergleich

Es gibt **zwei Installationspakete** zur Auswahl:

## 📦 Paket-Übersicht

| Feature | Docker Version | Native Version |
|---------|---------------|----------------|
| **Dateiname** | `notion-clone.zip` | `notion-clone-native.zip` |
| **Größe** | 371KB | 371KB |
| **Voraussetzungen** | Docker + Docker Compose | Root-Zugriff + Linux |
| **Installation** | `./install.sh` | `sudo ./install-native.sh` |
| **Dauer** | 3-5 Minuten | 5-10 Minuten |
| **Automatisch installiert** | Nichts (Docker muss vorhanden sein) | Python, Node.js, MongoDB, Nginx |
| **Isolation** | Ja (Container) | Nein (direkt auf System) |
| **Performance** | Gut | Besser |
| **Wartung** | `docker-compose` Befehle | `systemctl` Befehle |
| **Updates** | Einfach (neu bauen) | Manueller |
| **Backups** | `./backup.sh` | `/usr/local/bin/notion-backup` |

## 🐳 Docker Version

### Vorteile
- ✅ Einfach zu installieren
- ✅ Isoliert vom System
- ✅ Funktioniert auf jedem OS mit Docker
- ✅ Einfache Updates
- ✅ Keine System-Abhängigkeiten

### Nachteile
- ❌ Docker muss installiert sein
- ❌ Mehr Ressourcen (Container-Overhead)
- ❌ Komplexere Architektur

### Wann nutzen?
- Wenn Docker bereits läuft
- Für Test-/Entwicklungsumgebungen
- Wenn Isolation wichtig ist
- Wenn mehrere Versionen parallel laufen sollen

### Installation
```bash
unzip notion-clone.zip
cd notion-clone
./install.sh
```

## 🖥️ Native Version

### Vorteile
- ✅ Bessere Performance
- ✅ Direkter System-Zugriff
- ✅ Weniger Ressourcen
- ✅ Einfachere Logs (systemd)
- ✅ Standardmäßige Linux-Tools

### Nachteile
- ❌ Installiert viele Pakete auf System
- ❌ Komplexere Updates
- ❌ Nur für Linux
- ❌ Root-Zugriff erforderlich

### Wann nutzen?
- Für Produktions-Server
- Wenn Docker nicht gewünscht ist
- Für maximale Performance
- Auf dedizierten Servern

### Installation
```bash
unzip notion-clone-native.zip
cd notion-clone-native
sudo ./install-native.sh
```

## 🔄 Vergleich: Alltagsaufgaben

### Logs anzeigen

**Docker:**
```bash
docker-compose logs -f
docker-compose logs backend
docker-compose logs frontend
```

**Native:**
```bash
journalctl -u notion-backend -f
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### Services neu starten

**Docker:**
```bash
docker-compose restart
docker-compose restart backend
docker-compose restart frontend
```

**Native:**
```bash
systemctl restart notion-backend
systemctl restart nginx
systemctl restart mongod
```

### Backup erstellen

**Docker:**
```bash
./backup.sh
```

**Native:**
```bash
/usr/local/bin/notion-backup
```

### Status prüfen

**Docker:**
```bash
docker-compose ps
docker-compose logs --tail=50
```

**Native:**
```bash
systemctl status notion-backend
systemctl status nginx
systemctl status mongod
```

## 💡 Empfehlung

### Für Produktions-Server
→ **Native Version** (notion-clone-native.zip)
- Bessere Performance
- Weniger Overhead
- Standard Linux-Tools

### Für Entwicklung/Tests
→ **Docker Version** (notion-clone.zip)
- Schnellere Installation
- Einfacher zu entfernen
- Isoliert

### Für Shared Hosting
→ Eventuell keine der beiden möglich
- Prüfen Sie ob Root-Zugriff vorhanden
- Prüfen Sie ob Docker erlaubt ist

## 📥 Download

Beide Pakete sind verfügbar:
- `/app/notion-clone.zip` - Docker Version
- `/app/notion-clone-native.zip` - Native Version

## 🆘 Probleme?

### Docker Version
Siehe `INSTALLATION.md`

### Native Version
Siehe `INSTALLATION-NATIVE.md`

---

**Frage:** Welche Version soll ich nehmen?

**Antwort:** 
- **Produktions-Server ohne Docker?** → Native
- **Docker bereits installiert?** → Docker
- **Maximale Performance?** → Native
- **Einfachste Installation?** → Docker
- **Unsicher?** → Docker (kann leichter entfernt werden)
