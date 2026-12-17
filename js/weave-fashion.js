(() => {
  'use strict';

  const FIGURES = [
    {
      name: "齐胸襦裙",
      role: "女装",
      verse: "高束裙腰，衬出修长衣线。",
      copy: "浅绢短襦配烟粉长裙，裙腰在胸前系结，垂带把视线引向细褶裙摆。",
      silhouette: "短襦 · 齐胸长裙",
      palette: "绢白 · 烟粉 · 石青",
      culture: "高束裙腰与垂带"
    },
    {
      name: "圆领袍",
      role: "女装",
      verse: "圆领收住领口，束带勾勒衣身。",
      copy: "这套青绿袍服采用圆领、窄袖和长袍身，细腰带收拢衣身。",
      silhouette: "圆领 · 窄袖 · 长袍",
      palette: "青绿 · 淡金",
      culture: "同看男女圆领款式"
    },
    {
      name: "诃子裙",
      role: "女装",
      verse: "一抹锦带，叠一层轻纱。",
      copy: "这套设计以宽幅锦带和朱红长裙为主体，外罩绢白薄衣，保留胸前的织纹。",
      silhouette: "宽幅胸衣 · 长裙 · 薄罩衣",
      palette: "朱红 · 绢白 · 淡金",
      culture: "锦带与轻纱的层次"
    },
    {
      name: "间色背带裙",
      role: "女装",
      verse: "红白相间，竖条随裙褶展开。",
      copy: "赤褐背带搭配浅色短襦。裙身以不同颜色的布幅交替拼接。",
      silhouette: "双背带 · 短襦 · 间色裙",
      palette: "赤褐 · 绢白",
      culture: "间色拼接与竖褶"
    },
    {
      name: "圆领袍衫",
      role: "男装",
      verse: "盘领束带，袍摆平直。",
      copy: "深青袍衫配暗色腰带。圆领和窄袖收紧外轮廓，下摆以横向织边收束。",
      silhouette: "圆领 · 窄袖 · 长袍",
      palette: "深青 · 暗金",
      culture: "观察袍身与横向下摆"
    },
    {
      name: "襦裙男装",
      role: "男装",
      verse: "短襦在上，长裙束于腰间。",
      copy: "这套是唐风搭配设计。短襦用交领和收口袖，下配束在腰间的长裙，呈现上下两件结构。",
      silhouette: "交领短襦 · 腰束长裙",
      palette: "灰褐 · 黛蓝",
      culture: "唐风搭配设计"
    },
    {
      name: "缺胯袍",
      role: "男装",
      verse: "从侧面看袍身的开衩。",
      copy: "栗红窄袖袍配深色腰带，侧边开衩把前后袍片分开，透出内搭长裤。",
      silhouette: "圆领 · 两侧开衩 · 内搭裤",
      palette: "栗红 · 赭金 · 深褐",
      culture: "对照圆领袍衫的下摆"
    }
  ];

  function initWeaveFashionSection() {
    const section = document.getElementById('brocadeSection');
    if (!section || section.dataset.weaveReady) return;
    section.dataset.weaveReady = 'true';

    const ref = name => document.getElementById('weaveFashion' + name);
    const rack = ref('Rack');
    rack.style.setProperty('--garment-count', FIGURES.length);
    const dialog = ref('Detail');
    const figure = ref('Figure');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const labels = {
      name: ref('Name'), role: ref('Role'), verse: ref('Verse'), copy: ref('Copy'),
      silhouette: ref('Silhouette'), palette: ref('Palette'), culture: ref('Culture')
    };
    const sprite = (index, angle) =>
      '../images/weave-fashion/rack-seven/' + String(index + 1).padStart(2, '0') + '-' + angle + '.webp';
    let preview = -1;
    let selected = 0;
    let opener = null;
    let portraitMotion;
    let frame = 0;
    let lastTime = 0;

    const items = FIGURES.map((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'weave-fashion__garment';
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', dialog.id);
      button.innerHTML = '<span class="weave-fashion__hanger" aria-hidden="true">' +
        '<i class="weave-fashion__hook"></i><i class="weave-fashion__hanger-arm"></i></span>' +
        '<span class="weave-fashion__tag"></span>';
      button.lastElementChild.textContent = item.name;
      for (const angle of ['side', 'front']) {
        const image = new Image();
        image.className = 'weave-fashion__sprite weave-fashion__sprite--' + angle;
        image.src = sprite(index, angle);
        image.alt = '';
        image.draggable = false;
        image.decoding = 'async';
        button.firstElementChild.appendChild(image);
      }
      button.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') setPreview(index);
      });
      button.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse' && preview === index) setPreview(-1);
      });
      button.addEventListener('focus', () => {
        if (button.matches(':focus-visible')) setPreview(index);
      });
      button.addEventListener('blur', () => {
        if (preview === index) setPreview(-1);
      });
      button.addEventListener('click', () => open(index, button));
      rack.appendChild(button);
      return { button, turn: 0, spread: 0, sway: 0, turnVelocity: 0, spreadVelocity: 0, swayVelocity: 0 };
    });

    function setPreview(index) {
      if (dialog.open || index === preview) return;
      preview = index;
      items.forEach(({ button }, i) => button.classList.toggle('is-preview', i === preview));
      requestFrame();
    }

    function requestFrame() {
      if (!frame) {
        lastTime = 0;
        frame = requestAnimationFrame(updateRack);
      }
    }

    function spring(item, key, target, dt) {
      const velocity = key + 'Velocity';
      const difference = target - item[key];
      item[velocity] += (difference * 170 - item[velocity] * 17) * dt;
      item[key] += item[velocity] * dt;
      if (Math.abs(target - item[key]) < .004 && Math.abs(item[velocity]) < .015) {
        item[key] = target;
        item[velocity] = 0;
        return false;
      }
      return true;
    }

    function updateRack(time) {
      frame = 0;
      const dt = lastTime ? Math.min((time - lastTime) / 1000, .024) : 1 / 60;
      lastTime = time;
      const reduced = reducedMotion.matches;
      let moving = false;
      const width = items[0].button.clientWidth;
      items.forEach((item, index) => {
        const distance = index - preview;
        const turn = distance === 0 ? 1 : 0;
        const spread = preview < 0 || distance === 0 ? 0
          : Math.sign(distance) * width * .21 / Math.abs(distance);
        if (reduced) {
          Object.assign(item, { turn, spread, sway: 0, turnVelocity: 0, spreadVelocity: 0, swayVelocity: 0 });
        } else {
          const turning = spring(item, 'turn', turn, dt);
          const spreading = spring(item, 'spread', spread, dt);
          const swaying = spring(item, 'sway', distance === 0 ? 0 : Math.sign(distance) * Math.min(1.3, Math.abs(item.spread) * .035), dt);
          moving = turning || spreading || swaying || moving;
        }
        item.button.style.setProperty('--turn', Math.min(1, Math.max(0, item.turn)).toFixed(4));
        item.button.style.setProperty('--spread', item.spread.toFixed(2) + 'px');
        item.button.style.setProperty('--sway', item.sway.toFixed(2) + 'deg');
      });
      if (moving) frame = requestAnimationFrame(updateRack);
    }

    function show(index, direction = 1) {
      selected = (index + FIGURES.length) % FIGURES.length;
      const item = FIGURES[selected];
      Object.entries(labels).forEach(([key, node]) => { node.textContent = item[key]; });
      figure.src = sprite(selected, 'front');
      figure.alt = item.name + '服饰正面示意';
      ref('Count').textContent = String(selected + 1).padStart(2, '0') + ' / ' + FIGURES.length;
      portraitMotion?.cancel();
      if (!reducedMotion.matches) {
        portraitMotion = figure.animate([
          { opacity: .25, transform: 'translateX(' + (direction * 24) + 'px) scale(.94)' },
          { opacity: 1, transform: 'none' }
        ], { duration: 420, easing: 'cubic-bezier(.18,.76,.28,1)' });
      }
    }

    function open(index, button) {
      opener = button;
      setPreview(-1);
      rack.classList.add('is-focused');
      show(index);
      dialog.showModal();
    }

    ref('Prev').addEventListener('click', () => show(selected - 1, -1));
    ref('Next').addEventListener('click', () => show(selected + 1));
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const direction = event.key === 'ArrowLeft' ? -1 : 1;
      show(selected + direction, direction);
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      rack.classList.remove('is-focused');
      items.forEach((item, index) => { item.swayVelocity = index % 2 ? 66 : -66; });
      requestFrame();
      opener?.focus({ preventScroll: true });
      setPreview(-1);
    });
  }

  window.initWeaveFashionSection = initWeaveFashionSection;
  document.addEventListener('DOMContentLoaded', initWeaveFashionSection);
})();
