import * as vscode from 'vscode';

export interface McpTool {
    name: string;
    description: string;
    inputSchema: any;
}

export interface McpResponse<T = any> {
    jsonrpc: '2.0';
    id: number | string;
    result?: T;
    error?: {
        code: number;
        message: string;
        data?: any;
    };
}

export interface McpRequest {
    jsonrpc: '2.0';
    id: number | string;
    method: string;
    params?: any;
}
