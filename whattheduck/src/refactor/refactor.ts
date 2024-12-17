import * as vscode from 'vscode';
import { MyProvider } from './provider';
import * as db from '../components/databaseManager';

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
    const language = editor.document.uri.path.split('.').pop() || 'txt';

    await vscode.window.withProgress(
        {
            location: vscode.ProgressLocation.Notification,
            title: getProgressMessage(),
            cancellable: false
        },
        async () => {
            let response: { code: string | null, explanation: string | null } | null = null;
            try {
                response = await fetchRefactorResponse(code, language, filters);
            } catch (error) {
                vscode.window.showErrorMessage('An error occurred while fetching response.');
                await db.getDatabaseManager().insertRecord(code, filters.join(', '), selected, true, '', false);
                return null;
            }

            if (!response || response.code === null) {
                vscode.window.showErrorMessage('Failed to refactor code.');
                await db.getDatabaseManager().insertRecord(code, filters.join(', '), selected, true, '', false);
                return null;
            }

            return response;
        }).then(async (response) => {
            if (!response) {
                return;
            }

            const { code: newText, explanation } = response;

            if (explanation) {
                await showExplanation(explanation);
            }

            if (!newText) {
                return;
            }

            const refactoredCode = getRefactoredCode(editor, newText, selection);

            const provider = new MyProvider();
            vscode.workspace.registerTextDocumentContentProvider('refactor', provider);

            const uri = vscode.Uri.parse(`refactor://authority/refactor.${language}`);

            provider.updateContent(uri, refactoredCode);

            await showDiff(editor.document.uri, uri);
            const acceptedChanges: boolean = await showQuickPick(editor, newText, filters, selection);
            await db.getDatabaseManager().insertRecord(code, filters.join(', '), selected, false, newText, acceptedChanges);
        });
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

async function fetchRefactorResponse(code: string, language: string, filters: string[]): Promise<{ code: string | null, explanation: string | null }> {
    const response = await fetch('http://localhost:3200/refactor', {
        method: 'POST',
        body: JSON.stringify({ code, language, filters }),
        headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
        throw new Error(`Backend returned error: ${response.statusText}`);
    }

    const result: any = await response.json();
    if (!result.response) {
        return { code: null, explanation: null };
    }

    let newText = result.response;
    let newTextSplitted = newText.split("```");

    let explanation = "";

    if (!filters.some(f => ['analyseTimeComplexity', 'analyseSpaceComplexity', 'highExpensiveOperations'].includes(f))) {
        if (newTextSplitted.length !== 1) {
            newText = newTextSplitted[1];
            newText = newText.split("\n").slice(1).join("\n");
        }
    }
    else {
        if (newTextSplitted.length > 1) {
            explanation = newTextSplitted[2].trim();  // First part before the code block contains the explanation
            newText = newTextSplitted[1].split("\n").slice(1).join("\n"); // The actual refactored code
        }
    }

    return { code: newText, explanation: explanation };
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

async function showQuickPick(editor: vscode.TextEditor, newText: string, filters: string[], selection: vscode.Selection | null): Promise<boolean> {
    const value = await vscode.window.showQuickPick(['Accept', 'Reject', 'Re-generate'], {
        placeHolder: 'What do you want to do?',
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
    else if (value === 'Re-generate') {
        return await regenerate(editor, newText, filters, selection);
    }

    return false;
}

async function regenerate(editor: vscode.TextEditor, newText: string, filters: string[], selection: vscode.Selection | null): Promise<boolean> {
    
    const document = await vscode.workspace.openTextDocument(editor.document.uri);
    const newDocument = editor.document;

    let code = "";
    let refactoredCode = "";
    let selected = false;

    if (selection) {
        code = document.getText(selection);
        refactoredCode = newText;
        selected = true;
    } else {
        code = document.getText();
        refactoredCode = newDocument.getText();
    }

    const language = editor.document.uri.path.split('.').pop() || 'txt';

    await vscode.window.withProgress(
        {
            location: vscode.ProgressLocation.Notification,
            title: getProgressMessage(),
            cancellable: false
        },
        async () => {
            let newText: string | null = null;
            try {
                newText = await fetchRegenerateResponse(code, language, refactoredCode, filters);
            } catch (error) {
                vscode.window.showErrorMessage('An error occurred while fetching response.');
                await db.getDatabaseManager().insertRecord(code, filters.join(', '), selected, true, '', false);
                return;
            }
            
            if (newText === null) {
                vscode.window.showErrorMessage('Failed to refactor code.');
                await db.getDatabaseManager().insertRecord(code, filters.join(', '), selected, true, '', false);
                return;
            }

            return newText;
        
        }).then(async (newText) => {
            if (!newText) {
                return;
            }
        
            const newRefactoredCode = getRefactoredCode(editor, newText, selection);

            const provider = new MyProvider();
            vscode.workspace.registerTextDocumentContentProvider('regenerate', provider);

            const language = editor.document.uri.path.split('.').pop() || 'txt';
            const uri = vscode.Uri.parse(`regenerate://authority/regenerate.${language}`);
            provider.updateContent(uri, newRefactoredCode);

            await showDiff(editor.document.uri, uri);
            const accepetedChanges: boolean = await showQuickPick(editor, newText, filters, selection);
            await db.getDatabaseManager().insertRecord(code, filters.join(', '), selected, false, newText, accepetedChanges);
            return accepetedChanges;
        });
        return false;
}

async function fetchRegenerateResponse(code: string, language: string, refactoredCode: string, filters: string[]): Promise<string | null> {
    const response = await fetch('http://localhost:3200/regenerate', {
        method: 'POST',
        body: JSON.stringify({ code: code, language: language, refactoredCode: refactoredCode, filters: filters }),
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
    let newTextSplitted = newText.split("```");

    if (newTextSplitted.length !== 1) {
        newText = newTextSplitted[1];
        newText = newText.split("\n").slice(1).join("\n");
    }
    return newText;
}

async function showExplanation(explanation: string) {
    // Create an output channel for the explanation
    const explanationChannel = vscode.window.createOutputChannel('Refactor Explanation');
    explanationChannel.clear();
    explanationChannel.appendLine('### Refactor Explanation ###');
    explanationChannel.appendLine('');
    explanationChannel.appendLine(explanation);
    explanationChannel.show(true); // Show the output channel at the bottom
}
