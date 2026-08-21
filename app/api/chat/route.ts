import {
    streamText,
    UIMessage,
    convertToModelMessages,
    createUIMessageStreamResponse,
    toUIMessageStream,
} from 'ai';
import { openrouter } from '@openrouter/ai-sdk-provider';

export async function POST(req: Request) {
    const { messages, model }: { messages: UIMessage[]; model?: string } = await req.json();

    const result = streamText({
        model: openrouter(model ?? "google/gemini-3.7-flash"),
        messages: await convertToModelMessages(messages),
    });

    return createUIMessageStreamResponse({
        stream: toUIMessageStream({ stream: result.stream }),
    });
}