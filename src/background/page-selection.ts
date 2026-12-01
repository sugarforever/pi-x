// Serialized into the attached tab by Chrome. Keep all dependencies inside this function.
export function readPageSelection() {
  const host = window as Window & {
    __piPageSelection?: { text: string; revision: number; url: string };
    __piPageSelectionUpdate?: () => void;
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
      const formulas = new Map<Element, string>();
      for (const annotation of ancestor.querySelectorAll(texAnnotation)) {
        const math = annotation.closest('math');
        const formula = annotation.closest(mathWrapper) ?? math;
        const tex = annotation.textContent?.trim();
        if (!formula || !tex || !range.intersectsNode(formula)) continue;
        const display =
          math?.getAttribute('display') === 'block' ||
          formula.getAttribute('display') === 'true' ||
          !!formula.closest('.katex-display');
        formulas.set(formula, display ? `\\[${tex}\\]` : `\\(${tex}\\)`);
      }
      if (!formulas.size) return selection.toString();
      const blocks =
        'address, article, blockquote, div, h1, h2, h3, h4, h5, h6, li, p, pre, section, tr';
      const readNode = (node: Node, preserveWhitespace: boolean): string => {
        if (!range.intersectsNode(node)) return '';
        if (node instanceof Text) {
          const start = node === range.startContainer ? range.startOffset : 0;
          const end = node === range.endContainer ? range.endOffset : node.length;
          const text = node.data.slice(start, end);
          return preserveWhitespace ? text : text.replace(/[\t\n\f\r ]+/g, ' ');
        }
        if (
          !(node instanceof Element) ||
          node.matches('script, style, [hidden], [aria-hidden="true"]')
        )
          return '';
        const style = getComputedStyle(node);
        if (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          style.visibility === 'collapse'
        )
          return '';
        const formula = formulas.get(node);
        if (formula) return formula;
        if (node.matches('br')) return '\n';
        const keepWhitespace = preserveWhitespace || node.matches('pre');
        const text = Array.from(node.childNodes, (child) => readNode(child, keepWhitespace)).join(
          '',
        );
        return node.matches(blocks) ? `\n${text}\n` : text;
      };
      return readNode(ancestor, !!ancestor.closest('pre')).replace(/\n(?: *\n)+/g, '\n');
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
    host.__piPageSelectionUpdate = update;
    update();
  }
  if (host.__piPageSelection.url !== location.href) host.__piPageSelectionUpdate?.();
  return { ...host.__piPageSelection };
}
