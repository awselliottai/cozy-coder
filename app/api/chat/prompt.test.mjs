import assert from 'node:assert/strict';
import test from 'node:test';
import { createChatPrompt } from './prompt.ts';

const messages = [
  {
    id: 'user-1',
    role: 'user',
    parts: [{ type: 'text', text: 'What is shown in the image?' }],
  },
];

test('moves image context into instructions instead of system messages', async () => {
  const prompt = await createChatPrompt(messages, 'A red fox in a snowy field.');

  assert.match(prompt.instructions ?? '', /A red fox in a snowy field\./);
  assert.deepEqual(prompt.messages.map(message => message.role), ['user']);
});

test('omits instructions when no image description is available', async () => {
  const prompt = await createChatPrompt(messages);

  assert.equal(prompt.instructions, undefined);
  assert.deepEqual(prompt.messages.map(message => message.role), ['user']);
});
