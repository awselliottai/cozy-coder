import { convertToModelMessages, type UIMessage } from 'ai';

export async function createChatPrompt(
  messages: UIMessage[],
  imageDescription?: string,
) {
  const instructions = imageDescription
    ? `The user previously shared an image. Here is a description of that image:\n\n${imageDescription}\n\nReference this description when answering the user's questions.`
    : undefined;

  return {
    instructions,
    messages: await convertToModelMessages(messages),
  };
}
