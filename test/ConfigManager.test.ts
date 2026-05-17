import { expect } from 'chai';
import * as vscode from 'vscode';
import { ConfigManager } from '../src/mcp/ConfigManager';

describe('ConfigManager', () => {
    let mockSecrets: Map<string, string>;
    let mockContext: any;
    let configManager: ConfigManager;

    beforeEach(() => {
        mockSecrets = new Map();
        mockContext = {
            secrets: {
                get: async (key: string) => mockSecrets.get(key),
                store: async (key: string, value: string) => {
                    mockSecrets.set(key, value);
                },
                delete: async (key: string) => {
                    mockSecrets.delete(key);
                }
            }
        };
        configManager = new ConfigManager(mockContext as vscode.ExtensionContext);
    });

    it('should store and retrieve credentials securely', async () => {
        const platform = 'onshape';
        const creds = { accessKey: 'abc', secretKey: '123' };

        await configManager.setCredentials(platform, creds);
        const retrieved = await configManager.getCredentials(platform);

        expect(retrieved).to.deep.equal(creds);
        expect(mockSecrets.get(`cad-bridge.${platform}`)).to.equal(JSON.stringify(creds));
    });

    it('should return undefined if credentials do not exist', async () => {
        const retrieved = await configManager.getCredentials('nonexistent');
        expect(retrieved).to.be.undefined;
    });

    it('should correctly report if credentials exist', async () => {
        const platform = 'fusion360';
        expect(await configManager.hasCredentials(platform)).to.be.false;

        await configManager.setCredentials(platform, { clientId: 'id', clientSecret: 'secret' });
        expect(await configManager.hasCredentials(platform)).to.be.true;
    });
});
