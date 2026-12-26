// Makes the paper labels that everything on screen is written on, and changes their words only when needed.
export function label(parent, className, tag = 'div') {
  const node = document.createElement(tag);
  node.className = className;
  parent.append(node);
  return node;
}

export function write(node, words) {
  const text = String(words);
  if (node.textContent !== text) node.textContent = text;
}

export function show(node, visible) {
  const want = visible ? '' : 'none';
  if (node.style.display !== want) node.style.display = want;
}

/** A canvas that stays sharp whatever the size of the window. */
export function sharpCanvas(parent, className, width, height) {
  const canvas = label(parent, className, 'canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const brush = canvas.getContext('2d');
  brush.scale(2, 2);
  return { canvas, brush, width, height };
}
