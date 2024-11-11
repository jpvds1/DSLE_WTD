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
                // Call renameAllVariables and pass the filters from the webview
                vscode.commands.executeCommand('whattheduck.renameAllVariables', message.filters);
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
                    .select-container {
                        width: 100%;
                        display: flex;
                        justify-content: center;
                        padding: 10px;
                    }
                    select {
                        background-color: var(--vscode-button-background);
                        color: var(--vscode-button-foreground);
                        border: 1px solid var(--vscode-button-border);
                        border-radius: 3px;
                        padding: 8px;
                        font-size: var(--vscode-font-size);
                        width: 100%;
                        max-width: 300px;
                        margin: 0 20px;
                    }
                    select:focus {
                        outline: 1px solid var(--vscode-focusBorder);
                        outline-offset: 2px;
                    }
                </style>
            </head>
            <body>
                <div class="select-container">
                    <select id="filterSelect" multiple>
                        <option value="renameVariables">Rename Variables</option>
                        <option value="formatCode">Format Code</option>
                        <option value="minify">Minify Code</option>
                    </select>
                </div>
                <script>
                    const vscode = acquireVsCodeApi();

                    document.getElementById('filterSelect').addEventListener('change', () => {
                        const selectedOptions = Array.from(document.getElementById('filterSelect').selectedOptions);
                        const filters = selectedOptions.map(option => option.value);
                        
                        // Send the selected filters to the VS Code extension
                        vscode.postMessage({ command: 'renameAllVariables', filters });
                    });
                </script>
            </body>
            </html>`;
    }
}
