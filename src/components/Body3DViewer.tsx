import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Loader2 } from 'lucide-react';
import type { LayerId, ViewSide } from '../anatomy/types';
import {
  formatMeshFallbackLabel,
  resolveMeshMapping,
  type ModelMeshInfo,
} from '../anatomy/model3dMap';

export interface Body3DViewerHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  setViewSide: (side: ViewSide) => void;
}

interface CatalogEntry {
  key: string;
  label: string;
  system: ModelMeshInfo['system'];
  category: string;
  color: string;
  anchor?: [number, number, number];
}

interface Body3DViewerProps {
  side: ViewSide;
  layer: LayerId;
  selectedRegionId: string;
  selectedMeshKey?: string | null;
  onSelectMesh: (info: ModelMeshInfo) => void;
  onHoverMesh?: (info: ModelMeshInfo | null) => void;
  onOpenOrgan?: (organId: string) => void;
  onFallbackTo2D: () => void;
}

interface TrackedMesh {
  mesh: THREE.Mesh;
  info: ModelMeshInfo;
  baseColor: THREE.Color;
  baseRoughness: number;
  baseMetalness: number;
  baseOpacity: number;
  baseTransparent: boolean;
}

const DEFAULT_SYSTEM_COLORS: Record<string, string> = {
  skin: '#d9ab8e',
  skeleton: '#ebe2cf',
  muscles: '#b5463d',
  organs: '#d48d82',
  vessels: '#c0392b',
  nerves: '#f2c14e',
};

const MODEL_URL = '/assets/models/anatomy-male.glb';
const CATALOG_URL = '/assets/models/catalog.json';

function inferSystemFromHierarchy(obj: THREE.Object3D): ModelMeshInfo['system'] {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    const n = curr.name.toLowerCase();
    if (n === 'skin' || n === 'skeleton' || n === 'muscles' || n === 'organs' || n === 'vessels' || n === 'nerves') {
      return n;
    }
    curr = curr.parent;
  }
  return 'organs';
}

/**
 * Real licensed CC-BY 4.0 BodyParts3D adult male full-body segmented GLB anatomy viewer.
 * Supports 360° orbit rotation, zoom, pan, front/back transitions, layer switching,
 * and direct raycasting onto 128 named anatomical meshes.
 */
