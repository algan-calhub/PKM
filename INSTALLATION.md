# Notion-Clone - Installationsanleitung

Eine selbst-hostbare Notion-Alternative mit allen wichtigen Features.

## 🚀 Features

- ✅ Notion-ähnliches UI/UX Design
- ✅ Verschiedene Block-Typen (Text, Überschriften, Listen, Tabellen, Code, etc.)
- ✅ Nummerierte Listen mit verschiedenen Stilen (1,2,3 | a,b,c | A,B,C | i,ii,iii | I,II,III)
- ✅ Text-Formatierung (Fett, Kursiv, Unterstrichen, Markiert)
- ✅ Datenbank-Ansichten (Tabelle, Board, Liste, Galerie, Timeline, Kalender)
- ✅ Hierarchische Projekte, Ordner und Seiten
- ✅ Versions-Historie
- ✅ Papierkorb mit 30-Tage Auto-Löschung
- ✅ Export (Markdown, PDF)
- ✅ Drag & Drop
- ✅ Code-Blöcke mit Syntax-Highlighting (21 Sprachen)
- ✅ Tabellen mit Design-Einstellungen
- ✅ Datei-Upload (Bilder, Videos, Dateien)

## 📋 Voraussetzungen

- Linux/Mac/Windows Server
- Docker >= 20.10
- Docker Compose >= 2.0
- Mindestens 2GB RAM
- 10GB Festplattenspeicher

## 🔧 Installation

### Schritt 1: Dateien entpacken

```bash
unzip notion-clone.zip
cd notion-clone
```

### Schritt 2: Automatische Installation

```bash
chmod +x install.sh
./install.sh
```

Das Installationsskript wird Sie nach folgenden Informationen fragen:
- Domain/IP-Adresse (z.B. `example.com` oder `192.168.1.100`)
- Port (Standard: 80)

### Schritt 3: Fertig!

Die Anwendung läuft jetzt auf:
```
http://IHRE-DOMAIN:PORT
```

## 🔐 Erster Login

1. Öffnen Sie die URL im Browser
2. Klicken Sie auf **"Registrieren"**
3. Erstellen Sie Ihr Benutzerkonto:
   - Benutzername
   - E-Mail
   - Passwort
4. Fertig! Sie können jetzt Seiten erstellen.

## 📖 Manuelle Installation (Ohne Docker)

### Backend Setup

```bash
cd backend

# Virtual Environment erstellen
python3 -m venv venv
source venv/bin/activate  # Linux/Mac
# oder
venv\Scripts\activate  # Windows

# Dependencies installieren
pip install -r requirements.txt

# .env Datei erstellen
cp .env.example .env

# MongoDB starten (separat)
# Passen Sie MONGO_URL in .env an

# Server starten
uvicorn server:app --host 0.0.0.0 --port 8001
```

### Frontend Setup

```bash
cd frontend

# Dependencies installieren
yarn install

# .env Datei erstellen
cp .env.example .env

# Backend URL anpassen
# REACT_APP_BACKEND_URL=http://localhost:8001

# Production Build
yarn build

# Mit einem Webserver (z.B. nginx) servieren
```

## 🛠️ Verwaltung

### Logs anzeigen
```bash
docker-compose logs -f
```

### Anwendung stoppen
```bash
docker-compose stop
```

### Anwendung starten
```bash
docker-compose start
```

### Anwendung neu starten
```bash
docker-compose restart
```

### Anwendung herunterfahren (inkl. Container)
```bash
docker-compose down
```

### Komplette Neuinstallation
```bash
docker-compose down -v  # Löscht auch Volumes (DATEN GEHEN VERLOREN!)
./install.sh
```

## 🔄 Updates

```bash
# Alte Version stoppen
docker-compose down

# Neue Dateien entpacken (überschreibt alte)
unzip -o notion-clone-new.zip

# Neu bauen und starten
docker-compose build
docker-compose up -d
```

## 💾 Backup

