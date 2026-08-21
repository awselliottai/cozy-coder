import {
  streamText,
  type UIMessage,
  createUIMessageStreamResponse,
  toUIMessageStream,
  isStepCount,
} from 'ai';
import { openrouter } from '@openrouter/ai-sdk-provider';
import { createChatPrompt } from './prompt';

export async function POST(req: Request) {
  const { messages, model, imageDescription }: {
    messages: UIMessage[];
    model?: string;
    imageDescription?: string;
  } = await req.json();
  const selectedModel = model ?? 'google/gemini-3.7-flash';

  console.log(`[API /chat] Streaming response with model: ${selectedModel} (web_search tool enabled)`);
  const prompt = await createChatPrompt(messages, imageDescription);

  const result = streamText({
    model: openrouter(selectedModel),
    tools: {
      web_search: openrouter.tools.webSearch({
        maxResults: 5,
      }),
    },
    stopWhen: isStepCount(5),
    ...prompt,
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      sendSources: true,
      sendReasoning: true,
    }),
  });
}
