/**
 * Citations for every measurement, protocol, calculator and pathology.
 *
 * Required by App Store guideline 1.4.1: medical information must cite its
 * sources with links that are easy to find. Each item shows the published
 * guidelines or papers its values and recommendations come from, plus a
 * Radiopaedia link for further reading. The /sources page lists everything.
 *
 * Every DOI below was checked against Crossref (title and first author), and
 * every other link was checked to load. Prefer DOI links: they survive
 * publisher website redesigns.
 */

export interface Source {
  /** Short label shown in the app, e.g. "SRU Carotid Consensus (2003)". */
  label: string;
  /** Full citation. */
  citation: string;
  url: string;
}

export const SOURCES = {
  // ── Vascular ──────────────────────────────────────────────────────────────
  'sru-carotid': {
    label: 'SRU Carotid Stenosis Consensus (2003)',
    citation: 'Grant EG, et al. Carotid artery stenosis: gray-scale and Doppler US diagnosis. Society of Radiologists in Ultrasound Consensus Conference. Radiology. 2003;229(2):340–346.',
    url: 'https://doi.org/10.1148/radiol.2292030516',
  },
  'ase-carotid-imt': {
    label: 'ASE Carotid IMT Consensus (2008)',
    citation: 'Stein JH, et al. Use of carotid ultrasound to identify subclinical vascular disease and evaluate cardiovascular disease risk: a consensus statement from the American Society of Echocardiography. J Am Soc Echocardiogr. 2008;21(2):93–111.',
    url: 'https://doi.org/10.1016/j.echo.2007.11.011',
  },
  'iac-vascular': {
    label: 'IAC Vascular Testing Standards',
    citation: 'Intersocietal Accreditation Commission (IAC). Standards and Guidelines for Vascular Testing Accreditation.',
    url: 'https://intersocietal.org/programs/vascular-testing/standards/',
  },
  'svs-aaa': {
    label: 'SVS AAA Guidelines (2018)',
    citation: 'Chaikof EL, et al. The Society for Vascular Surgery practice guidelines on the care of patients with an abdominal aortic aneurysm. J Vasc Surg. 2018;67(1):2–77.',
    url: 'https://doi.org/10.1016/j.jvs.2017.10.044',
  },
  'uspstf-aaa': {
    label: 'USPSTF AAA Screening (2019)',
    citation: 'US Preventive Services Task Force. Abdominal Aortic Aneurysm: Screening. Final Recommendation Statement, 2019.',
    url: 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/abdominal-aortic-aneurysm-screening',
  },
  'aha-abi': {
    label: 'AHA ABI Scientific Statement (2012)',
    citation: 'Aboyans V, et al. Measurement and interpretation of the ankle-brachial index: a scientific statement from the American Heart Association. Circulation. 2012;126(24):2890–2909.',
    url: 'https://doi.org/10.1161/CIR.0b013e318276fbcb',
  },
  'acc-aha-pad': {
    label: 'AHA/ACC PAD Guideline (2016)',
    citation: 'Gerhard-Herman MD, et al. 2016 AHA/ACC guideline on the management of patients with lower extremity peripheral artery disease. Circulation. 2017;135(12):e726–e779.',
    url: 'https://doi.org/10.1161/CIR.0000000000000471',
  },
  'sru-dvt': {
    label: 'SRU Lower Extremity DVT Consensus (2018)',
    citation: 'Needleman L, et al. Ultrasound for lower extremity deep venous thrombosis: multidisciplinary recommendations from the Society of Radiologists in Ultrasound Consensus Conference. Circulation. 2018;137(14):1505–1515.',
    url: 'https://doi.org/10.1161/CIRCULATIONAHA.117.030687',
  },
  'svs-venous': {
    label: 'SVS/AVF Chronic Venous Disease Guidelines (2011)',
    citation: 'Gloviczki P, et al. The care of patients with varicose veins and associated chronic venous diseases: clinical practice guidelines of the Society for Vascular Surgery and the American Venous Forum. J Vasc Surg. 2011;53(5 Suppl):2S–48S.',
    url: 'https://doi.org/10.1016/j.jvs.2011.01.079',
  },
  'kdoqi-access': {
    label: 'KDOQI Vascular Access Guideline (2019)',
    citation: 'Lok CE, et al. KDOQI clinical practice guideline for vascular access: 2019 update. Am J Kidney Dis. 2020;75(4 Suppl 2):S1–S164.',
    url: 'https://doi.org/10.1053/j.ajkd.2019.12.001',
  },
  'tcd-standards': {
    label: 'TCD Practice Standards (2007)',
    citation: 'Alexandrov AV, et al. Practice standards for transcranial Doppler ultrasound: part I — test performance. J Neuroimaging. 2007;17(1):11–18.',
    url: 'https://doi.org/10.1111/j.1552-6569.2006.00088.x',
  },

  // ── General practice parameters ───────────────────────────────────────────
  'aium-practice': {
    label: 'AIUM Practice Parameters',
    citation: 'American Institute of Ultrasound in Medicine (AIUM). Practice Parameters for ultrasound examinations (developed with ACR, ACOG, SRU, SPR and others).',
    url: 'https://www.aium.org/resources/practice-parameters',
  },
  'acr-practice': {
    label: 'ACR Practice Parameters',
    citation: 'American College of Radiology (ACR). Practice Parameters and Technical Standards.',
    url: 'https://www.acr.org/clinical-resources/clinical-tools-and-reference/practice-parameters-and-technical-standards',
  },

  // ── Abdomen ───────────────────────────────────────────────────────────────
  'tokyo-2018': {
    label: 'Tokyo Guidelines 2018: Acute Cholecystitis',
    citation: 'Yokoe M, et al. Tokyo Guidelines 2018: diagnostic criteria and severity grading of acute cholecystitis. J Hepatobiliary Pancreat Sci. 2018;25(1):41–54.',
    url: 'https://doi.org/10.1002/jhbp.515',
  },
  'bosniak-2019': {
    label: 'Bosniak Classification v2019',
    citation: 'Silverman SG, et al. Bosniak classification of cystic renal masses, version 2019: an update proposal and needs assessment. Radiology. 2019;292(2):475–488.',
    url: 'https://doi.org/10.1148/radiol.2019182646',
  },
  'acr-li-rads': {
    label: 'ACR LI-RADS',
    citation: 'American College of Radiology. Liver Imaging Reporting and Data System (LI-RADS), including US LI-RADS for HCC surveillance.',
    url: 'https://www.acr.org/clinical-resources/clinical-tools-and-reference/reporting-and-data-systems/li-rads',
  },

  // ── OB/GYN ────────────────────────────────────────────────────────────────
  'aium-ob': {
    label: 'AIUM–ACR–ACOG–SMFM–SRU Obstetric US Practice Parameter (2018)',
    citation: 'AIUM–ACR–ACOG–SMFM–SRU practice parameter for the performance of standard diagnostic obstetric ultrasound examinations. J Ultrasound Med. 2018;37(11):E13–E24.',
    url: 'https://doi.org/10.1002/jum.14831',
  },
  'acog-dating': {
    label: 'ACOG Committee Opinion 700: Estimating the Due Date (2017)',
    citation: 'American College of Obstetricians and Gynecologists. Committee Opinion No. 700: Methods for estimating the due date. Obstet Gynecol. 2017;129(5):e150–e154.',
    url: 'https://doi.org/10.1097/AOG.0000000000002046',
  },
  'robinson-crl': {
    label: 'Robinson & Fleming CRL (1975)',
    citation: 'Robinson HP, Fleming JE. A critical evaluation of sonar "crown-rump length" measurements. Br J Obstet Gynaecol. 1975;82(9):702–710.',
    url: 'https://doi.org/10.1111/j.1471-0528.1975.tb00710.x',
  },
  'hadlock-efw': {
    label: 'Hadlock Fetal Biometry & EFW (1985)',
    citation: 'Hadlock FP, et al. Estimation of fetal weight with the use of head, body, and femur measurements — a prospective study. Am J Obstet Gynecol. 1985;151(3):333–337.',
    url: 'https://doi.org/10.1016/0002-9378(85)90298-4',
  },
  'phelan-afi': {
    label: 'Phelan Four-Quadrant AFI (1987)',
    citation: "Phelan JP, et al. Amniotic fluid volume assessment with the four-quadrant technique at 36–42 weeks' gestation. J Reprod Med. 1987;32(7):540–542.",
    url: 'https://pubmed.ncbi.nlm.nih.gov/3305930/',
  },
  'acog-preterm': {
    label: 'ACOG Practice Bulletin 234: Preterm Birth (2021)',
    citation: 'American College of Obstetricians and Gynecologists. Practice Bulletin No. 234: Prediction and prevention of spontaneous preterm birth. Obstet Gynecol. 2021;138(2):e65–e90.',
    url: 'https://doi.org/10.1097/AOG.0000000000004479',
  },
  'smfm-fgr': {
    label: 'SMFM Consult #52: Fetal Growth Restriction (2020)',
    citation: 'Society for Maternal-Fetal Medicine; Martins JG, et al. Consult Series #52: Diagnosis and management of fetal growth restriction. Am J Obstet Gynecol. 2020;223(4):B2–B17.',
    url: 'https://doi.org/10.1016/j.ajog.2020.05.010',
  },
  'mari-mca': {
    label: 'Mari et al. MCA Doppler for Fetal Anemia (2000)',
    citation: 'Mari G, et al. Noninvasive diagnosis by Doppler ultrasonography of fetal anemia due to maternal red-cell alloimmunization. N Engl J Med. 2000;342(1):9–14.',
    url: 'https://doi.org/10.1056/NEJM200001063420102',
  },
  'isuog-11-14': {
    label: 'ISUOG 11–14 Week Scan Guidelines (2023)',
    citation: 'ISUOG Practice Guidelines (updated): performance of 11–14-week ultrasound scan. Ultrasound Obstet Gynecol. 2023;61(1):127–143.',
    url: 'https://doi.org/10.1002/uog.26106',
  },
  'sru-early-pregnancy': {
    label: 'SRU Criteria for Nonviable Early Pregnancy (2013)',
    citation: 'Doubilet PM, et al. Diagnostic criteria for nonviable pregnancy early in the first trimester. N Engl J Med. 2013;369(15):1443–1451.',
    url: 'https://doi.org/10.1056/NEJMra1302417',
  },
  'sru-endometrium': {
    label: 'SRU Postmenopausal Bleeding Consensus (2001)',
    citation: 'Goldstein RB, et al. Evaluation of the woman with postmenopausal bleeding: Society of Radiologists in Ultrasound-sponsored consensus conference statement. J Ultrasound Med. 2001;20(10):1025–1036.',
    url: 'https://doi.org/10.7863/jum.2001.20.10.1025',
  },
  'o-rads': {
    label: 'ACR O-RADS US (2020)',
    citation: 'Andreotti RF, et al. O-RADS US risk stratification and management system: a consensus guideline from the ACR Ovarian-Adnexal Reporting and Data System Committee. Radiology. 2020;294(1):168–185.',
    url: 'https://doi.org/10.1148/radiol.2019191150',
  },
  'pcos-2023': {
    label: 'International PCOS Guideline (2023)',
    citation: 'Teede HJ, et al. Recommendations from the 2023 international evidence-based guideline for the assessment and management of polycystic ovary syndrome. Fertil Steril. 2023;120(4):767–793.',
    url: 'https://doi.org/10.1016/j.fertnstert.2023.07.025',
  },

  // ── Thyroid / superficial ─────────────────────────────────────────────────
  'acr-tirads': {
    label: 'ACR TI-RADS (2017)',
    citation: 'Tessler FN, et al. ACR Thyroid Imaging, Reporting and Data System (TI-RADS): white paper of the ACR TI-RADS Committee. J Am Coll Radiol. 2017;14(5):587–595.',
    url: 'https://doi.org/10.1016/j.jacr.2017.01.046',
  },
  'ata-2015': {
    label: 'ATA Thyroid Nodule Guidelines (2015)',
    citation: 'Haugen BR, et al. 2015 American Thyroid Association management guidelines for adult patients with thyroid nodules and differentiated thyroid cancer. Thyroid. 2016;26(1):1–133.',
    url: 'https://doi.org/10.1089/thy.2015.0020',
  },
  'acr-birads': {
    label: 'ACR BI-RADS',
    citation: 'American College of Radiology. Breast Imaging Reporting and Data System (BI-RADS) Atlas, ultrasound lexicon.',
    url: 'https://www.acr.org/clinical-resources/clinical-tools-and-reference/reporting-and-data-systems/bi-rads',
  },

  // ── Cardiac ───────────────────────────────────────────────────────────────
  'ase-chamber': {
    label: 'ASE/EACVI Chamber Quantification (2015)',
    citation: 'Lang RM, et al. Recommendations for cardiac chamber quantification by echocardiography in adults: an update from the ASE and EACVI. J Am Soc Echocardiogr. 2015;28(1):1–39.',
    url: 'https://doi.org/10.1016/j.echo.2014.10.003',
  },
  'ase-diastolic': {
    label: 'ASE/EACVI Diastolic Function (2016)',
    citation: 'Nagueh SF, et al. Recommendations for the evaluation of left ventricular diastolic function by echocardiography: an update from the ASE and EACVI. J Am Soc Echocardiogr. 2016;29(4):277–314.',
    url: 'https://doi.org/10.1016/j.echo.2016.01.011',
  },
  'ase-rv': {
    label: 'ASE Right Heart Guidelines (2010)',
    citation: 'Rudski LG, et al. Guidelines for the echocardiographic assessment of the right heart in adults: a report from the American Society of Echocardiography. J Am Soc Echocardiogr. 2010;23(7):685–713.',
    url: 'https://doi.org/10.1016/j.echo.2010.05.010',
  },
  'ase-aortic-stenosis': {
    label: 'EACVI/ASE Aortic Stenosis Update (2017)',
    citation: 'Baumgartner H, et al. Recommendations on the echocardiographic assessment of aortic valve stenosis: a focused update from the EACVI and ASE. J Am Soc Echocardiogr. 2017;30(4):372–392.',
    url: 'https://doi.org/10.1016/j.echo.2017.02.009',
  },
  'ase-pericardial': {
    label: 'ASE Pericardial Disease Imaging (2013)',
    citation: 'Klein AL, et al. American Society of Echocardiography clinical recommendations for multimodality cardiovascular imaging of patients with pericardial disease. J Am Soc Echocardiogr. 2013;26(9):965–1012.',
    url: 'https://doi.org/10.1016/j.echo.2013.06.023',
  },

  // ── Musculoskeletal ───────────────────────────────────────────────────────
  'aann-cts': {
    label: 'AANEM Neuromuscular US Guideline for CTS (2012)',
    citation: 'Cartwright MS, et al. Evidence-based guideline: neuromuscular ultrasound for the diagnosis of carpal tunnel syndrome. Muscle Nerve. 2012;46(2):287–293.',
    url: 'https://doi.org/10.1002/mus.23389',
  },
} satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;
export type CitedKind = 'measurement' | 'protocol' | 'calculator' | 'pathology';

