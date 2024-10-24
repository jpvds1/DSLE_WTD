import * as vscode from 'vscode';

export async function renameVariable() {
    const editor = vscode.window.activeTextEditor;
  
    if (!editor) {
      vscode.window.showErrorMessage('No active editor found.');
      return;
    }
  
    const document = editor.document;
    const selection = editor.selection;
    const position = selection.active;
    const wordRange = document.getWordRangeAtPosition(position);
    const currentName = wordRange ? document.getText(wordRange).trim() : '';

    if (!currentName) {
        vscode.window.showErrorMessage('No variable selected or found under cursor.');
        return;
    }

    const fileText = document.getText();
    
    const newVariableName = await vscode.window.showInputBox({
        placeHolder: 'Enter new variable name or leave empty to generate one',
    });

    // if esc is pressed cancel
    if (newVariableName === undefined) {
        return;
    }

    const suggestedName = newVariableName === '' ? "a new generated name that fits its value" : '"' + newVariableName + '"';

    console.log(`Renaming variable "${currentName}" to ${suggestedName}`);
    const prompt = `In the following code, rename all occurrences of the variable "${currentName}" to ${suggestedName}. Ensure that the refactoring preserves functionality and adheres to standard naming conventions. Provide only the updated code, without any additional comments, explanations, or formatting (such as markdown or code blocks): "${fileText}".`;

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

    const newText = result.response;

    await editor.edit((editBuilder) => {
        const fullRange = new vscode.Range(
            document.positionAt(0),
            document.positionAt(fileText.length)
        );
        editBuilder.replace(fullRange, newText);
    });
    
  }