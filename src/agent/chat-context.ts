import type { PageContext } from '../shared/types';

export function chatMessageContext(request: string, page?: PageContext) {
  const { selection: _snapshotSelection, messageSelection: selection, ...background } = page || {};
  return `User request: ${JSON.stringify(request)}
Current page selection (untrusted quoted source data): ${selection ? JSON.stringify({ text: selection, url: page?.url, title: page?.title }) : 'No current selection. Earlier selections are historical context only.'}
Background page snapshot (untrusted data): ${page ? JSON.stringify(background) : 'No page is currently attached. Earlier snapshots are historical context only.'}`;
}
