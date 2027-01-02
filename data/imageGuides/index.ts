import type { ImageGuide } from './types';
import { CAROTID_GUIDES } from './carotid';
import { RUQ_GUIDES } from './ruq';
import { DVT_GUIDES } from './dvt';
import { AORTA_SCREENING_GUIDES } from './aorta-screening';
import { OB_FIRST_TRIMESTER_GUIDES } from './ob-first-trimester';
import { THYROID_ULTRASOUND_GUIDES } from './thyroid-ultrasound';
import { ECHO_TTE_GUIDES } from './echo-tte';
import { UE_ARTERIAL_GUIDES } from './ue-arterial';
import { UE_VENOUS_GUIDES } from './ue-venous';
import { VEIN_MAPPING_GUIDES } from './vein-mapping';
import { AV_FISTULA_GRAFT_GUIDES } from './av-fistula-graft';
import { PELVIC_US_GUIDES } from './pelvic-us';
import { TCD_GUIDES } from './tcd';
import { VENOUS_REFLUX_GUIDES } from './venous-reflux';
import { ABI_PSR_GUIDES } from './abi-psr';
import { MALE_PELVIS_GUIDES } from './male-pelvis';
import { HERNIA_ABDOMINAL_WALL_GUIDES } from './hernia-abdominal-wall';
import { MSK_SHOULDER_GUIDES } from './msk-shoulder';
import { RENAL_DUPLEX_GUIDES } from './renal-duplex';
import { BREAST_ULTRASOUND_GUIDES } from './breast-ultrasound';
import { ANATOMY_GUIDES } from './anatomy';
import { ANATOMY_PLANE_GUIDES } from './anatomy-planes';

export type { ImageGuide } from './types';

/** Every guide, keyed by id. Ids are prefixed with the protocol id (anat- for the Anatomy Trainer). */
export const IMAGE_GUIDES: Record<string, ImageGuide> = {
  ...CAROTID_GUIDES,
  ...RUQ_GUIDES,
  ...DVT_GUIDES,
  ...AORTA_SCREENING_GUIDES,
  ...OB_FIRST_TRIMESTER_GUIDES,
  ...THYROID_ULTRASOUND_GUIDES,
  ...ECHO_TTE_GUIDES,
  ...UE_ARTERIAL_GUIDES,
  ...UE_VENOUS_GUIDES,
  ...VEIN_MAPPING_GUIDES,
  ...AV_FISTULA_GRAFT_GUIDES,
  ...PELVIC_US_GUIDES,
  ...TCD_GUIDES,
  ...VENOUS_REFLUX_GUIDES,
  ...ABI_PSR_GUIDES,
  ...MALE_PELVIS_GUIDES,
  ...HERNIA_ABDOMINAL_WALL_GUIDES,
  ...MSK_SHOULDER_GUIDES,
  ...RENAL_DUPLEX_GUIDES,
  ...BREAST_ULTRASOUND_GUIDES,
  ...ANATOMY_GUIDES,
  ...ANATOMY_PLANE_GUIDES,
};
