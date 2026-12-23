import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import {
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  tool,
  toUIMessageStream,
} from 'ai';
import { Document, type DocumentData } from 'flexsearch';
import { z } from 'zod';
import { source } from '@/lib/source';
import type { SearchTool } from '../../../components/ai/search';

const MAX_BODY_BYTES = 64 * 1024;
const MAX_MESSAGES = 20;
const MAX_TEXT_LENGTH = 4_000;
const MAX_TOTAL_TEXT_LENGTH = 20_000;

interface CustomDocument extends DocumentData {
  url: string;
  title: string;
  description: string;
  content: string;
}
const searchServer = createSearchServer();

async function createSearchServer() {
  const search = new Document<CustomDocument>({
    document: {
      id: 'url',
      index: ['title', 'description', 'content'],
      store: true,
    },
  });

  const docs = await chunkedAll(
    source.getPages().map(async (page) => {
      if (!('getText' in page.data)) return null;

      return {
        title: page.data.title,
        description: page.data.description,
        url: page.url,
        content: await page.data.getText('processed'),
      } as CustomDocument;
    }),
  );

  for (const doc of docs) {
    if (doc) search.add(doc);
  }

  return search;
}

async function chunkedAll<O>(promises: Promise<O>[]): Promise<O[]> {
  const SIZE = 50;
  const out: O[] = [];
  for (let i = 0; i < promises.length; i += SIZE) {
    out.push(...(await Promise.all(promises.slice(i, i + SIZE))));
  }
  return out;
}

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

const textPartSchema = z.object({
  type: z.literal('text'),
  text: z.string().min(1).max(MAX_TEXT_LENGTH),
});

const clientContextSchema = z.object({
  type: z.literal('data-client'),
  data: z.object({
    location: z.string().max(2_000),
  }),
});

const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        id: z.string().min(1).max(128),
        role: z.enum(['user', 'assistant']),
        parts: z.array(z.unknown()).min(1).max(20),
      }),
    )
    .min(1)
    .max(MAX_MESSAGES),
});

/** System prompt, you can update it to provide more specific information. */
const systemPrompt = [
  'You are an AI assistant for a documentation site.',
  'Use the `search` tool to retrieve relevant docs context before answering when needed.',
  'The `search` tool returns raw JSON results from documentation. Use those results to ground your answer and cite sources as markdown links using the document `url` field when available.',
  'If you cannot find the answer in search results, say you do not know and suggest a better search query.',
].join('\n');

export async function POST(req: Request) {
  const contentLength = req.headers.get('content-length');
  if (contentLength && Number(contentLength) > MAX_BODY_BYTES) {
    return Response.json(
      { error: 'Request body is too large.' },
      { status: 413 },
    );
  }

  let requestBody: string;
  try {
    const body = await req.arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) {
      return Response.json(
        { error: 'Request body is too large.' },
        { status: 413 },
      );
    }
    requestBody = new TextDecoder().decode(body);
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(requestBody);
  } catch {
    return Response.json(
      { error: 'Request body must be valid JSON.' },
      { status: 400 },
    );
  }

  const parsed = chatRequestSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return Response.json(
      { error: 'Unsupported or oversized chat message.' },
      { status: 400 },
    );
  }

  const modelMessages: Array<{ role: 'user' | 'assistant'; content: string }> =
    [];
  let totalTextLength = 0;
  let hasUserMessage = false;

  for (const message of parsed.data.messages) {
    const contentParts: string[] = [];
    hasUserMessage ||= message.role === 'user';

    for (const part of message.parts) {
      const textPart = textPartSchema.safeParse(part);
      if (textPart.success) {
        totalTextLength += textPart.data.text.length;
        contentParts.push(textPart.data.text);
        continue;
      }

      if (message.role === 'user') {
        const contextPart = clientContextSchema.safeParse(part);
        if (!contextPart.success) {
          return Response.json(
            { error: 'Unsupported user message part.' },
            { status: 400 },
          );
        }
        const contextText = `[Client Context: ${JSON.stringify(contextPart.data.data)}]`;
        totalTextLength += contextText.length;
        contentParts.push(contextText);
      }
    }

    if (message.role === 'user' && contentParts.length === 0) {
      return Response.json(
        { error: 'User messages must contain text.' },
        { status: 400 },
      );
    }

    if (contentParts.length > 0) {
      modelMessages.push({
        role: message.role,
        content: contentParts.join('\n'),
      });
    }

    if (totalTextLength > MAX_TOTAL_TEXT_LENGTH) {
      return Response.json(
        { error: 'Chat history is too large.' },
        { status: 413 },
      );
    }
  }

  if (!hasUserMessage || modelMessages.length === 0) {
    return Response.json(
      { error: 'A user message is required.' },
      { status: 400 },
    );
  }

  const result = streamText({
    model: openrouter.chat(
      process.env.OPENROUTER_MODEL ?? 'anthropic/claude-3.5-sonnet',
    ),
    instructions: systemPrompt,
    stopWhen: stepCountIs(3),
    maxOutputTokens: 1_024,
    tools: {
      search: searchTool,
    },
    messages: modelMessages,
    toolChoice: 'auto',
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}

const searchTool = tool({
  description: 'Search the docs content and return raw JSON results.',
  inputSchema: z.object({
    query: z.string().min(1).max(500),
    limit: z.number().int().min(1).max(10).default(5),
  }),
  async execute({ query, limit }) {
    const search = await searchServer;
    return await search.searchAsync(query, {
      limit,
      merge: true,
      enrich: true,
    });
  },
}) satisfies SearchTool;
