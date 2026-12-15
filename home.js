'use strict';

for (const canvas of document.querySelectorAll('.canvas')) {
  const setScale = () => {
    const width = Number(canvas.dataset.width);
    const scale = canvas.parentElement.clientWidth / width;
    canvas.style.width = width + 'px';
    canvas.style.height = canvas.dataset.height + 'px';
    const headerHeight = Number(canvas.dataset.headerHeight);
    canvas.style.transform = 'scale(' + scale + ') translateY(-' + headerHeight + 'px)';
    canvas.parentElement.style.height = ((Number(canvas.dataset.height) - headerHeight) * scale) + 'px';
  };
  new ResizeObserver(setScale).observe(canvas.parentElement);
  setScale();
}
