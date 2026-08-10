const vscode = require('vscode');

function activate(context) {
    const provider = vscode.languages.registerFoldingRangeProvider('csharp', {
        provideFoldingRanges(document) {
            const ranges = [];
            const lineCount = document.lineCount;

            const regionStack = [];
            const braceStack = [];
            let commentStart = -1;
            let commentCount = 0;

            for (let i = 0; i < lineCount; i++) {
                const text = document.lineAt(i).text.trim();

                // 1. Regiony (#region ... #endregion)
                if (text.startsWith('#region')) {
                    regionStack.push(i);
                } else if (text.startsWith('#endregion')) {
                    if (regionStack.length > 0) {
                        const start = regionStack.pop();
                        ranges.push(new vscode.FoldingRange(start, i, vscode.FoldingRangeKind.Region));
                    }
                }

                // 2. Komentarze // oraz ///
                if (text.startsWith('//')) {
                    if (commentCount === 0) commentStart = i;
                    commentCount++;
                } else {
                    if (commentCount > 1) {
                        ranges.push(new vscode.FoldingRange(commentStart, i - 1, vscode.FoldingRangeKind.Comment));
                    }
                    commentCount = 0;
                }

                // 3. Klamry { } (klasy, metody, getery, pętle)
                const cleanLine = text
		    .replace(/\/\/.*/, '')                       // Usuwa komentarze //
		    .replace(/'([^'\\]|\\.)*'/g, '')             // Usuwa znaki ' ' (np. '{' lub '}')
		    .replace(/[$@]*"([^"\\]|\\.|"")*"/g, '');   // Usuwa stringi "...", @"...", $"..." oraz $@"..."
                for (let ch of cleanLine) {
                    if (ch === '{') {
                        braceStack.push(i);
                    } else if (ch === '}') {
                        if (braceStack.length > 0) {
                            const startLine = braceStack.pop();
                            if (i > startLine) {
                                ranges.push(new vscode.FoldingRange(startLine, i));
                            }
                        }
                    }
                }
            }

            if (commentCount > 1) {
                ranges.push(new vscode.FoldingRange(commentStart, lineCount - 1, vscode.FoldingRangeKind.Comment));
            }

            return ranges;
        }
    });

    const foldEverythingCmd = vscode.commands.registerCommand('code-collapser.foldEverything', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;
        await vscode.commands.executeCommand('workbench.action.focusActiveEditorGroup');
        await vscode.commands.executeCommand('editor.foldAll');
    });

    const foldCommentsCmd = vscode.commands.registerCommand('code-collapser.foldComments', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;
        await vscode.commands.executeCommand('workbench.action.focusActiveEditorGroup');
        await vscode.commands.executeCommand('editor.foldAllBlockComments');
    });

    context.subscriptions.push(provider, foldEverythingCmd, foldCommentsCmd);
}

function deactivate() {}

module.exports = { activate, deactivate };
