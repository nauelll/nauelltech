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

// Scroll reveals: content remains visible if IntersectionObserver is unavailable.
const revealTargets = document.querySelectorAll('.section-heading,.service-card,.portfolio-feature,.portfolio-card,.value-item,.process-step,.faq-list details');
if ('IntersectionObserver' in window) {
  revealTargets.forEach((el) => el.classList.add('reveal-up'));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealTargets.forEach((el) => observer.observe(el));
}

// Interactive Three.js hero sculpture.
const canvas = document.getElementById('tech-scene');
if (canvas) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 8.4);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  scene.add(new THREE.AmbientLight(0x9bcfff, 1.8));
  const keyLight = new THREE.PointLight(0x45baff, 38, 18);
  keyLight.position.set(3, 3, 5);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x315cff, 32, 18);
  rimLight.position.set(-4, -2, -3);
  scene.add(rimLight);

  const sculpture = new THREE.Group();
  scene.add(sculpture);
  const coreGeometry = new THREE.IcosahedronGeometry(1.34, 2);
  const coreMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x167fe8, metalness: 0.78, roughness: 0.19,
    clearcoat: 1, clearcoatRoughness: 0.12, flatShading: true
  });
  const core = new THREE.Mesh(coreGeometry, coreMaterial);
  sculpture.add(core);

  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.39, 1),
    new THREE.MeshBasicMaterial({ color: 0x9adfff, wireframe: true, transparent: true, opacity: 0.42 })
  );
  sculpture.add(wire);

  const ringMaterial = new THREE.MeshStandardMaterial({ color: 0x6bd2ff, metalness: 0.85, roughness: 0.2, emissive: 0x073d75, emissiveIntensity: 0.8 });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.018, 12, 180), ringMaterial);
  ringA.rotation.set(1.05, 0.25, 0.2);
  sculpture.add(ringA);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.012, 10, 160), new THREE.MeshBasicMaterial({ color: 0x278cff, transparent: true, opacity: 0.75 }));
  ringB.rotation.set(0.3, 1.1, 0.8);
  sculpture.add(ringB);

  const nodes = new THREE.Group();
  const nodeGeo = new THREE.SphereGeometry(0.055, 16, 16);
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const radius = 2.3 + Math.sin(i * 4.2) * 0.32;
    const node = new THREE.Mesh(nodeGeo, new THREE.MeshBasicMaterial({ color: i % 3 ? 0x9be5ff : 0xffffff }));
    node.position.set(Math.cos(angle) * radius, Math.sin(angle * 1.7) * 0.72, Math.sin(angle) * radius * 0.55);
    nodes.add(node);
  }
  sculpture.add(nodes);

  const starGeometry = new THREE.BufferGeometry();
  const starPositions = new Float32Array(360 * 3);
  for (let i = 0; i < 360; i++) {
    starPositions[i * 3] = (Math.random() - 0.5) * 10;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 7;
    starPositions[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
  }
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0x8bcfff, size: 0.018, transparent: true, opacity: 0.75 }));
  scene.add(stars);

  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  const onPointerMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    target.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    target.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  };
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', () => { target.x = 0; target.y = 0; });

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

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    pointer.x += (target.x - pointer.x) * 0.035;
    pointer.y += (target.y - pointer.y) * 0.035;
    if (!reduceMotion) {
      sculpture.rotation.y = t * 0.16 + pointer.x * 0.22;
      sculpture.rotation.x = Math.sin(t * 0.25) * 0.08 + pointer.y * 0.12;
      ringA.rotation.z = t * 0.12;
      ringB.rotation.x = 0.3 + t * 0.1;
      nodes.rotation.y = -t * 0.08;
      stars.rotation.y = t * 0.008;
    }
    renderer.render(scene, camera);
  });
}
