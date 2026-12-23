import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OperatorData, OperatorSkin, WeaponData } from '../types/game';
import { createOperatorMesh, getConcreteSlabMaps } from './threeModels';
import { enforceSaitamaCapeClearance } from './saitamaModel';
import {
  createFlowingAura,
  disposeFlowingAura,
  FlowingAuraInstance,
  resolveAuraPalette,
  updateFlowingAura,
} from './flowingAuraSystem';
import { LobbyUltimateBackdrop } from './lobbyUltimateBackdrop';
import { createRealisticLobbyEnv, RealisticLobbyEnvHandle } from './lobbyRealisticEnv';
import { soundEngine } from '../audio/soundEngine';

export interface LobbyViewerOptions {
  showUltimateBackdrop?: boolean;
}

export class LobbyViewer {
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  private container: HTMLElement;
  private isSoftwareGl: boolean = false;
  private animFrameId: number = 0;
  private operatorGroup: THREE.Group | null = null;
  private targetRotationY: number = 0;
  private currentRotationY: number = 0;
  private clock: THREE.Clock;
  private isDragging: boolean = false;
  private lastPointerX: number = 0;
  private resizeObserver: ResizeObserver | null = null;
  private activeAura: FlowingAuraInstance | null = null;
  private ultimateBackdrop: LobbyUltimateBackdrop | null = null;
  private realisticEnv: RealisticLobbyEnvHandle | null = null;
  private previewPedestal: THREE.Mesh | null = null;
  private previewEmbers: THREE.Points | null = null;
  private moonRimLight: THREE.DirectionalLight | null = null;
  private clashRimColor = new THREE.Color('#93c5fd');
  private tempEnvColor = new THREE.Color();
  private heroAccentHex: string = '#facc15';
  private baseCamPos = new THREE.Vector3(0, 1.12, 4.15);
  private lookAtPos = new THREE.Vector3(0, 1.02, 0);
  private isLiveStage: boolean = false;
  private cleanupListeners: Array<() => void> = [];

  constructor(
    container: HTMLElement,
    operator: OperatorData,
    weapon: WeaponData,
    options?: LobbyViewerOptions
  ) {
    this.container = container;
    this.clock = new THREE.Clock();
    this.isLiveStage = Boolean(options?.showUltimateBackdrop);

    // Check Software WebGL (controls antialias/pixelRatio/shadows without removing scene assets)
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: !this.isLiveStage,
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.isLiveStage ? 1.18 : 1.25;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    if (this.isLiveStage) {
      this.scene.background = new THREE.Color('#09111f');
      this.scene.fog = new THREE.FogExp2('#131b2b', 0.013);
    }

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(
      45,
      Math.max(0.5, container.clientWidth / Math.max(1, container.clientHeight)),
      0.1,
      120
    );
    this.updateCameraFraming();

    // Physical PMREM reflection environment for wet concrete puddles, steel trim, visors & armor
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Ignored
    }

