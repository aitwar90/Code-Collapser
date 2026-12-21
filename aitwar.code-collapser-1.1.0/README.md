<p align="center">
  <img src="ico/neonicon_mini_128.png" width="128" height="128" alt="Code Collapser icon">
</p><h1 align="center">Code Collapser</h1><p align="center">
  <strong>Lekkie rozszerzenie do zwijania komentarzy i struktury kodu C# w VS Code oraz VSCodium.</strong>
</p><p align="center">
  <em>Porządek w kodzie. Mniej przewijania. Więcej kontroli.</em>
</p>

![Code Collapser](ico/neonicon_mini_128.png)

**Lekki system zwijania kodu i komentarzy dla C# w Visual Studio Code oraz VSCodium.**

Code Collapser rozszerza natywne mechanizmy *Code Folding*, zapewniając wygodne zwijanie komentarzy, dokumentacji XML, regionów oraz struktury kodu.

Został zaprojektowany z myślą o pracy z rozbudowanymi projektami C#, szczególnie w środowisku Unity i przy korzystaniu z lekkich serwerów językowych, takich jak DotRush.

---

## ✨ Funkcje

### 💬 Zwijanie komentarzy

Automatyczne wykrywanie i grupowanie wieloliniowych komentarzy:

- `//` – sąsiadujące komentarze jednoliniowe traktowane jako jeden blok.
- `///` – dokumentacja XML, w tym sekcje `<summary>`, `<param>` i `<returns>`.
- `/* ... */` – klasyczne komentarze blokowe, również umieszczone wewnątrz kodu.

Możliwe jest zwinięcie wszystkich wykrytych bloków komentarzy jednym poleceniem, bez zwijania klas, metod czy pozostałej struktury kodu.

### 🧩 Struktura kodu

Rozszerzenie analizuje składnię C# i udostępnia zakresy zwijania dla:

- Klas, struktur i interfejsów.
- Metod oraz konstruktorów.
- Getterów i setterów.
- Pętli i instrukcji sterujących.
- Pozostałych bloków ograniczonych klamrami `{ }`.

### 📁 Regiony kodu

Obsługa dyrektyw preprocesora:

```csharp
#region Inicjalizacja systemu

// Kod inicjalizacyjny...

#endregion
```

Regiony można zwijać niezależnie od pozostałej struktury pliku.

### 🛡️ Rozpoznawanie stringów i komentarzy

Parser uwzględnia typowe konstrukcje języka C#, aby uniknąć błędnego rozpoznawania zakresów.

Ignoruje między innymi:

- Komentarze znajdujące się wewnątrz stringów.
- Klamry zapisane jako literały znakowe, np. `'{'` lub `'}'`.
- Znaki komentarzy występujące wewnątrz napisów.
- Zwykłe, verbatim, interpolowane i raw stringi.

Dzięki temu tekst zawierający znaki `{}`, `//` lub `/*` nie jest automatycznie interpretowany jako struktura kodu.

---

## ⌨️ Polecenia

Code Collapser udostępnia dwa podstawowe polecenia:

| Polecenie | Działanie |
|---|---|
| **Zwiń: Wszystkie komentarze** | Zamyka wszystkie wykryte wieloliniowe bloki komentarzy w aktywnym pliku. |
| **Zwiń: Całą strukturę kodu** | Zamyka wszystkie dostępne zakresy: komentarze, regiony, klasy, metody i bloki kodu. |

Nazwy poleceń są automatycznie dostosowywane do języka interfejsu edytora. Dostępne lokalizacje: polska i angielska.

---

## ⚙️ Konfiguracja

Dla prawidłowego działania zalecane są następujące ustawienia VSCodium / VS Code:

```json
{
  "editor.folding": true,
  "editor.showFoldingControls": "always",
  "editor.foldingStrategy": "auto"
}
```

- `editor.folding` – włącza mechanizm zwijania kodu.
- `editor.showFoldingControls` – stale wyświetla kontrolki zwijania przy numerach linii.
- `editor.foldingStrategy` – pozwala edytorowi automatycznie korzystać z dostarczonych zakresów zwijania.

---

## 📦 Instalacja

Rozszerzenie można zainstalować za pomocą dołączonego instalatora.

W katalogu głównym projektu wykonaj:

```bash
chmod +x install.sh
./install.sh
```

Instalator automatycznie odczytuje nazwę wydawcy, identyfikator rozszerzenia i numer wersji z `package.json`, kopiuje pliki rozszerzenia oraz zastępuje jego poprzednią instalację.

Po zakończeniu instalacji przeładuj okno edytora:

`Ctrl + Shift + P` → `Developer: Reload Window`

---

## 🛠️ Informacje techniczne

- **Nazwa:** Code Collapser
- **Wydawca:** Aitwar
- **Wersja:** 1.1.0
- **Język implementacji:** JavaScript
- **Środowisko:** Visual Studio Code / VSCodium
- **Obsługiwany język:** C#
- **Zależności zewnętrzne:** brak

Rozszerzenie korzysta z oficjalnego Extension API edytora, w szczególności z `FoldingRangeProvider`, do analizowania plików i dostarczania własnych zakresów zwijania.

Nie wymaga dodatkowego serwera językowego ani zewnętrznych bibliotek do działania.

---

## 📜 Licencja

Code Collapser – autorskie rozszerzenie Aitwar.
