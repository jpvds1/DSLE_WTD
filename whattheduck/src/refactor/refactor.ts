import * as vscode from 'vscode';
import { MyProvider } from './provider';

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

    const response = await fetch('http://localhost:3200/refactor', {
        method: 'POST',
        body: JSON.stringify({ code: code, filters : filters }),  // Send filters array
        headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
        // throw new Error(`Backend returned error: ${response.statusText}`);
    }

    const result: any = await response.json();

    if (!result.response) {
        vscode.window.showErrorMessage('No response from backend.');
        return;
    }

    let newText = result.response;

    newText = newText.split("```")[1];
    newText = newText.split("\n").slice(1).join("\n");

    const provider = new MyProvider();
    vscode.workspace.registerTextDocumentContentProvider('refactor', provider);

    const language = editor.document.uri.path.split('.').pop();

    const uri = vscode.Uri.parse(`refactor://authority/refactor.${language}`);
    provider.updateContent(uri, newText);

    await vscode.commands.executeCommand(
        'vscode.diff',
        editor.document.uri,
        uri,
        'Refactor Preview'
    );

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