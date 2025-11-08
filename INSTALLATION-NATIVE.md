# Notion-Clone - Native Installation (Ohne Docker)

Direkte Installation auf Linux-Servern ohne Docker.

## ✅ Unterstützte Betriebssysteme

- Ubuntu 20.04 / 22.04
- Debian 10 / 11
- CentOS 7 / 8
- RHEL 7 / 8
- Fedora 35+

## 📋 Voraussetzungen

- Root-Zugriff (sudo)
- Mindestens 2GB RAM
- 10GB Festplattenspeicher
- Internetverbindung für Installation

## 🚀 Installation

### Schritt 1: Dateien hochladen

```bash
# ZIP auf Server hochladen (z.B. via scp)
scp notion-clone-native.zip root@your-server:/root/

# Auf Server einloggen
ssh root@your-server
```

### Schritt 2: Entpacken

```bash
cd /root
unzip notion-clone-native.zip
cd notion-clone-native
```

### Schritt 3: Installation ausführen

```bash
sudo ./install-native.sh
```

Das Script fragt Sie nach:
- **Domain/IP**: z.B. `example.com` oder `192.168.1.100` (Standard: localhost)
- **Port**: z.B. `80` oder `8080` (Standard: 80)

### Was wird installiert?

Das Script installiert automatisch:
1. ✅ Python 3.10
2. ✅ Node.js 18 + Yarn
3. ✅ MongoDB 6.0
4. ✅ Nginx
5. ✅ Backend als systemd Service
6. ✅ Frontend (Production Build)
7. ✅ Automatische Backups (täglich 2 Uhr)

**Installation dauert ca. 5-10 Minuten.**

## 🎯 Nach der Installation

Die Anwendung läuft auf:
```
http://IHRE-DOMAIN:PORT
```

### Erster Login

1. Öffnen Sie die URL im Browser
2. Klicken Sie auf **"Registrieren"**
3. Erstellen Sie Ihr Konto
4. Fertig!

## 🛠️ Verwaltung

### Services verwalten

```bash
# Backend
systemctl status notion-backend      # Status anzeigen
systemctl start notion-backend       # Starten
systemctl stop notion-backend        # Stoppen
systemctl restart notion-backend     # Neu starten

# Nginx (Frontend)
systemctl status nginx
systemctl restart nginx

# MongoDB
systemctl status mongod
systemctl restart mongod
```

### Logs anzeigen

```bash
# Backend Logs (Live)
journalctl -u notion-backend -f

# Backend Logs (letzte 100 Zeilen)
journalctl -u notion-backend -n 100

# Nginx Access Logs
tail -f /var/log/nginx/access.log

# Nginx Error Logs
tail -f /var/log/nginx/error.log

# MongoDB Logs
tail -f /var/log/mongodb/mongod.log
```

### Backups

```bash
# Manuelles Backup
/usr/local/bin/notion-backup

# Backups finden
ls -lh /opt/notion-clone-backups/

# Backup wiederherstellen
tar -xzf /opt/notion-clone-backups/notion-backup-DATUM.tar.gz
mongorestore --db notion_clone notion-backup-DATUM/notion_clone/
```

**Automatisches Backup:** Täglich um 2 Uhr nachts via Cron

## 🔧 Konfiguration

### Dateien und Pfade

```
/opt/notion-clone/              # Installation
├── backend/                    # Backend
│   ├── server.py
│   ├── venv/                   # Python Virtual Environment
│   ├── .env                    # Backend Konfiguration
│   └── uploads/                # Hochgeladene Dateien
└── frontend/                   # Frontend
    └── build/                  # Production Build

/etc/nginx/sites-available/notion-clone    # Nginx Config
/etc/systemd/system/notion-backend.service # Backend Service
/var/log/notion-clone/                     # Log-Dateien
/opt/notion-clone-backups/                 # Backups
```

### Backend (.env)

```bash
# Bearbeiten
nano /opt/notion-clone/backend/.env

# Nach Änderungen neu starten
systemctl restart notion-backend
```

### Frontend URL ändern

```bash
# Frontend neu bauen
cd /opt/notion-clone/frontend
nano .env  # REACT_APP_BACKEND_URL ändern
yarn build

# Nginx neu laden
systemctl reload nginx
```

### Port ändern

