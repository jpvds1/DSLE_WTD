import * as vscode from 'vscode';
import { MyProvider } from './provider';
import { get } from 'axios';

export async function refactor(filters: string[]) {
    if (filters.length === 0) {
        vscode.window.showErrorMessage('No filters selected.');
        return;
    }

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
            title: getProgressMessage(),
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
            await showQuickPick(editor, newText, filters);
        }
    );
}

function getProgressMessage() {
    const progressMsgs = [
        'Floating through a bath of refactorings... hold tight!',
        "Loading... waddling as fast as we can!",
        "Bubbling up your results... almost there!",
        "Patience is floating! Just a few more bubbles...",
    ]

    return progressMsgs[Math.floor(Math.random() * progressMsgs.length)];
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

async function showQuickPick(editor: vscode.TextEditor, newText: string, filters: string[]) {
    const quickPick = vscode.window.showQuickPick(['Accept', 'Reject', 'Re-generate'], {
        placeHolder: 'What do you want to do?',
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
        else if (value === 'Re-generate') {
            await regenerate(editor, filters);
        }
    });
}

export async function regenerate(editor: vscode.TextEditor, filters: string[]) {
    
    const document = await vscode.workspace.openTextDocument(editor.document.uri);
    const code = document.getText();

    const newDocument = editor.document;
    const refactoredCode = newDocument.getText();

    await vscode.window.withProgress(
        {
            location: vscode.ProgressLocation.Notification,
            title: getProgressMessage(),
            cancellable: false
        },
        async () => {
            let newText: string | null = null;
            try {
                newText = await fetchRegenerateResponse(code, refactoredCode, filters);
            } catch (error) {
                vscode.window.showErrorMessage('An error occurred while fetching response.');
                return;
            }
            
            if (!newText) {
                vscode.window.showErrorMessage('No response from backend.');
                return;
            }

            const provider = new MyProvider();
            vscode.workspace.registerTextDocumentContentProvider('regenerate', provider);

            const language = editor.document.uri.path.split('.').pop();
            const uri = vscode.Uri.parse(`regenerate://authority/regenerate.${language}`);
            provider.updateContent(uri, newText);

            await showDiff(editor.document.uri, uri);
            await showQuickPick(editor, newText, filters);
        }
    );
}

async function fetchRegenerateResponse(code: string, refactoredCode: string, filters: string[]): Promise<string | null> {
    const response = await fetch('http://localhost:3200/regenerate', {
        method: 'POST',
        body: JSON.stringify({ code: code, refactoredCode: refactoredCode, filters: filters }),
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