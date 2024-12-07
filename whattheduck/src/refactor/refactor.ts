import * as vscode from 'vscode';
import { MyProvider } from './provider';
import { myDatabaseManager } from '../components/databaseManager';

let dbManager: myDatabaseManager | undefined;

export function setup(db: myDatabaseManager): void {
    dbManager = db;
}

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
    let code = "";
    let selection = null;
    let selected = false;

    // Get the selected text or the entire document
    if (editor.selection.isEmpty) {
        code = document.getText();
    } else {
        code = document.getText(editor.selection);
        selection = editor.selection;
        selected = true;
    }


    const progressMsgs = [
        'Floating through a bath of refactorings... hold tight!',
        "Loading... waddling as fast as we can!",
        "Bubbling up your results... almost there!",
        "Patience is floating! Just a few more bubbles...",
    ];
    const progressMsg = progressMsgs[Math.floor(Math.random() * progressMsgs.length)];

    await vscode.window.withProgress(
        {
            location: vscode.ProgressLocation.Notification,
            title: progressMsg,
            cancellable: false
        },
        async () => {
            let newText: string | null = null;
            try {
                console.log(code, filters);
                newText = await fetchRefactorResponse(code, filters);
            } catch (error) {
                vscode.window.showErrorMessage('An error occurred while fetching response.');
                await dbManager!.insertRecord(code, filters.join(', '), selected, true, '', false);
                return;
            }

            if (newText === null) {
                vscode.window.showErrorMessage('Failed to refactor code.');
                await dbManager!.insertRecord(code, filters.join(', '), selected, true, '', false);
                return;
            }
            const refactoredCode = getRefactoredCode(editor, newText, selection);

            const provider = new MyProvider();
            vscode.workspace.registerTextDocumentContentProvider('refactor', provider);

            const language = editor.document.uri.path.split('.').pop();
            const uri = vscode.Uri.parse(`refactor://authority/refactor.${language}`);

            provider.updateContent(uri, refactoredCode);


            await showDiff(editor.document.uri, uri);
            const accepetedChanges: boolean = await showQuickPick(editor, newText, selection);

            await dbManager!.insertRecord(code, filters.join(', '), selected, false, newText, accepetedChanges);
        }
    );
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
    if (!filters.includes('analyseTimeComplexity') && !filters.includes('analyseSpaceComplexity')) {
        newText = newText.split("```")[1];
        newText = newText.split("\n").slice(1).join("\n");
    }
    else {
        newText = newText.replace("```java", '').replace("```", '');
    }

    return newText;
}

function getRefactoredCode(editor: vscode.TextEditor, newText: string, selection: vscode.Selection | null) {
    const document = editor.document;

    if (selection) {
        const fullText = document.getText();
        const startOffset = document.offsetAt(selection.start);
        const endOffset = document.offsetAt(selection.end);

        return fullText.slice(0, startOffset) + newText + fullText.slice(endOffset);
    }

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


async function showQuickPick(editor: vscode.TextEditor, newText: string, selection: vscode.Selection | null): Promise<boolean> {
    const value = await vscode.window.showQuickPick(['Accept', 'Reject'], {
        placeHolder: 'Do you want to accept the changes?',
    });

    vscode.commands.executeCommand('workbench.action.closeActiveEditor');

    if (value === 'Accept') {
        const document = await vscode.workspace.openTextDocument(editor.document.uri);
        const edit = await vscode.window.showTextDocument(document, { preview: false });

        await edit.edit((editBuilder) => {
            if (selection) {
                // Replace only the selected text
                editBuilder.replace(selection, newText);
            } else {
                // Replace the entire document
                const fullRange = new vscode.Range(
                    document.positionAt(0),
                    document.positionAt(document.getText().length)
                );
                editBuilder.replace(fullRange, newText);
            }
        });

        return true;
    }

    return false;
}