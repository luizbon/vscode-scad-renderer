import * as child_process from 'child_process';
import * as readline from 'readline';
import * as vscode from 'vscode';
import { McpRequest, McpResponse, McpTool } from './types';

/**
 * Manages the lifecycle and communication with an MCP server process.
 * Using Australian English in comments for clarity.
 */
export class McpManager {
    private process: child_process.ChildProcess | null = null;
    private nextId: number = 1;
    private pendingRequests: Map<number | string, { resolve: (val: any) => void, reject: (err: any) => void }> = new Map();

    constructor(
        private readonly command: string,
        private readonly args: string[] = [],
        private readonly env: Record<string, string> = {}
    ) {}

    /**
     * Spawns the MCP server process and sets up communication channels.
     */
    public startServer(): void {
        this.process = child_process.spawn(this.command, this.args, {
            env: { ...process.env, ...this.env }
        });

        if (!this.process.stdout) {
            throw new Error('Failed to capture server stdout');
        }

        const rl = readline.createInterface({
            input: this.process.stdout,
            terminal: false
        });

        rl.on('line', (line) => {
            console.log('RECEIVED LINE:', line);
            try {
                const response: McpResponse = JSON.parse(line);
                const pending = this.pendingRequests.get(response.id);
                if (pending) {
                    this.pendingRequests.delete(response.id);
                    if (response.error) {
                        pending.reject(new Error(response.error.message));
                    } else {
                        pending.resolve(response.result);
                    }
                }
            } catch (err) {
                console.error('Error parsing MCP response:', err);
            }
        });

        this.process.on('error', (err) => {
            console.error('MCP server process error:', err);
        });

        this.process.on('exit', (code) => {
            console.log(`MCP server process exited with code ${code}`);
            this.process = null;
        });
    }

    /**
     * Calls a method on the MCP server using JSON-RPC.
     */
    public async callMethod<T = any>(method: string, params?: any): Promise<T> {
        if (!this.process || !this.process.stdin) {
            throw new Error('Server process not started or stdin unavailable');
        }

        const id = this.nextId++;
        const request: McpRequest = {
            jsonrpc: '2.0',
            id,
            method,
            params
        };

        return new Promise<T>((resolve, reject) => {
            this.pendingRequests.set(id, { resolve, reject });
            this.process!.stdin!.write(JSON.stringify(request) + '\n');
        });
    }

    /**
     * Initialises the connection with the server.
     */
    public async initialize(): Promise<any> {
        return this.callMethod('initialize', {
            protocolVersion: '2024-11-05',
            capabilities: {},
            clientInfo: {
                name: 'vscode-scad-renderer',
                version: '0.1.0'
            }
        });
    }

    /**
     * Lists tools available on the server.
     */
    public async listTools(): Promise<McpTool[]> {
        const result = await this.callMethod('tools/list');
        return result.tools || [];
    }

    /**
     * Registers tools with VS Code's language model tools.
     */
    public registerTools(tools: McpTool[]): vscode.Disposable[] {
        const disposables: vscode.Disposable[] = [];
        for (const tool of tools) {
            const disposable = vscode.lm.registerTool(tool.name, {
                invoke: async (options, token) => {
                    const result = await this.callMethod('tools/call', {
                        name: tool.name,
                        arguments: options.input
                    });

                    // Map MCP content items to VS Code tool result parts
                    const parts = (result.content || []).map((content: any) => {
                        if (content.type === 'text') {
                            return new vscode.LanguageModelTextPart(content.text);
                        }
                        // Fallback for other content types as JSON
                        return new vscode.LanguageModelTextPart(JSON.stringify(content));
                    });

                    return new vscode.LanguageModelToolResult(parts);
                }
            });
            disposables.push(disposable);
        }
        return disposables;
    }

    /**
     * Stops the server process.
     */
    public stopServer(): void {
        if (this.process) {
            this.process.kill();
        }
    }
}
