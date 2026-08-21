import {
  streamText,
  type UIMessage,
  createUIMessageStreamResponse,
  toUIMessageStream,
} from 'ai';
import { openrouter } from '@openrouter/ai-sdk-provider';
import { createChatPrompt } from './prompt';

export async function POST(req: Request) {
  const { messages, model, imageDescription }: {
    messages: UIMessage[];
    model?: string;
    imageDescription?: string;
  } = await req.json();
  const prompt = await createChatPrompt(messages, imageDescription);

  const result = streamText({
    model: openrouter(model ?? 'google/gemini-3.7-flash'),
    ...prompt,
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
