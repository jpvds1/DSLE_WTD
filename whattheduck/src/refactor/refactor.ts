import * as vscode from 'vscode';

export async function refactor(filters: string[]) {
    console.log('Refactor command called with filters:', filters);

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
            title: "Fetching response...",
            cancellable: false
        },
        async () => {
            try {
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
                    vscode.window.showErrorMessage('No response from backend.');
                    return;
                }

                let newText = result.response;

                if (newText.substr(0, 3) === '```') {
                    newText = newText.split('\n').slice(1, -1).join('\n');
                }

                await editor.edit((editBuilder) => {
                    const fullRange = new vscode.Range(
                        document.positionAt(0),
                        document.positionAt(code.length)
                    );
                    editBuilder.replace(fullRange, newText);
                });
            } catch (error: any) {
                vscode.window.showErrorMessage(`Error: ${error.message}`);
            }
        }
    );
}
