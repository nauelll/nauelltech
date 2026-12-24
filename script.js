import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js';

const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }));
}
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function makeStandaloneLogoTexture(sourceImage) {
  const sourceWidth = sourceImage.naturalWidth || sourceImage.width;
  const sourceHeight = sourceImage.naturalHeight || sourceImage.height;
  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = sourceWidth;
  sourceCanvas.height = sourceHeight;
  const sourceContext = sourceCanvas.getContext('2d', { willReadFrequently: true });
  sourceContext.drawImage(sourceImage, 0, 0, sourceWidth, sourceHeight);
  const pixels = sourceContext.getImageData(0, 0, sourceWidth, sourceHeight);
  const data = pixels.data;
  let minX = sourceWidth, minY = sourceHeight, maxX = 0, maxY = 0;

  for (let y = 0; y < sourceHeight; y++) {
    for (let x = 0; x < sourceWidth; x++) {
      const index = (y * sourceWidth + x) * 4;
      const r = data[index], g = data[index + 1], b = data[index + 2];
      const strength = Math.max(r, g, b);
      if (strength > 22) {
        minX = Math.min(minX, x); minY = Math.min(minY, y);
        maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
      if (strength < 5) {
        data[index + 3] = 0;
        continue;
      }
      const opacity = THREE.MathUtils.clamp((strength - 5) / 100, 0, 1);
      const normalize = 255 / Math.max(1, strength);
      data[index] = Math.min(255, Math.round(r * normalize));
      data[index + 1] = Math.min(255, Math.round(g * normalize));
      data[index + 2] = Math.min(255, Math.round(b * normalize));
      data[index + 3] = Math.round(opacity * 255);
    }
  }
  sourceContext.putImageData(pixels, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    const fallback = new THREE.CanvasTexture(sourceCanvas);
    fallback.colorSpace = THREE.SRGBColorSpace;
    return fallback;
  }

  const padding = Math.round(Math.max(maxX - minX, maxY - minY) * 0.055);
  const left = Math.max(0, minX - padding);
  const top = Math.max(0, minY - padding);
  const right = Math.min(sourceWidth, maxX + padding + 1);
  const bottom = Math.min(sourceHeight, maxY + padding + 1);
  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = right - left;
  outputCanvas.height = bottom - top;
  outputCanvas.getContext('2d').drawImage(sourceCanvas, left, top, outputCanvas.width, outputCanvas.height, 0, 0, outputCanvas.width, outputCanvas.height);

  const texture = new THREE.CanvasTexture(outputCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function addExtrudedBrandMark(parent, texture, width, frontZ) {
  const aspect = texture.image.width / texture.image.height;
  const geometry = new THREE.PlaneGeometry(width, width / aspect);
  for (let layer = 7; layer >= 1; layer--) {
    const depth = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        map: texture, color: 0x087cf4, transparent: true, opacity: 0.2,
        side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false
      })
    );
    depth.position.z = frontZ - layer * 0.012;
    depth.renderOrder = 20 + (7 - layer);
    parent.add(depth);
  }
  const face = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      map: texture, transparent: true, opacity: 1,
      side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false
    })
  );
  face.position.z = frontZ;
  face.renderOrder = 30;
  parent.add(face);
  return face;
}


const pageProgress = document.querySelector('.scroll-progress > span');
let progressFrame = 0;
const updatePageProgress = () => {
  if (progressFrame) return;
  progressFrame = requestAnimationFrame(() => {
    progressFrame = 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    if (pageProgress) pageProgress.style.transform = `scaleX(${progress})`;
  });
};
window.addEventListener('scroll', updatePageProgress, { passive: true });
window.addEventListener('resize', updatePageProgress);
updatePageProgress();

