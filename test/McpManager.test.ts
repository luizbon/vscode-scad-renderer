import { expect } from 'chai';
import * as vscode from 'vscode';
import { EventEmitter } from 'events';
import { PassThrough } from 'stream';
import { McpManager } from '../src/mcp/McpManager';

// Use require() to get the mutable CJS exports object
// eslint-disable-next-line @typescript-eslint/no-require-imports
const cp = require('child_process') as typeof import('child_process');

function stubProperty<T extends object>(obj: T, key: keyof T, value: unknown): () => void {
    const descriptor = Object.getOwnPropertyDescriptor(obj, key);
    Object.defineProperty(obj, key, { configurable: true, writable: true, value });
    return () => {
        if (descriptor) {
            Object.defineProperty(obj, key, { ...descriptor, configurable: true });
        }
    };
}

class MockChildProcess extends EventEmitter {
    stdout = new PassThrough();
    stdin = {
        write: (data: string) => {
            this.emit('stdin.write', data);
        }
    };
    stderr = new PassThrough();
    kill = () => {
        this.emit('exit', 0);
    };
}

describe('McpManager', () => {
    let mockProcess: MockChildProcess;
    let spawnCalled = false;
    let restoreSpawn: () => void;

    beforeEach(() => {
        spawnCalled = false;
        mockProcess = new MockChildProcess();
        
        restoreSpawn = stubProperty(cp, 'spawn', () => {
            spawnCalled = true;
            return mockProcess;
        });
    });

    afterEach(() => {
        restoreSpawn();
    });

    it('should spawn a server process', () => {
        const manager = new McpManager('node', ['server.js']);
        manager.startServer();
        expect(spawnCalled).to.be.true;
    });

    it('should send a JSON-RPC request and receive a response', async () => {
        const manager = new McpManager('node', ['server.js']);
        manager.startServer();

        const responsePromise = manager.callMethod('initialize', { name: 'test' });

        // Wait for stdin.write to be emitted
        mockProcess.on('stdin.write', (data: string) => {
            const request = JSON.parse(data);
            expect(request.method).to.equal('initialize');
            expect(request.params).to.deep.equal({ name: 'test' });

            // Simulate server response
            const response = {
                jsonrpc: '2.0',
                id: request.id,
                result: { protocolVersion: '2024-11-05' }
            };
            mockProcess.stdout.write(JSON.stringify(response) + '\n');
        });

        const result = await responsePromise;
        expect(result).to.deep.equal({ protocolVersion: '2024-11-05' });
    });
});
