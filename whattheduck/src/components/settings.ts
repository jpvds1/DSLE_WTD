import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

// Variable to hold the current settings
export let languageSettings: { [key: string]: boolean } | undefined = undefined;

function initializeLanguageSettigns() {
    const languages = ['javascript', 'typescript', 'python', 'java', 'c', 'c++', 'c#', 'rust'];

    languageSettings = {};

    languages.forEach((language) => {
        languageSettings![language] = true;
    });
}

// Global variable to hold the reference to the webview panel
let settingsPanel: vscode.WebviewPanel | undefined;

// Function to create the settings webview page
export function createSettingsWebview(context: vscode.ExtensionContext) {
    if (!languageSettings) {
        initializeLanguageSettigns();
    }

    if (settingsPanel) {
        if (!settingsPanel.visible) {
            settingsPanel.reveal(vscode.ViewColumn.Beside);
        }
    } else {
        settingsPanel = vscode.window.createWebviewPanel(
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
        settingsPanel.iconPath = vscode.Uri.file(path.join(__dirname, '../../resources/whattheduck.jpg'));

        // Set the HTML content for the settings panel
        settingsPanel.webview.html = getSettingsContent();

        // Set up a listener for messages from the webview
        settingsPanel.webview.onDidReceiveMessage(
            message => {
                if (message.command === 'toggleLanguage') {
                    const { language, value } = message;
                    if (language in languageSettings!) {
                        languageSettings![language] = value;
                    }
                }
            },
            undefined
        );

        // If the panel is closed, undefine the reference
        settingsPanel.onDidDispose(() => {
            settingsPanel = undefined;
        });
    }
}

// Function to get the content of the settings page
function getSettingsContent(): string {
    const htmlPath = vscode.Uri.file(path.join(__dirname, '../../src/components/WebViews/settings.html'));
    let htmlContent = fs.readFileSync(htmlPath.fsPath, 'utf8');

    const checkboxesHtml = Object.keys(languageSettings!)
        .map((language) => {
            const checked = languageSettings![language] ? 'checked' : '';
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