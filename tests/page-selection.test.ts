// @vitest-environment jsdom
import katex from 'katex';
import { expect, it } from 'vitest';
import { readPageSelection } from '../src/background/page-selection';

it('tracks new selections, clearing, and reselecting the same text', () => {
  document.body.innerHTML = '<p>Selected passage</p><input value="private">';
  const select = () => {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector('p')!);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  };
  select();
  const first = readPageSelection();
  expect(first.text).toBe('Selected passage');
  expect(readPageSelection()).toEqual(first);
  window.getSelection()!.removeAllRanges();
  document.dispatchEvent(new Event('selectionchange'));
  expect(readPageSelection().text).toBe('');
  select();
  expect(readPageSelection().revision).toBeGreaterThan(first.revision);
  document.querySelector('input')!.focus();
  document.dispatchEvent(new Event('selectionchange'));
  expect(readPageSelection().text).toBe('');
});

it('captures each selected equation as TeX, including a selection ending inside rendered math', () => {
  document.body.innerHTML =
    '<p>Lemma. Let\n  ' +
    '<span style="display:none">hidden answer</span>' +
    katex.renderToString('a') +
    ' and ' +
    '<span hidden>' +
    katex.renderToString('hidden') +
    '</span>' +
    katex.renderToString('b') +
    ' satisfy ' +
    katex.renderToString(String.raw`a \equiv b \pmod p`) +
    '.</p>' +
    katex.renderToString(String.raw`\frac{a}{p}`, { displayMode: true });
  const paragraph = document.querySelector('p')!;
  const range = document.createRange();
  range.setStart(paragraph.firstChild!, 'Lemma. '.length);
  const lastMath = paragraph.querySelector(':scope > .katex:last-of-type .katex-html')!;
  range.setEnd(lastMath.querySelector('.mord')!.firstChild!, 1);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  document.dispatchEvent(new Event('selectionchange'));
  expect(readPageSelection().text).toBe(
    String.raw`Let \(a\) and \(b\) satisfy \(a \equiv b \pmod p\)`,
  );

  range.setEndAfter(document.querySelector('.katex-display')!);
  document.dispatchEvent(new Event('selectionchange'));
  expect(readPageSelection().text).toBe(
    String.raw`Let \(a\) and \(b\) satisfy \(a \equiv b \pmod p\).` +
      '\n' +
      String.raw`\[\frac{a}{p}\]`,
  );
});
