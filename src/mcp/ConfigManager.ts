import * as vscode from 'vscode';

/**
 * Manages secure storage of CAD platform credentials using vscode.SecretStorage.
 * Using Australian English in comments for consistency.
 */
export class ConfigManager {
    constructor(private readonly context: vscode.ExtensionContext) {}

    /**
     * Retrieves credentials for a specific platform.
     */
    public async getCredentials(platform: string): Promise<any> {
        const secret = await this.context.secrets.get(`cad-bridge.${platform}`);
        return secret ? JSON.parse(secret) : undefined;
    }

    /**
     * Stores credentials for a specific platform securely.
     */
    public async setCredentials(platform: string, secrets: any): Promise<void> {
        await this.context.secrets.store(`cad-bridge.${platform}`, JSON.stringify(secrets));
    }

    /**
     * Checks if credentials exist for a specific platform.
     */
    public async hasCredentials(platform: string): Promise<boolean> {
        const credentials = await this.getCredentials(platform);
        return !!credentials;
    }
}
