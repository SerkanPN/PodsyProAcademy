import * as fabric from 'fabric';

let applied = false;

/**
 * Restores Fabric.js v5/v6 default top-left object origins (`left` / `top`).
 *
 * Fabric.js v7 changed `BaseFabricObject.ownDefaults` from `originX: 'left', originY: 'top'`
 * to `originX: 'center', originY: 'center'`, which shifts every object that omits explicit
 * origin coordinates up and left by half of its dimensions (breaking layouts, borders,
 * divider lines, image frames, and text columns across all Fabric-based poster studios).
 */
export function ensureFabricTopLeftDefaults(): void {
  if (applied) return;
  applied = true;
  if (fabric.BaseFabricObject?.ownDefaults) {
    const defaults = fabric.BaseFabricObject.ownDefaults as Record<string, unknown>;
    defaults.originX = 'left';
    defaults.originY = 'top';
  }
}

// Run immediately on module import so defaults are restored before any canvas/object is created.
ensureFabricTopLeftDefaults();
