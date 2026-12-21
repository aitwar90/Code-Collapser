
#!/usr/bin/env bash
set -Eeuo pipefail

# --------------------------------------------------
# KONFIGURACJA
# --------------------------------------------------

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
TARGET_DIR="${VSCODIUM_EXTENSIONS_DIR:-$HOME/.vscode-oss/extensions}"

# --------------------------------------------------
# ODNAJDOWANIE KATALOGU ROZSZERZENIA
# --------------------------------------------------

shopt -s nullglob
PACKAGE_FILES=( "$SCRIPT_DIR"/*/package.json )

if [[ ${#PACKAGE_FILES[@]} -ne 1 ]]; then
    echo "Błąd: Oczekiwano dokładnie jednego podkatalogu zawierającego package.json."
    echo "Znaleziono: ${#PACKAGE_FILES[@]}"
    exit 1
fi

PACKAGE_JSON="${PACKAGE_FILES[0]}"
SOURCE_DIR="$(dirname -- "$PACKAGE_JSON")"

if ! command -v node >/dev/null 2>&1; then
    echo "Błąd: Node.js nie jest dostępny."
    exit 1
fi

# --------------------------------------------------
# ODCZYT METADANYCH ROZSZERZENIA
# --------------------------------------------------

PACKAGE_INFO="$(node - "$PACKAGE_JSON" <<'NODE'
const fs = require("fs");
const pkg = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));

for (const key of ["publisher", "name", "version"]) {
    const value = pkg[key];

    if (typeof value !== "string" ||
        !/^[a-zA-Z0-9._+-]+$/.test(value)) {
        console.error("Nieprawidłowe pole package.json: " + key);
        process.exit(1);
    }

    console.log(value);
}
NODE
)"

mapfile -t META <<< "$PACKAGE_INFO"

if [[ ${#META[@]} -ne 3 ]]; then
    echo "Błąd: Nie udało się odczytać metadanych rozszerzenia."
    exit 1
fi

PUBLISHER="${META[0]}"
EXTENSION_NAME="${META[1]}"
VERSION="${META[2]}"

EXTENSION_ID="${PUBLISHER}.${EXTENSION_NAME}"
FOLDER_NAME="${EXTENSION_ID}-${VERSION}"

DESTINATION="$TARGET_DIR/$FOLDER_NAME"

# Kontrola zgodności nazwy katalogu ze strukturą rozszerzenia.
if [[ "$(basename -- "$SOURCE_DIR")" != "$FOLDER_NAME" ]]; then
    echo "Błąd: Nazwa katalogu źródłowego nie odpowiada metadanym package.json."
    echo "Oczekiwano: $FOLDER_NAME"
    echo "Znaleziono: $(basename -- "$SOURCE_DIR")"
    exit 1
fi

# --------------------------------------------------
# PRZYGOTOWANIE INSTALACJI
# --------------------------------------------------

mkdir -p "$TARGET_DIR"

STAGING_DIR="$(mktemp -d "$TARGET_DIR/.${EXTENSION_ID}.staging.XXXXXX")"
BACKUP_DIR=""

cleanup() {
    if [[ -n "$STAGING_DIR" && -d "$STAGING_DIR" ]]; then
        rm -rf -- "$STAGING_DIR"
    fi

    # Przywrócenie poprzedniej instalacji w razie błędu.
    if [[ -n "$BACKUP_DIR" && -d "$BACKUP_DIR" ]]; then
        if [[ ! -e "$DESTINATION" ]]; then
            mv -- "$BACKUP_DIR" "$DESTINATION" || true
        else
            rm -rf -- "$BACKUP_DIR"
        fi
    fi
}

trap cleanup EXIT

# Kopiowanie całej zawartości, łącznie z plikami ukrytymi.
cp -a "$SOURCE_DIR/." "$STAGING_DIR/"

# --------------------------------------------------
# ZASTĄPIENIE POPRZEDNIEJ INSTALACJI
# --------------------------------------------------

if [[ -e "$DESTINATION" ]]; then
    BACKUP_DIR="$(mktemp -d "$TARGET_DIR/.${EXTENSION_ID}.backup.XXXXXX")"
    rmdir "$BACKUP_DIR"

    mv -- "$DESTINATION" "$BACKUP_DIR"
fi

mv -- "$STAGING_DIR" "$DESTINATION"
STAGING_DIR=""

# Usunięcie kopii poprzedniej wersji.
if [[ -n "$BACKUP_DIR" ]]; then
    rm -rf -- "$BACKUP_DIR"
    BACKUP_DIR=""
fi

# --------------------------------------------------
# CZYSZCZENIE STARSZYCH WERSJI
# --------------------------------------------------

for OLD_VERSION in "$TARGET_DIR/$EXTENSION_ID"-*; do
    [[ -d "$OLD_VERSION" ]] || continue
    [[ "$OLD_VERSION" == "$DESTINATION" ]] && continue

    rm -rf -- "$OLD_VERSION"
    echo "Usunięto starszą wersję: $(basename -- "$OLD_VERSION")"
done

# --------------------------------------------------
# INFORMACJA KOŃCOWA
# --------------------------------------------------

echo
echo "=========================================="
echo " Code Collapser — instalacja zakończona"
echo "=========================================="
echo "Wydawca:      $PUBLISHER"
echo "Rozszerzenie: $EXTENSION_NAME"
echo "Wersja:       $VERSION"
echo "Źródło:       $SOURCE_DIR"
echo "Instalacja:   $DESTINATION"
echo "=========================================="
echo
echo "Wykonaj w VSCodium:"
echo "Developer: Reload Window"
