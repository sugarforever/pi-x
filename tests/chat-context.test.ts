import { expect, it } from 'vitest';
import { chatMessageContext } from '../src/agent/chat-context';

it('places the user request and current selection before background page data', () => {
  const text = chatMessageContext('how many solutions do I select', {
    id: 'p',
    tabId: 1,
    capturedAt: 1,
    url: 'https://example.org',
    title: 'Problem',
    text: 'Solution 1. Solution 2. Solution 3. Solution 4.',
    truncated: false,
    limitations: [],
    selection: 'Solution 2 (Formula)\nDetails\nSolution 3 (Radius)\nDetails',
  });
  expect(text.indexOf('User request:')).toBeLessThan(text.indexOf('Current page selection'));
  expect(text.indexOf('Current page selection')).toBeLessThan(
    text.indexOf('Background page snapshot'),
  );
  expect(text).toContain('browser-highlighted');
  expect(text).toContain('not a request for advice');
  expect(text.match(/Solution 2 \(Formula\)/g)).toHaveLength(1);
});

it('explicitly clears the current selection on a later message', () => {
  expect(chatMessageContext('What about before?')).toContain('No current selection');
  expect(chatMessageContext('What about before?')).toContain('historical');
});
