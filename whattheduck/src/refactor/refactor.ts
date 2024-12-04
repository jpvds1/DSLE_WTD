import * as vscode from 'vscode';
import { MyProvider } from './provider';

export async function refactor(filters: string[]) {
    if (filters.length === 0 || (filters.length === 1 && filters[0] === 'refactorMultipleFiles')) {
        vscode.window.showErrorMessage('No filters selected.');
        return;
    }

    const progressMsgs = [
        'Floating through a bath of refactorings... hold tight!',
        "Loading... waddling as fast as we can!",
        "Bubbling up your results... almost there!",
        "Patience is floating! Just a few more bubbles...",
    ];
    const progressMsg = progressMsgs[Math.floor(Math.random() * progressMsgs.length)];

    if (filters.includes('refactorMultipleFiles')) {
        const editors = vscode.window.visibleTextEditors;
        if (editors.length === 0) {
            vscode.window.showErrorMessage('No active editor found.');
            return;
        }

        const provider = new MyProvider();
        vscode.workspace.registerTextDocumentContentProvider('refactor', provider);

        const changes: { originalUri: vscode.Uri; newText: string; editor: vscode.TextEditor }[] = [];

        await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: progressMsg,
                cancellable: false
            },
            async () => {
                for (const editor of editors) {
                    const document = editor.document;
                    const code = document.getText();

                    let newText: string | null = null;
                    try {
                        newText = await fetchRefactorResponse(code, filters);
                    } catch (error) {
                        vscode.window.showErrorMessage('An error occurred while fetching response.');
                        return;
                    }

                    if (!newText) {
                        vscode.window.showErrorMessage('No response from backend.');
                        return;
                    }

                    const language = editor.document.uri.path.split('.').pop();
                    const originalUri = vscode.Uri.parse(`refactor://authority/refactor.${language}`);
                    provider.updateContent(originalUri, newText);

                    // Store the changes for later application
                    changes.push({ originalUri, newText, editor });
                }
            }
        );

        await showAllDiffs(changes);
        // After showing all diffs, present a single QuickPick for accept/reject
        await showGlobalQuickPick(changes);
    } else {
        const editor = vscode.window.activeTextEditor;

        if (!editor) {
            vscode.window.showErrorMessage('No active editor found.');
            return;
        }

        const document = editor.document;
        const code = document.getText();

        await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: progressMsg,
                cancellable: false
            },
            async () => {
                let newText: string | null = null;
                try {
                    newText = await fetchRefactorResponse(code, filters);
                } catch (error) {
                    vscode.window.showErrorMessage('An error occurred while fetching response.');
                    return;
                }
                
                if (!newText) {
                    vscode.window.showErrorMessage('No response from backend.');
                    return;
                }

                const provider = new MyProvider();
                vscode.workspace.registerTextDocumentContentProvider('refactor', provider);

                const language = editor.document.uri.path.split('.').pop();
                const uri = vscode.Uri.parse(`refactor://authority/refactor.${language}`);
                provider.updateContent(uri, newText);

                await showDiff(editor.document.uri, uri);
                await showQuickPick(editor, newText);
            }
        );
    }
}

async function fetchRefactorResponse(code: string, filters: string[]): Promise<string | null> {
    const response = await fetch('http://localhost:3200/refactor', {
        method: 'POST',
        body: JSON.stringify({ code: code, filters: filters }),
        headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
        throw new Error(`Backend returned error: ${response.statusText}`);
    }

    const result: any = await response.json();
    if (!result.response) {
        return null;
    }

    let newText = result.response;
    newText = newText.split("```")[1];
    newText = newText.split("\n").slice(1).join("\n");
    return newText;
}

async function showDiff(originalUri: vscode.Uri, refactorUri: vscode.Uri) {
    await vscode.commands.executeCommand(
        'vscode.diff',
        originalUri,
        refactorUri,
        'Refactor Preview'
    );
}

async function showQuickPick(editor: vscode.TextEditor, newText: string) {
    const quickPick = vscode.window.showQuickPick(['Accept', 'Reject'], {
        placeHolder: 'Do you want to accept the changes?',
    });

    quickPick.then(async (value) => {
        vscode.commands.executeCommand('workbench.action.closeActiveEditor');

        if (value === 'Accept') {
            const document = await vscode.workspace.openTextDocument(editor.document.uri);
            const edit = await vscode.window.showTextDocument(document, { preview: false });

            await edit.edit((editBuilder) => {
                const fullRange = new vscode.Range(
                    document.positionAt(0),
                    document.positionAt(document.getText().length)
                );
                editBuilder.replace(fullRange, newText);
            });
        }
    });
}

async function showAllDiffs(changes: { originalUri: vscode.Uri; newText: string; editor: vscode.TextEditor }[]) {
    const editorGroups = vscode.window.tabGroups.all.length;

    for (let i = 0; i < changes.length; i++) {
        const { originalUri, newText } = changes[i];

        // If there are more files than editor groups, split to create a new group
        if (i >= editorGroups) {
            await vscode.commands.executeCommand('workbench.action.splitEditorRight');
        }

        // Show each diff in a different editor group
        await vscode.commands.executeCommand(
            'vscode.diff',
            originalUri,
            newText,
            'Refactor Preview',
            { viewColumn: vscode.ViewColumn.Beside }
        );
    }
}

async function showGlobalQuickPick(changes: { originalUri: vscode.Uri; newText: string; editor: vscode.TextEditor }[]) {
    const quickPick = vscode.window.showQuickPick(['Accept All', 'Reject All'], {
        placeHolder: 'Do you want to accept the changes for all files?',
    });

    quickPick.then(async (value) => {
        vscode.commands.executeCommand('workbench.action.closeAllEditors');

        if (value === 'Accept All') {
            for (const change of changes) {
                const document = await vscode.workspace.openTextDocument(change.editor.document.uri);
                const edit = await vscode.window.showTextDocument(document, { preview: false });

                await edit.edit((editBuilder) => {
                    const fullRange = new vscode.Range(
                        document.positionAt(0),
                        document.positionAt(document.getText().length)
                    );
                    editBuilder.replace(fullRange, change.editor.document.getText().replace(document.getText(), ""));
                });
            }
        }
    });
}