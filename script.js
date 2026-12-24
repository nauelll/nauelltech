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

// Interactive Three.js hero: the Nauell Tech mark becomes the centre of the sculpture.
const canvas = document.getElementById('tech-scene');
if (canvas) {
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 8.4);
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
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
      new THREE.CircleGeometry(0.88, 64),
      new THREE.MeshBasicMaterial({ color: 0x061b37, transparent: true, opacity: 0.82 })
    );
    badge.position.z = 1.47;
    logoBadge.add(badge);
    const badgeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.91, 0.018, 10, 96),
      new THREE.MeshBasicMaterial({ color: 0x9ceaff, transparent: true, opacity: 0.9 })
    );
    badgeRing.position.z = 1.5;
    logoBadge.add(badgeRing);
    sculpture.add(logoBadge);

    const logoTextureLoader = new THREE.TextureLoader();
    logoTextureLoader.load('assets/logo-nauell-tech.png', texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      const image = texture.image;
      const aspect = image.width && image.height ? image.width / image.height : 2;
      const width = aspect >= 1 ? 1.52 : 0.9;
      const height = width / aspect;
      const logo = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({
          map: texture, transparent: true, opacity: 1,
          side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false
        })
      );
      logo.position.set(0, 0, 1.54);
      logo.renderOrder = 5;
      logoBadge.add(logo);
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
    renderer.setAnimationLoop(() => {
      const t = clock.getElapsedTime();
      pointer.x += (target.x - pointer.x) * 0.045;
      pointer.y += (target.y - pointer.y) * 0.045;
      const scrollEase = reduceMotion ? 0 : scrollProgress;
      if (!reduceMotion) {
        sculpture.rotation.y = t * 0.12 + pointer.x * 0.2 + scrollEase * 1.15;
        sculpture.rotation.x = Math.sin(t * 0.22) * 0.07 + pointer.y * 0.11 + scrollEase * 0.22;
        sculpture.position.y = Math.sin(t * 0.55) * 0.055 + scrollEase * 0.18;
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
