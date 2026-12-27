import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pause, Play, RotateCcw } from 'lucide-react';

function buildSpringGeometry(yStart, yEnd, radius = 0.28, coils = 8, xOffset = -0.65) {
  const pts = [];
  const segs = coils * 16;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const angle = f * coils * Math.PI * 2;
    const y = yStart + (yEnd - yStart) * f;
    pts.push(new THREE.Vector3(xOffset + Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segs, 0.048, 8, false);
}

export default function StructureCanvas({
  structureType = 'msd',
  params = {},
  stability = null,
  height = 420,
  showControls = true,
  animationSpeed = 1.0,
  selectedMode = 0, // 0 = default time-history response, 1..n = building modal eigenvector shape
}) {
  const mountRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const playingRef = useRef(true);
  const paramsRef = useRef(params);
  const stabilityRef = useRef(stability);
  const speedRef = useRef(animationSpeed);
  const modeRef = useRef(selectedMode);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);
  useEffect(() => {
    paramsRef.current = params;
  }, [params]);
  useEffect(() => {
    stabilityRef.current = stability;
  }, [stability]);
  useEffect(() => {
    speedRef.current = animationSpeed;
  }, [animationSpeed]);
  useEffect(() => {
    modeRef.current = selectedMode;
  }, [selectedMode]);

  const setViewPreset = (preset) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const presets = {
      iso: { pos: [7.5, 4.8, 8.2], target: [0, 1.8, 0] },
      front: { pos: [0, 2.5, 10.5], target: [0, 1.8, 0] },
      side: { pos: [10.5, 2.5, 0], target: [0, 1.8, 0] },
      top: { pos: [0.1, 11.5, 0.1], target: [0, 1.5, 0] },
    };
    const p = presets[preset] || presets.iso;
    cam.position.set(...p.pos);
    ctrl.target.set(...p.target);
    ctrl.update();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060d1b);
    scene.fog = new THREE.FogExp2(0x060d1b, 0.028);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(7.5, 4.8, 8.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 1.8, 0);
    controls.minDistance = 3;
    controls.maxDistance = 28;
    controlsRef.current = controls;

    // Lights
    scene.add(new THREE.AmbientLight(0x93c5fd, 0.7));
    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.8);
    keyLight.position.set(8, 12, 9);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x06b6d4, 1.0);
    rimLight.position.set(-8, 6, -6);
    scene.add(rimLight);

    // CAD Grid & ground plane
    const grid = new THREE.GridHelper(24, 24, 0x0ea5e9, 0x172554);
    grid.material.opacity = 0.45;
    grid.material.transparent = true;
    scene.add(grid);

    // Materials
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.28 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.38 });
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.45,
      metalness: 0.45,
      roughness: 0.25,
    });
    const cyanMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.55,
      metalness: 0.35,
      roughness: 0.22,
    });
    const amberMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.4,
      metalness: 0.4,
      roughness: 0.3,
    });

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    // Force indicator arrow (shown if F != 0)
    const forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(0, 4.6, 0),
      1.3,
      0xf59e0b,
      0.32,
      0.22
    );
    scene.add(forceArrow);

    let updateModel = () => {};

    if (structureType === 'msd') {
      // Base plate
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 2.2), steelMat);
      base.position.y = 0.14;
      modelGroup.add(base);

      // Mass block
      const massBlock = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.5), blueMat);
      massBlock.position.y = 2.75;
      modelGroup.add(massBlock);

      const accentBand = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.1, 1.54), cyanMat);
      accentBand.position.y = 2.75;
      modelGroup.add(accentBand);

      // Spring mesh (updated dynamically)
      let springMesh = new THREE.Mesh(buildSpringGeometry(0.28, 2.22), cyanMat);
      modelGroup.add(springMesh);

      // Dashpot housing & piston
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.15, 20), steelMat);
      housing.position.set(0.68, 0.85, 0);
      modelGroup.add(housing);

      const pistonHead = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 20), amberMat);
      pistonHead.position.set(0.68, 1.2, 0);
      modelGroup.add(pistonHead);

      const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.6, 12), cyanMat);
      pistonRod.position.set(0.68, 1.9, 0);
      modelGroup.add(pistonRod);

      updateModel = (disp) => {
        const yMass = Math.max(1.45, Math.min(4.6, 2.75 + disp * 0.72));
        massBlock.position.y = yMass;
        accentBand.position.y = yMass;

        const springTop = yMass - 0.52;
        springMesh.geometry.dispose();
        springMesh.geometry = buildSpringGeometry(0.28, Math.max(0.6, springTop));

        const rodLen = Math.max(0.5, springTop - 0.9);
        pistonRod.scale.y = rodLen / 1.6;
        pistonRod.position.y = 0.9 + rodLen / 2 + 0.15;
        pistonHead.position.y = Math.max(0.45, Math.min(1.38, springTop - 1.0));

        const f = Number(paramsRef.current?.force || 0);
        forceArrow.visible = Math.abs(f) > 0;
        if (forceArrow.visible) {
          forceArrow.position.set(0, yMass + 1.9, 0);
          forceArrow.setDirection(new THREE.Vector3(0, f >= 0 ? -1 : 1, 0));
        }
      };
    } else if (structureType === 'beam') {
      // Supports (Pinned Left, Roller Right)
      const leftSup = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.05, 4), steelMat);
      leftSup.position.set(-4.0, 0.52, 0);
      leftSup.rotation.y = Math.PI / 4;
      const rightSup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.0, 18), steelMat);
      rightSup.position.set(4.0, 0.34, 0);
      rightSup.rotation.x = Math.PI / 2;
      const rightBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 1.1), darkMat);
      rightBase.position.set(4.0, 0.09, 0);
      modelGroup.add(leftSup, rightSup, rightBase);

      // Segmented flexural beam
      const segs = 18;
      const length = 8.8;
      const segLen = length / segs;
      const beamSegs = [];
      for (let i = 0; i < segs; i++) {
        const x = -length / 2 + segLen * (i + 0.5);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(segLen - 0.02, 0.42, 1.1), i % 2 === 0 ? blueMat : steelMat);
        mesh.position.set(x, 1.26, 0);
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.08, 1.16), cyanMat);
        topRail.position.y = 0.22;
        mesh.add(topRail);
        modelGroup.add(mesh);
        beamSegs.push({ mesh, x });
      }

      updateModel = (disp) => {
        const def = disp * 0.65;
        for (const s of beamSegs) {
          const norm = s.x / 4.0;
          const shape = Math.abs(norm) <= 1 ? Math.cos(norm * Math.PI * 0.5) : 0;
          const dy = def * shape;
          s.mesh.position.y = 1.26 + dy;
          const slope = Math.abs(norm) <= 1 ? -def * (Math.PI / 8.0) * Math.sin(norm * Math.PI * 0.5) : 0;
          s.mesh.rotation.z = slope;
        }
        const f = Number(paramsRef.current?.force || 0);
        forceArrow.visible = Math.abs(f) > 0;
        if (forceArrow.visible) {
          forceArrow.position.set(0, 2.95 + def, 0);
          forceArrow.setDirection(new THREE.Vector3(0, f >= 0 ? -1 : 1, 0));
        }
      };
    } else if (structureType === 'bridge') {
      // Deck segments
      const segs = 16;
      const length = 10.6;
      const segLen = length / segs;
      const deckSegs = [];
      for (let i = 0; i < segs; i++) {
        const x = -length / 2 + segLen * (i + 0.5);
        const g = new THREE.Group();
        g.position.set(x, 1.5, 0);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(segLen - 0.02, 0.22, 1.85), darkMat);
        const railL = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.08, 0.08), cyanMat);
        railL.position.set(0, 0.14, 0.88);
        const railR = railL.clone();
        railR.position.z = -0.88;
        g.add(plate, railL, railR);
        modelGroup.add(g);
        deckSegs.push({ g, x });
      }
      // Towers
      const towerXs = [-2.8, 2.8];
      towerXs.forEach((tx) => {
        const colL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.6, 0.28), steelMat);
        colL.position.set(tx, 2.3, 0.96);
        const colR = colL.clone();
        colR.position.z = -0.96;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1.95), blueMat);
        bar.position.set(tx, 4.2, 0);
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.3, 2.4), steelMat);
        pier.position.set(tx, 0.15, 0);
        modelGroup.add(colL, colR, bar, pier);
      });
      // Stay cables
      const cableMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 });
      const cables = [];
      towerXs.forEach((tx) => {
        [-0.88, 0.88].forEach((tz) => {
          const top = new THREE.Vector3(tx, 4.35, tz);
          [-4.8, -3.9, -1.6, -0.6, 0.6, 1.6, 3.9, 4.8].forEach((ax) => {
            if (Math.abs(ax - tx) > 2.6) return;
            const geo = new THREE.BufferGeometry().setFromPoints([top, new THREE.Vector3(ax, 1.6, tz)]);
            const line = new THREE.Line(geo, cableMat);
            modelGroup.add(line);
            cables.push({ line, ax, tz });
          });
        });
      });

      updateModel = (disp) => {
        const wave = (x) => disp * 0.48 * Math.max(0, Math.cos((x / 5.3) * Math.PI * 0.5));
        for (const s of deckSegs) s.g.position.y = 1.5 + wave(s.x);
        for (const c of cables) {
          const pos = c.line.geometry.attributes.position;
          pos.setXYZ(1, c.ax, 1.6 + wave(c.ax), c.tz);
          pos.needsUpdate = true;
        }
        const f = Number(paramsRef.current?.force || 0);
        forceArrow.visible = Math.abs(f) > 0;
        if (forceArrow.visible) {
          forceArrow.position.set(0, 3.2 + wave(0), 0);
          forceArrow.setDirection(new THREE.Vector3(0, f >= 0 ? -1 : 1, 0));
        }
      };
    } else {
      // Multi-floor Building Frame (1..5 floors)
      const nFloors = Math.max(1, Math.min(5, Number(params.floors || 3)));
      const floorH = 1.15;
      const w = 2.6;
      const d = 1.9;
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.25, d + 1.0), steelMat);
      base.position.y = 0.125;
      modelGroup.add(base);

      const slabs = [];
      const cols = [];
      const corners = [
        [-w / 2 + 0.15, -d / 2 + 0.15],
        [w / 2 - 0.15, -d / 2 + 0.15],
        [-w / 2 + 0.15, d / 2 - 0.15],
        [w / 2 - 0.15, d / 2 - 0.15],
      ];

      for (let fl = 1; fl <= nFloors; fl++) {
        const y = 0.25 + fl * floorH;
        const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), fl === nFloors ? cyanMat : blueMat);
        slab.position.y = y;
        modelGroup.add(slab);
        slabs.push({ slab, fl, y });

        corners.forEach(([cx, cz]) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, floorH, 10), steelMat);
          col.position.set(cx, y - floorH / 2, cz);
          modelGroup.add(col);
          cols.push({ col, fl, cx, cz, baseY: y - floorH, topY: y });
        });
      }

      controls.target.set(0, (nFloors * floorH) / 2 + 0.4, 0);
      camera.position.set(7.5, Math.max(4.5, nFloors * 1.4), 8.2);
      controls.update();

      updateModel = (disp, simT) => {
        const modeIdx = modeRef.current;
        const modes = stabilityRef.current?.modal_analysis?.modes;
        const activeMode = modeIdx >= 1 && modes?.[modeIdx - 1] ? modes[modeIdx - 1] : null;
        const getShift = (fl) => {
          if (fl === 0) return 0;
          if (activeMode && activeMode.mode_shape?.length >= fl) {
            const maxAbs = Math.max(...activeMode.mode_shape.map(Math.abs), 0.001);
            const norm = activeMode.mode_shape[fl - 1] / maxAbs;
            return Math.sin(simT * Math.min(7, Math.max(1.5, activeMode.omega_rad_s))) * norm * 0.65;
          }
          const ratio = Math.sin((fl / nFloors) * (Math.PI / 2));
          return disp * 0.58 * ratio;
        };
        for (const s of slabs) s.slab.position.x = getShift(s.fl);
        for (const c of cols) {
          const xBot = c.cx + getShift(c.fl - 1);
          const xTop = c.cx + getShift(c.fl);
          c.col.position.x = (xBot + xTop) / 2;
          c.col.rotation.z = -Math.atan2(xTop - xBot, floorH);
        }
        const f = Number(paramsRef.current?.force || 0);
        forceArrow.visible = Math.abs(f) > 0;
        if (forceArrow.visible) {
          const topShift = getShift(nFloors);
          forceArrow.position.set(topShift - 2.3, 0.25 + nFloors * floorH, 0);
          forceArrow.setDirection(new THREE.Vector3(f >= 0 ? 1 : -1, 0, 0));
        }
      };
    }

    // Animation loop driving real displacement response when available
    let frameId;
    const clock = new THREE.Clock();
    let simTime = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      controls.update();

      if (playingRef.current) {
        simTime += dt * (speedRef.current || 1.0);
      }

      const stab = stabilityRef.current;
      // Stability-aware accent glow on cyan material
      const stStatus = String(stab?.stability_status || '').toLowerCase();
      if (stStatus === 'unstable') {
        cyanMat.color.setHex(0xfb7185);
        cyanMat.emissive.setHex(0xbe123c);
      } else if (stStatus.includes('marginal')) {
        cyanMat.color.setHex(0xfbbf24);
        cyanMat.emissive.setHex(0xb45309);
      } else {
        cyanMat.color.setHex(0x22d3ee);
        cyanMat.emissive.setHex(0x0891b2);
      }

      let disp = 0;
      if (stab?.time_response?.t?.length && stab?.time_response?.displacement?.length) {
        const ts = stab.time_response.t;
        const ds = stab.time_response.displacement;
        const dur = ts[ts.length - 1] || 6;
        const loopT = simTime % dur;
        const idx = Math.min(ds.length - 1, Math.floor((loopT / dur) * (ds.length - 1)));
        const peak = Math.max(0.25, Math.min(5, stab.peak_displacement_m || 1));
        disp = ds[idx] / peak;
        // Clamp visual displacement so unstable runaway stays viewable
        disp = Math.max(-1.45, Math.min(1.45, disp));
      } else {
        disp = Math.sin(simTime * 3.0) * Math.exp(-simTime * 0.15);
      }

      updateModel(disp, simTime);
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [structureType, params?.floors, height]);

  const m = params?.mass ?? stability?.parameters?.mass ?? 10;
  const c = params?.damping ?? stability?.parameters?.damping ?? 20;
  const k = params?.stiffness ?? stability?.parameters?.stiffness ?? 100;

  return (
    <div className="relative rounded-2xl overflow-hidden border border-cyan-500/25 bg-[#060d1b] shadow-panel">
      <div ref={mountRef} style={{ height }} className="w-full cursor-grab active:cursor-grabbing" />

      {/* Telemetry HUD */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
        <span className="rounded-lg bg-navy-950/85 border border-cyan-500/25 px-2.5 py-1 text-[11px] font-mono text-cyan-200">
          m = {m} kg
        </span>
        <span className="rounded-lg bg-navy-950/85 border border-blue-500/25 px-2.5 py-1 text-[11px] font-mono text-blue-200">
          k = {k} N/m
        </span>
        <span className="rounded-lg bg-navy-950/85 border border-amber-500/25 px-2.5 py-1 text-[11px] font-mono text-amber-200">
          c = {c} Ns/m
        </span>
        {stability?.natural_frequency_rad_s != null && (
          <span className="rounded-lg bg-navy-950/85 border border-emerald-500/25 px-2.5 py-1 text-[11px] font-mono text-emerald-200">
            ωₙ = {stability.natural_frequency_rad_s.toFixed(2)} rad/s
          </span>
        )}
      </div>

      {/* Controls Overlay */}
      {showControls && (
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-navy-950/85 border border-slate-700/80 p-1 backdrop-blur-md">
            {['iso', 'front', 'side', 'top'].map((v) => (
              <button
                key={v}
                onClick={() => setViewPreset(v)}
                className="px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase text-slate-300 hover:bg-cyan-500/20 hover:text-cyan-200 transition"
              >
                {v}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy-950/85 border border-cyan-500/35 px-3 py-1.5 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/15 transition"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              onClick={() => setViewPreset('iso')}
              className="rounded-xl bg-navy-950/85 border border-slate-700/80 p-1.5 text-slate-300 hover:text-white transition"
              title="Reset camera"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
