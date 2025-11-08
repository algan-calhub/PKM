#!/bin/bash

# Native Backup Script für Notion-Clone

BACKUP_DIR="/opt/notion-clone-backups"
DATE=$(date +%Y%m%d-%H%M%S)
BACKUP_NAME="notion-backup-${DATE}"

mkdir -p ${BACKUP_DIR}

echo "Erstelle Backup: ${BACKUP_NAME}"

# MongoDB Backup
mongodump --db notion_clone --out ${BACKUP_DIR}/${BACKUP_NAME}

# Komprimiere
cd ${BACKUP_DIR}
tar -czf ${BACKUP_NAME}.tar.gz ${BACKUP_NAME}
rm -rf ${BACKUP_NAME}

echo "✓ Backup erstellt: ${BACKUP_DIR}/${BACKUP_NAME}.tar.gz"

# Alte Backups löschen (>30 Tage)
find ${BACKUP_DIR} -name "notion-backup-*.tar.gz" -mtime +30 -delete

echo "✓ Alte Backups gelöscht"
