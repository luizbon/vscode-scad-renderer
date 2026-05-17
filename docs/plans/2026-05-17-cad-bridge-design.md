# Multi-Platform CAD Bridge Design (Onshape & Fusion 360)

## Overview
This document outlines the design for integrating Onshape and Fusion 360 support into the \`vscode-scad-renderer\` extension using the Model Context Protocol (MCP). The goal is to provide a "Full Bridge" AI experience where the \`@scad\` assistant can perform tasks and answer questions across OpenSCAD, Onshape, and Fusion 360.

## Architecture

### 1. MCP Sidecar Host
The extension will manage the lifecycle of pre-bundled MCP server subprocesses. These sidecars handle the complex API interactions with cloud-based CAD platforms.
- **Onshape Sidecar**: Communicates with the Onshape REST API.
- **Fusion 360 Sidecar**: Communicates with Autodesk Platform Services (APS) or a local desktop proxy.

### 2. Dynamic Tool Registration
The extension host will:
- Spawn sidecars on activation.
- Query available tools via the MCP \`listTools\` capability.
- Dynamically register these as VS Code \`LanguageModelTool\`s.
- This allows for "evergreen" updates to CAD capabilities without needing a full extension release for every new tool.

### 3. Unified Visual Interface (Visual Agentic Reasoning)
To enable the AI to "see" and debug models across all platforms, each sidecar MUST implement a standardized set of visual tools:
- \`view_capture\`: Returns a screenshot (PNG/Base64) of the current model.
- \`view_control\`: Allows the AI to rotate/zoom the camera.
- \`render_state\`: Triggers a model rebuild/refresh.

## Security & Configuration

### Secret Storage
Credentials (API Keys, OAuth Tokens) for Onshape and Autodesk will be stored securely using \`vscode.SecretStorage\`. They will never be saved in plaintext settings or the workspace.

### Setup Flow
A new command \`SCAD: Setup CAD Accounts\` will provide a guided setup process to input and verify platform credentials.

## Agent Orchestration

### Multi-Agent Integration
The existing \`scad-orchestrator\` will be updated with:
- Knowledge of the new \`onshape_*\` and \`fusion_*\` toolsets.
- Strategies for cross-platform data flow (e.g., using Onshape as a reference for OpenSCAD parameters).
- Enhanced visual QA that can compare screenshots from different platforms.

### New Chat Command
- \`/bridge\`: Explicitly triggers cross-platform reasoning and synchronization tasks.

## Implementation Phases
1. **Phase 1: MCP Core & Sidecar Management** - Basic process hosting and tool discovery.
2. **Phase 2: Secure Credential Management** - SecretStorage integration and setup UI.
3. **Phase 3: Visual Toolset Implementation** - \`view_capture\` and \`view_control\` for Onshape/Fusion.
4. **Phase 4: Agent Skill Updates** - Updating orchestrator and coder skills to utilize the new bridge.
