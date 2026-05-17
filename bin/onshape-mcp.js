#!/usr/bin/env node

/**
 * Dummy Onshape MCP server for testing.
 * Implements basic JSON-RPC protocol over stdin/stdout.
 * Using Australian English in comments.
 */

const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    terminal: false
});

// Mock tools available in this sidecar
const tools = [
    {
        name: 'onshape_list_documents',
        description: 'List documents available in Onshape.',
        inputSchema: {
            type: 'object',
            properties: {
                filter: { type: 'string', description: 'Filter documents by name.' }
            }
        }
    },
    {
        name: 'onshape_get_part_studio',
        description: 'Get details of a specific Part Studio.',
        inputSchema: {
            type: 'object',
            properties: {
                did: { type: 'string', description: 'Document ID' },
                wid: { type: 'string', description: 'Workspace ID' },
                eid: { type: 'string', description: 'Element ID' }
            },
            required: ['did', 'wid', 'eid']
        }
    },
    {
        name: 'onshape_view_capture',
        description: 'Capture a screenshot of the current Onshape view.',
        inputSchema: {
            type: 'object',
            properties: {
                did: { type: 'string', description: 'Document ID' },
                wid: { type: 'string', description: 'Workspace ID' },
                eid: { type: 'string', description: 'Element ID' }
            },
            required: ['did', 'wid', 'eid']
        }
    },
    {
        name: 'onshape_view_control',
        description: 'Control the camera view in Onshape.',
        inputSchema: {
            type: 'object',
            properties: {
                did: { type: 'string', description: 'Document ID' },
                wid: { type: 'string', description: 'Workspace ID' },
                eid: { type: 'string', description: 'Element ID' },
                command: { type: 'string', enum: ['top', 'bottom', 'left', 'right', 'front', 'back', 'isometric'], description: 'View command' }
            },
            required: ['did', 'wid', 'eid', 'command']
        }
    }
];

rl.on('line', (line) => {
    try {
        const request = JSON.parse(line);
        if (request.method === 'initialize') {
            sendResponse(request.id, {
                protocolVersion: '2024-11-05',
                capabilities: {},
                serverInfo: {
                    name: 'onshape-dummy-mcp',
                    version: '0.1.0'
                }
            });
        } else if (request.method === 'tools/list') {
            sendResponse(request.id, { tools });
        } else if (request.method === 'tools/call') {
            handleToolCall(request.id, request.params);
        } else {
            sendError(request.id, -32601, `Method not found: ${request.method}`);
        }
    } catch (err) {
        // Silent catch for invalid JSON
    }
});

function handleToolCall(id, params) {
    const { name, arguments: args } = params;
    
    if (name === 'onshape_list_documents') {
        sendResponse(id, {
            content: [
                { type: 'text', text: 'Document 1: My Rocket' },
                { type: 'text', text: 'Document 2: Mars Rover' }
            ]
        });
    } else if (name === 'onshape_get_part_studio') {
        sendResponse(id, {
            content: [
                { type: 'text', text: `Part Studio details for ${args.did}/${args.wid}/${args.eid}: Solid parts found: Body, Wing, Tail.` }
            ]
        });
    } else if (name === 'onshape_view_capture') {
        // Return a mock Base64 string for a PNG thumbnail
        sendResponse(id, {
            content: [
                { 
                    type: 'text', 
                    text: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' 
                }
            ]
        });
    } else if (name === 'onshape_view_control') {
        sendResponse(id, {
            content: [
                { type: 'text', text: `Camera view updated to ${args.command} for ${args.did}/${args.wid}/${args.eid}.` }
            ]
        });
    } else {
        sendError(id, -32602, `Invalid tool name: ${name}`);
    }
}

function sendResponse(id, result) {
    process.stdout.write(JSON.stringify({
        jsonrpc: '2.0',
        id,
        result
    }) + '\n');
}

function sendError(id, code, message) {
    process.stdout.write(JSON.stringify({
        jsonrpc: '2.0',
        id,
        error: { code, message }
    }) + '\n');
}
