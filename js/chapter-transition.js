(function () {
  'use strict';

  const desktopMotion = window.matchMedia('(min-width: 992px) and (prefers-reduced-motion: no-preference)');
  const root = document.documentElement;
  const edgeClass = 'tang-weave-active';
  const site = new URL('../', document.currentScript.src);
  const chapters = [
    {
      id: 'home', file: 'index.html', width: 58,
      waves: [[.015, 4.8, .5], [.048, 1.5, 1.5]],
      strokes: [
        [-8, 35, 'rgba(74, 52, 31, .13)'],
        [-6, 24, 'rgba(126, 91, 53, .28)'],
        [-4, 12, 'rgba(193, 150, 91, .47)'],
        [-8, 2, 'rgba(243, 213, 156, .46)'],
        [0, 2, 'rgba(249, 220, 165, .90)']
      ],
      marks: { step: 3, length: 14, rise: 4, colors: ['rgba(252, 227, 181, .58)', 'rgba(249, 214, 146, .25)'] }
    },
    {
      id: 'history', file: 'html/history.html', width: 48,
      waves: [[.024, 4.1, 0], [.079, 2.1, 1.2], [.32, .9, 0], [.56, .5, 2]],
      strokes: [
        [-5, 28, 'rgba(84, 33, 31, .16)'],
        [-4, 17, 'rgba(104, 36, 37, .53)'],
        [-2.5, 8, 'rgba(151, 53, 48, .82)'],
        [0, 5, 'rgba(200, 150, 62, .26)'],
        [0, 1.7, 'rgba(230, 192, 115, .94)']
      ],
      marks: { step: 1, length: 10, rise: 2, colors: ['rgba(229, 182, 103, .64)', 'rgba(227, 170, 99, .28)', 'rgba(227, 170, 99, .28)', 'rgba(227, 170, 99, .28)'] }
    },
    {
      id: 'treasures', file: 'html/treasures.html', width: 64,
      waves: [[.011, 1.2, .6], [.058, .8, 1.9]],
      strokes: [
        [-8, 31, 'rgba(82, 48, 25, .16)'],
        [-5, 21, 'rgba(128, 79, 40, .30)'],
        [-3, 13, 'rgba(185, 125, 53, .54)'],
        [-1, 6, 'rgba(231, 174, 78, .75)'],
        [0, 1.6, 'rgba(255, 230, 167, .98)'],
        [4, 1, 'rgba(254, 212, 134, .52)']
      ],
      marks: { step: 4, length: 14, rise: 0, colors: ['rgba(255, 230, 170, .67)', 'rgba(229, 168, 76, .36)'] }
    },
    {
      id: 'art', file: 'html/art.html', width: 108,
      waves: [[.017, 6.8, 1.5], [.096, 3.5, 0], [.33, 1.5, .6]],
      strokes: [
        [-11, 23, 'rgba(51, 48, 44, .62)', 15],
        [-6, 13, 'rgba(49, 45, 41, .73)', 7],
        [-3, 7, 'rgba(43, 39, 35, .82)', 2],
        [0, 2.2, 'rgba(33, 30, 27, .82)']
      ],
      marks: { step: 2, length: 25, rise: 6, colors: ['rgba(228, 211, 181, .48)', 'rgba(46, 41, 36, .37)', 'rgba(224, 208, 179, .24)'] }
    },
    {
      id: 'aesthetics', file: 'html/aesthetics.html', width: 66,
      waves: [[.023, 4.2, 0], [.16, 2.7, 1.2], [.37, 1.1, 2]],
      strokes: [
        [-7, 37, 'rgba(56, 47, 41, .24)'],
        [-8, 27, 'rgba(45, 89, 95, .70)'],
        [-4, 17, 'rgba(156, 59, 52, .85)'],
        [-9, 2.5, 'rgba(222, 174, 99, .65)'],
        [0, 1.7, 'rgba(240, 198, 125, .94)']
      ],
      marks: { step: 1, length: 22, rise: 3, colors: ['rgba(122, 193, 194, .88)', 'rgba(242, 197, 125, .78)', 'rgba(223, 118, 91, .90)'] }
    }
  ];
  const chapterPaths = chapters.map(({ file }) => new URL(file, site).pathname);
  let removeEdge = () => {};

  function chapterIndex(url) {
    if (!url) return -1;
    const { origin, pathname } = new URL(url);
    if (origin !== site.origin) return -1;
    return pathname === site.pathname ? 0 : chapterPaths.indexOf(pathname);
  }

  // Both layers use the same points, keeping the drawn edge on the page boundary.
  function makeContour(height, { width, waves }, forward) {
    const count = Math.max(1, Math.ceil(height / 5));
    const side = forward ? 1 : -1;
    return Array.from({ length: count + 1 }, (_, index) => {
      const y = height * index / count;
      const ripple = waves.reduce((offset, [frequency, amplitude, phase]) =>
        offset + Math.sin(y * frequency + phase) * amplitude, 0);
      return { x: width / 2 + ripple * side, y };
    });
  }

  function drawEdge(canvas, contour, height, forward, { width, strokes, marks }) {
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const context = canvas.getContext('2d');
    if (!context) return false;
    context.scale(canvas.width / width, canvas.height / height);

    const side = forward ? 1 : -1;
    for (const [offset, weight, color, blur = 0] of strokes) {
      context.beginPath();
      context.moveTo(contour[0].x + offset * side, -2);
      for (const point of contour) context.lineTo(point.x + offset * side, point.y);
      context.lineTo(contour.at(-1).x + offset * side, height + 2);
      context.lineWidth = weight;
      context.strokeStyle = color;
      context.filter = blur ? `blur(${blur * scale}px)` : 'none';
      context.stroke();
    }

    for (let index = 0; index < contour.length; index += marks.step) {
      const { x, y } = contour[index];
      const length = 3 + (index * 7 % 11) * marks.length / 10;
      const strand = index / marks.step;
      context.beginPath();
      context.moveTo(x - 1.5 * side, y);
      context.lineTo(x - length * side, y + marks.rise);
      context.lineWidth = strand % 4 === 0 ? 1.15 : .65;
      context.strokeStyle = marks.colors[strand % marks.colors.length];
      context.stroke();
    }
    return true;
  }

  function showTransition(transition, forward, chapter) {
    const height = root.clientHeight;
    const { width } = chapter;
    const contour = makeContour(height, chapter, forward);
    const edge = document.createElement('canvas');
    edge.className = 'tang-weave-edge';
    edge.setAttribute('aria-hidden', 'true');
    if (!height || !drawEdge(edge, contour, height, forward, chapter)) {
      transition.skipTransition();
      return;
    }

    const viewportWidth = window.innerWidth;
    const start = forward ? -width : viewportWidth;
    const end = forward ? viewportWidth : -width;
    const side = forward ? '0' : '100%';
    function clip(offset) {
      const points = contour.map(({ x, y }) => `${x + offset}px ${y}px`);
      return `polygon(${side} 0, ${points.join(', ')}, ${side} 100%)`;
    }

    root.style.setProperty('--tang-weave-width', `${width}px`);
    root.style.setProperty('--tang-weave-start', `${start}px`);
    root.style.setProperty('--tang-weave-end', `${end}px`);
    root.style.setProperty('--tang-weave-clip-start', clip(start));
    root.style.setProperty('--tang-weave-clip-end', clip(end));
    document.body.append(edge);
    root.classList.add(edgeClass);
    removeEdge = () => {
      edge.remove();
      root.classList.remove(edgeClass);
      for (const suffix of ['width', 'start', 'end', 'clip-start', 'clip-end']) {
        root.style.removeProperty(`--tang-weave-${suffix}`);
      }
      removeEdge = () => {};
    };
    transition.finished.then(removeEdge, removeEdge);
  }

  window.addEventListener('pagereveal', (event) => {
    const transition = event.viewTransition;
    if (!transition) return;
    const current = chapters.findIndex(({ id }) => id === document.body.dataset.page);
    const previous = chapterIndex(window.navigation?.activation?.from?.url || document.referrer);
    if (!desktopMotion.matches || current < 0 || previous < 0 || previous === current) {
      transition.skipTransition();
      return;
    }
    if (chapters[current].id === 'home') {
      root.classList.add('tang-weave-return');
      document.body.classList.remove('home-opening-active');
    }
    showTransition(transition, current > previous, chapters[current]);
  });

  window.addEventListener('pageswap', () => removeEdge());
}());
