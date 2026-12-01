import { SceneLoader } from '@babylonjs/core/Loading/sceneLoader';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Scene } from '@babylonjs/core/scene';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { Material } from '@babylonjs/core/Materials/material';
import type { SurfaceImages } from './textures';
import '@babylonjs/loaders/glTF/2.0';

export type PropKey = 'coveredCar' | 'utilityBox' | 'streetLight' | 'pallet';

export interface AssetProgress {
  fraction: number;
  label: string;
}

interface ModelSpec {
  key: PropKey;
  file: string;
  label: string;
}

interface ImageSpec {
  key: keyof SurfaceImages;
  file: string;
  label: string;
}

const MODELS: readonly ModelSpec[] = [
  { key: 'coveredCar', file: 'covered_car_1k.glb', label: 'машина' },
  { key: 'utilityBox', file: 'utility_box_01_1k.glb', label: 'электрошкаф' },
  { key: 'streetLight', file: 'street_lights.glb', label: 'фонарь' },
  { key: 'pallet', file: 'pallet.glb', label: 'поддон' },
];

const IMAGES: readonly ImageSpec[] = [
  { key: 'concretePanels', file: 'concrete_panels_base.webp', label: 'бетон фасадов' },
  { key: 'concreteWall', file: 'concrete_wall_base.webp', label: 'бетон стен' },
];

/** Публичные файлы лежат рядом со страницей, чтобы сборка работала из подкаталога. */
function assetUrl(path: string): string {
  return new URL(`assets/${path}`, document.baseURI).href;
}

/** Ассеты загружаются один раз и клонируются в локации без повторного чтения с диска. */
export class AssetLibrary {
  private readonly templates = new Map<PropKey, TransformNode>();

  private constructor(readonly surfaces: SurfaceImages) {}

  static async load(
    scene: Scene,
    onProgress?: (progress: AssetProgress) => void,
  ): Promise<AssetLibrary> {
    SceneLoader.ShowLoadingScreen = false;
    const surfaces: SurfaceImages = {};
    const library = new AssetLibrary(surfaces);
    const total = MODELS.length + IMAGES.length;
    let finished = 0;
    const report = (label: string, fraction = 0): void => {
      onProgress?.({
        fraction: Math.min(1, (finished + fraction) / total),
        label,
      });
    };

    for (const spec of MODELS) {
      const root = new TransformNode(`asset:${spec.key}`, scene);
      try {
        const result = await SceneLoader.ImportMeshAsync(
          '',
          assetUrl('models/'),
          spec.file,
          scene,
          (event) => {
            const part = event.lengthComputable ? event.loaded / event.total : 0;
            report(spec.label, part);
          },
        );

        // Моделям не нужны свои источники света — сцена уже освещена.
        for (const light of result.lights) light.dispose();
        tuneMaterials(result.meshes, spec.key);
        await compileMaterials(result.meshes);
        for (const node of [...result.meshes, ...result.transformNodes]) {
          if (node !== root && !node.parent) node.parent = root;
        }
        root.setEnabled(false);
        library.templates.set(spec.key, root);
      } catch (error) {
        root.dispose();
        throw new Error(`Не загрузился ассет «${spec.file}»: ${String(error)}`);
      }
      finished += 1;
      report(spec.label, 0);
    }

    for (const spec of IMAGES) {
      const response = await fetch(assetUrl(`textures/${spec.file}`));
      if (!response.ok) {
        throw new Error(`Не загрузилась текстура «${spec.file}»: HTTP ${response.status}`);
      }
      surfaces[spec.key] = await createImageBitmap(await response.blob());
      finished += 1;
      report(spec.label, 0);
    }

    report('готово', 0);
    return library;
  }

  /** Клон шаблона: геометрия и материалы общие, координаты у каждого свои. */
  place(
    key: PropKey,
    name: string,
    parent: TransformNode,
    position: [number, number, number],
    rotationY = 0,
  ): TransformNode {
    const template = this.templates.get(key);
    if (!template) throw new Error(`Ассет «${key}» не загружен`);

    const instance = template.clone(name, parent);
    if (!instance) throw new Error(`Не удалось создать «${name}» из «${key}»`);

    instance.setEnabled(true);
    instance.position.set(position[0], position[1], position[2]);
    instance.rotation.y = rotationY;
    for (const mesh of instance.getChildMeshes()) mesh.isPickable = false;
    return instance;
  }
}

/** Дождаться текстур и шейдеров до того, как загрузчик отпустит игрока. */
async function compileMaterials(meshes: readonly AbstractMesh[]): Promise<void> {
  const seen = new Set<Material>();
  const jobs: Promise<void>[] = [];
  for (const mesh of meshes) {
    const material = mesh.material;
    if (!material || seen.has(material)) continue;
    seen.add(material);
    jobs.push(material.forceCompilationAsync(mesh));
  }
  await Promise.all(jobs);
}

/**
 * PBR-металл без environment texture в этой сцене уходит в чёрный. Сцену
 * освещают только hemi/sun, поэтому гасим металличность и слегка поднимаем
 * тени: иначе машина и фонари читаются силуэтами.
 */
function tuneMaterials(meshes: readonly AbstractMesh[], key: PropKey): void {
  // Фонарный атлас тёмный; без environment texture его приходится поднимать.
  const lift = key === 'streetLight' ? 1.45 : key === 'coveredCar' ? 1.15 : 1;
  const materials = new Set<Material>();
  for (const mesh of meshes) {
    if (mesh.material) materials.add(mesh.material);
  }
  for (const material of materials) {
    if (!(material instanceof PBRMaterial)) continue;
    material.metallic = 0;
    material.albedoColor = new Color3(lift, lift, lift);
    material.roughness = Math.max(0.7, material.roughness ?? 0.7);
    material.emissiveColor = new Color3(0.055, 0.06, 0.066);
    material.ambientColor = new Color3(0.18, 0.19, 0.21);
  }
}