if ('IntersectionObserver' in window && nav) {
  const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = [...document.querySelectorAll('main section[id]')];
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => {
        if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-34% 0px -56% 0px', threshold: 0 });
  sections.forEach(section => sectionObserver.observe(section));
}

// Scroll reveals with a graceful fallback.
const revealTargets = document.querySelectorAll(
  '.hero-copy,.section-heading,.service-card,.showcase-copy,.abstract-card,.value-item,.process-step,.faq-list details,.cta-box'
);
if ('IntersectionObserver' in window && !reduceMotion) {
  revealTargets.forEach((el, index) => {
    el.classList.add('reveal-up');
    el.style.setProperty('--reveal-delay', `${(index % 4) * 85}ms`);
  });
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -5% 0px' });
  revealTargets.forEach(el => observer.observe(el));
}

// Pointer tilt gives the CSS-built portfolio pieces a tactile, dimensional response.
const tiltCards = document.querySelectorAll('.service-card,.abstract-card');
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
  tiltCards.forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.setProperty('--pointer-x', `${x * 100}%`);
      card.style.setProperty('--pointer-y', `${y * 100}%`);
      card.style.setProperty('--tilt-x', `${(0.5 - y) * 5}deg`);
      card.style.setProperty('--tilt-y', `${(x - 0.5) * 6}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
    });
  });
}

// Magnetic interaction: subtle cursor-follow on primary actions only.
const magneticQuery = '.button, .nav-cta, .floating-wa';
const magneticTargets = document.querySelectorAll(magneticQuery);
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (finePointer && !reduceMotion) {
  magneticTargets.forEach(element => {
    element.classList.add('magnetic-target');
    const strength = element.classList.contains('floating-wa') ? 10 : 7;

    element.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      const rect = element.getBoundingClientRect();
      const offsetX = (event.clientX - rect.left - rect.width / 2) / Math.max(rect.width / 2, 1);
      const offsetY = (event.clientY - rect.top - rect.height / 2) / Math.max(rect.height / 2, 1);
      element.style.setProperty('--magnetic-x', `${offsetX * strength}px`);
      element.style.setProperty('--magnetic-y', `${offsetY * strength * 0.72}px`);
      element.style.setProperty('--magnetic-scale', '1.025');
    });

    const resetMagnet = () => {
      element.style.setProperty('--magnetic-x', '0px');
      element.style.setProperty('--magnetic-y', '0px');
      element.style.setProperty('--magnetic-scale', '1');
    };
    element.addEventListener('pointerleave', resetMagnet);
    element.addEventListener('blur', resetMagnet);
  });
}

// Interactive Three.js hero: the supplied standalone blue emblem is the centrepiece.
const canvas = document.getElementById('tech-scene');
if (canvas) {
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 8.4);
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    scene.add(new THREE.AmbientLight(0x9bcfff, 1.7));
    const keyLight = new THREE.PointLight(0x45baff, 38, 18);
    keyLight.position.set(3, 3, 5);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x315cff, 32, 18);
    rimLight.position.set(-4, -2, -3);
    scene.add(rimLight);

    const sculpture = new THREE.Group();
    scene.add(sculpture);
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.34, 2),
      new THREE.MeshPhysicalMaterial({
        color: 0x167fe8, metalness: 0.78, roughness: 0.2,
        clearcoat: 1, clearcoatRoughness: 0.12, flatShading: true
      })
    );
    sculpture.add(core);

    // Additional dimensional geometry: a luminous torus-knot core and floating crystal shards.
    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.72, 0.105, 180, 18, 2, 5),
      new THREE.MeshPhysicalMaterial({
        color: 0x9deaff, metalness: 0.72, roughness: 0.16,
        clearcoat: 1, emissive: 0x087bd8, emissiveIntensity: 0.34
      })
    );
    knot.scale.setScalar(1.12);
    sculpture.add(knot);
    const innerCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0xeffaff, metalness: 0.35, roughness: 0.08,
        transmission: 0.22, thickness: 0.8, emissive: 0x1d8bff, emissiveIntensity: 0.42
      })
    );
    sculpture.add(innerCore);
    const shardGroup = new THREE.Group();
    const shardGeometry = new THREE.OctahedronGeometry(0.17, 0);
    for (let i = 0; i < 14; i++) {
      const shard = new THREE.Mesh(
        shardGeometry,
        new THREE.MeshStandardMaterial({
          color: i % 2 ? 0x45baff : 0xd6f5ff,
          metalness: 0.72, roughness: 0.18,
          emissive: 0x07518c, emissiveIntensity: 0.25
        })
      );
      const a = i / 14 * Math.PI * 2;
      const r = 2.55 + (i % 3) * 0.18;
      shard.position.set(Math.cos(a) * r, Math.sin(a * 2.1) * 1.1, Math.sin(a) * r * 0.42);
      shard.rotation.set(a, a * 1.7, a * 0.6);
      shard.scale.set(0.7 + (i % 3) * 0.2, 1.1, 0.55);
      shardGroup.add(shard);
    }
    sculpture.add(shardGroup);

    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.39, 1),
      new THREE.MeshBasicMaterial({ color: 0x9adfff, wireframe: true, transparent: true, opacity: 0.34 })
    );
    sculpture.add(wire);

    const ringMaterial = new THREE.MeshStandardMaterial({
      color: 0x6bd2ff, metalness: 0.85, roughness: 0.2,
      emissive: 0x073d75, emissiveIntensity: 0.8
    });
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.018, 12, 180), ringMaterial);
    ringA.rotation.set(1.05, 0.25, 0.2);
    sculpture.add(ringA);
    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(1.78, 0.012, 10, 160),
      new THREE.MeshBasicMaterial({ color: 0x278cff, transparent: true, opacity: 0.72 })
    );
    ringB.rotation.set(0.3, 1.1, 0.8);
    sculpture.add(ringB);

    const nodes = new THREE.Group();
    const nodeGeo = new THREE.SphereGeometry(0.052, 14, 14);
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2;
      const radius = 2.3 + Math.sin(i * 4.2) * 0.32;
      const node = new THREE.Mesh(nodeGeo, new THREE.MeshBasicMaterial({
        color: i % 3 ? 0x9be5ff : 0xffffff
      }));
      node.position.set(Math.cos(angle) * radius, Math.sin(angle * 1.7) * 0.72, Math.sin(angle) * radius * 0.55);
      nodes.add(node);
    }
    sculpture.add(nodes);

    // Soft illuminated badge behind the actual brand artwork.
    const logoBadge = new THREE.Group();
    const badge = new THREE.Mesh(
      new THREE.CircleGeometry(1.08, 72),
      new THREE.MeshBasicMaterial({ color: 0x0b3c70, transparent: true, opacity: 0.26 })
    );
    badge.position.z = 1.47;
    logoBadge.add(badge);
    const badgeRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.13, 0.018, 10, 120),
      new THREE.MeshBasicMaterial({ color: 0x9ceaff, transparent: true, opacity: 0.9 })
    );
    badgeRing.position.z = 1.5;
    logoBadge.add(badgeRing);
    sculpture.add(logoBadge);

    const logoTextureLoader = new THREE.TextureLoader();
    logoTextureLoader.load('data:image/webp;base64,UklGRkAJAABXRUJQVlA4IDQJAAAwNgCdASoAAQABPt1uslKopqSio1RZiRAbiU3cLlIfOveyu0Z6rzlat/cd/xqH0KuevJR6if0N7AH6s9IjzAfuX6yX+A9Zf+L9Qf+udR96AH8A6mP90PS3zZfdRPrzphx3+GMx3ETKy9DD27l6GHt3L0MPbuXoYe3cvQw9u5ehh7dy8+9sJEFXgdFYUh2VE6Oka89/+ViHfyatWKBWu5B034dyx6dIr/79DDxoEKT/s5mmA2E/GEurIPux4DY+4/hedFe7z86+6HusaZymwsYV1vv687ZU3P4WMGP9gTeT7hK1ng2B7EhUTSytar51vqmSrVPMCoRdDNQJd3aHDpZAYIX256r6+CbXbJu85ookrRsuueyIDCOQ0AxHSzG0F/k6+GdCkRpqFCna1Wxd7HbTsUiYA/B+q2qIlHAO+HL8Jztihyel7nUUB6lxNft0ZyzX7SnyKWnMKwuhDs+Fn9lQSXl+a27c/yhFW5Rumm3bJQBz69tzzyPcIuVeMcKrWA+j2tEyjMiLMrpevt9wO1dWf/7TW3KWPUVsQPssZNQd3jbLM+8Z9DD27l6R1y9DD27l6GHt3L0MPaAAAP7+46gAAAAAPsHzemtDSZ+vLj0FrTRUd2jkB3zd4UpT2OEOAJz/UHeEme9ewAz/gKwQKih5bBVWy9sCV9/N0cZANd25AMkc/5AARgjGODMA/Wh5LxdUQroUOjyYbO1iO2dBn/68VWL5JIxBX9LXq/5ltk6JRME0zH/VGFa9onkOkVxy0wK6z8KJJ9IYNR/8WnMunr+aGFnFR1vJ8Qo6n+T0MUUiuYP+r3wCDRcFIZHJ2hk5/giDv470dWzgUCTZu05EPGwq5BvwrY0m/DeLstc1+5kJfrNgr4zvw9ZSVlDv1Hd5r8evQyTyNGrIIEtyTfMIzk/sXHo2fp/Ij5TzTJwhkIgfeHsSkAVtK+EHw8xHivIFSI1XI01MuWPmmp9FANWVYuYcvoladoX2po/9eqh+9fwfdhmAWpFUZQ/B7+70c6JIOUvM2nY0ESPkf5HiipXE+o46DotGTVPNv+LW+bHKoi4qRHi/MU1zBxhTdhok+A+MjzS92mMu6Sdclztz8Z9+VaICFOx/GLLN7SHWhXTWTB8hkUBBggEh/9i8jF89sgZqxA++RA43PHQ2aMOwff1iUTxmfhSk4G7X3Y1zbV9niwrn63PmMmLnrF3+bUv/BZGBSQuGxkP3wjMpVPEU1JXhrtxXdDh4BaRjoZKx4WoPGTWtNoh/e96AY1jORclXij/MlXhN9rfzyfn8oj5zfpAkfWvCeM3gCDU6b2B2IULQLTiHbPKjonjFcx+DL8q3neUBvnwu8lohIlCDVvaP29DTFh1D+KETofR5tVPihjRvxBTnZiFodSwPKRpzleky95Mwh+Ee8hwFW49YqDL9K9B52r3cb/W51g0xelNIF/7aqbVspGo1LKB23YzuPuc4Qcgaqy0OIeBP+90mVc1GjzP9xUAX8dkjAfMJVZAWGVUb5sGEmooWuWUU4iqxZTeCDuTCpvHkR9bMprK4Enk94O7c/9ugNC4PK59r0zJLGdO4t9SGebPdSlYqpooC685fnju/iiooQQwblDGprdl+9aH4A1dkxDITJ8sSyE8rf6t4vluS2nxVGWX+QQAjTp1kVU8OfcZvAwDQzReHRKE3LZK2g0xr/+f0R33l3W2dp3b78W6q1A/UX02Cj/gA6WTREeHXn8OH0iPs7sEbEcLTa1xljZCLHw6PhaFRJG3MflWUNASUrBqNoXxDj8gAybDCYfYWryg6+XNJZHTe2C722nhlHqq4Bi0QXEM18tJW+Tp8YmzXA5QYhz1/iMbh0Ugc0dY1mYMwWp5NIo9KMbXDN2W0Cg3SP0qCa250M3f2ha+bD5QcgifG+HKinVmc5+zDGA8yPY8ammKhgFKpQsVX/HzLfBySPjVleIJUjlHP5UpMQrKuctRJ3ZG2NGNEdYhTHHugr1XHSyVcRPTqWb9ause5olTYOu+J+lq8ZyA3Zd3Bqj5Zev80SbwFKfY2Xg5DzkFHLrOlSmmMQpHG+KyKot2auTRL2AD3ed/JhyXCclOoLffJWUZbhHc7Jmf4LJ5SxmpfBxpwBwSRNtkpKDKTUS3lDCSYBiAA3ZjW2oIRD+5DNqN1bRkQblsoGLh6BY66KrdpX5LI9C0Op49MuAyThHZqQIQZJkWqP35DSZMZkAMwMEA3Kb8yjWhekmkyAIPD1Vf5YOqPHtowcWDP/wXSKj10A4o6Xv1qq63ji4rvzDoocNclfSJNlq/xh5hxFpIDucAXTkTlO+iXHcBulq77ZMLEu3HSx2PKuOwo3GJnVq6y6X6ULXGKGErCln4XN44+HskKaZnPD9OAa+kfBhRqGozYfd8dspG12mLCpOH6q9TjE563ZsC/2uyNT/QPpM1bloOmIg2TqLw2tQYdJktREhG9x4OLXaAMFk5x7twZKMhhLvI9DPqaDP8lj7gXPexaSDTgKh+1zbyxXvrgzvQuEsNf6sLkf+nVBmvwlFqNBl4cQJCIr8PepiNr3Fon0RfkXit3RhR0e8M2cXA/h8HV5/zUV5h5uL7JmDvOpoLMaaoHKjM1VPBurXUBtQIt0P4wEvogF26HgWJL2tmp88acJfjtqp4tKsK4WrOdXf/G3elDwuAASP+Rm79V/HwZbIIqQ7vWwDVxUOeHaTEL5GVx182KQpc2Uf/ASQyNZ4ibB786AS3JmFjoiO29jx/eTMiLpYp1eswpa7RYTeMebsyUyUd6yCGQi5hwkBXSVjtwbemsz3jHl6I3fG0daljiUjeJSdfDSw0FCFYKRVk2s5ODAKUUB/pBvGfvrpggbhAdj9N800oAyy9gRsDyBOU0xuXHQbW5M+mqePgOhJp+paNQUUfBkP/8qa7OAI6GrgTCWcbiJYY/aD4kYLopdqmsong/oGqgWZoiKwrpUbsUZYUmANrUSRJgCa5SJFTH5D+je4cSTr/QghCusHqklIQqwJtpdu57l2fFFCVM3RC4aIECVFhh4FirLoxw2JZw6/lYESeRYcYovwoAdu0pLAe2KV1CV0r/KJW7nNYsqMTV46a64qTKdfcJF7vFp/v0eQmGuju20qHb8pyO3eQBgDBcwwAAADFMAAAAAAAA', texture => {
      const markTexture = makeStandaloneLogoTexture(texture.image);
      texture.dispose();
      addExtrudedBrandMark(logoBadge, markTexture, 1.72, 1.61);
    }, undefined, error => console.warn('Logo 3D tidak dapat dimuat:', error));

    const starGeometry = new THREE.BufferGeometry();
    const starPositions = new Float32Array(280 * 3);
    for (let i = 0; i < 280; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 10;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 7;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
    }
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({ color: 0x8bcfff, size: 0.018, transparent: true, opacity: 0.7 })
    );
    scene.add(stars);

    const pointer = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    const onPointerMove = event => {
      const rect = canvas.getBoundingClientRect();
      target.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      target.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', () => { target.x = 0; target.y = 0; });

    let scrollProgress = 0;
    let scrollTarget = 0;
    let scrollFrame = 0;
    const updateScrollTarget = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTarget = window.scrollY / maxScroll;
      if (!scrollFrame) {
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          scrollProgress = scrollTarget;
        });
      }
    };
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    updateScrollTarget();

    const resize = () => {
      const width = canvas.clientWidth || 1;
      const height = canvas.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = width < 500 ? 9.2 : 8.4;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    const clock = new THREE.Clock();
    let heroInView = true;
    if ('IntersectionObserver' in window) {
      heroInView = false;
      const heroVisibility = new IntersectionObserver(entries => {
        heroInView = entries[0]?.isIntersecting ?? true;
      }, { rootMargin: '120px' });
      heroVisibility.observe(canvas);
    }
    renderer.setAnimationLoop(() => {
      if (document.visibilityState === 'hidden' || !heroInView) return;
      const t = clock.getElapsedTime();
      pointer.x += (target.x - pointer.x) * 0.045;
      pointer.y += (target.y - pointer.y) * 0.045;
      const scrollEase = reduceMotion ? 0 : scrollProgress;
      if (!reduceMotion) {
        sculpture.rotation.y = t * 0.09 + pointer.x * 0.24 + scrollEase * 2.8;
        sculpture.rotation.x = Math.sin(t * 0.22) * 0.08 + pointer.y * 0.16 + scrollEase * 0.65;
        sculpture.rotation.z = Math.sin(t * 0.13) * 0.035 + scrollEase * 0.18;
        sculpture.position.y = Math.sin(t * 0.55) * 0.07 + Math.sin(scrollEase * Math.PI) * 0.16;
        sculpture.scale.setScalar(1 + Math.sin(scrollEase * Math.PI) * 0.11);
        knot.rotation.x = t * 0.22 + pointer.y * 0.18;
        knot.rotation.y = -t * 0.31 + pointer.x * 0.22 + scrollEase * 1.6;
        innerCore.rotation.set(t * 0.18, t * 0.25, t * 0.12);
        shardGroup.rotation.y = -t * 0.12 - scrollEase * 1.1;
        shardGroup.rotation.x = Math.sin(t * 0.3) * 0.08;
        ringA.rotation.z = t * 0.1 + scrollEase * 1.4;
        ringB.rotation.x = 0.3 + t * 0.09 - scrollEase * 0.8;
        nodes.rotation.y = -t * 0.07;
        stars.rotation.y = t * 0.006;
        logoBadge.rotation.z = Math.sin(t * 0.4) * 0.025 + pointer.x * 0.035;
      }
      renderer.render(scene, camera);
    });
  } catch (error) {
    console.error('3D hero tidak dapat dijalankan:', error);
    canvas.classList.add('scene-fallback');
  }
}


// Immersive portfolio object: a second real-time 3D scene tied to its scroll position.
const showcaseCanvas = document.getElementById('showcase-scene');
if (showcaseCanvas) {
  try {
    const stage = new THREE.Scene();
    stage.fog = new THREE.FogExp2(0x07172d, 0.075);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
    camera.position.set(0, 0, 7.4);
    const view = new THREE.WebGLRenderer({ canvas: showcaseCanvas, alpha: true, antialias: true });
    view.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    view.outputColorSpace = THREE.SRGBColorSpace;
    view.toneMapping = THREE.ACESFilmicToneMapping;
    view.toneMappingExposure = 1.25;
    stage.add(new THREE.AmbientLight(0x8ccfff, 1.35));
    const stageKey = new THREE.PointLight(0x3cbaff, 55, 20);
    stageKey.position.set(3, 4, 5);
    stage.add(stageKey);
    const stageRim = new THREE.PointLight(0x275dff, 45, 18);
    stageRim.position.set(-4, -2, -3);
    stage.add(stageRim);

    const object = new THREE.Group();
    stage.add(object);
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.12, 2),
      new THREE.MeshPhysicalMaterial({
        color: 0x087cf4, metalness: 0.86, roughness: 0.14,
        clearcoat: 1, clearcoatRoughness: 0.08, flatShading: true
      })
    );
    object.add(shell);
    const inner = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.76, 1),
      new THREE.MeshPhysicalMaterial({
        color: 0x9deaff, metalness: 0.58, roughness: 0.1,
        transmission: 0.12, thickness: 1.2, emissive: 0x087cf4, emissiveIntensity: 0.5
      })
    );
    object.add(inner);
    const torusKnot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.42, 0.035, 220, 16, 2, 5),
      new THREE.MeshBasicMaterial({ color: 0x9deaff, transparent: true, opacity: 0.86 })
    );
    object.add(torusKnot);
    const orbitOne = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.018, 12, 180),
      new THREE.MeshStandardMaterial({ color: 0x56c8ff, metalness: 0.9, roughness: 0.18, emissive: 0x0a5eaa, emissiveIntensity: 0.6 })
    );
    orbitOne.rotation.set(1.05, 0.2, -0.3);
    object.add(orbitOne);
    const orbitTwo = new THREE.Mesh(
      new THREE.TorusGeometry(1.78, 0.012, 10, 160),
      new THREE.MeshBasicMaterial({ color: 0x398dff, transparent: true, opacity: 0.75 })
    );
    orbitTwo.rotation.set(0.2, 1.1, 0.5);
    object.add(orbitTwo);

    const emblem = new THREE.Group();
    const emblemDisk = new THREE.Mesh(
      new THREE.CircleGeometry(0.98, 72),
      new THREE.MeshBasicMaterial({ color: 0x07315f, transparent: true, opacity: 0.18, depthWrite: false })
    );
    emblemDisk.position.z = 0.015;
    emblem.add(emblemDisk);
    const emblemRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.04, 0.018, 12, 120),
      new THREE.MeshBasicMaterial({ color: 0xa4ecff, transparent: true, opacity: 0.88 })
    );
    emblemRim.position.z = 0.06;
    emblem.add(emblemRim);
    const loader = new THREE.TextureLoader();
    loader.load('data:image/webp;base64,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', texture => {
      const markTexture = makeStandaloneLogoTexture(texture.image);
      texture.dispose();
      addExtrudedBrandMark(emblem, markTexture, 1.56, 0.17);
    });
    object.add(emblem);

    const satellites = new THREE.Group();
    const crystalGeo = new THREE.OctahedronGeometry(0.13, 0);
    for (let i = 0; i < 18; i++) {
      const crystal = new THREE.Mesh(
        crystalGeo,
        new THREE.MeshStandardMaterial({
          color: i % 2 ? 0x67d4ff : 0xe0f8ff,
          metalness: 0.8, roughness: 0.16, emissive: 0x0a4d89, emissiveIntensity: 0.35
        })
      );
      const a = i / 18 * Math.PI * 2;
      const r = 2.35 + (i % 4) * 0.12;
      crystal.position.set(Math.cos(a) * r, Math.sin(a * 1.7) * 0.9, Math.sin(a) * r * 0.42);
      crystal.rotation.set(a, a * 2, a * 0.7);
      satellites.add(crystal);
    }
    object.add(satellites);

    const dustGeo = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 12;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 7;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x9bdcff, size: 0.018, transparent: true, opacity: 0.7 }));
    stage.add(dust);

    const pointer3D = { x: 0, y: 0, tx: 0, ty: 0 };
    showcaseCanvas.addEventListener('pointermove', event => {
      const rect = showcaseCanvas.getBoundingClientRect();
      pointer3D.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer3D.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    });
    showcaseCanvas.addEventListener('pointerleave', () => { pointer3D.tx = 0; pointer3D.ty = 0; });

    let sectionProgress = 0;
    const updateSectionProgress = () => {
      const rect = showcaseCanvas.getBoundingClientRect();
      const travel = Math.max(1, window.innerHeight + rect.height);
      sectionProgress = THREE.MathUtils.clamp((window.innerHeight - rect.top) / travel, 0, 1);
    };
    window.addEventListener('scroll', updateSectionProgress, { passive: true });
    const resizeStage = () => {
      const w = showcaseCanvas.clientWidth || 1;
      const h = showcaseCanvas.clientHeight || 1;
      view.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resizeStage();
    window.addEventListener('resize', resizeStage);
    const stageClock = new THREE.Clock();
    let showcaseInView = true;
    if ('IntersectionObserver' in window) {
      showcaseInView = false;
      const showcaseVisibility = new IntersectionObserver(entries => {
        showcaseInView = entries[0]?.isIntersecting ?? true;
      }, { rootMargin: '120px' });
      showcaseVisibility.observe(showcaseCanvas);
    }
    view.setAnimationLoop(() => {
      if (document.visibilityState === 'hidden' || !showcaseInView) return;
      const t = stageClock.getElapsedTime();
      pointer3D.x += (pointer3D.tx - pointer3D.x) * 0.045;
      pointer3D.y += (pointer3D.ty - pointer3D.y) * 0.045;
      const p = reduceMotion ? 0.5 : sectionProgress;
      object.rotation.y = t * 0.12 + pointer3D.x * 0.24 + p * Math.PI * 1.8;
      object.rotation.x = Math.sin(t * 0.22) * 0.08 + pointer3D.y * 0.18 + (p - 0.5) * 0.5;
      object.rotation.z = Math.sin(t * 0.16) * 0.05;
      object.position.y = Math.sin(t * 0.65) * 0.08 + Math.sin(p * Math.PI) * 0.25;
      object.scale.setScalar(0.88 + Math.sin(p * Math.PI) * 0.2);
      inner.rotation.set(t * 0.17, -t * 0.2, t * 0.11);
      torusKnot.rotation.x = t * 0.14 + p * 1.2;
      torusKnot.rotation.y = -t * 0.2 + p * 1.5;
      orbitOne.rotation.z = t * 0.1 + p * 2;
      orbitTwo.rotation.x = 0.2 + t * 0.08 - p * 1.2;
      emblem.rotation.z = Math.sin(t * 0.4) * 0.035;
      satellites.rotation.y = -t * 0.09 - p;
      dust.rotation.y = t * 0.008;
      camera.position.x += (pointer3D.x * 0.38 - camera.position.x) * 0.025;
      camera.position.y += (-pointer3D.y * 0.28 - camera.position.y) * 0.025;
      camera.position.z = 7.4 - Math.sin(p * Math.PI) * 0.7;
      camera.lookAt(0, 0, 0);
      view.render(stage, camera);
    });
  } catch (error) {
    console.error('Showcase 3D tidak dapat dijalankan:', error);
    showcaseCanvas.classList.add('scene-fallback');
  }
}


// Electric interaction layer: cursor lightning + touch shockwave.
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'electric-interaction';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) { canvas.remove(); return; }

  let width = 0, height = 0, dpr = 1, frame = 0;
  let pointer = { x: -1000, y: -1000, active: false, down: false, type: 'mouse' };
  const sparks = [];
  const pulses = [];
  const random = (min, max) => min + Math.random() * (max - min);

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.7);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function spark(x, y, force = 1) {
    const count = Math.round(random(2, 5) * force);
    for (let i = 0; i < count; i++) {
      const a = random(0, Math.PI * 2), speed = random(1.1, 4.8) * force;
      sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        life: random(14, 27), max: 27, size: random(.7, 1.8) });
    }
    if (sparks.length > 150) sparks.splice(0, sparks.length - 150);
  }
  function pulse(x, y, force = 1) {
    pulses.push({ x, y, radius: 4, alpha: .9, force });
    spark(x, y, 2.2 * force);
  }
  function onPointerMove(event) {
    pointer.x = event.clientX; pointer.y = event.clientY;
    pointer.type = event.pointerType || 'mouse';
    pointer.active = true;
    if (pointer.type === 'mouse' || pointer.down) spark(pointer.x, pointer.y, pointer.type === 'mouse' ? .48 : .28);
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', event => {
    pointer.down = true; pointer.x = event.clientX; pointer.y = event.clientY;
    pointer.type = event.pointerType || 'mouse'; pointer.active = true;
    pulse(pointer.x, pointer.y, pointer.type === 'touch' ? 1.25 : 1);
  }, { passive: true });
  window.addEventListener('pointerup', () => { pointer.down = false; }, { passive: true });
  window.addEventListener('pointercancel', () => { pointer.down = false; }, { passive: true });
  window.addEventListener('blur', () => { pointer.active = false; pointer.down = false; });
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(frame); else frame = requestAnimationFrame(draw); });
  resize();

  function lightning(x1, y1, x2, y2, alpha = .8, segments = 7) {
    const dx = x2 - x1, dy = y2 - y1, distance = Math.hypot(dx, dy);
    if (distance < 2) return;
    const nx = -dy / distance, ny = dx / distance;
    const points = [{ x: x1, y: y1 }];
    for (let i = 1; i < segments; i++) {
      const t = i / segments, jitter = random(-Math.min(13, distance * .12), Math.min(13, distance * .12));
      points.push({ x: x1 + dx * t + nx * jitter, y: y1 + dy * t + ny * jitter });
    }
    points.push({ x: x2, y: y2 });
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.strokeStyle = 'rgba(35,165,255,' + alpha * .32 + ')'; ctx.lineWidth = 7; ctx.shadowBlur = 18; ctx.shadowColor = '#159cff'; ctx.stroke();
    ctx.strokeStyle = 'rgba(119,224,255,' + alpha + ')'; ctx.lineWidth = 1.35; ctx.shadowBlur = 9; ctx.stroke();
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (pointer.active && pointer.type === 'mouse') {
      const glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 58);
      glow.addColorStop(0, 'rgba(52,180,255,.12)'); glow.addColorStop(1, 'rgba(52,180,255,0)');
      ctx.fillStyle = glow; ctx.fillRect(pointer.x - 58, pointer.y - 58, 116, 116);
      if (Math.random() > .32) lightning(pointer.x + random(-9, 9), pointer.y + random(-9, 9),
        pointer.x + random(-26, 26), pointer.y + random(-26, 26), random(.28, .7), 5);
    }
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i]; p.radius += 4.2 * p.force; p.alpha *= .91;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(91,211,255,' + p.alpha + ')'; ctx.lineWidth = 2.2; ctx.shadowBlur = 16; ctx.shadowColor = '#159cff'; ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * .68, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(24,143,255,' + p.alpha * .5 + ')'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
      if (p.alpha < .035 || p.radius > 115) pulses.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.px = s.x; s.py = s.y; s.x += s.vx; s.y += s.vy;
      s.vx *= .94; s.vy *= .94; s.life--;
      const alpha = Math.max(0, s.life / s.max);
      lightning(s.px, s.py, s.x, s.y, alpha, 3);
      ctx.fillStyle = 'rgba(170,239,255,' + alpha + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2); ctx.fill();
      if (s.life <= 0) sparks.splice(i, 1);
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
})();