    if (this.isLiveStage) {
      // Atmospheric Outdoor Combat Terrace Lighting (Warm floodlight key + cool moonlight rim + terrace bounce)
      const keyLight = new THREE.DirectionalLight('#ffedd5', 2.35);
      keyLight.position.set(-4.2, 5.8, 3.8);
      if (!this.isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 1024;
        keyLight.shadow.mapSize.height = 1024;
        const d = 6.5;
        keyLight.shadow.camera.left = -d;
        keyLight.shadow.camera.right = d;
        keyLight.shadow.camera.top = d;
        keyLight.shadow.camera.bottom = -d;
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 22;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.015;
      }
      this.scene.add(keyLight);

      const moonRimLight = new THREE.DirectionalLight('#93c5fd', 1.85);
      moonRimLight.position.set(3.4, 4.6, -4.2);
      this.scene.add(moonRimLight);
      this.moonRimLight = moonRimLight;

      const frontFill = new THREE.DirectionalLight('#fed7aa', 0.85);
      frontFill.position.set(0, 1.9, 3.8);
      this.scene.add(frontFill);

      const hemi = new THREE.HemisphereLight('#94a3b8', '#141922', 0.68);
      this.scene.add(hemi);

      // Realistic 3D Outdoor Combat Terrace (Sky Dome, Moon, Wet Concrete, Helipad, Barriers, Floodlights, Skyline, Mist)
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.realisticEnv = createRealisticLobbyEnv(maxAniso, !this.isSoftwareGl);
      this.scene.add(this.realisticEnv.group);

      // Visual-only Top 8 hero ultimate clash vignettes on the rear overlook (zero voices or SFX)
      this.ultimateBackdrop = new LobbyUltimateBackdrop(weapon, !this.isSoftwareGl);
      this.scene.add(this.ultimateBackdrop.group);
    } else {
      // Compact transparent preview stage for Operators / Deployment Prep panels
      const keyLight = new THREE.DirectionalLight('#fff1e0', 2.45);
      keyLight.position.set(-3.2, 4.8, 3.2);
      if (!this.isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 1024;
        keyLight.shadow.mapSize.height = 1024;
        const d = 2.4;
        keyLight.shadow.camera.left = -d;
        keyLight.shadow.camera.right = d;
        keyLight.shadow.camera.top = d;
        keyLight.shadow.camera.bottom = -d;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.015;
      }
      this.scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#7dd3fc', 2.2);
      rimLight.position.set(2.8, 3.4, -2.8);
      this.scene.add(rimLight);

      const frontFill = new THREE.DirectionalLight('#fed7aa', 0.95);
      frontFill.position.set(0, 2.0, 3.2);
      this.scene.add(frontFill);

      const hemi = new THREE.HemisphereLight('#cbd5e1', '#1e293b', 0.75);
      this.scene.add(hemi);

      const slabMaps = getConcreteSlabMaps('#4b5563');
      this.previewPedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.25, 0.06, 36),
        new THREE.MeshStandardMaterial({
          map: slabMaps.map,
          bumpMap: slabMaps.bumpMap,
          bumpScale: 0.035,
          roughness: 0.88,
          metalness: 0.08,
        })
      );
      this.previewPedestal.position.y = -0.03;
      this.previewPedestal.receiveShadow = !this.isSoftwareGl;
      this.scene.add(this.previewPedestal);

      this.setupPreviewEmbers();
    }

    // Spawn 3D Operator Model
    this.updateOperator(operator, weapon);

    // Pre-compile shaders on hardware WebGL to avoid hitching on first frame
    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore
      }
    }

    // Pointer Drag Listeners for 360 rotation
    this.initInteraction();

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    this.tick = this.tick.bind(this);
    this.tick();
  }

  private setupPreviewEmbers() {
    const particleCount = 50;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 5.2;
      positions[i + 1] = Math.random() * 3;
      positions[i + 2] = (Math.random() - 0.5) * 3.5;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: '#f97316',
      size: 0.035,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.previewEmbers = new THREE.Points(geometry, material);
    this.previewEmbers.name = 'Embers';
    this.scene.add(this.previewEmbers);
  }

  public updateOperator(operator: OperatorData, weapon: WeaponData) {
    if (this.activeAura) {
      disposeFlowingAura(this.activeAura);
      this.activeAura = null;
    }
    if (this.operatorGroup) {
      this.scene.remove(this.operatorGroup);
    }

    const skin: OperatorSkin = operator.skins.find(s => s.id === operator.selectedSkinId) || operator.skins[0];
    this.heroAccentHex = skin.auraColor || skin.visorColor || '#facc15';
    this.operatorGroup = createOperatorMesh(skin, weapon);
    this.operatorGroup.position.set(0, 0, 0);
    if (!this.isSoftwareGl) {
      this.operatorGroup.traverse(obj => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
    }
    this.scene.add(this.operatorGroup);

    // Showcase the 5-second flowing aura when selecting a form/operator
    const pat = (skin.camoPattern || '').toLowerCase();
    const sid = (skin.id || '').toLowerCase();
    const shouldAura =
      Boolean(skin.auraColor) &&
      (sid.startsWith('skin_jais_') ||
        pat.startsWith('maxwell_') ||
        pat.includes('blackflash') ||
        pat.includes('sukuna') ||
        pat.includes('terra') ||
        pat.includes('ssj') ||
        pat.includes('ssg') ||
        pat.includes('ssb') ||
        pat.includes('mui') ||
        pat.includes('ui') ||
        pat.includes('six_eyes') ||
        pat.includes('shinjuku') ||
        pat.includes('cosmic') ||
        pat.includes('serious'));
    if (shouldAura) {
      const palette = resolveAuraPalette(pat, skin.auraColor || skin.visorColor);
      this.activeAura = createFlowingAura(palette, 5.0);
      this.operatorGroup.add(this.activeAura.group);
    }
  }

  private initInteraction() {
    const el = this.renderer.domElement;

    const onStart = (clientX: number) => {
      this.isDragging = true;
      this.lastPointerX = clientX;
    };

    const onMove = (clientX: number) => {
      if (!this.isDragging) return;
      const deltaX = clientX - this.lastPointerX;
      this.lastPointerX = clientX;
      this.targetRotationY += deltaX * 0.008;
    };

    const onEnd = () => {
      this.isDragging = false;
    };

    const handleMouseDown = (e: MouseEvent) => onStart(e.clientX);
    const handleMouseMove = (e: MouseEvent) => onMove(e.clientX);
    const handleMouseUp = () => onEnd();
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) onStart(e.touches[0].clientX);
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) onMove(e.touches[0].clientX);
    };
    const handleTouchEnd = () => onEnd();

    el.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    this.cleanupListeners.push(() => {
      el.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      el.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    });
  }

  private tick() {
    if (!this.container) return;
    const delta = Math.min(this.clock.getDelta(), 0.05);
    const time = this.clock.getElapsedTime();

    // Smooth turntable rotation damp
    this.currentRotationY = THREE.MathUtils.damp(this.currentRotationY, this.targetRotationY, 10, delta);

    if (this.operatorGroup) {
      this.operatorGroup.rotation.y = this.currentRotationY;

      // Subtle breathing idle animation
      const breath = Math.sin(time * 2.2) * 0.012;
      this.operatorGroup.position.y = breath;

      const halo = this.operatorGroup.userData?.arcaneHalo as THREE.Object3D | undefined;
      if (halo) {
        halo.rotation.z += delta * 0.85;
      }
      const orbitGroup = this.operatorGroup.userData?.elementalOrbitGroup as THREE.Object3D | undefined;
      if (orbitGroup) {
        orbitGroup.rotation.y += delta * 1.45;
      }

      const terraHalo = this.operatorGroup.userData?.terraHalo as THREE.Object3D | undefined;
      if (terraHalo) {
        terraHalo.rotation.z += delta * 1.45;
      }
      const terraOrbit = this.operatorGroup.userData?.terraOrbitGroup as THREE.Object3D | undefined;
      if (terraOrbit) {
        terraOrbit.rotation.y += delta * 1.85;
      }

      // Subtle wind ripple on pleated cape
      const cape = this.operatorGroup.userData?.capeMesh as THREE.Mesh | undefined;
      const basePos = this.operatorGroup.userData?.capeBasePos as Float32Array | undefined;
      if (cape && basePos) {
        const isSaitamaV2 = Boolean(this.operatorGroup.userData?.isSaitamaV2);
        const posAttr = cape.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < posAttr.count; i++) {
          const bx = basePos[i * 3];
          const by = basePos[i * 3 + 1];
          const bz = basePos[i * 3 + 2];
          if (isSaitamaV2) {
            const hang = THREE.MathUtils.clamp((0.59 - by) / 1.18, 0, 1);
            const rightPulse = Math.sin(time * 2.25 + by * 2.2) * 0.032 * Math.pow(hang, 1.05);
            const waveZ = Math.sin(time * 3.1 + by * 3.2 - bx * 2.6) * 0.024 * hang;
            const edgeLift = Math.cos(time * 2.7 + bx * 3.4) * 0.012 * hang;
            const nx = bx - Math.abs(rightPulse) * 0.65 - rightPulse * 0.35;
            const ny = by + edgeLift;
            const nz = enforceSaitamaCapeClearance(nx, ny, bz + waveZ);
            posAttr.setXYZ(i, nx, ny, nz);
          } else {
            const pin = THREE.MathUtils.clamp((0.55 - by) / 1.12, 0, 1);
            const flutter = Math.sin(time * 3.1 + by * 3.0 + bx * 2.5) * 0.022 * pin;
            posAttr.setXYZ(i, bx, by, bz + flutter);
          }
        }
        posAttr.needsUpdate = true;
        cape.geometry.computeVertexNormals();
      }
    }

    if (this.activeAura) {
      const done = updateFlowingAura(this.activeAura, delta);
      if (done) {
        this.activeAura = null;
      }
    }

    // Background music visual pulse ONLY (no voices or SFX in lobby background)
    const beat = this.isLiveStage ? soundEngine.getMusicBeatSnapshot() : null;

    if (this.ultimateBackdrop && beat) {
      this.ultimateBackdrop.update(delta, beat, this.heroAccentHex);
    }

    if (this.realisticEnv && beat) {
      const envAccent = this.ultimateBackdrop
        ? this.ultimateBackdrop.getActiveLightColorHex()
        : this.heroAccentHex;
      const clashImpact = this.ultimateBackdrop
        ? this.ultimateBackdrop.getImpactIntensity()
        : 0;
      this.realisticEnv.update(delta, time, beat, envAccent);

      if (this.moonRimLight) {
        this.tempEnvColor.set(envAccent);
        this.clashRimColor.set('#93c5fd').lerp(
          this.tempEnvColor,
          0.35 + clashImpact * 0.55
        );
        this.moonRimLight.color.copy(this.clashRimColor);
        this.moonRimLight.intensity = 1.85 + clashImpact * 2.6 + beat.kickPulse * 0.55;
      }

      // Kinetic battle camera tremor & subtle push-in synced to background clashes + handheld micro-drift
      const shakeX = Math.sin(time * 54.0) * 0.044 * clashImpact;
      const shakeY = Math.cos(time * 62.0) * 0.032 * clashImpact;
      const punchZ = -clashImpact * 0.14;
      this.camera.position.set(
        this.baseCamPos.x + Math.sin(time * 0.42) * 0.028 + shakeX,
        this.baseCamPos.y + Math.cos(time * 0.35) * 0.016 + shakeY,
        this.baseCamPos.z + punchZ
      );
      this.camera.lookAt(this.lookAtPos);
    }

    if (this.previewEmbers) {
      const pos = this.previewEmbers.geometry.attributes.position.array as Float32Array;
      for (let i = 1; i < pos.length; i += 3) {
        pos[i] += delta * 0.35;
        if (pos[i] > 3.2) pos[i] = 0;
      }
      this.previewEmbers.geometry.attributes.position.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
    this.animFrameId = requestAnimationFrame(this.tick);
  }

  private updateCameraFraming() {
    if (!this.container) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;

    this.camera.aspect = aspect;
    if (aspect < 1.0) {
      this.camera.fov = 48;
      this.baseCamPos.set(0, 1.12, 4.9);
    } else if (h < 480) {
      this.camera.fov = 46;
      this.baseCamPos.set(0, 1.08, 4.35);
    } else {
      this.camera.fov = 44;
      this.baseCamPos.set(0, 1.12, 4.15);
    }
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.lookAtPos);
    this.camera.updateProjectionMatrix();
  }

  public handleResize() {
    if (!this.container) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.updateCameraFraming();
    this.renderer.setSize(w, h);
  }

  public dispose() {
    cancelAnimationFrame(this.animFrameId);
    this.cleanupListeners.forEach(fn => fn());
    this.cleanupListeners = [];

    if (this.activeAura) {
      disposeFlowingAura(this.activeAura);
      this.activeAura = null;
    }
    if (this.ultimateBackdrop) {
      this.scene.remove(this.ultimateBackdrop.group);
      this.ultimateBackdrop.dispose();
      this.ultimateBackdrop = null;
    }
    if (this.realisticEnv) {
      this.scene.remove(this.realisticEnv.group);
      this.realisticEnv.dispose();
      this.realisticEnv = null;
    }
    if (this.previewPedestal) {
      this.previewPedestal.geometry.dispose();
      (this.previewPedestal.material as THREE.Material).dispose();
      this.previewPedestal = null;
    }
    if (this.previewEmbers) {
      this.previewEmbers.geometry.dispose();
      (this.previewEmbers.material as THREE.Material).dispose();
      this.previewEmbers = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.renderer.dispose();
  }
}
