# So erstellen Sie die ZIP-Datei für die Auslieferung

## Notwendige Dateien

Die ZIP-Datei sollte folgende Struktur haben:

```
notion-clone/
├── backend/
│   ├── server.py
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── .env.example
│   └── uploads/
│       └── .gitkeep
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── yarn.lock
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── .env.example
│   ├── nginx.conf
│   └── ... (alle anderen Frontend-Dateien)
├── docker-compose.yml
├── install.sh
├── backup.sh
├── INSTALLATION.md
├── QUICKSTART.md
└── README_PACKAGE.md (diese Datei)
```

## Befehle zum Erstellen der ZIP

### Auf diesem Server:

```bash
cd /app

# Dateien die NICHT in die ZIP sollen (temporäre Dateien)
# - node_modules
# - build
# - __pycache__
# - .git
# - venv
# - .env (nur .env.example)

# ZIP erstellen (Linux/Mac)
zip -r notion-clone.zip \
  backend/ \
  frontend/ \
  docker-compose.yml \
  install.sh \
  backup.sh \
  INSTALLATION.md \
  QUICKSTART.md \
  README_PACKAGE.md \
  -x "*/node_modules/*" \
  -x "*/build/*" \
  -x "*/__pycache__/*" \
  -x "*/.git/*" \
  -x "*/venv/*" \
  -x "*/.env" \
  -x "*.pyc"

# Oder mit tar.gz (kleinere Datei)
tar -czf notion-clone.tar.gz \
  --exclude='node_modules' \
  --exclude='build' \
  --exclude='__pycache__' \
  --exclude='.git' \
  --exclude='venv' \
  --exclude='.env' \
  --exclude='*.pyc' \
  backend/ \
  frontend/ \
  docker-compose.yml \
  install.sh \
  backup.sh \
  INSTALLATION.md \
  QUICKSTART.md \
  README_PACKAGE.md
```

## Was der Kunde bekommt

1. **notion-clone.zip** oder **notion-clone.tar.gz**
2. **INSTALLATION.md** - Detaillierte Anleitung
3. **QUICKSTART.md** - Schnellstart in 3 Schritten

## Was der Kunde tun muss

1. Datei auf Server hochladen
2. Entpacken: `unzip notion-clone.zip` oder `tar -xzf notion-clone.tar.gz`
3. Ausführen: `cd notion-clone && ./install.sh`
4. Fertig!

## Hinweise

- Docker und Docker Compose müssen installiert sein
- Ports 80 (Frontend) und 8001 (Backend) müssen frei sein
- Mindestens 2GB RAM empfohlen
