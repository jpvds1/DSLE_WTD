import * as vscode from 'vscode';

export async function renameAllVariables() {
    const editor = vscode.window.activeTextEditor;
  
    if (!editor) {
      vscode.window.showErrorMessage('No active editor found.');
      return;
    }
  
    const document = editor.document;
    // const selection = editor.selection;

    const fileText = document.getText();

    const prompt = `In the following code, rename all variables to suggested ones that fit their value. Ensure that the refactoring preserves functionality and adheres to standard naming conventions. Provide only the updated code, without any additional comments, explanations, or formatting (such as markdown or code blocks): "${fileText}".`;

    const response = await fetch('http://localhost:3200/prompt', {
        method: 'POST',
        body: JSON.stringify({ code : prompt }),
        headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
        throw new Error(`Backend returned error: ${response.statusText}`);
    }

    const result : any = await response.json();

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
            document.positionAt(fileText.length)
        );
        editBuilder.replace(fullRange, newText);
    });
    
  }