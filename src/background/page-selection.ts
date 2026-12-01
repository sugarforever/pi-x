// Serialized into the attached tab by Chrome. Keep all dependencies inside this function.
export function readPageSelection() {
  const host = window as Window & {
    __piPageSelection?: { text: string; revision: number; url: string };
  };
  if (!host.__piPageSelection) {
    host.__piPageSelection = { text: '', revision: 0, url: location.href };
    const texAnnotation = 'annotation[encoding="application/x-tex"]';
    const mathWrapper = '.katex, mjx-container';
    const boundaryMath = (node: Node) => {
      const element = node instanceof Element ? node : node.parentElement;
      const formula = element?.closest(mathWrapper) ?? element?.closest('math');
      return formula?.querySelector(texAnnotation) ? formula : undefined;
    };
    const selectedText = (selection: Selection) => {
      if (!selection.rangeCount || selection.isCollapsed) return '';
      const range = selection.getRangeAt(0).cloneRange();
      const firstMath = boundaryMath(range.startContainer);
      const lastMath = boundaryMath(range.endContainer);
      // The visible glyphs and the TeX annotation can be in separate branches.
      // Include the complete equation when a selection boundary falls inside it.
      if (firstMath) range.setStartBefore(firstMath);
      if (lastMath) range.setEndAfter(lastMath);
      const ancestor = range.commonAncestorContainer;
      if (!(ancestor instanceof Element) || !ancestor.querySelector(texAnnotation))
        return selection.toString();
      const contents = range.cloneContents();
      const annotations = contents.querySelectorAll(texAnnotation);
      if (!annotations.length) return selection.toString();
      const walker = document.createTreeWalker(contents, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.parentElement?.closest(`${mathWrapper}, math, pre`)) {
          node.nodeValue = node.nodeValue!.replace(/[\t\n\f\r ]+/g, ' ');
        }
      }
      for (const annotation of annotations) {
        const math = annotation.closest('math');
        const formula = annotation.closest(mathWrapper) ?? math;
        if (!formula || !contents.contains(formula)) continue;
        const tex = annotation.textContent?.trim();
        if (!tex) continue;
        const display =
          math?.getAttribute('display') === 'block' ||
          formula.getAttribute('display') === 'true' ||
          !!formula.closest('.katex-display');
        formula.replaceWith(display ? `\\[${tex}\\]` : `\\(${tex}\\)`);
      }
      contents
        .querySelectorAll('script, style, [hidden], [aria-hidden="true"]')
        .forEach((node) => node.remove());
      contents
        .querySelectorAll(
          'address, article, blockquote, div, h1, h2, h3, h4, h5, h6, li, p, pre, section, tr',
        )
        .forEach((node) => {
          node.before('\n');
          node.after('\n');
        });
      contents.querySelectorAll('br').forEach((node) => node.replaceWith('\n'));
      return contents.textContent?.replace(/\n(?: *\n)+/g, '\n') || '';
    };
    const update = () => {
      const selection = window.getSelection();
      const node = selection?.anchorNode;
      const element = node instanceof Element ? node : node?.parentElement;
      const editing = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
      const text =
        !selection || element?.closest(editing) || document.activeElement?.closest(editing)
          ? ''
          : selectedText(selection).trim().slice(0, 8000);
      const state = host.__piPageSelection!;
      if (state.text !== text || state.url !== location.href) {
        state.text = text;
        state.url = location.href;
        state.revision++;
      }
    };
    document.addEventListener('selectionchange', update);
    update();
  }
  return { ...host.__piPageSelection };
}
