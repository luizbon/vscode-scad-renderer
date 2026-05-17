import { McpManager } from '../src/mcp/McpManager';
import * as path from 'path';

/**
 * Verification script for the Onshape MCP sidecar.
 * Using Australian English in comments.
 */
async function verify() {
    const sidecarPath = path.join(__dirname, '../bin/onshape-mcp.js');
    console.log(`Starting sidecar from: ${sidecarPath}`);

    const manager = new McpManager('node', [sidecarPath], { ONSHAPE_API_KEY: 'test-key' });

    try {
        manager.startServer();
        console.log('Server started.');

        console.log('Initialising...');
        const initResult = await manager.initialize();
        console.log('Initialisation result:', JSON.stringify(initResult, null, 2));

        console.log('Listing tools...');
        const tools = await manager.listTools();
        console.log('Available tools:', JSON.stringify(tools, null, 2));

        if (tools.length > 0) {
            const toolName = tools[0].name;
            console.log(`Calling tool: ${toolName}...`);
            const callResult = await manager.callMethod('tools/call', {
                name: toolName,
                arguments: {}
            });
            console.log('Call result:', JSON.stringify(callResult, null, 2));
        }

        console.log('Verification successful!');
    } catch (err) {
        console.error('Verification failed:', err);
    } finally {
        manager.stopServer();
        process.exit(0);
    }
}

verify();
