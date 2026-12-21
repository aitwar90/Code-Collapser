
const vscode = require('vscode');

// --------------------------------------------------
// ROZPOZNAWANIE STRINGÓW C#
// --------------------------------------------------

function detectStringStart(source, index) {
    let j = index;
    let verbatim = false;

    // Stringi rozpoczynające się od @ lub @$
    if (source[j] === '@') {
        if (source[j + 1] === '$') {
            verbatim = true;
            j += 2;
        } else if (source[j + 1] === '"') {
            verbatim = true;
            j += 1;
        } else {
            return null;
        }
    }
    // Stringi rozpoczynające się od $ lub $@
    else if (source[j] === '$') {
        while (source[j] === '$') {
            j++;
        }

        if (source[j] === '@') {
            verbatim = true;
            j++;
        }
    }
    // Zwykły string rozpoczynający się od "
    else if (source[j] !== '"') {
        return null;
    }

    if (source[j] !== '"') {
        return null;
    }

    // Liczba cudzysłowów określających delimiter raw stringa.
    let quoteCount = 0;

    while (source[j + quoteCount] === '"') {
        quoteCount++;
    }

    // Raw string: """...""" lub $"""..."""
    if (quoteCount >= 3) {
        return {
            state: 'rawString',
            quoteCount,
            nextIndex: j + quoteCount
        };
    }

    // Zwykły string lub string verbatim.
    return {
        state: verbatim ? 'verbatimString' : 'regularString',
        quoteCount,
        nextIndex: j + 1
    };
}

// --------------------------------------------------
// GENEROWANIE ZAKRESÓW ZWIJANIA
// --------------------------------------------------

function provideFoldingRanges(document) {
    const source = document.getText();
    const ranges = [];

    const regionStack = [];
    const braceStack = [];
    const lineCommentLines = [];

    let line = 0;
    let lineStartOffset = 0;
    let i = 0;

    let state = 'normal';
    let blockCommentStart = -1;
    let rawQuoteCount = 0;
    let escapePending = false;

    // Aktualizacja numeru linii dla LF, CRLF i CR.
    function consumeNewline(ch, index) {
        if (ch === '\n') {
            line++;
            lineStartOffset = index + 1;
            return true;
        }

        if (ch === '\r' && source[index + 1] !== '\n') {
            line++;
            lineStartOffset = index + 1;
            return true;
        }

        return false;
    }

    while (i < source.length) {
        const ch = source[i];
        const next = source[i + 1];

        // ==========================================
        // STANY STRINGÓW I KOMENTARZY
        // ==========================================

        if (state === 'blockComment') {
            if (ch === '*' && next === '/') {
                if (line > blockCommentStart) {
                    ranges.push(
                        new vscode.FoldingRange(
                            blockCommentStart,
                            line,
                            vscode.FoldingRangeKind.Comment
                        )
                    );
                }

                state = 'normal';
                i += 2;
                continue;
            }

            consumeNewline(ch, i);
            i++;
            continue;
        }

        if (state === 'regularString' || state === 'character') {
            if (escapePending) {
                escapePending = false;
                consumeNewline(ch, i);
                i++;
                continue;
            }

            if (ch === '\\') {
                escapePending = true;
                i++;
                continue;
            }

            if (
                (state === 'regularString' && ch === '"') ||
                (state === 'character' && ch === "'")
            ) {
                state = 'normal';
                i++;
                continue;
            }

            // Niepoprawny, niedomknięty zwykły string.
            // Odzyskujemy synchronizację przy końcu linii.
            if (ch === '\n' || ch === '\r') {
                state = 'normal';
                consumeNewline(ch, i);
                i++;
                continue;
            }

            i++;
            continue;
        }

        if (state === 'verbatimString') {
            if (ch === '"') {
                // Podwójny cudzysłów oznacza znak " wewnątrz stringa.
                if (next === '"') {
                    i += 2;
                    continue;
                }

                state = 'normal';
                i++;
                continue;
            }

            consumeNewline(ch, i);
            i++;
            continue;
        }

        if (state === 'rawString') {
            const delimiter = '"'.repeat(rawQuoteCount);

            if (source.startsWith(delimiter, i)) {
                state = 'normal';
                i += rawQuoteCount;
                continue;
            }

            consumeNewline(ch, i);
            i++;
            continue;
        }

        // ==========================================
        // DYREKTYWY REGIONÓW
        // ==========================================

        if (i === lineStartOffset) {
            const lineText = document.lineAt(line).text.trimStart();

            if (/^#region(?:\s|$)/.test(lineText)) {
                regionStack.push(line);
            } else if (/^#endregion(?:\s|$)/.test(lineText)) {
                if (regionStack.length > 0) {
                    const start = regionStack.pop();

                    if (line > start) {
                        ranges.push(
                            new vscode.FoldingRange(
                                start,
                                line,
                                vscode.FoldingRangeKind.Region
                            )
                        );
                    }
                }
            }
        }

        // ==========================================
        // KOMENTARZE JEDNOLINIOWE // ORAZ ///
        // ==========================================

        if (ch === '/' && next === '/') {
            // Grupujemy wyłącznie komentarze zajmujące całą linię.
            // Komentarze końcowe po instrukcjach pozostają nietknięte.
            const prefix = source.slice(lineStartOffset, i);

            if (prefix.trim().length === 0) {
                lineCommentLines.push(line);
            }

            // Pomijamy całą zawartość komentarza.
            while (
                i < source.length &&
                source[i] !== '\n' &&
                source[i] !== '\r'
            ) {
                i++;
            }

            continue;
        }

        // ==========================================
        // KOMENTARZE BLOKOWE /* ... */
        // ==========================================

        if (ch === '/' && next === '*') {
            blockCommentStart = line;
            state = 'blockComment';
            i += 2;
            continue;
        }

        // ==========================================
        // STRINGI I LITERAŁY
        // ==========================================

        const stringStart = detectStringStart(source, i);

        if (stringStart !== null) {
            state = stringStart.state;
            rawQuoteCount = stringStart.quoteCount;
            escapePending = false;
            i = stringStart.nextIndex;
            continue;
        }

        // Literał znaku: '{', '}', itp.
        if (ch === "'") {
            state = 'character';
            escapePending = false;
            i++;
            continue;
        }

        // ==========================================
        // KLAMRY KODU
        // ==========================================

        if (ch === '{') {
            braceStack.push(line);
        } else if (ch === '}') {
            if (braceStack.length > 0) {
                const startLine = braceStack.pop();

                if (line > startLine) {
                    ranges.push(
                        new vscode.FoldingRange(startLine, line)
                    );
                }
            }
        }

        consumeNewline(ch, i);
        i++;
    }

    // ==========================================
    // NIEDOMKNIĘTY KOMENTARZ BLOKOWY
    // ==========================================

    if (state === 'blockComment' && line > blockCommentStart) {
        ranges.push(
            new vscode.FoldingRange(
                blockCommentStart,
                line,
                vscode.FoldingRangeKind.Comment
            )
        );
    }

    // ==========================================
    // GRUPOWANIE SĄSIADUJĄCYCH KOMENTARZY //
    // ==========================================

    if (lineCommentLines.length > 0) {
        let start = lineCommentLines[0];
        let end = start;

        for (let j = 1; j < lineCommentLines.length; j++) {
            const current = lineCommentLines[j];

            if (current === end + 1) {
                end = current;
            } else {
                if (end > start) {
                    ranges.push(
                        new vscode.FoldingRange(
                            start,
                            end,
                            vscode.FoldingRangeKind.Comment
                        )
                    );
                }

                start = current;
                end = current;
            }
        }

        if (end > start) {
            ranges.push(
                new vscode.FoldingRange(
                    start,
                    end,
                    vscode.FoldingRangeKind.Comment
                )
            );
        }
    }

    // ==========================================
    // KOŃCOWE SORTOWANIE ZAKRESÓW
    // ==========================================

    ranges.sort((a, b) => {
        if (a.start !== b.start) {
            return a.start - b.start;
        }

        return b.end - a.end;
    });

    return ranges;
}

