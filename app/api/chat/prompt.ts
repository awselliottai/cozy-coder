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
    '',
    'CRITICAL RESPONSE REQUIREMENT FOR WEB SEARCH:',
    'When performing web search:',
    '1. Formulate precise search queries to find the relevant information.',
    '2. You MUST NOT stop at simply listing source URLs, search snippets, or search queries.',
    '3. You MUST read, analyze, and interpret the contents of the search results to formulate a complete, insightful, and comprehensive response that directly answers the user\'s question.',
    '4. Explain the key findings in clear detail, structuring your explanation logically.',
    '5. Accompany or conclude your synthesized response with clear in-text citations and markdown links [Source Title](url) pointing to the relevant sources.',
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
