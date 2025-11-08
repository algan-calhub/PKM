#!/bin/bash

# Notion-Clone Installation Script
# Dieses Script installiert die Anwendung auf einem Server

set -e

echo "======================================"
echo "Notion-Clone Installation"
echo "======================================"
echo ""

# Farben für Output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Funktion für farbige Ausgabe
print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}ℹ $1${NC}"
}

# Prüfe ob Docker installiert ist
if ! command -v docker &> /dev/null; then
    print_error "Docker ist nicht installiert!"
    echo "Bitte installieren Sie Docker: https://docs.docker.com/get-docker/"
    exit 1
fi
print_success "Docker ist installiert"

# Prüfe ob Docker Compose installiert ist
if ! command -v docker-compose &> /dev/null; then
    print_error "Docker Compose ist nicht installiert!"
    echo "Bitte installieren Sie Docker Compose: https://docs.docker.com/compose/install/"
    exit 1
fi
print_success "Docker Compose ist installiert"

# Erstelle .env Dateien falls nicht vorhanden
echo ""
print_info "Erstelle Konfigurationsdateien..."

# Backend .env
if [ ! -f "backend/.env" ]; then
    cp backend/.env.example backend/.env
    print_success "backend/.env erstellt"
else
    print_info "backend/.env existiert bereits"
fi

# Frontend .env
if [ ! -f "frontend/.env" ]; then
    cp frontend/.env.example frontend/.env
    print_success "frontend/.env erstellt"
else
    print_info "frontend/.env existiert bereits"
fi

# Frage nach Domain/Port
echo ""
read -p "Auf welcher Domain/IP läuft die Anwendung? (z.B. localhost oder example.com): " DOMAIN
read -p "Welcher Port soll verwendet werden? (Standard: 80): " PORT
PORT=${PORT:-80}

# Aktualisiere Backend URL in frontend/.env
sed -i "s|REACT_APP_BACKEND_URL=.*|REACT_APP_BACKEND_URL=http://${DOMAIN}:${PORT}|g" frontend/.env
print_success "Backend URL konfiguriert: http://${DOMAIN}:${PORT}"

# MongoDB Secret Key generieren
MONGO_SECRET=$(openssl rand -base64 32)
sed -i "s|SECRET_KEY=.*|SECRET_KEY=${MONGO_SECRET}|g" backend/.env
print_success "Secret Key generiert"

echo ""
print_info "Starte Installation mit Docker Compose..."
echo ""

# Docker Compose Build und Start
docker-compose down 2>/dev/null || true
docker-compose build
docker-compose up -d

echo ""
print_success "Installation abgeschlossen!"
echo ""
echo "======================================"
echo "Die Anwendung läuft jetzt auf:"
echo "http://${DOMAIN}:${PORT}"
echo "======================================"
echo ""
print_info "Nützliche Befehle:"
echo "  docker-compose logs -f          # Logs anzeigen"
echo "  docker-compose stop             # Anwendung stoppen"
echo "  docker-compose start            # Anwendung starten"
echo "  docker-compose restart          # Anwendung neu starten"
echo "  docker-compose down             # Alles herunterfahren"
echo ""
print_info "Erste Schritte:"
echo "  1. Öffnen Sie http://${DOMAIN}:${PORT} im Browser"
echo "  2. Klicken Sie auf 'Registrieren'"
echo "  3. Erstellen Sie Ihr erstes Konto"
echo ""