export const Body3DViewer = React.forwardRef<Body3DViewerHandle, Body3DViewerProps>(
  ({ side, layer, selectedRegionId, selectedMeshKey, onSelectMesh, onHoverMesh, onOpenOrgan, onFallbackTo2D }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [loading, setLoading] = useState(true);
    const [progress, setProgress] = useState(0);
    const [contextLost, setContextLost] = useState(false);

    const onSelectMeshRef = useRef(onSelectMesh);
    const onHoverMeshRef = useRef(onHoverMesh);
    const onOpenOrganRef = useRef(onOpenOrgan);
    const layerRef = useRef(layer);
    const sideRef = useRef(side);
    const selectedRegionRef = useRef(selectedRegionId);
    const selectedMeshKeyRef = useRef(selectedMeshKey ?? null);

    onSelectMeshRef.current = onSelectMesh;
    onHoverMeshRef.current = onHoverMesh;
    onOpenOrganRef.current = onOpenOrgan;
    layerRef.current = layer;
    sideRef.current = side;
    selectedRegionRef.current = selectedRegionId;
    selectedMeshKeyRef.current = selectedMeshKey ?? null;

    const sceneApiRef = useRef<{
      applyLayer: (nextLayer: LayerId) => void;
      applySelection: (regionId: string, meshKey: string | null) => void;
      zoomBy: (factor: number) => void;
      moveToSide: (nextSide: ViewSide, instant?: boolean) => void;
      reset: () => void;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      zoomIn: () => sceneApiRef.current?.zoomBy(0.76),
      zoomOut: () => sceneApiRef.current?.zoomBy(1.3),
      resetView: () => sceneApiRef.current?.reset(),
      setViewSide: (nextSide: ViewSide) => sceneApiRef.current?.moveToSide(nextSide),
    }));

    useEffect(() => {
      sceneApiRef.current?.applyLayer(layer);
    }, [layer]);

    useEffect(() => {
      sceneApiRef.current?.applySelection(selectedRegionId, selectedMeshKey ?? null);
    }, [selectedRegionId, selectedMeshKey]);

    useEffect(() => {
      sceneApiRef.current?.moveToSide(side);
    }, [side]);

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let disposed = false;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
        });
      } catch {
        onFallbackTo2D();
        return;
      }

      const gl = renderer.getContext();
      const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
      const unmaskedRenderer = debugExt
        ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL))
        : '';
      const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(unmaskedRenderer);

      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(container.clientWidth || 400, container.clientHeight || 540);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setClearColor(0x0b2542, 1);

      const canvas = renderer.domElement;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.touchAction = 'none';
      canvas.setAttribute('aria-label', 'Interactive 3D BodyParts3D adult male anatomy model');
      container.innerHTML = '';
      container.appendChild(canvas);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
        requestRender();
      };
      canvas.addEventListener('webglcontextlost', handleContextLost);
      canvas.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0b2542);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.58;

      // Balanced three-point clinical studio lighting
      const hemi = new THREE.HemisphereLight(0xdff3ff, 0x1e344e, 0.92);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.85);
      keyLight.position.set(2.4, 3.8, 3.6);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 12;
        keyLight.shadow.camera.left = -1.6;
        keyLight.shadow.camera.right = 1.6;
        keyLight.shadow.camera.top = 2.4;
        keyLight.shadow.camera.bottom = -1.2;
        keyLight.shadow.bias = -0.0005;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x7ac8e8, 0.95);
      rimLight.position.set(-2.5, 2.2, -3.2);
      scene.add(rimLight);

      const fillLight = new THREE.DirectionalLight(0xbde2f5, 0.55);
      fillLight.position.set(-1.8, 1.1, 2.4);
      scene.add(fillLight);

      const camera = new THREE.PerspectiveCamera(
        34,
        (container.clientWidth || 400) / Math.max(1, container.clientHeight || 540),
        0.05,
        30
      );
      camera.position.set(0, 0.95, 3.2);

      const controls = new OrbitControls(camera, canvas);
      controls.target.set(0, 0.88, 0);
      controls.enableDamping = true;
      controls.dampingFactor = 0.085;
      controls.enablePan = true;
      controls.screenSpacePanning = true;
      controls.minDistance = 0.35;
      controls.maxDistance = 5.5;
      controls.maxPolarAngle = Math.PI * 0.95;
      controls.minPolarAngle = Math.PI * 0.05;
      controls.update();

      // Subtle grounded studio disc
      const floorGeo = new THREE.CircleGeometry(0.92, 48);
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0x102e50,
        roughness: 0.92,
        metalness: 0.04,
        transparent: true,
        opacity: 0.65,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      const ringGeo = new THREE.RingGeometry(0.62, 0.635, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x268999,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.002;
      scene.add(ring);

      const trackedMeshes: TrackedMesh[] = [];
      let hoveredMesh: THREE.Mesh | null = null;
      let modelCenterY = 0.88;
      let fitDistance = 3.15;
      let loadedRoot: THREE.Object3D | null = null;

      // On-demand render loop + smooth camera transitions
      let desiredCamPos: THREE.Vector3 | null = null;
      let desiredTarget: THREE.Vector3 | null = null;
      let rafId = 0;

      const renderFrame = () => {
        if (disposed) return;
        rafId = 0;
        if (desiredCamPos && desiredTarget) {
          camera.position.lerp(desiredCamPos, 0.14);
          controls.target.lerp(desiredTarget, 0.14);
          if (camera.position.distanceTo(desiredCamPos) < 0.012) {
            camera.position.copy(desiredCamPos);
            controls.target.copy(desiredTarget);
            desiredCamPos = null;
            desiredTarget = null;
          }
          requestRender();
        }
        const moved = controls.update();
        if (moved) requestRender();
        renderer.render(scene, camera);
      };

      const requestRender = () => {
        if (!rafId && !disposed) {
          rafId = window.requestAnimationFrame(renderFrame);
        }
      };

      const cancelTransition = () => {
        desiredCamPos = null;
        desiredTarget = null;
      };

      controls.addEventListener('change', requestRender);
      controls.addEventListener('start', cancelTransition);

      const applySelection = (regionId: string, meshKey: string | null) => {
        for (const t of trackedMeshes) {
          const mat = t.mesh.material as THREE.MeshStandardMaterial;
          const isDirectMesh = meshKey && t.info.key === meshKey;
          const isRegionMatch = !meshKey && regionId && t.info.regionId === regionId && t.info.system !== 'skin';
          const isHovered = hoveredMesh === t.mesh;

          if (isDirectMesh || isRegionMatch) {
            mat.emissive.setHex(0x00b4ad);
            mat.emissiveIntensity = t.info.system === 'skin' ? 0.25 : 0.48;
          } else if (isHovered) {
            mat.emissive.setHex(0x4ad0cc);
            mat.emissiveIntensity = t.info.system === 'skin' ? 0.12 : 0.26;
          } else if (
            t.info.system === 'nerves' ||
            (layerRef.current === 'nerves' &&
              (t.info.key === 'brain' ||
                t.info.key === 'brainstem' ||
                t.info.key === 'cerebellum' ||
                t.info.key === 'pituitary'))
          ) {
            mat.emissive.setHex(0xe09f24);
            mat.emissiveIntensity = 0.26;
          } else {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
        requestRender();
      };

      const applyLayer = (activeLayer: LayerId) => {
        for (const t of trackedMeshes) {
          const sys = t.info.system;
          const mat = t.mesh.material as THREE.MeshStandardMaterial;

          let visible = true;
          let opacity = 1;
          let transparent = false;
          let depthWrite = true;

          if (activeLayer === 'overview') {
            if (sys === 'skin') {
              visible = true;
              opacity = 1;
              transparent = false;
              depthWrite = true;
            } else {
              // Keep Overview natural and opaque: no X-ray transparency or visible internal organs
              visible = false;
            }
          } else if (activeLayer === 'bones') {
            if (sys === 'skeleton') {
              visible = true;
            } else if (sys === 'skin') {
              visible = true;
              opacity = 0.08;
              transparent = true;
              depthWrite = false;
            } else {
              visible = false;
            }
          } else if (activeLayer === 'muscles') {
            if (sys === 'muscles') {
              visible = true;
            } else if (sys === 'skeleton') {
              visible = true;
              opacity = 0.24;
              transparent = true;
              depthWrite = false;
            } else {
              visible = false;
            }
          } else if (activeLayer === 'nerves') {
            const isCnsOrgan =
              t.info.key === 'brain' ||
              t.info.key === 'brainstem' ||
              t.info.key === 'cerebellum' ||
              t.info.key === 'pituitary';
            if (sys === 'nerves' || isCnsOrgan) {
              visible = true;
            } else if (sys === 'skeleton') {
              visible = true;
              opacity = 0.22;
              transparent = true;
              depthWrite = false;
            } else if (sys === 'skin') {
              visible = true;
              opacity = 0.14;
              transparent = true;
              depthWrite = false;
            } else {
              visible = false;
            }
          } else if (activeLayer === 'skin') {
            if (sys === 'skin') {
              visible = true;
              opacity = 1;
              transparent = false;
              depthWrite = true;
            } else {
              visible = false;
            }
          } else if (activeLayer === 'organs') {
            if (sys === 'organs') {
              visible = true;
            } else if (sys === 'skin') {
              visible = true;
              opacity = 0.14;
              transparent = true;
              depthWrite = false;
            } else if (sys === 'skeleton') {
              visible = true;
              opacity = 0.12;
              transparent = true;
              depthWrite = false;
            } else {
              visible = false;
            }
          } else if (activeLayer === 'vessels') {
            if (sys === 'vessels' || t.info.key === 'heart') {
              visible = true;
            } else if (sys === 'skin') {
              visible = true;
              opacity = 0.14;
              transparent = true;
              depthWrite = false;
            } else if (sys === 'skeleton') {
              visible = true;
              opacity = 0.1;
              transparent = true;
              depthWrite = false;
            } else {
              visible = false;
            }
          }

          t.mesh.visible = visible;
          mat.opacity = opacity;
          mat.transparent = transparent;
          mat.depthWrite = depthWrite;
          mat.needsUpdate = true;
        }
        applySelection(selectedRegionRef.current, selectedMeshKeyRef.current);
      };

      const moveToSide = (nextSide: ViewSide, instant = false) => {
        const dist = camera.position.distanceTo(controls.target) || fitDistance;
        const nextPos = new THREE.Vector3(0, modelCenterY + 0.06, nextSide === 'front' ? dist : -dist);
        const nextTarget = new THREE.Vector3(0, modelCenterY, 0);
        if (instant) {
          camera.position.copy(nextPos);
          controls.target.copy(nextTarget);
          controls.update();
          requestRender();
        } else {
          desiredCamPos = nextPos;
          desiredTarget = nextTarget;
          requestRender();
        }
      };

      const zoomBy = (factor: number) => {
        cancelTransition();
        const dir = camera.position.clone().sub(controls.target);
        const nextLen = THREE.MathUtils.clamp(dir.length() * factor, controls.minDistance, controls.maxDistance);
        dir.normalize().multiplyScalar(nextLen);
        desiredCamPos = controls.target.clone().add(dir);
        desiredTarget = controls.target.clone();
        requestRender();
      };

      const reset = () => {
        desiredCamPos = new THREE.Vector3(
          0,
          modelCenterY + 0.06,
          sideRef.current === 'front' ? fitDistance : -fitDistance
        );
        desiredTarget = new THREE.Vector3(0, modelCenterY, 0);
        requestRender();
      };

      sceneApiRef.current = { applyLayer, applySelection, zoomBy, moveToSide, reset };

      // Load catalog metadata + licensed BodyParts3D GLB model with MeshoptDecoder
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);

      const loadAll = async () => {
        try {
          const catalogPromise = fetch(CATALOG_URL)
            .then((r) => (r.ok ? r.json() : []))
            .catch(() => [] as CatalogEntry[]);

          const gltfPromise = new Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTF>(
            (resolve, reject) => {
              loader.load(
                MODEL_URL,
                (gltf) => resolve(gltf),
                (evt) => {
                  if (evt.total > 0 && !disposed) {
                    setProgress(Math.min(98, Math.round((evt.loaded / evt.total) * 100)));
                  }
                },
                (err) => reject(err)
              );
            }
          );

          const [catalogList, gltf] = await Promise.all([catalogPromise, gltfPromise]);
          if (disposed) return;

          const catalogByKey = new Map<string, CatalogEntry>();
          for (const entry of catalogList as CatalogEntry[]) {
            catalogByKey.set(entry.key, entry);
          }

          const root = gltf.scene;
          loadedRoot = root;

          // Ground model cleanly at y = 0 and center X/Z
          const box = new THREE.Box3().setFromObject(root);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          root.position.set(-center.x, -box.min.y, -center.z);
          scene.add(root);

          // Fit camera distance comfortably so full head-to-toe figure fills viewport without cropping
          modelCenterY = size.y * 0.5;
          const fovRad = THREE.MathUtils.degToRad(camera.fov);
          fitDistance = Math.max(2.35, (size.y / (2 * Math.tan(fovRad / 2))) * 1.18);

          root.traverse((obj) => {
            if (!(obj instanceof THREE.Mesh)) return;
            const key = obj.name || obj.parent?.name || '';
            const entry = catalogByKey.get(key);
            const system = entry?.system ?? inferSystemFromHierarchy(obj);
            const mapping = resolveMeshMapping(key);

            const hexColor = entry?.color ?? DEFAULT_SYSTEM_COLORS[system] ?? '#d8c5b4';
            const color = new THREE.Color(hexColor);

            const roughness =
              system === 'skeleton'
                ? 0.58
                : system === 'skin'
                  ? 0.62
                  : system === 'vessels'
                    ? 0.34
                    : system === 'nerves'
                      ? 0.36
                      : 0.46;
            const metalness = system === 'vessels' ? 0.08 : 0.03;

            const mat = new THREE.MeshStandardMaterial({
              color,
              roughness,
              metalness,
              side: system === 'skin' ? THREE.FrontSide : THREE.DoubleSide,
            });
            obj.material = mat;
            obj.castShadow = !isSoftwareGl && system !== 'skin';
            obj.receiveShadow = !isSoftwareGl;

            const info: ModelMeshInfo = {
              key,
              label: entry?.label ?? formatMeshFallbackLabel(key),
              system,
              regionId: mapping.regionId,
              organId: mapping.organId,
            };

            const tracked: TrackedMesh = {
              mesh: obj,
              info,
              baseColor: color,
              baseRoughness: roughness,
              baseMetalness: metalness,
              baseOpacity: 1,
              baseTransparent: false,
            };
            obj.userData = tracked;
            trackedMeshes.push(tracked);
          });

          setProgress(100);
          setLoading(false);
          applyLayer(layerRef.current);
          moveToSide(side, true);
        } catch (err) {
          console.warn('3D GLB load failed, falling back to 2D atlas:', err);
          if (!disposed) {
            onFallbackTo2D();
          }
        }
      };

      loadAll();

      // Raycasting on visible active-layer meshes (skip faint ghost skin when deeper layers are active)
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let pointerDownPos = { x: 0, y: 0 };

      const getPickTargets = (): THREE.Mesh[] => {
        const activeLayer = layerRef.current;
        return trackedMeshes
          .filter((t) => {
            if (!t.mesh.visible) return false;
            if (activeLayer !== 'skin' && t.info.system === 'skin') return false;
            if ((activeLayer === 'organs' || activeLayer === 'vessels' || activeLayer === 'nerves') && t.info.system === 'skeleton') {
              return false;
            }
            if (activeLayer === 'overview' && t.info.system === 'muscles') return false;
            return true;
          })
          .map((t) => t.mesh);
      };

      const updatePointer = (ev: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerDown = (ev: PointerEvent) => {
        pointerDownPos = { x: ev.clientX, y: ev.clientY };
      };

      const onPointerMove = (ev: PointerEvent) => {
        if (trackedMeshes.length === 0) return;
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(getPickTargets(), false);
        const nextHover = hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;
        canvas.style.cursor = nextHover ? 'pointer' : 'grab';
        if (nextHover !== hoveredMesh) {
          hoveredMesh = nextHover;
          const hoverData = nextHover?.userData as TrackedMesh | undefined;
          onHoverMeshRef.current?.(hoverData?.info ?? null);
          applySelection(selectedRegionRef.current, selectedMeshKeyRef.current);
        }
      };

      const onPointerLeave = () => {
        if (hoveredMesh) {
          hoveredMesh = null;
          onHoverMeshRef.current?.(null);
          applySelection(selectedRegionRef.current, selectedMeshKeyRef.current);
        }
        canvas.style.cursor = 'grab';
      };

      const onPointerUp = (ev: PointerEvent) => {
        const moveDist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
        if (moveDist > 6) return;
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(getPickTargets(), false);
        if (hits.length > 0) {
          const hit = hits[0].object.userData as TrackedMesh | undefined;
          if (hit?.info) {
            onSelectMeshRef.current(hit.info);
            if (layerRef.current === 'organs' && hit.info.organId && onOpenOrganRef.current) {
              onOpenOrganRef.current(hit.info.organId);
            }
          }
        }
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerleave', onPointerLeave);
      canvas.addEventListener('pointerup', onPointerUp);

      const resizeObserver = new ResizeObserver(() => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w < 10 || h < 10) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      });
      resizeObserver.observe(container);

      return () => {
        disposed = true;
        sceneApiRef.current = null;
        if (rafId) window.cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerleave', onPointerLeave);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('webglcontextlost', handleContextLost);
        canvas.removeEventListener('webglcontextrestored', handleContextRestored);
        controls.dispose();
        if (loadedRoot) {
          loadedRoot.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.geometry.dispose();
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach((m) => m.dispose());
            }
          });
        }
        floorGeo.dispose();
        floorMat.dispose();
        ringGeo.dispose();
        ringMat.dispose();
        envRT.dispose();
        pmrem.dispose();
        renderer.dispose();
      };
    }, [onFallbackTo2D]);

    return (
      <div className="relative w-full h-full min-h-[440px] sm:min-h-[560px] bg-[#0B2542] overflow-hidden select-none">
        <div ref={containerRef} className="w-full h-full min-h-[440px] sm:min-h-[560px]" />

        {loading && (
          <div className="absolute inset-0 z-30 bg-[#0B2542] flex flex-col items-center justify-center gap-3 p-6 text-center">
            <Loader2 className="w-7 h-7 text-[#48C6C2] animate-spin" />
            <div className="text-sm font-semibold text-[#E6F5F9]">
              Loading 3D anatomy model…
            </div>
            <div className="w-44 h-1.5 rounded-full bg-[#173A63] overflow-hidden">
              <div
                className="h-full bg-[#00A5A2] transition-all duration-200"
                style={{ width: `${Math.max(8, progress)}%` }}
              />
            </div>
          </div>
        )}

        {contextLost && (
          <div className="absolute inset-0 z-30 bg-[#0B2542] flex flex-col items-center justify-center p-6 text-center text-[#CBE8F0] gap-3">
            <p className="text-sm font-semibold">3D rendering paused by device graphics context.</p>
            <button
              type="button"
              onClick={onFallbackTo2D}
              className="min-h-[42px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold cursor-pointer"
            >
              Switch to Atlas
            </button>
          </div>
        )}
      </div>
    );
  }
);

Body3DViewer.displayName = 'Body3DViewer';
