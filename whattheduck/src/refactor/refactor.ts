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
    let code = "";
    let selection = null;

    // Get the selected text or the entire document
    if (editor.selection.isEmpty) {
        code = document.getText();
    } else {
        code = document.getText(editor.selection);
        selection = editor.selection;
    }
    const language = editor.document.uri.path.split('.').pop() || '';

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
                newText = await fetchRefactorResponse(code, language, filters);
            } catch (error) {
                vscode.window.showErrorMessage('An error occurred while fetching response.');
                return;
            }
            
            if (newText === null) {
                vscode.window.showErrorMessage('Failed to refactor code.');
                return;
            }
            const refactoredCode = getRefactoredCode(editor, newText, selection);

            const provider = new MyProvider();
            vscode.workspace.registerTextDocumentContentProvider('refactor', provider);

            const uri = vscode.Uri.parse(`refactor://authority/refactor.${language}`);

            provider.updateContent(uri, refactoredCode);
            
            await showDiff(editor.document.uri, uri);
            await showQuickPick(editor, newText, selection);
        }
    );
}

async function fetchRefactorResponse(code: string, language: string, filters: string[]): Promise<string | null> {
    const response = await fetch('http://localhost:3200/refactor', {
        method: 'POST',
        body: JSON.stringify({ code: code, language: language, filters: filters }),
        headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
        throw new Error(`Backend returned error: ${response.statusText}`);
    }

    const result: any = await response.json();
    console.log(result);
    if (!result.response) {
        return null;
    }

    console.log("Before new text: ", result.response);

    let newText = result.response;
    console.log("Before if block")
    if (!filters.includes('analyseTimeComplexity') && !filters.includes('analyseSpaceComplexity')) {
        newText = newText.split("```")[1];
        newText = newText.split("\n").slice(1).join("\n");
    }
    else {
        newText = newText.replace("```java", '').replace("```", '');
    }

    console.log(newText)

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


async function showQuickPick(editor: vscode.TextEditor, newText: string, selection: vscode.Selection | null) {
    const quickPick = vscode.window.showQuickPick(['Accept', 'Reject'], {
        placeHolder: 'Do you want to accept the changes?',
    });

    quickPick.then(async (value) => {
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
        }
    });
}