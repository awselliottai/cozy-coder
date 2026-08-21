import {
    streamText,
    UIMessage,
    convertToModelMessages,
    createUIMessageStreamResponse,
    toUIMessageStream,
} from 'ai';
import { openrouter } from '@openrouter/ai-sdk-provider';

export async function POST(req: Request) {
    const { messages, model, imageDescription }: {
        messages: UIMessage[];
        model?: string;
        imageDescription?: string;
    } = await req.json();

    // If we have an image description, prepend a system message for context
    const systemParts: UIMessage[] = [];
    if (imageDescription) {
        systemParts.push({
            id: 'img-context',
            role: 'system',
            parts: [{ type: 'text', text: `The user previously shared an image. Here is a description of that image:\n\n${imageDescription}\n\nReference this description when answering the user's questions.` }],
        });
    }

    const allMessages = [...systemParts, ...messages];

    const result = streamText({
        model: openrouter(model ?? "google/gemini-3.7-flash"),
        messages: await convertToModelMessages(allMessages),
    });

    return createUIMessageStreamResponse({
        stream: toUIMessageStream({ stream: result.stream }),
    });
}