// --------------------------------------------------
// AKTYWACJA ROZSZERZENIA
// --------------------------------------------------

function activate(context) {

    // Własny provider zakresów zwijania dla C#.
    const provider = vscode.languages.registerFoldingRangeProvider(
        'csharp',
        {
            provideFoldingRanges(document) {
                return provideFoldingRanges(document);
            }
        }
    );

    // --------------------------------------------------
    // ZWIJANIE WSZYSTKICH KOMENTARZY
    // --------------------------------------------------

    const foldCommentsCmd = vscode.commands.registerCommand(
        'code-collapser.foldComments',
        async () => {
            const editor = vscode.window.activeTextEditor;

            if (!editor) return;

            const ranges = provideFoldingRanges(editor.document);

            // Pobieramy początki wszystkich wieloliniowych komentarzy.
            // Obejmuje to zarówno //, ///, jak i /* ... */.
            const commentStarts = [
                ...new Set(
                    ranges
                        .filter(range =>
                            range.kind === vscode.FoldingRangeKind.Comment &&
                            range.end > range.start
                        )
                        .map(range => range.start)
                )
            ];

            if (commentStarts.length === 0) return;

            await vscode.commands.executeCommand(
                'workbench.action.focusActiveEditorGroup'
            );

            // Zwijamy wyłącznie wskazane zakresy komentarzy.
            await vscode.commands.executeCommand(
                'editor.fold',
                {
                    selectionLines: commentStarts
                }
            );
        }
    );

    // --------------------------------------------------
    // ZWIJANIE CAŁEJ STRUKTURY KODU
    // --------------------------------------------------

    const foldEverythingCmd = vscode.commands.registerCommand(
        'code-collapser.foldEverything',
        async () => {
            const editor = vscode.window.activeTextEditor;

            if (!editor) return;

            await vscode.commands.executeCommand(
                'workbench.action.focusActiveEditorGroup'
            );

            await vscode.commands.executeCommand('editor.foldAll');
        }
    );

    context.subscriptions.push(
        provider,
        foldCommentsCmd,
        foldEverythingCmd
    );
}

function deactivate() {}

module.exports = {
    activate,
    deactivate
};
