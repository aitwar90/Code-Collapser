"""# Code Collapser for VS Code / VSCodium

Lekka wtyczka dodająca pełne zwijanie struktury kodu (Folding Ranges) dla C# w VS Code / VSCodium. Działa idealnie w połączeniu z lekkim serwerem językowym (np. DotRush).

## Funkcje

* **Komentarze (`//`, `///`)**: Zwijanie wielolinijkowych bloków komentarzy jednoliniowych oraz dokumentacji XML.
* **Regiony (`#region` / `#endregion`)**: Obsługa zwijania sekcji kodowych.
* **Bloki klamrowe (`{}`)**: Zwijanie klas, metod, geterów/seterów, pętli oraz instrukcji sterujących.
* **Ochrona przed błędnym zliczaniem klamer**: Lekki parser ignoruje klamry zawarte w:
  * Komentarzach jednoliniowych
  * Znakach `' '` (np. `'{'`)
  * Stringach C# (`"..."`, `@""`, `$""`, `$@""`)

## Komendy

* `Collapse: Toggle All Comments (1+ lines)` – Zwija wszystkie bloki komentarzy w aktywnym pliku.
* `Collapse: Fold Everything Possible` – Zwija cały plik (klasy, metody, regiony, komentarze).

## Konfiguracja (`settings.json`)

Aby wtyczka działała prawidłowo, ustaw strategię zwijania na `auto`:

```json
{
  "editor.folding": true,
  "editor.showFoldingControls": "always",
  "editor.foldingStrategy": "auto"
}