// Used when an item has no specific entry below.
const CATEGORY_DEFAULTS: Record<string, SourceId[]> = {
  vascular: ['iac-vascular', 'aium-practice'],
  abdomen: ['aium-practice', 'acr-practice'],
  ob: ['aium-ob', 'aium-practice'],
  thyroid: ['acr-tirads', 'ata-2015'],
  cardiac: ['ase-chamber'],
  musculoskeletal: ['aium-practice', 'acr-practice'],
  msk: ['aium-practice', 'acr-practice'],
  superficial: ['aium-practice', 'acr-practice'],
  breast: ['acr-birads', 'aium-practice'],
  general: ['aium-practice', 'acr-practice'],
};

const SPECIFIC: Record<CitedKind, Record<string, SourceId[]>> = {
  measurement: {
    'aorta-diameter': ['svs-aaa', 'uspstf-aaa'],
    'carotid-imt': ['ase-carotid-imt'],
    'carotid-psv': ['sru-carotid', 'iac-vascular'],
    'carotid-ica-cca-ratio': ['sru-carotid'],
    'abi': ['aha-abi', 'acc-aha-pad'],
    'av-fistula-flow-volume': ['kdoqi-access', 'iac-vascular'],
    'gallbladder-wall': ['tokyo-2018', 'aium-practice'],
    'endometrium': ['sru-endometrium', 'aium-practice'],
    'uterus-postmenopausal': ['sru-endometrium', 'aium-practice'],
    'ovary-size': ['o-rads', 'aium-practice'],
    'ob-gest-sac': ['sru-early-pregnancy', 'aium-ob'],
    'ob-crl': ['robinson-crl', 'acog-dating'],
    'ob-nt': ['isuog-11-14', 'aium-ob'],
    'ob-bpd': ['hadlock-efw', 'aium-ob'],
    'ob-hc': ['hadlock-efw', 'aium-ob'],
    'ob-ac': ['hadlock-efw', 'aium-ob'],
    'ob-fl': ['hadlock-efw', 'aium-ob'],
    'ob-efw': ['hadlock-efw', 'smfm-fgr'],
    'amniotic-fluid': ['phelan-afi', 'aium-ob'],
    'cervical-length': ['acog-preterm', 'aium-ob'],
    'ob-mca-doppler': ['mari-mca'],
    'ob-umbilical-artery-doppler': ['smfm-fgr'],
    'ob-ductus-venosus': ['smfm-fgr'],
    'thyroid-nodule': ['acr-tirads', 'ata-2015'],
    'thyroid-lobe-volume': ['aium-practice', 'ata-2015'],
    'thyroid-isthmus': ['aium-practice', 'ata-2015'],
    'aortic-root': ['ase-chamber'],
    'lv-ef': ['ase-chamber'],
    'lv-dimensions': ['ase-chamber'],
    'wall-thickness-echo': ['ase-chamber'],
    'left-atrium-size': ['ase-chamber'],
    'ivc-diameter': ['ase-rv'],
    'rv-systolic-pressure': ['ase-rv'],
    'mitral-valve-inflow': ['ase-diastolic'],
    'aortic-valve-area': ['ase-aortic-stenosis'],
    'pericardial-effusion-size': ['ase-pericardial'],
    'median-nerve-csa': ['aann-cts'],
  },
  protocol: {
    'carotid-duplex': ['sru-carotid', 'iac-vascular'],
    'dvt-lower': ['sru-dvt', 'iac-vascular'],
    'ue-venous': ['iac-vascular', 'aium-practice'],
    'aorta-screening': ['svs-aaa', 'uspstf-aaa'],
    'ruo': ['aium-practice', 'acr-practice', 'tokyo-2018'],
    'ob-first-trimester': ['aium-ob', 'sru-early-pregnancy', 'isuog-11-14'],
    'thyroid-ultrasound': ['acr-tirads', 'ata-2015', 'aium-practice'],
    'echo-tte': ['ase-chamber', 'ase-diastolic'],
    'ue-arterial': ['iac-vascular', 'acc-aha-pad'],
    'vein-mapping': ['iac-vascular', 'kdoqi-access'],
    'av-fistula-graft': ['kdoqi-access', 'iac-vascular'],
    'pelvic-us': ['aium-practice', 'o-rads', 'sru-endometrium'],
    'tcd': ['tcd-standards'],
    'venous-reflux': ['svs-venous', 'iac-vascular'],
    'abi-psr': ['aha-abi', 'acc-aha-pad'],
    'renal-duplex': ['iac-vascular', 'aium-practice'],
    'breast-ultrasound': ['acr-birads', 'aium-practice'],
  },
  calculator: {
    'abi': ['aha-abi', 'acc-aha-pad'],
    'resistive-index': ['aium-practice'],
    'volume-ellipsoid': ['aium-practice'],
    'afi': ['phelan-afi', 'aium-ob'],
    'gestational-age-crl': ['robinson-crl', 'acog-dating'],
    'edd-lmp': ['acog-dating'],
    'thyroid-volume': ['aium-practice', 'ata-2015'],
    'psv-ratio': ['iac-vascular', 'acc-aha-pad'],
    'carotid-stenosis': ['sru-carotid'],
  },
  pathology: {
    'cholecystitis-acute': ['tokyo-2018', 'aium-practice'],
    'dvt-acute': ['sru-dvt'],
    'ovarian-cyst': ['o-rads'],
    'ovarian-torsion': ['o-rads', 'aium-practice'],
    'toa': ['o-rads', 'aium-practice'],
    'thyroid-cancer-papillary': ['acr-tirads', 'ata-2015'],
    'hashimoto-thyroiditis': ['ata-2015', 'aium-practice'],
    'graves-disease': ['ata-2015', 'aium-practice'],
    'parathyroid-adenoma': ['aium-practice', 'acr-practice'],
    'aaa': ['svs-aaa', 'uspstf-aaa'],
    'popliteal-aneurysm': ['iac-vascular', 'svs-aaa'],
    'placenta-previa': ['aium-ob'],
    'placenta-abruption': ['aium-ob'],
    'molar-pregnancy': ['aium-ob', 'sru-early-pregnancy'],
    'ectopic-pregnancy': ['sru-early-pregnancy', 'aium-ob'],
    'renal-cyst-bosniak': ['bosniak-2019'],
    'pad': ['acc-aha-pad', 'aha-abi'],
    'blue-toe-syndrome': ['acc-aha-pad', 'iac-vascular'],
    'chronic-venous-insufficiency': ['svs-venous', 'iac-vascular'],
    'pcos': ['pcos-2023'],
    'pericardial-effusion': ['ase-pericardial'],
    'aortic-stenosis-echo': ['ase-aortic-stenosis'],
    'lvh-diastolic-dysfunction': ['ase-diastolic', 'ase-chamber'],
    'carpal-tunnel-syndrome': ['aann-cts'],
    'hcc': ['acr-li-rads', 'aium-practice'],
    'cirrhosis': ['acr-li-rads', 'aium-practice'],
    'portal-hypertension': ['aium-practice', 'acr-li-rads'],
  },
};

export interface Citations {
  sources: Source[];
  furtherReading: { label: string; url: string };
}

/** The sources for one item, plus a Radiopaedia link on its topic. */
export function citationsFor(kind: CitedKind, id: string, category: string, name: string): Citations {
  const ids = SPECIFIC[kind][id] ?? CATEGORY_DEFAULTS[category] ?? CATEGORY_DEFAULTS.general;
  // "Common Bile Duct (CBD) Diameter" → "Common Bile Duct Diameter"
  const topic = name.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  return {
    sources: ids.map((s) => SOURCES[s]),
    furtherReading: {
      label: `Radiopaedia: ${topic}`,
      url: `https://radiopaedia.org/search?q=${encodeURIComponent(topic)}&scope=articles`,
    },
  };
}

/** Every source, alphabetised by label, for the /sources page. */
export function allSources(): Source[] {
  return Object.values(SOURCES).sort((a, b) => a.label.localeCompare(b.label));
}
