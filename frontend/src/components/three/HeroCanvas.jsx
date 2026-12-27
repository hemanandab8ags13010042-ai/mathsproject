import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function HeroCanvas({ className = '' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(10.5, 5.2, 11.2);
    camera.lookAt(0, 1.4, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Lighting
    scene.add(new THREE.AmbientLight(0x93c5fd, 0.65));
    const dir1 = new THREE.DirectionalLight(0x38bdf8, 1.8);
    dir1.position.set(8, 14, 10);
    scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x2563eb, 0.9);
    dir2.position.set(-10, 5, -8);
    scene.add(dir2);

    // Engineering grid floor
    const grid = new THREE.GridHelper(28, 28, 0x0ea5e9, 0x172554);
    grid.position.y = -0.02;
    grid.material.opacity = 0.4;
    grid.material.transparent = true;
    scene.add(grid);

    const bridgeGroup = new THREE.Group();
    scene.add(bridgeGroup);

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      metalness: 0.72,
      roughness: 0.25,
      emissive: 0x082f49,
      emissiveIntensity: 0.35,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.65,
      metalness: 0.3,
      roughness: 0.2,
    });
    const wireMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.6,
      roughness: 0.35,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.28,
    });

    // Bridge Deck (segmented so it can oscillate smoothly)
    const deckSegments = 16;
    const deckLength = 15;
    const segLen = deckLength / deckSegments;
    const deckParts = [];
    for (let i = 0; i < deckSegments; i++) {
      const seg = new THREE.Group();
      const x = -deckLength / 2 + segLen * (i + 0.5);
      seg.position.set(x, 1.8, 0);

      const plate = new THREE.Mesh(new THREE.BoxGeometry(segLen - 0.04, 0.2, 2.2), deckMat);
      seg.add(plate);

      const edgeL = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.09, 0.09), cyanGlowMat);
      edgeL.position.set(0, 0.14, 1.08);
      seg.add(edgeL);

      const edgeR = edgeL.clone();
      edgeR.position.z = -1.08;
      seg.add(edgeR);

      // Cross truss bars
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 2.15), steelMat);
      cross.position.set(0, -0.2, 0);
      seg.add(cross);

      bridgeGroup.add(seg);
      deckParts.push({ group: seg, x });
    }

    // Two H-Towers
    const towerXs = [-3.6, 3.6];
    towerXs.forEach((tx) => {
      const leftCol = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.2, 0.32), steelMat);
      leftCol.position.set(tx, 3.1, 1.15);
      const rightCol = leftCol.clone();
      rightCol.position.z = -1.15;
      bridgeGroup.add(leftCol, rightCol);

      // Glowing accents
      const capL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.36), cyanGlowMat);
      capL.position.set(tx, 6.2, 1.15);
      const capR = capL.clone();
      capR.position.z = -1.15;
      bridgeGroup.add(capL, capR);

      // Cross beams
      [1.2, 3.8, 5.4].forEach((by) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 2.3), steelMat);
        beam.position.set(tx, by, 0);
        bridgeGroup.add(beam);
      });

      // Foundation pier
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 3.1), steelMat);
      pier.position.set(tx, 0.17, 0);
      bridgeGroup.add(pier);
    });

    // End abutments
    [-7.6, 7.6].forEach((ax) => {
      const abut = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.75, 2.5), steelMat);
      abut.position.set(ax, 0.875, 0);
      bridgeGroup.add(abut);
    });

    // Stay Cables (dynamic geometry updated with deck wave)
    const cableLines = [];
    towerXs.forEach((tx) => {
      [-1.08, 1.08].forEach((tz) => {
        const top = new THREE.Vector3(tx, 5.9, tz);
        const anchors = [-6.2, -5.0, -2.0, -0.8, 0.8, 2.0, 5.0, 6.2];
        anchors.forEach((ax) => {
          if (Math.abs(ax - tx) > 3.6) return;
          const geo = new THREE.BufferGeometry().setFromPoints([top, new THREE.Vector3(ax, 1.9, tz)]);
          const line = new THREE.Line(geo, wireMat);
          bridgeGroup.add(line);
          cableLines.push({ line, top, ax, tz });
        });
      });
    });

    // Floating mathematical nodes around the structure
    const nodeGeo = new THREE.SphereGeometry(0.08, 12, 12);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    const particles = [];
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(nodeGeo, nodeMat);
      const radius = 5 + Math.random() * 5;
      const angle = Math.random() * Math.PI * 2;
      const y = 0.8 + Math.random() * 5.2;
      m.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      scene.add(m);
      particles.push({ mesh: m, radius, angle, y, speed: 0.15 + Math.random() * 0.25, phase: Math.random() * Math.PI * 2 });
    }

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Gentle camera orbit
      const camAngle = t * 0.14;
      camera.position.x = Math.sin(camAngle) * 12.2;
      camera.position.z = Math.cos(camAngle) * 12.2;
      camera.position.y = 4.9 + Math.sin(t * 0.35) * 0.45;
      camera.lookAt(0, 1.9, 0);

      // Subtle harmonic modal vibration on deck
      const waveAt = (x) => {
        const envelope = Math.cos((x / 7.5) * (Math.PI / 2));
        return Math.sin(t * 1.9 + x * 0.35) * 0.22 * Math.max(0, envelope);
      };

      for (const p of deckParts) {
        p.group.position.y = 1.8 + waveAt(p.x);
      }
      for (const c of cableLines) {
        const pos = c.line.geometry.attributes.position;
        pos.setXYZ(1, c.ax, 1.92 + waveAt(c.ax), c.tz);
        pos.needsUpdate = true;
      }
      for (const pt of particles) {
        const a = pt.angle + t * pt.speed * 0.22;
        pt.mesh.position.x = Math.cos(a) * pt.radius;
        pt.mesh.position.z = Math.sin(a) * pt.radius;
        pt.mesh.position.y = pt.y + Math.sin(t * 1.2 + pt.phase) * 0.25;
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className={`w-full h-full ${className}`} />;
}
