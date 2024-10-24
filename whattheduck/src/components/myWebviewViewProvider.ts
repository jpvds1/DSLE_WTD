import * as vscode from 'vscode';

export class MyWebviewViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'whattheduck.webview';

    constructor(private readonly extensionUri: vscode.Uri) {}

    resolveWebviewView(webviewView: vscode.WebviewView) {
        webviewView.webview.options = {
            enableScripts: true
        };

        // Set the HTML content of the webview
        webviewView.webview.html = this.getWebviewContent();

        // Listen for messages from the webview
        webviewView.webview.onDidReceiveMessage((message) => {
            if (message.command === 'renameAllVariables') {
                vscode.commands.executeCommand('whattheduck.renameAllVariables');
            }
        });
    }

    private getWebviewContent(): string {
        return `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <style>
                    body {
                        margin: 0;
                        padding: 0;
                        font-family: var(--vscode-font-family);
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        height: 100%;
                        background-color: var(--vscode-sideBar-background);
                    }
                    .button-container {
                        width: 100%;
                        display: flex;
                        justify-content: center;
                        padding: 10px;
                    }
                    button {
                        background-color: var(--vscode-button-background);
                        color: var(--vscode-button-foreground);
                        border: 1px solid var(--vscode-button-border);
                        border-radius: 3px;
                        padding: 8px 0px;
                        cursor: pointer;
                        font-size: var(--vscode-font-size);
                        width: 100%;
                        max-width: 300px;
                        margin: 0 20px;
                    }
                    button:hover {
                        background-color: var(--vscode-button-hoverBackground);
                    }
                    button:focus {
                        outline: 1px solid var(--vscode-focusBorder);
                        outline-offset: 2px;
                    }
                </style>
            </head>
            <body>
                <button id="renameButton">Rename All Variables</button>
                <script>
                    const vscode = acquireVsCodeApi();
                    document.getElementById('renameButton').addEventListener('click', () => {
                        vscode.postMessage({ command: 'renameAllVariables' });
                    });
                </script>
            </body>
            </html>`;
    }
}