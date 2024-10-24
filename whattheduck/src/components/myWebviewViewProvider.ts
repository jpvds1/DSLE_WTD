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
            if (message.command === 'renameVariable') {
                vscode.commands.executeCommand('whattheduck.renameVariable');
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
                        text-align: center;
                    }
                    button {
                        background-color: #1a1a6d;
                        border: none;
                        color: white;
                        padding: 5px 10px;
                        text-align: center;
                        font-size: 14px;
                        cursor: pointer;
                        border-radius: 5px;
                        align-self: center;
                        width: 100%;
                        margin-top: 10px;
                    }
                    button:hover {
                        background-color: #050544;
                    }
                </style>
            </head>
            <body>
                <button id="renameButton">Rename Variable</button>
                <script>
                    const vscode = acquireVsCodeApi();
                    document.getElementById('renameButton').addEventListener('click', () => {
                        vscode.postMessage({ command: 'renameVariable' });
                    });
                </script>
            </body>
            </html>`;
    }
}