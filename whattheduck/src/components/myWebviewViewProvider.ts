import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

export class MyWebviewViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'whattheduck.webview';
    private readonly extensionUri: vscode.Uri;

    constructor(private readonly context: vscode.ExtensionContext) {
        this.extensionUri = context.extensionUri;
    }

    resolveWebviewView(webviewView: vscode.WebviewView) {
        webviewView.webview.options = {
            enableScripts: true
        };

        // Set the HTML content of the webview
        webviewView.webview.html = this.getWebviewContent(webviewView.webview);


        // Initially load the config when the webview is created
        this.loadConfig(webviewView.webview);

        // Trigger the loadConfig function only when the webview becomes visible again
        webviewView.onDidChangeVisibility(() => {
            if (webviewView.visible) {
                this.loadConfig(webviewView.webview);  // No need to reload the content every time, only when visible
            }
        });

        // Listen for messages from the webview
        webviewView.webview.onDidReceiveMessage((message) => {
            switch (message.command) {
                case 'refactor':
                    // Call renameAllVariables and pass the filters from the webview
                    vscode.commands.executeCommand('whattheduck.refactor', message.filters);
                    break;
                case 'save':
                    this.saveConfig(message.filters);
                    break;                    
            }
        });
    }

    private saveConfig(filters: string) {    
        // Get the path of the globalStorageUri
        const globalStorageDir = this.context.globalStorageUri.fsPath;
    
        // Create the 'config' folder inside the globalStorage directory
        const configDir = path.join(globalStorageDir, 'config');
        
        // Check if the 'config' folder exists, if not, create it
        if (!fs.existsSync(configDir)) {
            fs.mkdirSync(configDir, { recursive: true });
        }
    
        // Define the full path for the filter config file
        const configPath = path.join(configDir, 'filter-config.json');
    
        // Write the filters to the JSON file inside the 'config' folder
        fs.writeFileSync(configPath, filters, 'utf8');
        
        const filtersArray = JSON.parse(filters);
        vscode.window.showInformationMessage(`Configuration saved successfully! Filters: ${filtersArray.join(', ')}`);
    }

    private loadConfig(webview: vscode.Webview) {
        const configPath = path.join(this.context.globalStorageUri.fsPath, 'config', 'filter-config.json');
        if (fs.existsSync(configPath)) {
            try {
                const filters = fs.readFileSync(configPath, 'utf8');
                webview.postMessage({ command: 'load', filters });
            } catch (error) {
                console.error('Failed to read or parse the config file:', error);
                webview.postMessage({ command: 'load', filters: '[]' });  // Send empty array as fallback
            }
        } else {
            webview.postMessage({ command: 'load', filters: '[]' });  // No config, send empty array
        }
    }


    private getWebviewContent(webview: vscode.Webview): string {
        const webviewFolder = path.join(this.extensionUri.fsPath, '/src/components/webview');

        const htmlPath = path.join(webviewFolder, 'webview.html');

        let html = fs.readFileSync(htmlPath, 'utf-8');

        const cssUri = webview.asWebviewUri(vscode.Uri.file(path.join(webviewFolder, 'webview.css')));
        const jsUri = webview.asWebviewUri(vscode.Uri.file(path.join(webviewFolder, 'webview.js')));

        html = html.replace('{{cssUri}}', cssUri.toString());
        html = html.replace('{{jsUri}}', jsUri.toString());

        return html;
    }
}
