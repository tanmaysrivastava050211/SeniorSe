import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'meshoptimizer';

const PHASE_1_END = 0.46; // Bottom-right -> bottom-center
const PHASE_2_END = 0.80; // Bottom-center -> forward towards screen
const ARRIVAL_THRESHOLD = 0.80;
const ARRIVAL_RESET_THRESHOLD = 0.72;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(t) {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerpAngle(current, target, t) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

export default function SceneCanvas({ scrollProgressRef, onLoaded, onStateChange, onWaveComplete }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let animFrameId = 0;

    // Renderer with transparent background so College gate.png shows behind
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();

    // Environment lighting matching sunny outdoor college gate
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemiLight = new THREE.HemisphereLight(0xaad4ff, 0xcab596, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.1);
    sunLight.position.set(-3.2, 6.5, 4.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 20;
    sunLight.shadow.camera.left = -4;
    sunLight.shadow.camera.right = 4;
    sunLight.shadow.camera.top = 4;
    sunLight.shadow.camera.bottom = -4;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.65);
    fillLight.position.set(3.5, 2.5, 3.0);
    scene.add(fillLight);

    // Camera framed for human-scale standing on the campus driveway
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 1.35, 6.0);
    camera.lookAt(0, 0.9, 0);

    // Subtle shadow-catcher ground plane aligned with character feet
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.ShadowMaterial({ opacity: 0.34 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.98;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // Character root group handles position & Y-rotation cleanly
    const characterRoot = new THREE.Group();
    scene.add(characterRoot);

    function resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const aspect = w / Math.max(1, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = aspect;

      // Adapt FOV and camera distance on narrow/portrait screens so character & gate stay framed
      const narrowT = clamp01((1.1 - aspect) / 0.65);
      camera.fov = lerp(38, 46, narrowT);
      camera.position.z = lerp(6.0, 7.35, narrowT);
      camera.lookAt(0, 0.9, 0);
      camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);
    resize();

    // Animation state
    let mixer = null;
    const actions = {};
    let currentAction = null;
    let currentAnimName = 'idle';
    let isWaving = false;
    let hasWavedAtEnd = false;
    let hipsBone = null;
    const restHipsPos = new THREE.Vector3();

    function playAnimation(name, { loopOnce = false, fade = 0.28 } = {}) {
      const next = actions[name];
      if (!next) return;
      if (next === currentAction && !loopOnce) return;

      next.reset();
      if (loopOnce) {
        next.setLoop(THREE.LoopOnce, 1);
        next.clampWhenFinished = true;
      } else {
        next.setLoop(THREE.LoopRepeat, Infinity);
        next.clampWhenFinished = false;
      }
      next.setEffectiveWeight(1);

      if (currentAction && currentAction !== next) {
        next.fadeIn(fade).play();
        currentAction.fadeOut(fade);
      } else {
        next.play();
      }
      currentAction = next;
      currentAnimName = name;
    }

    // Load Student.glb with MeshoptDecoder
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    loader.load(
      '/Student.glb',
      (gltf) => {
        if (disposed) return;

        const model = gltf.scene;
        model.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
          }
          if (obj.isBone && !hipsBone && /hips/i.test(obj.name)) {
            hipsBone = obj;
          }
        });

        // Normalize model height to 1.58 units and place feet at y = 0 inside characterRoot
        mixer = new THREE.AnimationMixer(model);
        gltf.animations.forEach((clip) => {
          actions[clip.name] = mixer.clipAction(clip);
        });

        mixer.addEventListener('finished', (e) => {
          if (e.action === actions.wave) {
            isWaving = false;
            playAnimation('idle', { fade: 0.35 });
            onWaveComplete?.(true);
          }
        });

        // Apply first frame of idle before measuring bounding box & rest Hips position
        if (actions.idle) {
          actions.idle.play();
          currentAction = actions.idle;
          currentAnimName = 'idle';
          mixer.update(0);
        }
        if (hipsBone) {
          restHipsPos.copy(hipsBone.position);
        }

        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model, true);
        const size = box.getSize(new THREE.Vector3());
        const targetHeight = 1.58;
        const scale = size.y > 0 ? targetHeight / size.y : 1;
        model.scale.setScalar(scale);
        model.updateMatrixWorld(true);

        const scaledBox = new THREE.Box3().setFromObject(model, true);
        const center = scaledBox.getCenter(new THREE.Vector3());
        model.position.set(-center.x, -scaledBox.min.y, -center.z);

        characterRoot.add(model);

        // Initial bottom-right placement
        const startPos = getWaypoints(camera.aspect).start;
        characterRoot.position.copy(startPos);
        characterRoot.rotation.y = -0.32; // Natural slight angle toward center

        onLoaded?.();
      },
      undefined,
      (err) => {
        console.error('Failed to load Student.glb:', err);
      }
    );

    function getWaypoints(aspect) {
      // Compute visible half-width at z = -0.25 so character always stays inside bottom-right corner
      const distStart = camera.position.z - (-0.25);
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * distStart;
      const halfW = halfH * aspect;
      const startX = Math.min(2.35, Math.max(0.5, halfW * 0.56));
      const baseY = aspect < 0.75 ? -0.84 : -0.92;

      return {
        start: new THREE.Vector3(startX, baseY, -0.25),
        center: new THREE.Vector3(0, baseY - 0.04, 0.05),
        far: new THREE.Vector3(0, baseY + 0.12, -2.35),
      };
    }

    let smoothedProgress = 0;
    let lastReportedPhase = '';
    let lastWalkDir = 1;
    const clock = new THREE.Clock();

    function animate() {
      if (disposed) return;
      animFrameId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      const targetProgress = clamp01(scrollProgressRef.current);

      // Smoothly damp scroll progress; snap tightly when close so stopping never drifts/slips
      const prevProgress = smoothedProgress;
      const diff = targetProgress - smoothedProgress;
      if (Math.abs(diff) < 0.0012) {
        smoothedProgress = targetProgress;
      } else {
        smoothedProgress = lerp(smoothedProgress, targetProgress, 1 - Math.exp(-10.5 * dt));
      }

      const progressDelta = Math.abs(targetProgress - smoothedProgress);
      const isMoving = progressDelta > 0.0018 && smoothedProgress < ARRIVAL_THRESHOLD;
      if (isMoving) {
        lastWalkDir = targetProgress >= prevProgress ? 1 : -1;
      }

      if (mixer) {
        const { start, center, far } = getWaypoints(camera.aspect);

        let targetX = start.x;
        let targetY = start.y;
        let targetZ = start.z;
        let targetRotY = characterRoot.rotation.y;
        let phaseLabel = 'Standing Idle · Bottom Right';

        if (smoothedProgress <= 0.002) {
          targetX = start.x;
          targetY = start.y;
          targetZ = start.z;
          targetRotY = -0.35;
          phaseLabel = 'Standing Idle · Bottom Right';
        } else if (smoothedProgress <= PHASE_1_END) {
          const t = smoothstep(smoothedProgress / PHASE_1_END);
          targetX = lerp(start.x, center.x, t);
          targetY = lerp(start.y, center.y, t);
          targetZ = lerp(start.z, center.z, t);

          if (isMoving) {
            const dirX = center.x - start.x;
            const dirZ = center.z - start.z;
            targetRotY =
              lastWalkDir >= 0 ? Math.atan2(dirX, dirZ) : Math.atan2(-dirX, -dirZ);
          }
          phaseLabel = isMoving ? 'Walking to Bottom Center' : 'Standing Idle';
        } else if (smoothedProgress <= PHASE_2_END) {
          const t = smoothstep((smoothedProgress - PHASE_1_END) / (PHASE_2_END - PHASE_1_END));
          targetX = lerp(center.x, far.x, t);
          targetY = lerp(center.y, far.y, t);
          targetZ = lerp(center.z, far.z, t);

          if (isMoving) {
            // Walk along -Z axis (into the gate, away from user) when scrolling down
            targetRotY = lastWalkDir >= 0 ? Math.PI : 0;
          }
          phaseLabel = isMoving ? 'Walking Into Gate (-Z)' : 'Standing Idle';
        } else {
          // Stopped at final position -> rotate toward user, then wave once, then idle
          targetX = far.x;
          targetY = far.y;
          targetZ = far.z;
          targetRotY = 0;
          phaseLabel = isWaving ? 'Waving Hello' : 'Standing Idle · Facing You';
        }

        characterRoot.position.set(targetX, targetY, targetZ);
        characterRoot.rotation.y = lerpAngle(
          characterRoot.rotation.y,
          targetRotY,
          1 - Math.exp(-8.5 * dt)
        );

        // Keep shadow plane under the character's current ground height
        shadowPlane.position.y = targetY - 0.01;

        // Reset wave trigger if user scrolls back up
        if (smoothedProgress < ARRIVAL_RESET_THRESHOLD) {
          if (hasWavedAtEnd || isWaving) {
            onWaveComplete?.(false);
          }
          hasWavedAtEnd = false;
          isWaving = false;
        }

        // Animation state machine
        if (smoothedProgress >= ARRIVAL_THRESHOLD) {
          const facingUser = Math.abs(characterRoot.rotation.y) < 0.08;
          if (!hasWavedAtEnd && facingUser) {
            hasWavedAtEnd = true;
            isWaving = true;
            playAnimation('wave', { loopOnce: true, fade: 0.25 });
          } else if (!isWaving && currentAnimName !== 'idle') {
            playAnimation('idle', { fade: 0.25 });
          }
        } else if (isMoving) {
          if (currentAnimName !== 'walk') {
            playAnimation('walk', { fade: 0.2 });
          }
        } else {
          if (currentAnimName !== 'idle' && !isWaving) {
            playAnimation('idle', { fade: 0.22 });
          }
        }

        if (phaseLabel !== lastReportedPhase) {
          lastReportedPhase = phaseLabel;
          onStateChange?.({ phase: phaseLabel, anim: currentAnimName });
        }

        mixer.update(dt);

        // Lock horizontal Hips root motion (in Armature space: X is left/right, Y is forward/back)
        if (hipsBone) {
          hipsBone.position.x = restHipsPos.x;
          hipsBone.position.y = restHipsPos.y;
        }
      }

      renderer.render(scene, camera);
    }

    animFrameId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', resize);
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [scrollProgressRef, onLoaded, onStateChange, onWaveComplete]);

  return <canvas ref={canvasRef} className="three-canvas" />;
}
