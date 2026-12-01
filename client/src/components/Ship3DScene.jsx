import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import VesselIllustration from './VesselIllustration';

const Ship3DScene = ({
  vesselType = 'Bulk Carrier',
  height = 310,
  paused = false,
  showControls = true,
  label = '3D VESSEL TELEMETRY • DRAG TO ORBIT',
}) => {
  const mountRef = useRef(null);
  const pausedRef = useRef(paused);
  const resetViewRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    let frameId;

    try {
      const width = container.clientWidth || 520;
      const sceneHeight = height;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x07080d, 0.032);

      const camera = new THREE.PerspectiveCamera(42, width / sceneHeight, 0.1, 100);
      camera.position.set(7.8, 4.2, 8.6);
      camera.lookAt(0, 0.5, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setSize(width, sceneHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Lighting: Warm champagne sunset key light + satin ivory ambient + cool obsidian rim
      const ambient = new THREE.AmbientLight(0xf6e2a5, 0.65);
      scene.add(ambient);

      const sunLight = new THREE.DirectionalLight(0xf3d98b, 2.35);
      sunLight.position.set(8, 10, 6);
      scene.add(sunLight);

      const rimLight = new THREE.DirectionalLight(0x94a3b8, 1.25);
      rimLight.position.set(-9, 5, -7);
      scene.add(rimLight);

      const deckPoint = new THREE.PointLight(0xd4af37, 1.6, 15);
      deckPoint.position.set(-1.8, 2.2, 0);
      scene.add(deckPoint);

      // Animated 3D Obsidian Ocean Mesh + Champagne Gold Wireframe Overlay
      const oceanGeo = new THREE.PlaneGeometry(36, 36, 44, 44);
      oceanGeo.rotateX(-Math.PI / 2);
      const basePositions = Float32Array.from(oceanGeo.attributes.position.array);

      const oceanMat = new THREE.MeshStandardMaterial({
        color: 0x0a0d16,
        roughness: 0.28,
        metalness: 0.78,
        flatShading: true,
      });
      const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
      scene.add(oceanMesh);

      const oceanWireMat = new THREE.MeshBasicMaterial({
        color: 0xd4af37,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
      });
      const oceanWire = new THREE.Mesh(oceanGeo, oceanWireMat);
      oceanWire.position.y = 0.015;
      scene.add(oceanWire);

      // Luxury Gold Radar Ring on Water
      const ringGeo = new THREE.RingGeometry(4.4, 4.5, 64);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe5c158,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
      });
      const radarRing = new THREE.Mesh(ringGeo, ringMat);
      radarRing.position.y = 0.08;
      scene.add(radarRing);

      // Build 3D Ship Group
      const shipGroup = new THREE.Group();
      scene.add(shipGroup);

      // Tapered 3D Hull Shape (Extruded horizontally, then rotated upright)
      const hullShape = new THREE.Shape();
      hullShape.moveTo(-4.1, -0.72);
      hullShape.lineTo(2.4, -0.82);
      hullShape.quadraticCurveTo(3.85, -0.72, 4.55, 0);
      hullShape.quadraticCurveTo(3.85, 0.72, 2.4, 0.82);
      hullShape.lineTo(-4.1, 0.72);
      hullShape.quadraticCurveTo(-4.45, 0.52, -4.45, 0);
      hullShape.quadraticCurveTo(-4.45, -0.52, -4.1, -0.72);

      const hullExtrude = new THREE.ExtrudeGeometry(hullShape, {
        depth: 0.88,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.08,
        bevelSegments: 2,
      });
      hullExtrude.rotateX(-Math.PI / 2);

      const hullColor = vesselType === 'Oil Tanker' ? 0x3a1418 : 0x11141d;
      const hullMat = new THREE.MeshStandardMaterial({
        color: hullColor,
        roughness: 0.35,
        metalness: 0.55,
      });
      const hullMesh = new THREE.Mesh(hullExtrude, hullMat);
      hullMesh.position.y = -0.15;
      shipGroup.add(hullMesh);

      // Champagne Gold Waterline Boot-Top Stripe
      const bootGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.22, bevelEnabled: false });
      bootGeo.rotateX(-Math.PI / 2);
      const bootMat = new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        roughness: 0.28,
        metalness: 0.72,
      });
      const bootMesh = new THREE.Mesh(bootGeo, bootMat);
      bootMesh.scale.set(1.01, 1, 1.015);
      bootMesh.position.y = -0.14;
      shipGroup.add(bootMesh);

      // Main Steel Deck
      const deckGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.06, bevelEnabled: false });
      deckGeo.rotateX(-Math.PI / 2);
      const deckMat = new THREE.MeshStandardMaterial({
        color: vesselType === 'Oil Tanker' ? 0x475569 : 0x334155,
        roughness: 0.65,
        metalness: 0.25,
      });
      const deckMesh = new THREE.Mesh(deckGeo, deckMat);
      deckMesh.scale.set(0.97, 1, 0.94);
      deckMesh.position.y = 0.81;
      shipGroup.add(deckMesh);

      // Aft Bridge Superstructure
      const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.28,
        roughness: 0.15,
        metalness: 0.8,
      });

      const baseTower = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.05, 1.24), bridgeMat);
      baseTower.position.set(-2.95, 1.38, 0);
      shipGroup.add(baseTower);

      const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.5, 1.48), bridgeMat);
      upperDeck.position.set(-2.85, 2.08, 0);
      shipGroup.add(upperDeck);

      const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.2, 1.36), glassMat);
      bridgeGlass.position.set(-2.82, 2.12, 0);
      shipGroup.add(bridgeGlass);

      // Funnel with Brushed Champagne Gold Band
      const funnelMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.32, metalness: 0.65 });
      const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.72, 14), funnelMat);
      funnel.position.set(-3.45, 2.15, 0);
      funnel.rotation.z = 0.14;
      shipGroup.add(funnel);

      const funnelCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.14, 14),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      funnelCap.position.set(-3.5, 2.5, 0);
      funnelCap.rotation.z = 0.14;
      shipGroup.add(funnelCap);

      // Rotating 3D Radar Mast
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.045, 0.85, 8),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1 })
      );
      mast.position.set(-2.82, 2.75, 0);
      shipGroup.add(mast);

      const radarBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.07, 0.65),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.45 })
      );
      radarBar.position.set(-2.82, 3.16, 0);
      shipGroup.add(radarBar);

      // Port (Red) & Starboard (Green) Navigation Lights
      const portLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      portLight.position.set(-2.78, 2.34, -0.76);
      shipGroup.add(portLight);

      const starboardLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0x34d399 })
      );
      starboardLight.position.set(-2.78, 2.34, 0.76);
      shipGroup.add(starboardLight);

      // Cargo Deck Details by Vessel Class
      if (vesselType === 'Container Ship') {
        const colors = [0xea580c, 0x0284c7, 0x10b981, 0xf59e0b, 0x38bdf8];
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 3; col++) {
            const stackHeight = 1 + ((row + col) % 2);
            for (let lvl = 0; lvl < stackHeight; lvl++) {
              const box = new THREE.Mesh(
                new THREE.BoxGeometry(0.95, 0.34, 0.34),
                new THREE.MeshStandardMaterial({
                  color: colors[(row * 3 + col + lvl) % colors.length],
                  roughness: 0.45,
                })
              );
              box.position.set(-1.45 + row * 1.15, 1.04 + lvl * 0.36, -0.4 + col * 0.4);
              shipGroup.add(box);
            }
          }
        }
      } else if (vesselType === 'LPG / LNG Carrier') {
        const domeMat = new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.25,
          metalness: 0.4,
        });
        [-1.1, 0.35, 1.8].forEach((xPos) => {
          const dome = new THREE.Mesh(new THREE.SphereGeometry(0.56, 22, 18), domeMat);
          dome.position.set(xPos, 1.08, 0);
          shipGroup.add(dome);
        });
      } else if (vesselType === 'Oil Tanker') {
        const pipeMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.3 });
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.4, 10), pipeMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0.35, 0.96, 0);
        shipGroup.add(pipe);

        const manifold = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.35, 0.9),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
        );
        manifold.position.set(0.3, 1.0, 0);
        shipGroup.add(manifold);
      } else if (vesselType === 'Ro-Ro / Car Carrier') {
        const garage = new THREE.Mesh(
          new THREE.BoxGeometry(5.8, 0.95, 1.38),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45 })
        );
        garage.position.set(-0.3, 1.32, 0);
        shipGroup.add(garage);
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(5.84, 0.14, 1.4),
          new THREE.MeshStandardMaterial({ color: 0xf97316 })
        );
        stripe.position.set(-0.3, 1.28, 0);
        shipGroup.add(stripe);
      } else {
        // Bulk Carrier / General Cargo Hatches + 3 Cranes
        const hatchMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55 });
        const craneMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
        [-1.3, 0.05, 1.4, 2.65].forEach((xPos) => {
          const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 1.05), hatchMat);
          hatch.position.set(xPos, 0.98, 0);
          shipGroup.add(hatch);
        });
        [-0.62, 0.72, 2.02].forEach((xPos) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.72, 10), craneMat);
          post.position.set(xPos, 1.22, 0);
          shipGroup.add(post);

          const jib = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.07), craneMat);
          jib.position.set(xPos + 0.38, 1.72, 0);
          jib.rotation.z = 0.45;
          shipGroup.add(jib);
        });
      }

      // Pointer Drag Orbit Controls
      let isDragging = false;
      let prevPointer = { x: 0, y: 0 };
      let spherical = { theta: 0.78, phi: 1.08, radius: 11.4 };

      const updateCameraPosition = () => {
        camera.position.x = spherical.radius * Math.sin(spherical.phi) * Math.sin(spherical.theta);
        camera.position.y = Math.max(1.3, spherical.radius * Math.cos(spherical.phi));
        camera.position.z = spherical.radius * Math.sin(spherical.phi) * Math.cos(spherical.theta);
        camera.lookAt(0, 0.65, 0);
      };

      resetViewRef.current = () => {
        spherical = { theta: 0.78, phi: 1.08, radius: 11.4 };
        setAutoRotate(true);
        updateCameraPosition();
      };

      updateCameraPosition();

      const onPointerDown = (e) => {
        isDragging = true;
        prevPointer = { x: e.clientX, y: e.clientY };
      };
      const onPointerMove = (e) => {
        if (!isDragging) return;
        const dx = e.clientX - prevPointer.x;
        const dy = e.clientY - prevPointer.y;
        prevPointer = { x: e.clientX, y: e.clientY };
        spherical.theta -= dx * 0.008;
        spherical.phi = Math.max(0.55, Math.min(1.42, spherical.phi - dy * 0.006));
        setAutoRotate(false);
        updateCameraPosition();
      };
      const onPointerUp = () => {
        isDragging = false;
      };

      const canvas = renderer.domElement;
      canvas.style.cursor = 'grab';
      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      const handleResize = () => {
        if (!container) return;
        const newW = container.clientWidth || 520;
        camera.aspect = newW / sceneHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(newW, sceneHeight);
      };
      window.addEventListener('resize', handleResize);

      // Animation Loop (respects reduced-motion & Pause toggle)
      let elapsed = 0;
      let lastTime = performance.now();
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const animate = (now) => {
        frameId = requestAnimationFrame(animate);
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        if (!pausedRef.current && !prefersReduced) {
          elapsed += dt;

          // Displace ocean wave vertices smoothly
          const posAttr = oceanGeo.attributes.position;
          for (let i = 0; i < posAttr.count; i++) {
            const x = basePositions[i * 3];
            const z = basePositions[i * 3 + 2];
            const waveY =
              Math.sin(x * 0.55 + elapsed * 1.45) * 0.14 +
              Math.cos(z * 0.65 + elapsed * 1.15) * 0.11;
            posAttr.setY(i, waveY);
          }
          posAttr.needsUpdate = true;

          // Gentle pitch, roll & heave of vessel
          shipGroup.position.y = Math.sin(elapsed * 1.4) * 0.09;
          shipGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.025;
          shipGroup.rotation.x = Math.cos(elapsed * 0.9) * 0.022;

          // Spin 3D radar bar
          radarBar.rotation.y = elapsed * 3.2;

          // Pulse radar ring
          const pulse = 1 + Math.sin(elapsed * 1.6) * 0.04;
          radarRing.scale.set(pulse, 1, pulse);

          // Smooth auto-orbit when not dragging
          if (!isDragging && autoRotateRef.current) {
            spherical.theta += dt * 0.22;
            updateCameraPosition();
          }
        }

        renderer.render(scene, camera);
      };

      frameId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(frameId);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('resize', handleResize);
        oceanGeo.dispose();
        oceanMat.dispose();
        oceanWireMat.dispose();
        renderer.dispose();
      };
    } catch {
      setWebglFailed(true);
    }
  }, [vesselType, height]);

  if (webglFailed) {
    return <VesselIllustration type={vesselType} height={height} />;
  }

  return (
    <div
      style={{
        position: 'relative',
        height,
        width: '100%',
        borderRadius: 18,
        overflow: 'hidden',
        background:
          'radial-gradient(circle at 65% 22%, rgba(212, 175, 55, 0.16), transparent 55%), linear-gradient(180deg, #10131d 0%, #06070b 100%)',
        border: '1px solid rgba(212, 175, 55, 0.28)',
      }}
    >
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {showControls && (
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            right: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <span
            className="font-mono"
            style={{
              fontSize: '0.7rem',
              padding: '4px 11px',
              borderRadius: 999,
              background: 'rgba(8, 10, 15, 0.84)',
              border: '1px solid rgba(212, 175, 55, 0.36)',
              color: '#f3d98b',
            }}
          >
            {label}
          </span>

          <button
            type="button"
            onClick={() => resetViewRef.current && resetViewRef.current()}
            className="btn btn-ghost btn-sm"
            style={{
              pointerEvents: 'auto',
              padding: '4px 10px',
              fontSize: '0.72rem',
              background: 'rgba(8, 10, 15, 0.86)',
              borderColor: 'rgba(212, 175, 55, 0.36)',
              color: '#f6e2a5',
            }}
            title="Reset 3D camera orbit"
          >
            <RotateCcw size={12} /> Reset 3D
          </button>
        </div>
      )}
    </div>
  );
};

export default Ship3DScene;
