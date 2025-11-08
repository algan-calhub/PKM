#!/bin/bash

# Notion-Clone Native Installation Script
# Installiert direkt auf dem Server ohne Docker

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_success() { echo -e "${GREEN}✓ $1${NC}"; }
print_error() { echo -e "${RED}✗ $1${NC}"; }
print_info() { echo -e "${YELLOW}ℹ $1${NC}"; }
print_header() { echo -e "${BLUE}==== $1 ====${NC}"; }

INSTALL_DIR="/opt/notion-clone"
BACKEND_USER="notion"
DOMAIN="localhost"
PORT="80"

echo ""
print_header "Notion-Clone Native Installation"
echo ""

# Prüfe Root-Rechte
if [ "$EUID" -ne 0 ]; then 
    print_error "Bitte als root ausführen (sudo ./install-native.sh)"
    exit 1
fi

# Frage Benutzer
read -p "Auf welcher Domain/IP läuft die Anwendung? (Standard: localhost): " input_domain
DOMAIN=${input_domain:-localhost}

read -p "Welcher Port für das Frontend? (Standard: 80): " input_port
PORT=${input_port:-80}

print_header "1. System-Updates und Dependencies"

# Detect OS
if [ -f /etc/os-release ]; then
    . /etc/os-release
    OS=$ID
else
    print_error "Konnte OS nicht erkennen"
    exit 1
fi

# Install based on OS
if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
    apt-get update
    apt-get install -y curl wget gnupg2 software-properties-common
    
    # Python 3.10
    apt-get install -y python3.10 python3.10-venv python3-pip
    
    # Node.js 18
    curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
    apt-get install -y nodejs
    
    # Yarn
    npm install -g yarn
    
    # MongoDB
    wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | apt-key add -
    echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu $(lsb_release -cs)/mongodb-org/6.0 multiverse" | tee /etc/apt/sources.list.d/mongodb-org-6.0.list
    apt-get update
    apt-get install -y mongodb-org
    
    # Nginx
    apt-get install -y nginx
    
elif [ "$OS" = "centos" ] || [ "$OS" = "rhel" ] || [ "$OS" = "fedora" ]; then
    yum install -y curl wget
    
    # Python 3.10
    yum install -y python310 python310-pip
    
    # Node.js 18
    curl -fsSL https://rpm.nodesource.com/setup_18.x | bash -
    yum install -y nodejs
    
    # Yarn
    npm install -g yarn
    
    # MongoDB
    cat > /etc/yum.repos.d/mongodb-org-6.0.repo << EOF
