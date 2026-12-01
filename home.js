'use strict';

const destinations = new Map([
  ['층별 안내', 'products.html'],
  ['상품 찾기', 'products.html'],
]);
for (const canvas of document.querySelectorAll('.canvas')) {
  for (const text of canvas.querySelectorAll('p, div')) {
    const label = text.textContent.trim();
    if (text.children.length || !destinations.has(label)) continue;
    const link = document.createElement('a');
    link.href = destinations.get(label);
    link.textContent = label;
    text.replaceChildren(link);
  }
  for (const placeholder of canvas.querySelectorAll('p, div')) {
    if (placeholder.children.length || placeholder.textContent.trim() !== '찾으시는 화구를 입력하세요') continue;
    const form = document.createElement('form');
    form.action = 'products.html';
    const input = document.createElement('input');
    input.name = 'q';
    input.type = 'search';
    input.placeholder = '찾으시는 화구를 입력하세요';
    input.setAttribute('aria-label', input.placeholder);
    form.append(input);
    placeholder.replaceChildren(form);
  }
  const setScale = () => {
    const width = Number(canvas.dataset.width);
    const scale = canvas.parentElement.clientWidth / width;
    canvas.style.width = width + 'px';
    canvas.style.height = canvas.dataset.height + 'px';
    canvas.style.transform = 'scale(' + scale + ')';
    canvas.parentElement.style.height = (Number(canvas.dataset.height) * scale) + 'px';
  };
  new ResizeObserver(setScale).observe(canvas.parentElement);
  setScale();
}
