/*
 * 粒子点云五幕：凤冠 / 琵琶 / 九色鹿 / 大唐工艺 / 丝绸之路
 */
(function () {
  'use strict';
  const section = document.getElementById('particleStory');
  const stage = document.getElementById('homeParticleStage');
  const copy = stage && stage.querySelector('.home-particle-copy');
  if (!section || !stage || !window.THREE || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const desktop = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches;
  // Desktop grade controls warm saturation, cool saturation and exposure.
  const THEMES = [
    {
      bin: 'images/particles/fengguan-points.bin',
      desktopBin: 'images/particles/fengguan-desktop.bin',
      grade: [0.66, 1.25, 1], x: 3.0, scale: 1.3,
      text: { chapter: '壹 · 仪典', title: '凤冠', en: 'PHOENIX CORONET', desc: '「凤冠霞帔，金翠辉煌。」唐代后妃礼冠，缀凤凰、嵌珠翠，极尽工巧，彰显皇家威仪。' } },
    {
      bin: 'images/particles/pipa-points.bin',
      desktopBin: 'images/particles/pipa-desktop.bin',
      grade: [0.50, 1.08, 0.92], x: 3.0, scale: 1.3,
      text: { chapter: '贰 · 乐舞', title: '琵琶', en: 'PIPA', desc: '「千呼万唤始出来，犹抱琵琶半遮面。」琵琶声动长安，春江花月夜，一曲诉尽千古情。' } },
    {
      bin: 'images/particles/jiuselu-points.bin',
      desktopBin: 'images/particles/jiuselu-desktop.bin',
      grade: [0.55, 0.82, 0.83], x: 3.0, scale: 0.9,
      text: { chapter: '叁 · 信仰', title: '九色鹿', en: 'NINE-COLOR DEER', desc: '九色神鹿，出自敦煌。莫高窟壁画《鹿王本生》，以九色鹿讲述慈悲与诚信的故事。' } },
    {
      bin: 'images/particles/gongyi-points.bin',
      desktopBin: 'images/particles/gongyi-desktop.bin',
      grade: [0.46, 1.00, 1.09], x: 3.0, scale: 1.0,
      text: { chapter: '肆 · 工艺', title: '大唐工艺', en: 'TANG CRAFTS', desc: '大唐工艺，巧夺天工。唐三彩流光溢彩，金银器精雕细琢，秘色瓷温润如玉。' } },
    {
      bin: 'images/particles/tang-sancai-camel.bin',
      desktopBin: 'images/particles/tang-sancai-camel-desktop.bin',
      grade: [0.47, 0.76, 0.98], x: 3.0, scale: 1.3,
      text: { chapter: '伍 · 商旅', title: '丝绸之路', en: 'SILK ROAD', desc: '驼铃声声，黄沙漫漫。丝路商队穿越荒漠，将丝绸、瓷器与文明送往四方。' } }
  ];
  const N = THEMES.length;

  THEMES.forEach(t => {
    t.wind = { value: 1 };
    t.opacity = { value: 0 };
    t.targetWind = 1;
    t.scrollOpacity = 0;
  });

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.domElement.className = 'home-particle-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, desktop ? 2 : 2.5));
  stage.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(0, 0, 8.5);

  const uSize = { value: 0.02 * renderer.getPixelRatio() };
  const uTime = { value: 0 };
  const clock = new THREE.Clock();
  let visible = false, frameId = 0;
  let activeIndex = 0;
  let displayedIndex = -1;
  let lastTime = 0;

  const pointer = new THREE.Vector2();
  const rippleCount = 2;
  const rippleInterval = 0.9;
  const rippleDuration = 1.2;
  const rippleSpacing = 90;
  const desktopUniforms = {
    uAspect: { value: 1 },
    uScreenScale: { value: renderer.getPixelRatio() }
  };
  let pointerTheme = null;
  let pointerInside = false;

  function setPointerTheme(theme) {
    if (pointerTheme === theme) return;
    if (pointerTheme) pointerTheme.interaction.ripples.forEach(ripple => { ripple.z = -10; });
    pointerTheme = theme;
    pointerInside = false;
  }

  if (desktop) {
    function handleRipple(event) {
      const clicked = event.type === 'click';
      if (clicked && (event.button !== 0 || event.detail === 0)) return;
      if (event.pointerType !== 'mouse' || !visible || !pointerTheme || pointerTheme.wind.value >= 0.45) return;
      const interaction = pointerTheme.interaction;
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.set(
        (event.clientX - rect.left) / rect.width * 2 - 1,
        1 - (event.clientY - rect.top) / rect.height * 2
      );
      const entered = !pointerInside;
      pointerInside = interaction.bounds.containsPoint(pointer);
      if (!pointerInside) return;

      const lastRipple = interaction.ripples[(interaction.nextRipple + rippleCount - 1) % rippleCount];
      if (uTime.value - lastRipple.z < rippleInterval) return;
      const dx = (pointer.x - lastRipple.x) * rect.width / 2;
      const dy = (pointer.y - lastRipple.y) * rect.height / 2;
      if (!clicked && !entered && dx * dx + dy * dy < rippleSpacing * rippleSpacing) return;

      interaction.ripples[interaction.nextRipple].set(pointer.x, pointer.y, uTime.value);
      interaction.nextRipple = (interaction.nextRipple + 1) % rippleCount;
    }
    section.addEventListener('pointermove', handleRipple, { passive: true });
    section.addEventListener('click', handleRipple, { passive: true });
    section.addEventListener('pointerleave', () => { pointerInside = false; });
  }

  // —— 文字随点云流畅切换（GSAP）——
  const copyEls = copy ? copy.querySelectorAll('span,strong,em,p') : null;
  let textIndex = -1;
  let copyTl = null;

  function setCopyText(t){
    copyEls[0].textContent = t.text.chapter;
    copyEls[1].textContent = t.text.title;
    copyEls[2].textContent = t.text.en;
    copyEls[3].textContent = t.text.desc;
  }

  function swapText(s){
    if (!copyEls || s === textIndex) return;
    const t = THEMES[s];
    if (textIndex === -1 || !window.gsap) {
      if (copyTl) { copyTl.kill(); copyTl = null; }
      setCopyText(t);            // 首次直接落字，避免开场闪动
      textIndex = s;
      return;
    }
    textIndex = s;
    if (copyTl) copyTl.kill();
    copyTl = gsap.timeline();
    copyTl.to(copyEls, { y: -22, autoAlpha: 0, duration: 0.28, ease: 'power2.in', stagger: 0.05 })
          .add(function () { setCopyText(t); })
          .fromTo(copyEls,
            { y: 24, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out', stagger: 0.07, immediateRender: false });
  }

  addDust();

  const VERT = `
    uniform float uTime; uniform float uSize; uniform float uWind;
    attribute vec3 aColor;
    varying vec3 vColor; varying float vFade;
    #ifdef DESKTOP_POINTS
      attribute float aHighlight;
      uniform vec3 uRipples[${rippleCount}];
      uniform float uAspect, uScreenScale;
      uniform vec3 uColorGrade;
      varying float vGlow;
    #endif
    float hash13(vec3 p3){p3=fract(p3*0.1031);p3+=dot(p3,p3.zyx+31.32);return fract((p3.x+p3.y)*p3.z);}
    vec3 hash33(vec3 p3){p3=fract(p3*vec3(0.1031,0.1030,0.0973));p3+=dot(p3,p3.yxz+33.33);return fract((p3.xxy+p3.yxx)*p3.zyx);}
    void main(){
      vColor=aColor; vec3 home=position;
      vec3 rnd=hash33(home)*2.0-1.0; vec3 dir=normalize(rnd+vec3(0.0001));
      float r=hash13(home+7.7); float radius=r*r*1.8;
      vec3 scattered=dir*radius;
      scattered+=vec3(sin(uTime*0.25+hash13(home+7.1)*6.2831),cos(uTime*0.2+hash13(home+8.3)*6.2831),sin(uTime*0.3+hash13(home+3.3)*6.2831))*0.35;
      float delay=hash13(home+5.7);
      float w=clamp((uWind-delay*0.3)/0.7,0.0,1.0); float we=w*w*(3.0-2.0*w);
      vec3 p=mix(home,scattered,we);
      vFade=mix(1.0,0.15,we);
      vec4 mv=modelViewMatrix*vec4(p,1.0);
      gl_Position=projectionMatrix*mv;
      #ifdef DESKTOP_POINTS
        vec2 screenPosition = gl_Position.xy / gl_Position.w;
        vec2 aspect = vec2(uAspect, 1.0);
        float settled = 1.0 - smoothstep(0.0, 0.45, uWind);
        vec2 rippleShift = vec2(0.0);
        float interiorLight = 0.0;
        for (int i = 0; i < ${rippleCount}; i++) {
          float age = uTime - uRipples[i].z;
          if (age >= 0.0 && age < ${rippleDuration}) {
            vec2 offset = (screenPosition - uRipples[i].xy) * aspect;
            float distanceToOrigin = length(offset);
            vec2 direction = offset / max(distanceToOrigin, 0.001);
            float progress = min(age / 0.83, 1.0);
            float radius = 0.025 + 0.58 * (1.0 - pow(1.0 - progress, 1.6));
            float contour = sin(dot(direction, vec2(2.8, 3.2)) + age * 3.0)
              + 0.5 * sin(dot(direction, vec2(-4.0, 2.4)) - age * 2.2);
            float band = (distanceToOrigin - radius + contour * 0.011) / (0.070 + progress * 0.024);
            float swell = exp(-band * band) * cos(band * 1.9);
            float strength = settled * smoothstep(0.0, 0.09, age)
              * (1.0 - smoothstep(0.32, ${rippleDuration}, age));
            // The wave displaces the particles and leaves a soft glow inside its boundary.
            float lightRadius = min(radius * 0.55, 0.23);
            float interior = 1.0 - smoothstep(0.18, 1.0, distanceToOrigin / lightRadius);
            interiorLight = max(interiorLight, interior * strength);
            rippleShift += direction * swell * strength * 0.020;
          }
        }
        float seed = hash13(home + 2.7);
        float driftPhase = 6.2831 * seed;
        float driftTime = uTime * (0.9 + 0.55 * delay);
        vec2 drift = vec2(
          sin(uTime * 0.83 + home.y * 0.9 + home.x * 0.28),
          cos(uTime * 0.64 + home.x * 0.7)
        ) * vec2(0.0045, 0.006);
        // A sparse set of grains wanders farther at different speeds.
        float looseGrain = smoothstep(0.85, 0.985, r);
        drift += looseGrain * vec2(
          sin(driftTime * 1.1 + driftPhase),
          cos(driftTime * 0.87 + driftPhase * 1.3)
        ) * vec2(0.037, 0.048);
        drift *= settled * (1.0 - 0.78 * interiorLight);
        gl_Position.xy += (rippleShift + drift) / aspect * gl_Position.w;

        float phase = uTime * (1.3 + delay * 1.8) + 6.2831 * r;
        float spark = pow(0.5 + 0.5 * sin(phase), 14.0) * step(0.95, seed);
        spark *= settled * (0.45 + 0.55 * aHighlight);
        vGlow = min(1.25, spark * 0.78 + interiorLight * 0.95);
        // Grade the metal and jade separately so pearl highlights keep their original tone.
        float gold = smoothstep(0.08, 0.28, aColor.r - aColor.b)
          * smoothstep(0.035, 0.14, aColor.r - aColor.g);
        float jade = smoothstep(0.018, 0.085, aColor.g - aColor.r);
        float luma = dot(aColor, vec3(0.299, 0.587, 0.114));
        vColor = clamp(mix(vec3(luma), aColor, 1.0 + uColorGrade.x * gold + uColorGrade.y * jade), 0.0, 1.0);
        vColor.g += 0.035 * gold * smoothstep(0.35, 0.75, luma);
        vColor *= (0.73 + 0.40 * aHighlight + 0.12 * seed) * (1.0 - 0.12 * jade) * uColorGrade.z;
        vColor += vec3(0.16, 0.11, 0.04) * interiorLight;
        gl_PointSize = uScreenScale * (1.75 + 0.9 * seed + 0.3 * aHighlight + 3.5 * vGlow) * (8.5 / -mv.z);
      #else
        gl_PointSize=uSize*(340.0/-mv.z);
      #endif
    }`;

  const FRAG = `
    uniform float uOpacity; uniform float uTime;
    varying vec3 vColor; varying float vFade;
    #ifdef DESKTOP_POINTS
      varying float vGlow;
    #endif
    void main(){
      vec2 uv=gl_PointCoord-vec2(0.5); float d=length(uv);
      #ifdef DESKTOP_POINTS
        float core = 1.0 - smoothstep(0.14, 0.40, d);
        float halo = (1.0 - smoothstep(0.06, 0.5, d)) * vGlow;
        float a = min(1.0, core * 0.94 + halo * 0.57) * vFade * uOpacity;
        vec3 col = mix(vColor, vec3(1.0, 0.96, 0.82), min(vGlow * (1.0 - d), 0.9));
        col = mix(col, vec3(0.94, 0.64, 0.26), smoothstep(0.17, 0.5, d) * min(vGlow, 1.0) * 0.8);
      #else
        float a=(1.0-smoothstep(0.06,0.5,d))*vFade*uOpacity;
        float boost=1.0+0.4*(1.0-smoothstep(0.0,0.28,d))*(0.85+0.15*sin(uTime*1.2));
        float l=dot(vColor,vec3(0.299,0.587,0.114));
        vec3 col=mix(vec3(l),vColor,1.3)*boost;
      #endif
      if(a<0.02)discard;
      gl_FragColor=vec4(col,a);
    }`;

  function makeSpriteTexture(){
    const c=document.createElement('canvas'); c.width=c.height=64;
    const ctx=c.getContext('2d');
    const g=ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,220,170,1)'); g.addColorStop(0.4,'rgba(255,200,150,.55)'); g.addColorStop(1,'rgba(255,200,150,0)');
    ctx.fillStyle=g; ctx.fillRect(0,0,64,64);
    return new THREE.CanvasTexture(c);
  }
  function addDust(){
    const count=420; const pos=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      const th=Math.random()*Math.PI*2, ph=Math.acos(2*Math.random()-1), rr=3.5+Math.random()*7.5;
      pos[i*3]=rr*Math.sin(ph)*Math.cos(th); pos[i*3+1]=rr*Math.sin(ph)*Math.sin(th); pos[i*3+2]=rr*Math.cos(ph)-3;
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const mat=new THREE.PointsMaterial({size:0.09,map:makeSpriteTexture(),color:0xffd9a0,transparent:true,opacity:0.45,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending});
    const dust=new THREE.Points(geo,mat); dust.renderOrder=-1; scene.add(dust);
  }

  function makePoints(buffer, t) {
    const geometry = new THREE.BufferGeometry();
    const count = buffer.byteLength / (t.lit ? 16 : 24);
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buffer, 0, count * 3), 3));

    const uniforms = { uTime, uSize, uWind: t.wind, uOpacity: t.opacity };
    const defines = {};
    if (t.lit) {
      // Desktop asset stores Float32 positions followed by interleaved RGB and highlight bytes.
      const colors = new THREE.InterleavedBuffer(new Uint8Array(buffer, count * 12), 4);
      geometry.setAttribute('aColor', new THREE.InterleavedBufferAttribute(colors, 3, 0, true));
      geometry.setAttribute('aHighlight', new THREE.InterleavedBufferAttribute(colors, 1, 3, true));
      t.interaction = {
        bounds: new THREE.Box2(),
        ripples: Array.from({ length: rippleCount }, () => new THREE.Vector3(0, 0, -10)),
        nextRipple: 0
      };
      Object.assign(uniforms, desktopUniforms, {
        uRipples: { value: t.interaction.ripples },
        uColorGrade: { value: new THREE.Vector3(...t.grade) }
      });
      defines.DESKTOP_POINTS = 1;
    } else {
      geometry.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(buffer, count * 12), 3));
    }

    const material = new THREE.ShaderMaterial({
      uniforms, defines, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: true
    });
    const points = new THREE.Points(geometry, material);
    points.position.x = t.x;
    points.scale.setScalar(t.scale);
    points.visible = false;
    return points;
  }

  function fitTheme(t) {
    const cameraDistance = camera.position.z;
    const viewHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * cameraDistance;
    const viewWidth = viewHeight * camera.aspect;
    const { min, max } = t.points.geometry.boundingBox;
    const panelWidth = viewWidth * 0.41;
    const panelHeight = viewHeight * 0.88;
    const frontDepth = Math.max(0, max.z) / cameraDistance;
    const scale = Math.min(
      t.scale,
      panelWidth / (max.x - min.x + panelWidth * frontDepth),
      panelHeight / (max.y - min.y + panelHeight * frontDepth)
    );

    const centerDepth = (min.z + max.z) * scale / 2;
    const centerX = viewWidth * 0.19 * (1 - centerDepth / cameraDistance);
    const x = centerX - (min.x + max.x) * scale / 2;
    const y = -(min.y + max.y) * scale / 2;
    t.points.position.set(x, y, 0);
    t.points.scale.setScalar(scale);

    // Fit and test against the projected bounds, including the nearest depth layer.
    const nearHeight = viewHeight * (1 - max.z * scale / cameraDistance);
    const farHeight = viewHeight * (1 - min.z * scale / cameraDistance);
    const left = 2 * (min.x * scale + x) / camera.aspect;
    const right = 2 * (max.x * scale + x) / camera.aspect;
    t.interaction.bounds.min.set(Math.min(left / nearHeight, left / farHeight), 2 * (min.y * scale + y) / nearHeight);
    t.interaction.bounds.max.set(Math.max(right / nearHeight, right / farHeight), 2 * (max.y * scale + y) / nearHeight);
  }

  async function fetchPoints(url, stride) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Point cloud request failed: ${response.status}`);
    const buffer = await response.arrayBuffer();
    if (!buffer.byteLength || buffer.byteLength % stride !== 0) throw new Error('Invalid point cloud size');
    return buffer;
  }

  async function loadTheme(t) {
    if (t.points || t.loading || t.retryAfter > performance.now()) return;
    t.loading = true;
    try {
      let buffer;
      if (desktop && t.desktopBin) {
        buffer = await fetchPoints(t.desktopBin, 16).catch(() => null);
      }
      t.lit = Boolean(buffer);
      if (!buffer) buffer = await fetchPoints(t.bin, 24);

      t.points = makePoints(buffer, t);
      if (t.lit) {
        t.points.geometry.computeBoundingBox();
        fitTheme(t);
      }
      t.wind.value = t.targetWind;
      scene.add(t.points);
      syncThemes();
    } catch (error) {
      t.retryAfter = performance.now() + 2000;
      console.warn('Could not load particle theme:', t.bin, error);
    } finally {
      t.loading = false;
    }
  }

  function smoothstep(a,b,x){const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);}

  function syncThemes() {
    const active = THEMES[activeIndex];
    if (active.points && (active.scrollOpacity > 0.02 || displayedIndex === -1)) {
      displayedIndex = activeIndex;
      stage.classList.add('is-ready');
    }

    const waiting = displayedIndex !== activeIndex;
    let captionIndex = displayedIndex;
    let captionWeight = 0;
    THEMES.forEach((t, index) => {
      t.opacity.value = waiting ? Number(index === displayedIndex) : t.scrollOpacity;
      if (!t.points) return;
      t.points.visible = t.opacity.value > 0.02;
      // A cloud that is still mostly scattered should not take over the caption.
      const weight = t.opacity.value * (1 - 0.8 * t.targetWind);
      if (t.points.visible && weight > captionWeight) {
        captionIndex = index;
        captionWeight = weight;
      }
    });
    if (captionIndex >= 0) swapText(captionIndex);
    const foreground = THEMES[captionIndex];
    setPointerTheme(foreground?.interaction && foreground.points.visible ? foreground : null);
  }

  function onScroll(){
    if(!visible) return;
    const rect=section.getBoundingClientRect(), range=Math.max(1,section.offsetHeight-innerHeight);
    const p=Math.max(0,Math.min(1,-rect.top/range));
    activeIndex = Math.min(N - 1, Math.floor(p * N));

    THEMES.forEach((t, index) => {
      const start = index / N;
      const end = (index + 1) / N;
      t.targetWind = 1 - smoothstep(start + 0.02, end - 0.03, p);
      t.scrollOpacity = smoothstep(start + 0.005, start + 0.06, p) * (1 - smoothstep(end + 0.005, end + 0.07, p));
    });

    loadTheme(THEMES[activeIndex]);
    const next = THEMES[activeIndex + 1];
    if (next && p >= (activeIndex + 1) / N - 0.03) loadTheme(next);
    syncThemes();
  }

  function resize(){
    const w=section.clientWidth, h=stage.clientHeight; if(!w||!h) return;
    camera.aspect=w/h; camera.updateProjectionMatrix();
    desktopUniforms.uAspect.value = camera.aspect;
    desktopUniforms.uScreenScale.value = renderer.getPixelRatio() * Math.min(1.7, Math.max(0.8, h / 768));
    THEMES.forEach(t => { if (t.interaction) fitTheme(t); });
    renderer.setSize(w,h,false);
    // Extend the drawing surface beyond the text column's frame without moving its copy.
    renderer.domElement.style.setProperty('width', w + 'px', 'important');
    renderer.domElement.style.left = (stage.clientWidth - w) / 2 + 'px';
  }

  function animate(){
    frameId=requestAnimationFrame(animate);
    uTime.value = clock.getElapsedTime();
    const step = 1 - Math.exp(-12 * Math.min(0.1, uTime.value - lastTime));
    lastTime = uTime.value;
    THEMES.forEach((t, index) => {
      const target = index === displayedIndex && displayedIndex !== activeIndex ? 0 : t.targetWind;
      t.wind.value += (target - t.wind.value) * step;
    });
    renderer.render(scene,camera);
  }

  new IntersectionObserver(e=>{
    visible=e[0].isIntersecting;
    if (visible) {
      resize();
      onScroll();
      if (!frameId) animate();
    } else if (frameId) {
      setPointerTheme(null);
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  },{threshold:0.01}).observe(section);

  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',()=>{resize();onScroll();},{passive:true});
  resize(); onScroll();
})();
