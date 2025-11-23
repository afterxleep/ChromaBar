import * as vscode from 'vscode';
import { ColorManager } from './colorManager';
import { StatusBarManager } from './statusBarItem';
import { getWorkspaceColors } from './colors';

let colorManager: ColorManager;
let statusBarManager: StatusBarManager;

export function activate(context: vscode.ExtensionContext) {
  console.log('ChromaBar extension is now active!');
  
  // Initialize managers
  colorManager = new ColorManager(context);
  statusBarManager = new StatusBarManager();
  
  // Check if we have a workspace and update status bar with current color if exists
  if (vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders.length > 0) {
    const currentColor = colorManager.getCurrentColor();
    if (currentColor) {
      statusBarManager.updateStatusBar(currentColor);
      console.log(`ChromaBar: Restored color ${currentColor} for workspace`);
    }
  }
  
  // Register command to select color
  const selectColorCommand = vscode.commands.registerCommand(
    'chromabar.selectColor',
    async () => {
      const currentColor = colorManager.getCurrentColor();
      const allColors = getWorkspaceColors();
      
      // Create quick pick items
      const items: vscode.QuickPickItem[] = allColors.map(color => {
        // Create a colored dot icon
        const svg = `<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="8" r="6" fill="${color.value}"/></svg>`;
        const iconPath = vscode.Uri.parse(`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`);
        
        return {
          label: color.label.replace('$(circle-filled) ', ''),
          description: color.value,
          picked: currentColor === color.value,
          iconPath
        };
      });
      
      // Add reset option at the end
      items.push({
        label: 'Reset Colors',
        iconPath: new vscode.ThemeIcon('clear-all')
      });
      
      const selected = await vscode.window.showQuickPick(items, {
        placeHolder: 'Select a workspace color',
        title: 'Workspace Color Picker'
      });
      
      if (selected) {
        if (selected.label === 'Reset Colors') {
          await colorManager.resetColors();
          statusBarManager.updateStatusBar();
        } else {
          const selectedColor = allColors.find(
            c => c.label === selected.label || c.label === `$(circle-filled) ${selected.label}`
          );
          if (selectedColor) {
            await colorManager.applyColor(selectedColor.value);
            statusBarManager.updateStatusBar(selectedColor.value);
          }
        }
      }
    }
  );
  
  // Register command to reset colors
  const resetColorCommand = vscode.commands.registerCommand(
    'chromabar.resetColor',
    async () => {
      await colorManager.resetColors();
      statusBarManager.updateStatusBar();
    }
  );
  
  // Listen for configuration changes
  const configChangeListener = vscode.workspace.onDidChangeConfiguration(e => {
    if (e.affectsConfiguration('workbench.colorCustomizations')) {
      const currentColor = colorManager.getCurrentColor();
      statusBarManager.updateStatusBar(currentColor);
    }
  });
  
  // Listen for workspace folder changes
  const workspaceFolderListener = vscode.workspace.onDidChangeWorkspaceFolders(() => {
    // Update status bar when workspace changes
    const currentColor = colorManager.getCurrentColor();
    statusBarManager.updateStatusBar(currentColor);
    if (currentColor) {
      console.log(`ChromaBar: Workspace changed, color is ${currentColor}`);
    }
  });
  
  
  // Register disposables
  context.subscriptions.push(
    selectColorCommand,
    resetColorCommand,
    configChangeListener,
    workspaceFolderListener,
    statusBarManager
  );
}

export function deactivate() {
  console.log('ChromaBar extension deactivated');
}