#!/bin/bash
set -e

TARGET_DIR="$HOME/.vscode-oss/extensions"
FOLDER_NAME="aitwar.code-collapser-1.1.0"

mkdir -p "$TARGET_DIR"

if [ -d "$FOLDER_NAME" ]; then
    cp -r "$FOLDER_NAME" "$TARGET_DIR/"
    echo "Pomyślnie skopiowano folder $FOLDER_NAME do $TARGET_DIR"
elif [ -f "package.json" ]; then
    mkdir -p "$TARGET_DIR/$FOLDER_NAME"
    cp -r ./* "$TARGET_DIR/$FOLDER_NAME/"
    echo "Pomyślnie zainstalowano obecny katalog jako $TARGET_DIR/$FOLDER_NAME"
else
    echo "Błąd: Nie znaleziono katalogu $FOLDER_NAME ani plików wtyczki."
    exit 1
fi