```bash
# Nginx Config bearbeiten
nano /etc/nginx/sites-available/notion-clone

# "listen 80;" zu gewünschtem Port ändern
# z.B. "listen 8080;"

# Firewall aktualisieren
ufw allow 8080/tcp  # Ubuntu/Debian
# oder
firewall-cmd --permanent --add-port=8080/tcp  # CentOS/RHEL
firewall-cmd --reload

# Nginx neu starten
systemctl restart nginx
```

## 🔄 Updates

```bash
# 1. Backup erstellen
/usr/local/bin/notion-backup

# 2. Services stoppen
systemctl stop notion-backend
systemctl stop nginx

# 3. Neue Dateien hochladen und entpacken
unzip -o notion-clone-native-new.zip

# 4. Backend aktualisieren
cd /opt/notion-clone/backend
source venv/bin/activate
pip install -r requirements.txt

# 5. Frontend neu bauen
cd /opt/notion-clone/frontend
yarn install
yarn build

# 6. Services starten
systemctl start notion-backend
systemctl start nginx
```

## 🗑️ Deinstallation

```bash
# Services stoppen und deaktivieren
systemctl stop notion-backend nginx mongod
systemctl disable notion-backend

# Dateien löschen
rm -rf /opt/notion-clone
rm -f /etc/nginx/sites-available/notion-clone
rm -f /etc/nginx/sites-enabled/notion-clone
rm -f /etc/systemd/system/notion-backend.service
rm -f /usr/local/bin/notion-backup

# Optional: MongoDB entfernen
apt-get remove --purge mongodb-org  # Ubuntu/Debian
yum remove mongodb-org               # CentOS/RHEL

# Benutzer löschen
userdel -r notion
```

## 🐛 Troubleshooting

### Problem: Backend startet nicht

```bash
# Logs prüfen
journalctl -u notion-backend -n 50

# Häufige Ursachen:
# 1. MongoDB läuft nicht
systemctl status mongod
systemctl start mongod

# 2. Port bereits belegt
netstat -tulpn | grep 8001

# 3. Berechtigungen
chown -R notion:notion /opt/notion-clone/backend
```

### Problem: Nginx Error 502

```bash
# Backend läuft nicht
systemctl status notion-backend
systemctl start notion-backend

# Nginx Logs prüfen
tail -f /var/log/nginx/error.log
```

### Problem: MongoDB Connection Error

```bash
# MongoDB Status
systemctl status mongod

# MongoDB Logs
tail -f /var/log/mongodb/mongod.log

# MongoDB neu starten
systemctl restart mongod
```

### Problem: Port 80 belegt

```bash
# Prüfen was Port 80 nutzt
netstat -tulpn | grep :80

# Anderen Port verwenden (siehe "Port ändern")
```

## 🔒 Sicherheit

### Produktions-Checkliste

- [ ] MongoDB Passwort ändern in `/opt/notion-clone/backend/.env`
- [ ] Firewall aktiviert und konfiguriert
- [ ] HTTPS einrichten (siehe unten)
- [ ] SSH Key-basierte Authentifizierung
- [ ] Automatische Updates aktivieren
- [ ] Regelmäßige Backups prüfen

### HTTPS mit Let's Encrypt

```bash
# Certbot installieren
apt install certbot python3-certbot-nginx  # Ubuntu/Debian
yum install certbot python3-certbot-nginx  # CentOS/RHEL

# Zertifikat erstellen
certbot --nginx -d ihre-domain.com

# Automatische Renewal ist bereits eingerichtet
```

## 📊 Performance-Optimierung

### Für mehr Traffic

```bash
# Backend: Mehr Worker
nano /etc/systemd/system/notion-backend.service

# ExecStart ändern zu:
ExecStart=/opt/notion-clone/backend/venv/bin/uvicorn server:app \
  --host 0.0.0.0 --port 8001 \
  --workers 4

# Nginx: Worker Processes
nano /etc/nginx/nginx.conf

# worker_processes auf CPU-Kerne setzen (z.B. 4)
```

### MongoDB Performance

```bash
# Mehr RAM für MongoDB
nano /etc/mongod.conf

# Unter storage:
storage:
  wiredTiger:
    engineConfig:
      cacheSizeGB: 2  # Erhöhen basierend auf RAM
```

## 📞 Support

Bei Problemen:
1. Logs prüfen (siehe "Logs anzeigen")
2. Services-Status prüfen
3. Troubleshooting-Sektion durchgehen

---

**Version:** 1.0.0  
**Installationstyp:** Native (Ohne Docker)
