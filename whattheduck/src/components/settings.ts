import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export class mySettings {
    private readonly extensionUri: vscode.Uri;
    private languages = ['javascript', 'typescript', 'python', 'java', 'c', 'c++', 'c#', 'rust'];
    private languageSettings: { [key: string]: boolean } | undefined = undefined;
    // Global variable to hold the reference to the webview panel
    private settingsPanel: vscode.WebviewPanel | undefined;

    constructor(private readonly context: vscode.ExtensionContext) {
        this.extensionUri = context.extensionUri;
    }

    private initializeLanguageSettigns() {
        this.languageSettings = {};

        this.languages.forEach((language) => {
            this.languageSettings![language] = true;
        });
    }

    private generateJsonString() {
        const settingsArray = Object.keys(this.languageSettings!)
            .filter((language) => this.languageSettings![language])
            .map((language) => language);

        return JSON.stringify(settingsArray);
    }

    // Function to save the settings
    private saveSettings() {
        // Get the path of the globalStorageUri
        const globalStorageDir = this.context.globalStorageUri.fsPath;

        // Create the 'settings' folder inside the globalStorage directory
        const settingsDir = path.join(globalStorageDir, 'settings');

        // Check if the 'config' folder exists, if not, create it
        if (!fs.existsSync(settingsDir)) {
            fs.mkdirSync(settingsDir, { recursive: true });
        }

        // Define the full path for the settings file
        const configPath = path.join(settingsDir, 'settings.json');

        const settingsArray = this.generateJsonString();

        // Write the filters to the JSON file inside the 'config' folder
        fs.writeFileSync(configPath, settingsArray, 'utf8');

        vscode.window.showInformationMessage(`Configuration saved successfully! Settings: ${settingsArray}`);
    }

    private loadSettings() {
        const settingsPath = path.join(this.context.globalStorageUri.fsPath, 'settings', 'settings.json');
        if (fs.existsSync(settingsPath)) {
            try {
                const settings = fs.readFileSync(settingsPath, 'utf8');
                return true;
            } catch (error) {
                vscode.window.showErrorMessage('Failed to read or parse the settings file');
                return false;
            }
        } else {
            return false;
        }
    }

    public createSettingsWebview() {
        if (!this.languageSettings) {
            this.initializeLanguageSettigns();
        }

        if (this.settingsPanel) {
            if (!this.settingsPanel.visible) {
                this.settingsPanel.reveal(vscode.ViewColumn.Beside);
            }
        } else {
            this.settingsPanel = vscode.window.createWebviewPanel(
                'settings',
                'Settings',
                vscode.ViewColumn.One,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true,
                    localResourceRoots: [
                        vscode.Uri.file(path.join(__dirname, '../resources'))
                    ]
                }
            );

            // Set the logo
            this.settingsPanel.iconPath = vscode.Uri.file(path.join(__dirname, '../../resources/whattheduck.jpg'));

            // Set the HTML content for the settings panel
            this.settingsPanel.webview.html = this.getSettingsContent();

            // Set up a listener for messages from the webview
            this.settingsPanel.webview.onDidReceiveMessage(
                message => {
                    if (message.command === 'toggleLanguage') {
                        const { language, value } = message;
                        if (language in this.languageSettings!) {
                            this.languageSettings![language] = value;
                            this.saveSettings();
                        }
                    }
                },
                undefined
            );

            // If the panel is closed, undefine the reference
            this.settingsPanel.onDidDispose(() => {
                this.settingsPanel = undefined;
            });
        }
    }

    // Function to get the content of the settings page
    private getSettingsContent(): string {
        const htmlPath = vscode.Uri.file(path.join(__dirname, '../../src/components/WebViews/settings.html'));
        let htmlContent = fs.readFileSync(htmlPath.fsPath, 'utf8');

        const checkboxesHtml = Object.keys(this.languageSettings!)
            .map((language) => {
                const checked = this.languageSettings![language] ? 'checked' : '';
                return `
                <div class="toggle-container">
                    <span class="toggle-label">Enable ${language}:</span>
                    <input type="checkbox" id="${language}Toggle" ${checked}>
                </div>
            `;
            })
            .join('\n');

        htmlContent = htmlContent.replace('{{checkboxes}}', checkboxesHtml);

        return htmlContent;
    }
} 