import type { VascSpec } from '@/components/imageGuide/vascularSim';
import type { SceneSpec } from '@/components/imageGuide/engine';

/**
 * "How this image should look" guide for one protocol key image.
 * A KeyImage links to a guide with its `guide` id. The reference picture is
 * drawn on the device from `scene` (general engine) or `sim` (carotid-only
 * vascular renderer).
 */
export interface ImageGuide {
  view: string;          // plane and orientation in a few words
  annotate: string;      // what to type on the image
  onScreen: string[];    // what must be in the frame
  settings: string[];    // machine settings that make or break the image
  measure?: string[];    // where calipers go
  normal: string[];      // what normal looks like
  mistakes: string[];    // common errors that get images rejected
  scene?: SceneSpec;
  sim?: VascSpec;
  basis?: string;        // guideline the content follows
}
