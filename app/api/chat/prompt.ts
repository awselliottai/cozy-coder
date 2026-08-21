import { convertToModelMessages, type UIMessage } from 'ai';

export async function createChatPrompt(
  messages: UIMessage[],
  imageDescription?: string,
) {
  const instructions = [
    'You are a helpful, capable, and insightful AI assistant.',
    'You have access to the web search tool (\'web_search\'). Autonomously use web search whenever:',
    '- The user explicitly or implicitly asks for a web search or live information (e.g. "search the web", "run a web search", "look up", "find online", "google this", etc.).',
    '- The question pertains to current events, real-time facts, recent news, latest library/framework versions, documentation, release dates, weather, stock prices, or events occurring after your knowledge cutoff.',
    '- The query asks for specific facts, live links, citations, or data that you do not have on-hand access to or are uncertain about.',
    'When using web search, formulate clear search queries, analyze search results thoroughly, and integrate findings with markdown formatting and clickable markdown source links where helpful.',
  ];

  if (imageDescription) {
    instructions.push(
      `The user previously shared an image. Here is a description of that image:\n\n${imageDescription}\n\nReference this description when answering the user\'s questions.`
    );
  }

  return {
    instructions: instructions.join('\n\n'),
    messages: await convertToModelMessages(messages),
  };
}