### Datenbank sichern
```bash
# MongoDB Backup
docker exec notion-clone-mongodb mongodump \
  --uri="mongodb://admin:changeme123@localhost:27017/notion_clone?authSource=admin" \
  --out=/backup

# Backup vom Container kopieren
docker cp notion-clone-mongodb:/backup ./backup-$(date +%Y%m%d)
```

### Backup wiederherstellen
```bash
# Backup in Container kopieren
docker cp ./backup-DATUM notion-clone-mongodb:/backup

# Restore
docker exec notion-clone-mongodb mongorestore \
  --uri="mongodb://admin:changeme123@localhost:27017/notion_clone?authSource=admin" \
  /backup/notion_clone
```

## ⚙️ Konfiguration

### Backend (.env)

```env
# MongoDB Connection
MONGO_URL=mongodb://admin:changeme123@mongodb:27017/notion_clone?authSource=admin

# JWT Secret für Authentifizierung
SECRET_KEY=ihr-sicherer-secret-key

# App Settings
APP_NAME=Notion Clone
DEBUG=False
```

### Frontend (.env)

```env
# Backend API URL
REACT_APP_BACKEND_URL=http://your-domain.com
```

### Port ändern

Bearbeiten Sie `docker-compose.yml`:
```yaml
frontend:
  ports:
    - "8080:80"  # Ändere 8080 zu gewünschtem Port
```

## 🐛 Troubleshooting

### Problem: "Port already in use"

```bash
# Prüfen welcher Prozess den Port nutzt
sudo lsof -i :80

# Docker neu starten
docker-compose down
docker-compose up -d
```

### Problem: Backend antwortet nicht

```bash
# Backend Logs prüfen
docker-compose logs backend

# Backend Container neu starten
docker-compose restart backend
```

### Problem: MongoDB Connection Error

```bash
# MongoDB Logs prüfen
docker-compose logs mongodb

# MongoDB neu starten
docker-compose restart mongodb
```

### Problem: Frontend zeigt leere Seite

```bash
# Browser Cache leeren (Ctrl+Shift+R)
# Frontend neu bauen
docker-compose build frontend
docker-compose restart frontend
```

## 🔒 Sicherheit

### Produktions-Empfehlungen

1. **Ändern Sie das MongoDB Passwort** in `docker-compose.yml`
2. **Generieren Sie einen neuen SECRET_KEY** in `backend/.env`
3. **Verwenden Sie HTTPS** (z.B. mit Let's Encrypt + nginx)
4. **Aktivieren Sie Firewall** (nur notwendige Ports öffnen)
5. **Regelmäßige Backups** einrichten

### HTTPS mit Let's Encrypt

```bash
# Certbot installieren
sudo apt install certbot python3-certbot-nginx

# Zertifikat erstellen
sudo certbot --nginx -d your-domain.com

# Auto-Renewal ist automatisch konfiguriert
```

## 📊 System-Anforderungen

### Minimale Anforderungen
- CPU: 1 Core
- RAM: 2GB
- Disk: 10GB
- OS: Linux/Mac/Windows mit Docker

### Empfohlene Anforderungen
- CPU: 2+ Cores
- RAM: 4GB+
- Disk: 50GB+ (je nach Datenmenge)
- SSD für bessere Performance

## 🆘 Support

Bei Problemen:
1. Prüfen Sie die Logs: `docker-compose logs -f`
2. Prüfen Sie die Troubleshooting-Sektion oben
3. Stellen Sie sicher, dass alle Services laufen: `docker-compose ps`

## 📝 Tastenkombinationen

### Text-Formatierung
- **Ctrl+B** (Cmd+B): Fett
- **Ctrl+I** (Cmd+I): Kursiv
- **Ctrl+U** (Cmd+U): Unterstrichen
- **Ctrl+H** (Cmd+H): Markiert (gelb)

### Navigation
- **Shift+Enter**: Neuer Block erstellen

### Block-Aktionen
- Hover über Block → **⋮⋮ ⋯** erscheint links
- Klick auf **⋯** → Block-Typ ändern oder löschen

## 📄 Lizenz

Proprietäre Software - Alle Rechte vorbehalten

---

**Version:** 1.0.0  
**Datum:** $(date +%Y-%m-%d)
