#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError, } from '@modelcontextprotocol/sdk/types.js';
import { google } from 'googleapis';
import { z } from 'zod';
import { TokenManager, GOOGLE_ALL_SCOPES } from '@google-mcp/shared-auth';
// Define Zod schemas for validation
const CreatePresentationSchema = z.object({
    title: z.string()
});
const GetPresentationSchema = z.object({
    presentationId: z.string()
});
const UpdatePresentationSchema = z.object({
    presentationId: z.string(),
    requests: z.array(z.object({
        operation: z.string(),
        insertionIndex: z.number().optional(),
        predefinedLayout: z.string().optional(),
        layoutId: z.string().optional(),
        objectId: z.string().optional(),
        text: z.string().optional(),
        shapeType: z.string().optional(),
        pageObjectId: z.string().optional(),
        size: z.any().optional(),
        transform: z.any().optional(),
        replaceText: z.string().optional(),
        containsText: z.any().optional(),
        textRange: z.any().optional(),
        objectIds: z.array(z.string()).optional()
    }))
});
const DeletePresentationSchema = z.object({
    presentationId: z.string()
});
const AddSlideSchema = z.object({
    presentationId: z.string(),
    insertionIndex: z.number().optional(),
    layoutId: z.string().optional()
});
const AddTextSchema = z.object({
    presentationId: z.string(),
    slideId: z.string(),
    text: z.string(),
    elementId: z.string().optional()
});
const CreateSlideSchema = z.object({
    presentationId: z.string(),
    insertionIndex: z.number().optional(),
    layoutId: z.string().optional()
});
class GoogleSlidesMCP {
    constructor() {
        this.server = new Server({
            name: 'google-slides-mcp',
            version: '1.0.0',
        }, {
            capabilities: {
                tools: {},
            },
        });
        this.setupToolHandlers();
        // Error handling
        this.server.onerror = (error) => console.error('[MCP Error]', error);
        process.on('SIGINT', async () => {
            await this.server.close();
            process.exit(0);
        });
    }
    async getSlidesClient() {
        const oauth2Client = await this.tokenManager.getOAuth2Client();
        return google.slides({ version: 'v1', auth: oauth2Client });
    }
    setupToolHandlers() {
        this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
            tools: [
                {
                    name: 'create_presentation',
                    description: 'Create a new Google Slides presentation',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            title: {
                                type: 'string',
                                description: 'Title of the presentation',
                            }
                        },
                        required: ['title'],
                    },
                },
                {
                    name: 'get_presentation',
                    description: 'Get presentation content',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            presentationId: {
                                type: 'string',
                                description: 'ID of the presentation to retrieve',
                            },
                        },
                        required: ['presentationId'],
                    },
                },
                {
                    name: 'update_presentation',
                    description: 'Update presentation content using batch operations',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            presentationId: {
                                type: 'string',
                                description: 'ID of the presentation to update',
                            },
                            requests: {
                                type: 'array',
                                items: {
                                    type: 'object',
                                },
                                description: 'Array of update requests',
                            },
                        },
                        required: ['presentationId', 'requests'],
                    },
                },
                {
                    name: 'delete_presentation',
                    description: 'Delete a presentation',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            presentationId: {
                                type: 'string',
                                description: 'ID of the presentation to delete',
                            },
                        },
                        required: ['presentationId'],
                    },
                },
                {
                    name: 'add_slide',
                    description: 'Add a new slide to a presentation',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            presentationId: {
                                type: 'string',
                                description: 'ID of the presentation',
                            },
                            insertionIndex: {
                                type: 'number',
                                description: 'Index where to insert the slide (optional)',
                            },
                            layoutId: {
                                type: 'string',
                                description: 'Layout ID for the slide (optional)',
                            },
                        },
                        required: ['presentationId'],
                    },
                },
                {
                    name: 'add_text',
                    description: 'Add text to a slide',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            presentationId: {
                                type: 'string',
                                description: 'ID of the presentation',
                            },
                            slideId: {
                                type: 'string',
                                description: 'ID of the slide',
                            },
                            text: {
                                type: 'string',
                                description: 'Text to add',
                            },
                            elementId: {
                                type: 'string',
                                description: 'Element ID for the text box (optional)',
                            },
                        },
                        required: ['presentationId', 'slideId', 'text'],
                    },
                },
                {
                    name: 'create_slide',
                    description: 'Create a new slide in a presentation',
                    inputSchema: {
                        type: 'object',
                        properties: {
                            presentationId: {
                                type: 'string',
                                description: 'ID of the presentation',
                            },
                            insertionIndex: {
                                type: 'number',
                                description: 'Index where to insert the slide (optional)',
                            },
                            layoutId: {
                                type: 'string',
                                description: 'Layout ID for the slide (optional)',
                            },
                        },
                        required: ['presentationId'],
                    },
                },
            ],
        }));
        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            try {
                if (!request.params.arguments) {
                    throw new McpError(ErrorCode.InvalidParams, 'Missing arguments');
                }
                const slides = await this.getSlidesClient();
                switch (request.params.name) {
                    case 'create_presentation': {
                        const { title } = CreatePresentationSchema.parse(request.params.arguments);
                        const result = await slides.presentations.create({
                            requestBody: {
                                title: title
                            }
                        });
                        return {
                            content: [{
                                    type: 'text',
                                    text: `Created presentation: ${result.data.title} (${result.data.presentationId})`
                                }],
                        };
                    }
                    case 'get_presentation': {
                        const { presentationId } = GetPresentationSchema.parse(request.params.arguments);
                        const result = await slides.presentations.get({
                            presentationId: presentationId
                        });
                        return {
                            content: [{
                                    type: 'text',
                                    text: JSON.stringify(result.data, null, 2)
                                }],
                        };
                    }
                    case 'update_presentation': {
                        console.error('[DEBUG] Raw arguments:', JSON.stringify(request.params.arguments));
                        const { presentationId, requests } = UpdatePresentationSchema.parse(request.params.arguments);
                        console.error('[DEBUG] Parsed presentationId:', presentationId);
                        console.error('[DEBUG] Parsed requests:', JSON.stringify(requests));
                        if (!Array.isArray(requests) || requests.length === 0) {
                            throw new McpError(ErrorCode.InvalidParams, 'No operations provided');
                        }
                        // Build requests array internally from high-level ops
                        const builtRequests = [];
                        for (const op of requests) {
                            if (op.operation === 'addSlide') {
                                const createSlideReq = {
                                    insertionIndex: op.insertionIndex,
                                    slideLayoutReference: op.layoutId ? { layoutId: op.layoutId } : undefined
                                };
                                console.error('[DEBUG] update_presentation createSlideReq:', JSON.stringify(createSlideReq, null, 2));
                                // Compare with working add_slide handler
                                const workingAddSlideReq = {
                                    createSlide: {
                                        insertionIndex: op.insertionIndex,
                                        slideLayoutReference: op.layoutId ? { layoutId: op.layoutId } : undefined
                                    }
                                };
                                console.error('[DEBUG] working add_slide request:', JSON.stringify(workingAddSlideReq, null, 2));
                                builtRequests.push({
                                    createSlide: createSlideReq
                                });
                            }
                            else if (op.operation === 'add_text') {
                                // This requires a valid objectId (e.g., a shape or textbox created previously)
                                builtRequests.push({
                                    insertText: {
                                        objectId: op.objectId,
                                        text: op.text
                                    }
                                });
                            }
                            else if (op.operation === 'delete_object') {
                                builtRequests.push({
                                    deleteObject: {
                                        objectId: op.objectId
                                    }
                                });
                            }
                            else if (op.operation === 'create_shape') {
                                builtRequests.push({
                                    createShape: {
                                        objectId: op.objectId,
                                        shapeType: op.shapeType,
                                        elementProperties: {
                                            pageObjectId: op.pageObjectId,
                                            size: op.size,
                                            transform: op.transform
                                        }
                                    }
                                });
                            }
                            else if (op.operation === 'replaceAllText') {
                                const replaceAllTextReq = {
                                    replaceText: op.replaceText,
                                    containsText: op.containsText
                                };
                                if (op.objectIds) {
                                    replaceAllTextReq.objectIds = op.objectIds;
                                }
                                builtRequests.push({
                                    replaceAllText: replaceAllTextReq
                                });
                            }
                            else if (op.operation === 'insertText') {
                                builtRequests.push({
                                    insertText: {
                                        objectId: op.objectId,
                                        insertionIndex: op.insertionIndex,
                                        text: op.text
                                    }
                                });
                            }
                            else if (op.operation === 'deleteText') {
                                builtRequests.push({
                                    deleteText: {
                                        objectId: op.objectId,
                                        textRange: {
                                            type: 'FIXED_RANGE',
                                            startIndex: op.textRange.startIndex,
                                            endIndex: op.textRange.endIndex
                                        }
                                    }
                                });
                            }
                            else if (op.operation === 'deleteObject') {
                                builtRequests.push({
                                    deleteObject: {
                                        objectId: op.objectId
                                    }
                                });
                            }
                        }
                        if (builtRequests.length === 0) {
                            throw new McpError(ErrorCode.InvalidParams, 'No valid operations found');
                        }
                        console.error('[DEBUG] Built requests:', JSON.stringify(builtRequests, null, 2));
                        try {
                            const result = await slides.presentations.batchUpdate({
                                presentationId: presentationId,
                                requestBody: {
                                    requests: builtRequests
                                }
                            });
                            console.error('[DEBUG] batchUpdate result:', JSON.stringify(result.data, null, 2));
                            return {
                                content: [{
                                        type: 'text',
                                        text: 'Presentation updated successfully'
                                    }],
                            };
                        }
                        catch (err) {
                            console.error('[DEBUG] batchUpdate error:', err);
                            throw err;
                        }
                    }
                    case 'delete_presentation': {
                        const { presentationId } = DeletePresentationSchema.parse(request.params.arguments);
                        // Note: Google Slides API doesn't have a direct delete method
                        // We'll move it to trash using Drive API
                        const oauth2Client = await this.tokenManager.getOAuth2Client();
                        const drive = google.drive({ version: 'v3', auth: oauth2Client });
                        await drive.files.update({
                            fileId: presentationId,
                            requestBody: {
                                trashed: true
                            }
                        });
                        return {
                            content: [{
                                    type: 'text',
                                    text: 'Presentation moved to trash successfully'
                                }],
                        };
                    }
                    case 'add_slide': {
                        const { presentationId, insertionIndex, layoutId } = AddSlideSchema.parse(request.params.arguments);
                        const requests = [{
                                createSlide: {
                                    insertionIndex: insertionIndex,
                                    slideLayoutReference: layoutId ? { layoutId: layoutId } : undefined
                                }
                            }];
                        console.error('[DEBUG] add_slide requests:', JSON.stringify(requests, null, 2));
                        const result = await slides.presentations.batchUpdate({
                            presentationId: presentationId,
                            requestBody: { requests }
                        });
                        return {
                            content: [{
                                    type: 'text',
                                    text: 'Slide added successfully'
                                }],
                        };
                    }
                    case 'add_text': {
                        const { presentationId, slideId, text, elementId } = AddTextSchema.parse(request.params.arguments);
                        const textBoxId = elementId || `textbox_${Date.now()}`;
                        const requests = [
                            {
                                createShape: {
                                    objectId: textBoxId,
                                    shapeType: 'TEXT_BOX',
                                    elementProperties: {
                                        pageObjectId: slideId,
                                        size: {
                                            height: { magnitude: 100, unit: 'PT' },
                                            width: { magnitude: 300, unit: 'PT' }
                                        },
                                        transform: {
                                            scaleX: 1,
                                            scaleY: 1,
                                            translateX: 100,
                                            translateY: 100,
                                            unit: 'PT'
                                        }
                                    }
                                }
                            },
                            {
                                insertText: {
                                    objectId: textBoxId,
                                    text: text
                                }
                            }
                        ];
                        await slides.presentations.batchUpdate({
                            presentationId: presentationId,
                            requestBody: { requests }
                        });
                        return {
                            content: [{
                                    type: 'text',
                                    text: 'Text added to slide successfully'
                                }],
                        };
                    }
                    case 'create_slide': {
                        const { presentationId, insertionIndex, layoutId } = CreateSlideSchema.parse(request.params.arguments);
                        const requests = [{
                                createSlide: {
                                    insertionIndex: insertionIndex,
                                    slideLayoutReference: layoutId ? { layoutId: layoutId } : undefined
                                }
                            }];
                        console.error('[DEBUG] create_slide requests:', JSON.stringify(requests, null, 2));
                        const result = await slides.presentations.batchUpdate({
                            presentationId: presentationId,
                            requestBody: { requests }
                        });
                        return {
                            content: [{
                                    type: 'text',
                                    text: 'Slide created successfully'
                                }],
                        };
                    }
                    default:
                        throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${request.params.name}`);
                }
            }
            catch (error) {
                if (error instanceof McpError) {
                    throw error;
                }
                throw new McpError(ErrorCode.InternalError, error.message || 'Internal server error');
            }
        });
    }
    async run() {
        this.tokenManager = new TokenManager({
            service: 'slides',
            scopes: GOOGLE_ALL_SCOPES,
            oauthKeysPath: './gcp-oauth.keys.json'
        });
        const transport = new StdioServerTransport();
        await this.server.connect(transport);
        console.error('Google Slides MCP server running on stdio');
    }
}
// Start the server
const server = new GoogleSlidesMCP();
server.run().catch(console.error);
//# sourceMappingURL=index.js.map