[mongodb-org-6.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/redhat/\$releasever/mongodb-org/6.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://www.mongodb.org/static/pgp/server-6.0.asc
EOF
    yum install -y mongodb-org
    
    # Nginx
    yum install -y nginx
else
    print_error "Nicht unterstütztes OS: $OS"
    exit 1
fi

print_success "Dependencies installiert"

print_header "2. Benutzer und Verzeichnisse erstellen"

# Erstelle Benutzer
if ! id "$BACKEND_USER" &>/dev/null; then
    useradd -r -s /bin/bash -d /opt/notion-clone $BACKEND_USER
    print_success "Benutzer $BACKEND_USER erstellt"
fi

# Erstelle Verzeichnisse
mkdir -p $INSTALL_DIR
mkdir -p $INSTALL_DIR/backend/uploads
mkdir -p $INSTALL_DIR/frontend
mkdir -p /var/log/notion-clone

print_success "Verzeichnisse erstellt"

print_header "3. Backend Setup"

# Kopiere Backend-Dateien
cp -r ./backend/* $INSTALL_DIR/backend/
cd $INSTALL_DIR/backend

# Erstelle Virtual Environment
python3.10 -m venv venv
source venv/bin/activate

# Installiere Dependencies
pip install --upgrade pip
pip install -r requirements.txt

print_success "Backend Dependencies installiert"

# Erstelle .env
MONGO_SECRET=$(openssl rand -base64 32)
cat > .env << EOF
MONGO_URL=mongodb://localhost:27017/notion_clone
SECRET_KEY=${MONGO_SECRET}
APP_NAME=Notion Clone
DEBUG=False
EOF

print_success "Backend konfiguriert"

# Setze Berechtigungen
chown -R $BACKEND_USER:$BACKEND_USER $INSTALL_DIR/backend
chmod 600 $INSTALL_DIR/backend/.env

print_header "4. Frontend Build"

cd $INSTALL_DIR/frontend
cp -r ../../frontend/* .

# Erstelle .env
cat > .env << EOF
REACT_APP_BACKEND_URL=http://${DOMAIN}:${PORT}
EOF

# Build Frontend
yarn install
yarn build

print_success "Frontend gebaut"

print_header "5. MongoDB Setup"

# Start MongoDB
systemctl enable mongod
systemctl start mongod

# Warte auf MongoDB
sleep 5

# Erstelle Datenbank und Benutzer
mongo << EOF
use notion_clone
db.createUser({
  user: "notion_admin",
  pwd: "${MONGO_SECRET}",
  roles: [{ role: "readWrite", db: "notion_clone" }]
})
EOF

print_success "MongoDB konfiguriert"

print_header "6. Systemd Services erstellen"

# Backend Service
cat > /etc/systemd/system/notion-backend.service << EOF
[Unit]
Description=Notion Clone Backend
After=network.target mongod.service

[Service]
Type=simple
User=$BACKEND_USER
WorkingDirectory=$INSTALL_DIR/backend
Environment="PATH=$INSTALL_DIR/backend/venv/bin"
ExecStart=$INSTALL_DIR/backend/venv/bin/uvicorn server:app --host 0.0.0.0 --port 8001
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable notion-backend
systemctl start notion-backend

print_success "Backend Service gestartet"

print_header "7. Nginx Konfiguration"

# Nginx Config
cat > /etc/nginx/sites-available/notion-clone << EOF
server {
    listen ${PORT};
    server_name ${DOMAIN};

    root $INSTALL_DIR/frontend/build;
    index index.html;

    # Gzip
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;

    # API Proxy
    location /api/ {
        proxy_pass http://localhost:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    # SPA Routing
    location / {
        try_files \$uri \$uri/ /index.html;
        add_header Cache-Control "no-cache";
    }

    # Static Files
    location /static/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

# Enable site
if [ -d /etc/nginx/sites-enabled ]; then
    ln -sf /etc/nginx/sites-available/notion-clone /etc/nginx/sites-enabled/
fi

# Test nginx config
nginx -t

# Restart nginx
systemctl enable nginx
systemctl restart nginx

print_success "Nginx konfiguriert"

print_header "8. Firewall Konfiguration"

# UFW (Ubuntu/Debian)
if command -v ufw &> /dev/null; then
    ufw allow ${PORT}/tcp
    ufw allow 22/tcp  # SSH
    print_success "Firewall (UFW) konfiguriert"
fi

# FirewallD (CentOS/RHEL)
if command -v firewall-cmd &> /dev/null; then
    firewall-cmd --permanent --add-port=${PORT}/tcp
    firewall-cmd --permanent --add-service=ssh
    firewall-cmd --reload
    print_success "Firewall (FirewallD) konfiguriert"
fi

print_header "9. Backup-Script einrichten"

cp ./backup-native.sh /usr/local/bin/notion-backup
chmod +x /usr/local/bin/notion-backup

# Cron für tägliches Backup (2 Uhr nachts)
(crontab -l 2>/dev/null; echo "0 2 * * * /usr/local/bin/notion-backup") | crontab -

print_success "Backup-Script installiert"

print_header "Installation abgeschlossen!"
echo ""
echo "======================================"
echo "Die Anwendung läuft jetzt auf:"
echo "http://${DOMAIN}:${PORT}"
echo "======================================"
echo ""
print_info "Nützliche Befehle:"
echo "  systemctl status notion-backend     # Backend Status"
echo "  systemctl restart notion-backend    # Backend neu starten"
echo "  systemctl status nginx              # Nginx Status"
echo "  systemctl restart nginx             # Nginx neu starten"
echo "  journalctl -u notion-backend -f     # Backend Logs"
echo "  tail -f /var/log/nginx/access.log   # Nginx Access Logs"
echo "  tail -f /var/log/nginx/error.log    # Nginx Error Logs"
echo "  /usr/local/bin/notion-backup        # Manuelles Backup"
echo ""
print_info "Dateien:"
echo "  Installation: $INSTALL_DIR"
echo "  Backend: $INSTALL_DIR/backend"
echo "  Frontend: $INSTALL_DIR/frontend/build"
echo "  Logs: /var/log/notion-clone"
echo "  Uploads: $INSTALL_DIR/backend/uploads"
echo ""
print_success "Fertig! Öffnen Sie http://${DOMAIN}:${PORT} im Browser"
echo ""
