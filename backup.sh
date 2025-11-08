#!/bin/bash

# Backup Script für Notion-Clone
# Erstellt automatisch Backups der MongoDB Datenbank

BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d-%H%M%S)
BACKUP_NAME="notion-backup-${DATE}"

echo "======================================"
echo "Notion-Clone Backup"
echo "======================================"
echo ""

# Erstelle Backup-Verzeichnis
mkdir -p ${BACKUP_DIR}

echo "Erstelle Backup: ${BACKUP_NAME}"

# MongoDB Backup
docker exec notion-clone-mongodb mongodump \
  --uri="mongodb://admin:changeme123@localhost:27017/notion_clone?authSource=admin" \
  --out=/backup/${BACKUP_NAME}

# Kopiere Backup aus Container
docker cp notion-clone-mongodb:/backup/${BACKUP_NAME} ${BACKUP_DIR}/

# Komprimiere Backup
cd ${BACKUP_DIR}
tar -czf ${BACKUP_NAME}.tar.gz ${BACKUP_NAME}
rm -rf ${BACKUP_NAME}

echo ""
echo "✓ Backup erstellt: ${BACKUP_DIR}/${BACKUP_NAME}.tar.gz"
echo ""

# Alte Backups löschen (älter als 30 Tage)
find ${BACKUP_DIR} -name "notion-backup-*.tar.gz" -mtime +30 -delete
echo "✓ Alte Backups (>30 Tage) gelöscht"
echo ""
