import * as vscode from 'vscode';
import { MyProvider } from './provider';
import * as db from '../components/databaseManager';

export async function refactor(filters: string[]) {
  if (
    filters.length === 0 ||
    (filters.length === 1 && filters[0] === "refactorMultipleFiles")
  ) {
    vscode.window.showErrorMessage("No filters selected.");
    return;
  }

  const progressMsgs = [
    "Floating through a bath of refactorings... hold tight!",
    "Loading... waddling as fast as we can!",
    "Bubbling up your results... almost there!",
    "Patience is floating! Just a few more bubbles...",
  ];
  const progressMsg =
    progressMsgs[Math.floor(Math.random() * progressMsgs.length)];

  if (filters.includes("refactorMultipleFiles")) {
    const editors = vscode.window.visibleTextEditors;
    if (editors.length === 0) {
      vscode.window.showErrorMessage("No active editor found.");
      return;
    }

    const provider = new MyProvider();
    vscode.workspace.registerTextDocumentContentProvider("refactor", provider);

    const changes: {
      originalUri: vscode.Uri;
      newText: string;
      editor: vscode.TextEditor;
    }[] = [];

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: progressMsg,
        cancellable: false,
      },
      async () => {
        for (const editor of editors) {
          const document = editor.document;
          const code = document.getText();

          let newText: string | null = null;
          try {
            newText = await fetchRefactorResponse(code, filters);
          } catch (error) {
            vscode.window.showErrorMessage(
              "An error occurred while fetching response."
            );
            return;
          }

          if (!newText) {
            vscode.window.showErrorMessage("No response from backend.");
            return;
          }

          const language = editor.document.uri.path.split(".").pop();
          const originalUri = vscode.Uri.parse(
            `refactor://authority/refactor.${language}`
          );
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
      vscode.window.showErrorMessage("No active editor found.");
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
            let newText: string | null = null;
            try {
                newText = await fetchRefactorResponse(code, language, filters);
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
        
            const refactoredCode = getRefactoredCode(editor, newText, selection);
        
            const provider = new MyProvider();
            vscode.workspace.registerTextDocumentContentProvider('refactor', provider);
        
            const uri = vscode.Uri.parse(`refactor://authority/refactor.${language}`);
        
            provider.updateContent(uri, refactoredCode);
        
            await showDiff(editor.document.uri, uri);
            const accepetedChanges: boolean = await showQuickPick(editor, newText, filters, selection);
            await db.getDatabaseManager().insertRecord(code, filters.join(', '), selected, false, newText, accepetedChanges);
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

async function fetchRefactorResponse(code: string, language: string, filters: string[]): Promise<string | null> {

  
  
  
  
    const response = await fetch('http://localhost:3200/refactor', {
        method: 'POST',
        body: JSON.stringify({ code: code, language: language, filters: filters }),
        headers: { 'Content-Type': 'application/json' },
    });

  console.log("response.ok: ", response.ok);

  if (!response.ok) {
    console.log("response.statusText: ", response.statusText);
    throw new Error(`Backend returned error: ${response.statusText}`);
  }

    let newText = result.response;
    let newTextSplitted = newText.split("```");

    if (!filters.includes('analyseTimeComplexity') && !filters.includes('analyseSpaceComplexity')) {
        if (newTextSplitted.length !== 1) {
            newText = newTextSplitted[1];
            newText = newText.split("\n").slice(1).join("\n");
        }
    }
    else {
        newText = newText.replace("```java", '').replace("```", '');
    }

  const result: any = await response.json();
  if (!result.response) {
    console.log("No response from backend.");
    return null;
  }

  let resultText = result.response;
  if (typeof resultText !== "string" || resultText.trim() === "") {
    console.log("Received invalid or empty response text.");
    return null;
  }
  if (!resultText.includes("```")) {
    console.log("No code block found in the response.");
    return resultText;
  }
  try {
    resultText = resultText.split("```")[1];
    resultText = resultText.split("\n").slice(1).join("\n");
  } catch (error) {
    console.log("Error while processing response: ", error);
    return null;
  }
  return resultText;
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
    "vscode.diff",
    originalUri,
    refactorUri,
    "Refactor Preview"
  );
}

async function showAllDiffs(
  changes: {
    originalUri: vscode.Uri;
    newText: string;
    editor: vscode.TextEditor;
  }[]
) {
  const editorGroups = vscode.window.tabGroups.all.length;

  for (let i = 0; i < changes.length; i++) {
    const { originalUri, newText } = changes[i];

    // If there are more files than editor groups, split to create a new group
    if (i >= editorGroups) {
      await vscode.commands.executeCommand("workbench.action.splitEditorRight");
    }

    // Show each diff in a different editor group
    await vscode.commands.executeCommand(
      "vscode.diff",
      originalUri,
      newText,
      "Refactor Preview",
      { viewColumn: vscode.ViewColumn.Beside }
    );
  }
}

async function showGlobalQuickPick(
  changes: {
    originalUri: vscode.Uri;
    newText: string;
    editor: vscode.TextEditor;
  }[]
) {
  const quickPick = vscode.window.showQuickPick(["Accept All", "Reject All"], {
    placeHolder: "Do you want to accept the changes for all files?",
  });

  quickPick.then(async (value) => {
    vscode.commands.executeCommand("workbench.action.closeAllEditors");

    if (value === "Accept All") {
      for (const change of changes) {
        const document = await vscode.workspace.openTextDocument(
          change.editor.document.uri
        );
        const edit = await vscode.window.showTextDocument(document, {
          preview: false,
        });

        await edit.edit((editBuilder) => {
          const fullRange = new vscode.Range(
            document.positionAt(0),
            document.positionAt(document.getText().length)
          );
          editBuilder.replace(
            fullRange,
            change.editor.document.getText().replace(document.getText(), "")
          );
        });
      }
    }
  });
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
