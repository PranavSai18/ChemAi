import { useEffect, useRef, useState, useCallback } from 'react';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Library } from 'lucide-react';
import './MoleculeExplorer.css';

// Font constant — used in canvas ctx.font so it is defined in one place
const SG = '"Space Grotesk", sans-serif';

// Preload Space Grotesk so canvas draws always use it (not a system fallback)
async function ensureFontLoaded() {
  try {
    await Promise.all([
      document.fonts.load(`700 36px ${SG}`),
    ]);
  } catch { /* network issues — fall back silently */ }
}

// ─── Molecule Data ────────────────────────────────────────────────────────────

interface AtomDef { pos: [number, number, number]; color: string; size: number; label: string; type: 'O' | 'H' | 'C' | 'N' | 'Na' | 'Cl' | 'other'; info: AtomInfo; }
interface BondDef { from: [number, number, number]; to: [number, number, number]; double?: boolean; }
interface MoleculeDef { atoms: AtomDef[]; bonds: BondDef[]; }
interface AtomInfo { name: string; symbol: string; type: string; details: string; }

const ATOM_COLORS: Record<string, string> = {
  O:   '#ef4444', H:   '#dbeafe', C:   '#8b9bb4',
  N:   '#3b82f6', Na:  '#fbbf24', Cl:  '#4ade80', other: '#a78bfa',
};

// ─── Molecule-specific Atom Info Definitions ───────────────────────────────────

// 1. Water (H2O)
const WATER_O_INFO: AtomInfo = {
  name: 'Oxygen (Water)',
  symbol: 'O',
  type: 'Nonmetal',
  details: 'Oxygen in water has a partial negative charge due to its high electronegativity, pulling electrons away from hydrogen.'
};
const WATER_H_INFO: AtomInfo = {
  name: 'Hydrogen (Water)',
  symbol: 'H',
  type: 'Nonmetal',
  details: 'Hydrogen in water has a partial positive charge. This polarity allows water molecules to form hydrogen bonds with each other.'
};

// 2. Carbon Dioxide (CO2)
const CO2_C_INFO: AtomInfo = {
  name: 'Carbon (Carbon Dioxide)',
  symbol: 'C',
  type: 'Nonmetal',
  details: 'Carbon in CO2 forms double covalent bonds with two oxygen atoms, achieving a stable octet in a linear, non-polar geometry.'
};
const CO2_O_INFO: AtomInfo = {
  name: 'Oxygen (Carbon Dioxide)',
  symbol: 'O',
  type: 'Nonmetal',
  details: 'Oxygen in carbon dioxide is double-bonded to carbon. Despite the polar bonds, the linear shape makes the overall molecule non-polar.'
};

// 3. Methane (CH4)
const METHANE_C_INFO: AtomInfo = {
  name: 'Carbon (Methane)',
  symbol: 'C',
  type: 'Nonmetal',
  details: 'Carbon in methane is sp3 hybridized, forming four symmetric covalent bonds to hydrogen in a perfect tetrahedral geometry.'
};
const METHANE_H_INFO: AtomInfo = {
  name: 'Hydrogen (Methane)',
  symbol: 'H',
  type: 'Nonmetal',
  details: 'Hydrogen in methane forms a highly stable, nearly non-polar covalent bond with carbon, making methane an organic gas.'
};

// 4. Ammonia (NH3)
const AMMONIA_N_INFO: AtomInfo = {
  name: 'Nitrogen (Ammonia)',
  symbol: 'N',
  type: 'Nonmetal',
  details: 'Nitrogen in ammonia has a lone pair of electrons on top, repelling the three N-H bonds to form a trigonal pyramidal shape.'
};
const AMMONIA_H_INFO: AtomInfo = {
  name: 'Hydrogen (Ammonia)',
  symbol: 'H',
  type: 'Nonmetal',
  details: 'Hydrogen in ammonia shares a polar covalent bond with nitrogen, making the molecule basic (alkaline) and highly soluble in water.'
};

// 5. Oxygen Gas (O2)
const OXYGEN_O_INFO: AtomInfo = {
  name: 'Oxygen (Oxygen Gas)',
  symbol: 'O',
  type: 'Nonmetal',
  details: 'Oxygen in O2 gas shares a strong double covalent bond with the other oxygen atom, completing their valence shells.'
};

// 6. Acetic Acid (CH3COOH)
const ACETIC_C_METHYL_INFO: AtomInfo = {
  name: 'Carbon (Methyl Group)',
  symbol: 'C',
  type: 'Nonmetal',
  details: 'This methyl carbon is sp3 hybridized, bonded to three hydrogen atoms and the adjacent carboxyl carbon.'
};
const ACETIC_C_CARBOXYL_INFO: AtomInfo = {
  name: 'Carbon (Carboxyl Group)',
  symbol: 'C',
  type: 'Nonmetal',
  details: 'This carbonyl carbon is double-bonded to one oxygen and single-bonded to another, forming the acidic carboxyl group.'
};
const ACETIC_O_DOUBLE_INFO: AtomInfo = {
  name: 'Oxygen (Carbonyl)',
  symbol: 'O',
  type: 'Nonmetal',
  details: 'This oxygen forms a polar double bond with carbon, creating a carbonyl group that contributes to the molecule\'s reactivity.'
};
const ACETIC_O_SINGLE_INFO: AtomInfo = {
  name: 'Oxygen (Hydroxyl)',
  symbol: 'O',
  type: 'Nonmetal',
  details: 'This oxygen is single-bonded to the carbonyl carbon and to the acidic hydrogen, forming a polar hydroxyl link.'
};
const ACETIC_H_ACIDIC_INFO: AtomInfo = {
  name: 'Hydrogen (Acidic)',
  symbol: 'H',
  type: 'Nonmetal',
  details: 'This acidic hydrogen can easily dissociate in water, giving vinegar its characteristic sour taste and low pH.'
};
const ACETIC_H_METHYL_INFO: AtomInfo = {
  name: 'Hydrogen (Methyl)',
  symbol: 'H',
  type: 'Nonmetal',
  details: 'These hydrogens are covalently bonded to the methyl carbon, forming stable, non-acidic C-H bonds that do not dissociate.'
};

// 7. Ethanol (C2H5OH)
const ETHANOL_C_METHYL_INFO: AtomInfo = {
  name: 'Carbon (Methyl Group)',
  symbol: 'C',
  type: 'Nonmetal',
  details: 'This carbon is part of the non-polar methyl group (-CH3) at the tail of the ethanol molecule.'
};
const ETHANOL_C_METHYLENE_INFO: AtomInfo = {
  name: 'Carbon (Methylene Group)',
  symbol: 'C',
  type: 'Nonmetal',
  details: 'This methylene carbon (-CH2-) connects the non-polar ethyl chain to the highly polar hydroxyl group.'
};
const ETHANOL_O_INFO: AtomInfo = {
  name: 'Oxygen (Hydroxyl)',
  symbol: 'O',
  type: 'Nonmetal',
  details: 'This oxygen is part of the hydroxyl group (-OH), making ethanol polar and enabling it to mix with water.'
};
const ETHANOL_H_HYDROXYL_INFO: AtomInfo = {
  name: 'Hydrogen (Hydroxyl)',
  symbol: 'H',
  type: 'Nonmetal',
  details: 'This hydrogen is bonded to oxygen, forming the alcohol group. It participates in hydrogen bonding with water.'
};
const ETHANOL_H_ETHYL_INFO: AtomInfo = {
  name: 'Hydrogen (Ethyl Chain)',
  symbol: 'H',
  type: 'Nonmetal',
  details: 'These hydrogens are part of the non-polar ethyl group, bonded securely to the two carbon atoms.'
};

// 8. Sodium Chloride (NaCl)
const NACL_NA_INFO: AtomInfo = {
  name: 'Sodium Cation (Na+)',
  symbol: 'Na+',
  type: 'Alkali Metal',
  details: 'Sodium exists as a positively charged cation (Na+), having lost one electron to chlorine to achieve a stable octet.'
};
const NACL_CL_INFO: AtomInfo = {
  name: 'Chloride Anion (Cl-)',
  symbol: 'Cl-',
  type: 'Halogen',
  details: 'Chlorine exists as a negatively charged anion (Cl-), having gained an electron from sodium to form an ionic salt lattice.'
};

function mkAtom(pos: [number,number,number], type: AtomDef['type'], size: number, info: AtomInfo): AtomDef {
  return { pos, color: ATOM_COLORS[type] ?? ATOM_COLORS.other, size, label: type, type, info };
}

const MOLECULES: Record<string, MoleculeDef> = {
  water: {
    atoms: [
      mkAtom([0, 0, 0], 'O', 0.8, WATER_O_INFO),
      mkAtom([-0.96, -0.7, 0], 'H', 0.5, WATER_H_INFO),
      mkAtom([0.96, -0.7, 0], 'H', 0.5, WATER_H_INFO),
    ],
    bonds: [
      { from: [0, 0, 0], to: [-0.96, -0.7, 0] },
      { from: [0, 0, 0], to: [0.96, -0.7, 0] },
    ]
  },
  co2: {
    atoms: [
      mkAtom([0, 0, 0], 'C', 0.8, CO2_C_INFO),
      mkAtom([-2.0, 0, 0], 'O', 0.8, CO2_O_INFO),
      mkAtom([2.0, 0, 0], 'O', 0.8, CO2_O_INFO),
    ],
    bonds: [
      { from: [0, 0, 0], to: [-2.0, 0, 0], double: true },
      { from: [0, 0, 0], to: [2.0, 0, 0], double: true },
    ]
  },
  methane: {
    atoms: [
      mkAtom([0, 0, 0], 'C', 0.8, METHANE_C_INFO),
      mkAtom([0, 1.09, 0], 'H', 0.5, METHANE_H_INFO),
      mkAtom([1.02, -0.36, 0], 'H', 0.5, METHANE_H_INFO),
      mkAtom([-0.51, -0.36, -0.89], 'H', 0.5, METHANE_H_INFO),
      mkAtom([-0.51, -0.36, 0.89], 'H', 0.5, METHANE_H_INFO),
    ],
    bonds: [
      { from: [0, 0, 0], to: [0, 1.09, 0] },
      { from: [0, 0, 0], to: [1.02, -0.36, 0] },
      { from: [0, 0, 0], to: [-0.51, -0.36, -0.89] },
      { from: [0, 0, 0], to: [-0.51, -0.36, 0.89] },
    ]
  },
  ammonia: {
    atoms: [
      mkAtom([0, 0.3, 0], 'N', 0.8, AMMONIA_N_INFO),
      mkAtom([0, -0.5, 0.94], 'H', 0.5, AMMONIA_H_INFO),
      mkAtom([0.81, -0.5, -0.47], 'H', 0.5, AMMONIA_H_INFO),
      mkAtom([-0.81, -0.5, -0.47], 'H', 0.5, AMMONIA_H_INFO),
    ],
    bonds: [
      { from: [0, 0.3, 0], to: [0, -0.5, 0.94] },
      { from: [0, 0.3, 0], to: [0.81, -0.5, -0.47] },
      { from: [0, 0.3, 0], to: [-0.81, -0.5, -0.47] },
    ]
  },
  oxygen: {
    atoms: [
      mkAtom([-0.6, 0, 0], 'O', 0.8, OXYGEN_O_INFO),
      mkAtom([0.6, 0, 0], 'O', 0.8, OXYGEN_O_INFO),
    ],
    bonds: [{ from: [-0.6, 0, 0], to: [0.6, 0, 0], double: true }]
  },
  acetic_acid: {
    atoms: [
      mkAtom([-1.2, 0, 0], 'C', 0.8, ACETIC_C_METHYL_INFO),
      mkAtom([0.2, 0, 0], 'C', 0.8, ACETIC_C_CARBOXYL_INFO),
      mkAtom([0.8, 1.0, 0], 'O', 0.8, ACETIC_O_DOUBLE_INFO),
      mkAtom([0.8, -1.0, 0], 'O', 0.8, ACETIC_O_SINGLE_INFO),
      mkAtom([1.7, -1.0, 0], 'H', 0.5, ACETIC_H_ACIDIC_INFO),
      mkAtom([-1.5, 0.9, 0], 'H', 0.5, ACETIC_H_METHYL_INFO),
      mkAtom([-1.5, -0.5, 0.8], 'H', 0.5, ACETIC_H_METHYL_INFO),
      mkAtom([-1.5, -0.5, -0.8], 'H', 0.5, ACETIC_H_METHYL_INFO),
    ],
    bonds: [
      { from: [-1.2, 0, 0], to: [0.2, 0, 0] },
      { from: [0.2, 0, 0], to: [0.8, 1.0, 0], double: true },
      { from: [0.2, 0, 0], to: [0.8, -1.0, 0] },
      { from: [0.8, -1.0, 0], to: [1.7, -1.0, 0] },
      { from: [-1.2, 0, 0], to: [-1.5, 0.9, 0] },
      { from: [-1.2, 0, 0], to: [-1.5, -0.5, 0.8] },
      { from: [-1.2, 0, 0], to: [-1.5, -0.5, -0.8] },
    ]
  },
  ethanol: {
    atoms: [
      mkAtom([-1.2, 0, 0], 'C', 0.8, ETHANOL_C_METHYL_INFO),
      mkAtom([0, 0.5, 0], 'C', 0.8, ETHANOL_C_METHYLENE_INFO),
      mkAtom([1.2, -0.2, 0], 'O', 0.8, ETHANOL_O_INFO),
      mkAtom([1.8, 0.4, 0], 'H', 0.5, ETHANOL_H_HYDROXYL_INFO),
      mkAtom([-0.2, 1.2, 0.6], 'H', 0.5, ETHANOL_H_ETHYL_INFO),
      mkAtom([-0.2, 1.2, -0.6], 'H', 0.5, ETHANOL_H_ETHYL_INFO),
      mkAtom([-2.2, 0.3, 0], 'H', 0.5, ETHANOL_H_ETHYL_INFO),
      mkAtom([-1.2, -0.7, 0.6], 'H', 0.5, ETHANOL_H_ETHYL_INFO),
      mkAtom([-1.2, -0.7, -0.6], 'H', 0.5, ETHANOL_H_ETHYL_INFO),
    ],
    bonds: [
      { from: [-1.2, 0, 0], to: [0, 0.5, 0] },
      { from: [0, 0.5, 0], to: [1.2, -0.2, 0] },
      { from: [1.2, -0.2, 0], to: [1.8, 0.4, 0] },
      { from: [0, 0.5, 0], to: [-0.2, 1.2, 0.6] },
      { from: [0, 0.5, 0], to: [-0.2, 1.2, -0.6] },
      { from: [-1.2, 0, 0], to: [-2.2, 0.3, 0] },
      { from: [-1.2, 0, 0], to: [-1.2, -0.7, 0.6] },
      { from: [-1.2, 0, 0], to: [-1.2, -0.7, -0.6] },
    ]
  },
  nacl: {
    atoms: [
      mkAtom([-0.8, -0.8, -0.8], 'Na', 0.7, NACL_NA_INFO),
      mkAtom([0.8, -0.8, -0.8], 'Cl', 0.8, NACL_CL_INFO),
      mkAtom([-0.8, 0.8, -0.8], 'Cl', 0.8, NACL_CL_INFO),
      mkAtom([0.8, 0.8, -0.8], 'Na', 0.7, NACL_NA_INFO),
      mkAtom([-0.8, -0.8, 0.8], 'Cl', 0.8, NACL_CL_INFO),
      mkAtom([0.8, -0.8, 0.8], 'Na', 0.7, NACL_NA_INFO),
      mkAtom([-0.8, 0.8, 0.8], 'Na', 0.7, NACL_NA_INFO),
      mkAtom([0.8, 0.8, 0.8], 'Cl', 0.8, NACL_CL_INFO),
    ],
    bonds: [
      { from: [-0.8, -0.8, -0.8], to: [0.8, -0.8, -0.8] },
      { from: [-0.8, 0.8, -0.8], to: [0.8, 0.8, -0.8] },
      { from: [-0.8, -0.8, 0.8], to: [0.8, -0.8, 0.8] },
      { from: [-0.8, 0.8, 0.8], to: [0.8, 0.8, 0.8] },
      { from: [-0.8, -0.8, -0.8], to: [-0.8, 0.8, -0.8] },
      { from: [0.8, -0.8, -0.8], to: [0.8, 0.8, -0.8] },
      { from: [-0.8, -0.8, 0.8], to: [-0.8, 0.8, 0.8] },
      { from: [0.8, -0.8, 0.8], to: [0.8, 0.8, 0.8] },
      { from: [-0.8, -0.8, -0.8], to: [-0.8, -0.8, 0.8] },
      { from: [0.8, -0.8, -0.8], to: [0.8, -0.8, 0.8] },
      { from: [-0.8, 0.8, -0.8], to: [-0.8, 0.8, 0.8] },
      { from: [0.8, 0.8, -0.8], to: [0.8, 0.8, 0.8] },
    ]
  },
  bf3: {
    atoms: [
      mkAtom([0, 0, 0], 'other', 0.8, { name: 'Boron', symbol: 'B', type: 'Metalloid', details: 'Trigonal planar center.' }),
      mkAtom([0, 1.4, 0], 'other', 0.7, { name: 'Fluorine', symbol: 'F', type: 'Halogen', details: 'F atom' }),
      mkAtom([1.21, -0.7, 0], 'other', 0.7, { name: 'Fluorine', symbol: 'F', type: 'Halogen', details: 'F atom' }),
      mkAtom([-1.21, -0.7, 0], 'other', 0.7, { name: 'Fluorine', symbol: 'F', type: 'Halogen', details: 'F atom' }),
    ],
    bonds: [
      { from: [0, 0, 0], to: [0, 1.4, 0] },
      { from: [0, 0, 0], to: [1.21, -0.7, 0] },
      { from: [0, 0, 0], to: [-1.21, -0.7, 0] },
    ]
  },
  pcl5: {
    atoms: [
      mkAtom([0, 0, 0], 'other', 0.9, { name: 'Phosphorus', symbol: 'P', type: 'Nonmetal', details: 'Trigonal bipyramidal.' }),
      mkAtom([0, 1.8, 0], 'Cl', 0.8, { name: 'Chlorine', symbol: 'Cl', type: 'Halogen', details: 'Axial' }),
      mkAtom([0, -1.8, 0], 'Cl', 0.8, { name: 'Chlorine', symbol: 'Cl', type: 'Halogen', details: 'Axial' }),
      mkAtom([1.6, 0, 0], 'Cl', 0.8, { name: 'Chlorine', symbol: 'Cl', type: 'Halogen', details: 'Equatorial' }),
      mkAtom([-0.8, 0, 1.38], 'Cl', 0.8, { name: 'Chlorine', symbol: 'Cl', type: 'Halogen', details: 'Equatorial' }),
      mkAtom([-0.8, 0, -1.38], 'Cl', 0.8, { name: 'Chlorine', symbol: 'Cl', type: 'Halogen', details: 'Equatorial' }),
    ],
    bonds: [
      { from: [0, 0, 0], to: [0, 1.8, 0] },
      { from: [0, 0, 0], to: [0, -1.8, 0] },
      { from: [0, 0, 0], to: [1.6, 0, 0] },
      { from: [0, 0, 0], to: [-0.8, 0, 1.38] },
      { from: [0, 0, 0], to: [-0.8, 0, -1.38] },
    ]
  },
  sf6: {
    atoms: [
      mkAtom([0, 0, 0], 'other', 0.9, { name: 'Sulfur', symbol: 'S', type: 'Nonmetal', details: 'Octahedral center' }),
      mkAtom([1.6, 0, 0], 'other', 0.7, { name: 'Fluorine', symbol: 'F', type: 'Halogen', details: 'F' }),
      mkAtom([-1.6, 0, 0], 'other', 0.7, { name: 'Fluorine', symbol: 'F', type: 'Halogen', details: 'F' }),
      mkAtom([0, 1.6, 0], 'other', 0.7, { name: 'Fluorine', symbol: 'F', type: 'Halogen', details: 'F' }),
      mkAtom([0, -1.6, 0], 'other', 0.7, { name: 'Fluorine', symbol: 'F', type: 'Halogen', details: 'F' }),
      mkAtom([0, 0, 1.6], 'other', 0.7, { name: 'Fluorine', symbol: 'F', type: 'Halogen', details: 'F' }),
      mkAtom([0, 0, -1.6], 'other', 0.7, { name: 'Fluorine', symbol: 'F', type: 'Halogen', details: 'F' }),
    ],
    bonds: [
      { from: [0, 0, 0], to: [1.6, 0, 0] },
      { from: [0, 0, 0], to: [-1.6, 0, 0] },
      { from: [0, 0, 0], to: [0, 1.6, 0] },
      { from: [0, 0, 0], to: [0, -1.6, 0] },
      { from: [0, 0, 0], to: [0, 0, 1.6] },
      { from: [0, 0, 0], to: [0, 0, -1.6] },
    ]
  },
  c2h4: {
    atoms: [
      mkAtom([-0.7, 0, 0], 'C', 0.8, { name: 'Carbon', symbol: 'C', type: 'Nonmetal', details: 'Planar double bond' }),
      mkAtom([0.7, 0, 0], 'C', 0.8, { name: 'Carbon', symbol: 'C', type: 'Nonmetal', details: 'Planar double bond' }),
      mkAtom([-1.3, 0.9, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
      mkAtom([-1.3, -0.9, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
      mkAtom([1.3, 0.9, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
      mkAtom([1.3, -0.9, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
    ],
    bonds: [
      { from: [-0.7, 0, 0], to: [0.7, 0, 0], double: true },
      { from: [-0.7, 0, 0], to: [-1.3, 0.9, 0] },
      { from: [-0.7, 0, 0], to: [-1.3, -0.9, 0] },
      { from: [0.7, 0, 0], to: [1.3, 0.9, 0] },
      { from: [0.7, 0, 0], to: [1.3, -0.9, 0] },
    ]
  },
  c2h2: {
    atoms: [
      mkAtom([-0.6, 0, 0], 'C', 0.8, { name: 'Carbon', symbol: 'C', type: 'Nonmetal', details: 'Triple bond' }),
      mkAtom([0.6, 0, 0], 'C', 0.8, { name: 'Carbon', symbol: 'C', type: 'Nonmetal', details: 'Triple bond' }),
      mkAtom([-1.6, 0, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
      mkAtom([1.6, 0, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
    ],
    bonds: [
      { from: [-0.6, 0, 0], to: [0.6, 0, 0], double: true },
      { from: [-0.6, 0, 0], to: [-1.6, 0, 0] },
      { from: [0.6, 0, 0], to: [1.6, 0, 0] },
    ]
  },
  benzene: {
    atoms: [
      mkAtom([0, 1.4, 0], 'C', 0.8, { name: 'Carbon', symbol: 'C', type: 'Nonmetal', details: 'Ring' }),
      mkAtom([1.21, 0.7, 0], 'C', 0.8, { name: 'Carbon', symbol: 'C', type: 'Nonmetal', details: 'Ring' }),
      mkAtom([1.21, -0.7, 0], 'C', 0.8, { name: 'Carbon', symbol: 'C', type: 'Nonmetal', details: 'Ring' }),
      mkAtom([0, -1.4, 0], 'C', 0.8, { name: 'Carbon', symbol: 'C', type: 'Nonmetal', details: 'Ring' }),
      mkAtom([-1.21, -0.7, 0], 'C', 0.8, { name: 'Carbon', symbol: 'C', type: 'Nonmetal', details: 'Ring' }),
      mkAtom([-1.21, 0.7, 0], 'C', 0.8, { name: 'Carbon', symbol: 'C', type: 'Nonmetal', details: 'Ring' }),
      mkAtom([0, 2.4, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
      mkAtom([2.08, 1.2, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
      mkAtom([2.08, -1.2, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
      mkAtom([0, -2.4, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
      mkAtom([-2.08, -1.2, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
      mkAtom([-2.08, 1.2, 0], 'H', 0.5, { name: 'Hydrogen', symbol: 'H', type: 'Nonmetal', details: 'H' }),
    ],
    bonds: [
      { from: [0, 1.4, 0], to: [1.21, 0.7, 0], double: true },
      { from: [1.21, 0.7, 0], to: [1.21, -0.7, 0] },
      { from: [1.21, -0.7, 0], to: [0, -1.4, 0], double: true },
      { from: [0, -1.4, 0], to: [-1.21, -0.7, 0] },
      { from: [-1.21, -0.7, 0], to: [-1.21, 0.7, 0], double: true },
      { from: [-1.21, 0.7, 0], to: [0, 1.4, 0] },
      { from: [0, 1.4, 0], to: [0, 2.4, 0] },
      { from: [1.21, 0.7, 0], to: [2.08, 1.2, 0] },
      { from: [1.21, -0.7, 0], to: [2.08, -1.2, 0] },
      { from: [0, -1.4, 0], to: [0, -2.4, 0] },
      { from: [-1.21, -0.7, 0], to: [-2.08, -1.2, 0] },
      { from: [-1.21, 0.7, 0], to: [-2.08, 1.2, 0] },
    ]
  }
};

const MOLECULES_LIST = [
  { id: 'water',       name: 'Water (H₂O)' },
  { id: 'co2',         name: 'Carbon Dioxide (CO₂)' },
  { id: 'methane',     name: 'Methane (CH₄)' },
  { id: 'ammonia',     name: 'Ammonia (NH₃)' },
  { id: 'oxygen',      name: 'Oxygen Gas (O₂)' },
  { id: 'acetic_acid', name: 'Acetic Acid / Vinegar (CH₃COOH)' },
  { id: 'ethanol',     name: 'Ethanol / Alcohol (C₂H₅OH)' },
  { id: 'bf3',         name: 'Boron Trifluoride (BF₃)' },
  { id: 'pcl5',        name: 'Phosphorus Pentachloride (PCl₅)' },
  { id: 'sf6',         name: 'Sulfur Hexafluoride (SF₆)' },
  { id: 'c2h4',        name: 'Ethylene (C₂H₄)' },
  { id: 'c2h2',        name: 'Acetylene (C₂H₂)' },
  { id: 'benzene',     name: 'Benzene (C₆H₆)' },
  { id: 'nacl',        name: 'Table Salt Lattice (NaCl)' },
];

// ─── Glow Texture ─────────────────────────────────────────────────────────────

// Pre-generate glow textures using hex colors → rgba manually
function makeGlowTex(r: number, g: number, b: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size/2,size/2, 0, size/2,size/2, size/2);
  grad.addColorStop(0,   `rgba(${r},${g},${b},1)`);
  grad.addColorStop(0.35,`rgba(${r},${g},${b},0.5)`);
  grad.addColorStop(1,   `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,size,size);
  return new THREE.CanvasTexture(canvas);
}

const GLOW_TEXTURES: Record<string, THREE.CanvasTexture> = {
  O:     makeGlowTex(239, 68,  68),
  H:     makeGlowTex(219, 234, 254),
  C:     makeGlowTex(139, 155, 180),
  N:     makeGlowTex(59,  130, 246),
  Na:    makeGlowTex(251, 191, 36),
  Cl:    makeGlowTex(74,  222, 128),
  other: makeGlowTex(167, 139, 250),
};

// ─── Three.js Scene Builder ────────────────────────────────────────────────────

function disposeHierarchy(node: THREE.Object3D) {
  node.traverse(child => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Sprite) {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    }
  });
}

function buildScene(def: MoleculeDef) {
  const group = new THREE.Group();

  // — Atoms —
  const atomMeshes: { 
    mesh: THREE.Mesh; type: AtomDef['type']; info: AtomInfo; 
    targetPos: THREE.Vector3; startPos: THREE.Vector3; 
    sprite: THREE.Sprite; labelSprite: THREE.Sprite;
    size: number;
  }[] = [];

  def.atoms.forEach(atom => {
    // Optimization: Reduced sphere segments from 64x64 to 32x32 to drastically cut vertex count
    const geo = new THREE.SphereGeometry(atom.size * 1.5, 32, 32); 
    
    // Optimization: Switched from computationally expensive MeshPhysicalMaterial (with transmission/clearcoat)
    // to a highly performant MeshStandardMaterial, retaining the glossy look.
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(atom.color),
      roughness: 0.15,
      metalness: 0.3,
      envMapIntensity: 1.0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    
    const targetPos = new THREE.Vector3(...atom.pos);
    const startPos = new THREE.Vector3(
      (Math.random() - 0.5) * 30,
      (Math.random() - 0.5) * 30,
      (Math.random() - 0.5) * 30
    );

    mesh.position.copy(startPos);
    mesh.castShadow = true;
    group.add(mesh);

    // Glow sprite
    const glowTex = GLOW_TEXTURES[atom.type] ?? GLOW_TEXTURES.other;
    const spriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.setScalar(atom.size * 3.5);
    sprite.position.copy(startPos);
    group.add(sprite);

    // Label Sprite
    const lc = document.createElement('canvas');
    lc.width = 128; lc.height = 128;
    const lx = lc.getContext('2d')!;

    const isO  = atom.type === 'O';
    const isH  = atom.type === 'H';
    const isN  = atom.type === 'N';
    const labelColor = isO  ? '#ff5555'
                     : isH  ? '#ddeeff'
                     : isN  ? '#66aaff'
                     : atom.type === 'Na'  ? '#ffd966'
                     : atom.type === 'Cl'  ? '#66ee88'
                     : atom.type === 'C'   ? '#cccccc'
                     : '#ddbbff';
    const glowColor  = isO  ? '#ff0000'
                     : isH  ? '#88bbff'
                     : isN  ? '#3366ff'
                     : '#888888';

    const cx = 64, cy = 64, radius = 34;
    lx.beginPath();
    lx.arc(cx, cy, radius, 0, Math.PI * 2);
    lx.closePath();
    lx.fillStyle = 'rgba(5, 8, 20, 0.85)';
    lx.fill();

    lx.shadowColor = glowColor;
    lx.shadowBlur  = 12;
    lx.strokeStyle = labelColor;
    lx.lineWidth   = 4;
    lx.stroke();

    lx.font         = `700 36px ${SG}`;
    lx.textAlign    = 'center';
    lx.textBaseline = 'middle';
    lx.fillStyle    = labelColor;
    lx.shadowColor  = glowColor;
    lx.shadowBlur   = 16;
    lx.fillText(atom.label, cx, cy + 1);
    lx.shadowBlur   = 0;
    lx.fillText(atom.label, cx, cy + 1);

    const labelTex = new THREE.CanvasTexture(lc);
    const labelMat = new THREE.SpriteMaterial({
      map: labelTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const labelSprite = new THREE.Sprite(labelMat);
    const baseScale = atom.size * 1.5 + 0.7;
    labelSprite.scale.set(baseScale * 0.7, baseScale * 0.7, 1);
    labelSprite.position.copy(startPos);
    labelSprite.renderOrder = 999;
    group.add(labelSprite);

    atomMeshes.push({ mesh, type: atom.type, info: atom.info, targetPos, startPos, sprite, labelSprite, size: atom.size });
  });

  // — Bonds —
  const bondMeshes: { mesh: THREE.Mesh; targetScale: number }[] = [];
  // Optimization: Switched bond material to standard
  const bondMat = new THREE.MeshStandardMaterial({
    color: '#b0c4de',
    metalness: 0.5,
    roughness: 0.3,
  });
  // Optimization: Reduced cylinder segments from 16 to 12
  const bondGeo = new THREE.CylinderGeometry(0.12, 0.12, 1, 12);

  def.bonds.forEach(bond => {
    const from = new THREE.Vector3(...bond.from);
    const to = new THREE.Vector3(...bond.to);
    const distance = from.distanceTo(to);
    const mid = from.clone().lerp(to, 0.5);

    const makeCylinder = (offset: THREE.Vector3) => {
      const bMesh = new THREE.Mesh(bondGeo, bondMat);
      bMesh.position.copy(mid).add(offset);
      bMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      bMesh.scale.set(1, 0.001, 1);
      bMesh.castShadow = true;
      group.add(bMesh);
      bondMeshes.push({ mesh: bMesh, targetScale: distance });
    };

    if (bond.double) {
      // Create two parallel cylinders for a double bond
      const dir = to.clone().sub(from).normalize();
      // compute a perpendicular vector
      let up = new THREE.Vector3(0, 1, 0);
      if (Math.abs(dir.y) > 0.9) up.set(1, 0, 0);
      const perp = new THREE.Vector3().crossVectors(dir, up).normalize().multiplyScalar(0.2);
      
      makeCylinder(perp);
      makeCylinder(perp.clone().negate());
    } else {
      makeCylinder(new THREE.Vector3(0,0,0));
    }
  });

  return { group, atomMeshes, bondMeshes };
}

// ─── StarField ─────────────────────────────────────────────────────────────────
function buildStarfield(): THREE.Points {
  const count = 800;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i*3]   = (Math.random() - 0.5) * 80;
    pos[i*3+1] = (Math.random() - 0.5) * 80;
    pos[i*3+2] = (Math.random() - 0.5) * 80;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: '#ffffff',
    size: 0.07,
    transparent: true,
    opacity: 0.85,
    sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

// ─── ThreeCanvas Component ─────────────────────────────────────────────────────

interface ThreeCanvasProps {
  molId: string;
  onSelectAtom: (info: AtomInfo | null) => void;
}

function ThreeCanvas({ molId, onSelectAtom }: ThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    moleculeGroup: THREE.Group;
    atomMeshes: { mesh: THREE.Mesh; type: AtomDef['type']; info: AtomInfo; targetPos: THREE.Vector3; startPos: THREE.Vector3; sprite: THREE.Sprite; labelSprite: THREE.Sprite; size: number }[];
    bondMeshes: { mesh: THREE.Mesh; targetScale: number }[];
    keyLight: THREE.DirectionalLight;
    raf: number;
    // drag/inertia
    isDragging: boolean;
    lastX: number; lastY: number;
    velX: number; velY: number;
    // clock
    clock: THREE.Clock;
    assembleProgress: number;
  } | null>(null);

  const molIdRef = useRef(molId);
  const onSelectRef = useRef(onSelectAtom);
  useEffect(() => { onSelectRef.current = onSelectAtom; }, [onSelectAtom]);

  const initScene = useCallback((container: HTMLDivElement) => {
    const w = container.clientWidth;
    const h = container.clientHeight;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // Scene + background
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#020818');
    scene.fog = new THREE.FogExp2('#020818', 0.018);

    // Camera
    const camera = new THREE.PerspectiveCamera(50, w/h, 0.1, 300);
    camera.position.set(0, 0, 7);

    // ── Lights ──
    const ambientLight = new THREE.AmbientLight('#1a1a3e', 1.0);
    scene.add(ambientLight);

    // Optimization: PointLight shadows are extremely expensive (6 render passes per frame).
    // Switched to a DirectionalLight which uses only 1 render pass.
    const keyLight = new THREE.DirectionalLight('#4466ff', 3.0);
    keyLight.position.set(8, 6, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512); // Reduced from 1024 to save texture memory/bandwidth
    scene.add(keyLight);

    // Rim light (magenta)
    const rimLight = new THREE.DirectionalLight('#ff00cc', 1.5);
    rimLight.position.set(-8, 4, -6);
    scene.add(rimLight);

    // Fill light (cyan)
    const fillLight = new THREE.DirectionalLight('#00ffee', 1.0);
    fillLight.position.set(0, -8, 5);
    scene.add(fillLight);

    // ── Stars ──
    scene.add(buildStarfield());

    // ── Molecule ──
    const def = MOLECULES[molIdRef.current] ?? MOLECULES.water;
    const { group, atomMeshes, bondMeshes } = buildScene(def);
    scene.add(group);

    // ── Env map (basic) ──
    // Note: Generating PMREM dynamically is slightly slow on mount, but fine once cached.
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
    } catch (err) {
      console.warn('Failed to load RoomEnvironment:', err);
    }

    const clock = new THREE.Clock();

    const state = {
      renderer, scene, camera,
      moleculeGroup: group,
      atomMeshes,
      bondMeshes,
      keyLight,
      raf: 0,
      isDragging: false,
      lastX: 0, lastY: 0,
      velX: 0, velY: 0,
      assembleProgress: 1, // 1 means fully assembled for initial render
      clock,
    };
    stateRef.current = state;
    
    // ── Animation loop ──
    const animate = () => {
      state.raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const mol = state.moleculeGroup;

      // Assembly animation easing
      state.assembleProgress += (1 - state.assembleProgress) * 0.05;

      // Animate atoms into positions
      state.atomMeshes.forEach(a => {
        // Cubic easing out
        const p = 1 - Math.pow(1 - state.assembleProgress, 3);
        a.mesh.position.lerpVectors(a.startPos, a.targetPos, p);
        a.sprite.position.copy(a.mesh.position);
        a.labelSprite.position.set(a.mesh.position.x, a.mesh.position.y + (a.size * 1.5) + 0.35, a.mesh.position.z);
      });

      // Animate bonds growing
      state.bondMeshes.forEach(b => {
        const p = Math.max(0, state.assembleProgress * 1.2 - 0.2); // slight delay
        b.mesh.scale.y = 0.001 + p * b.targetScale;
      });

      // Floating animation
      mol.position.y = Math.sin(t * (Math.PI / 4)) * 0.5;

      // Constant base auto-rotation
      if (!state.isDragging) {
        mol.rotation.y += 0.01;
        mol.rotation.x += 0.003;
        
        state.velX *= 0.92;
        state.velY *= 0.92;
      }
      mol.rotation.y += state.velX;
      mol.rotation.x += state.velY;

      // Orbiting keyLight
      keyLight.position.x = Math.sin(t * 0.4) * 10;
      keyLight.position.z = Math.cos(t * 0.4) * 10;
      keyLight.position.y = Math.sin(t * 0.25) * 6 + 4;

      renderer.render(scene, camera);
    };
    animate();
  }, []);

  // Rebuild molecule group when molId changes
  const rebuildMolecule = useCallback((id: string) => {
    const s = stateRef.current;
    if (!s) return;
    
    // Destroy previous completely
    if (s.moleculeGroup) {
      s.scene.remove(s.moleculeGroup);
      disposeHierarchy(s.moleculeGroup);
    }
    
    // Build fresh geometry
    const def = MOLECULES[id] ?? MOLECULES.water;
    const { group, atomMeshes, bondMeshes } = buildScene(def);
    
    s.scene.add(group);
    s.moleculeGroup = group;
    s.atomMeshes = atomMeshes;
    s.bondMeshes = bondMeshes;
    
    s.moleculeGroup.rotation.set(0, 0, 0);
    s.velX = 0; s.velY = 0;
    
    // Start assembly from 0
    s.assembleProgress = 0;
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    // Wait for Space Grotesk to be ready before building the scene —
    // canvas ctx.font silently falls back to system sans-serif if the
    // font isn't loaded yet, so we must gate on it.
    ensureFontLoaded().then(() => initScene(container));

    // Resize
    const onResize = () => {
      const s = stateRef.current;
      if (!s || !container) return;
      const w = container.clientWidth, h = container.clientHeight;
      s.camera.aspect = w / h;
      s.camera.updateProjectionMatrix();
      s.renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Drag vs Click prevention coordinates
    let startX = 0;
    let startY = 0;

    // Mouse drag
    const onMouseDown = (e: MouseEvent) => {
      const s = stateRef.current; if (!s) return;
      s.isDragging = true;
      s.lastX = e.clientX; s.lastY = e.clientY;
      startX = e.clientX;
      startY = e.clientY;
    };
    const onMouseMove = (e: MouseEvent) => {
      const s = stateRef.current; if (!s || !s.isDragging) return;
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      s.velX = dx * 0.006;
      s.velY = dy * 0.006;
      s.lastX = e.clientX; s.lastY = e.clientY;
    };
    const onMouseUp = () => { const s = stateRef.current; if (s) s.isDragging = false; };

    // Touch drag
    const onTouchStart = (e: TouchEvent) => {
      const s = stateRef.current; if (!s) return;
      s.isDragging = true;
      s.lastX = e.touches[0].clientX; s.lastY = e.touches[0].clientY;
      if (e.touches.length > 0) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      const s = stateRef.current; if (!s || !s.isDragging) return;
      const dx = e.touches[0].clientX - s.lastX;
      const dy = e.touches[0].clientY - s.lastY;
      s.velX = dx * 0.006;
      s.velY = dy * 0.006;
      s.lastX = e.touches[0].clientX; s.lastY = e.touches[0].clientY;
    };
    const onTouchEnd = () => { const s = stateRef.current; if (s) s.isDragging = false; };

    // Scroll/wheel zoom
    const onWheel = (e: WheelEvent) => {
      const s = stateRef.current; if (!s) return;
      s.camera.position.z = Math.max(3, Math.min(15, s.camera.position.z + e.deltaY * 0.01));
    };

    // Raycaster click for atom selection
    const raycaster = new THREE.Raycaster();
    const onClick = (e: MouseEvent) => {
      const s = stateRef.current; if (!s) return;

      // Prevent selecting atoms on drag release
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 8) return;

      const rect = container.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width)  * 2 - 1,
       -((e.clientY - rect.top)  / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, s.camera);
      const meshes = s.atomMeshes.map(a => a.mesh);
      const hits = raycaster.intersectObjects(meshes);
      if (hits.length > 0) {
        const hitMesh = hits[0].object as THREE.Mesh;
        const found = s.atomMeshes.find(a => a.mesh === hitMesh);
        if (found) onSelectRef.current(found.info);
      }
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('touchstart', onTouchStart);
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onTouchEnd);
    container.addEventListener('wheel', onWheel, { passive: true });
    container.addEventListener('click', onClick);

    return () => {
      const s = stateRef.current;
      if (s) {
        cancelAnimationFrame(s.raf);
        s.renderer.dispose();
        if (container.contains(s.renderer.domElement)) {
          container.removeChild(s.renderer.domElement);
        }
      }
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('mousedown', onMouseDown);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('click', onClick);
    };
  }, [initScene]);

  useEffect(() => {
    molIdRef.current = molId;
    rebuildMolecule(molId);
  }, [molId, rebuildMolecule]);

  return <div ref={mountRef} style={{ width: '100%', height: '100%' }} />;
}

// ─── Main Component ────────────────────────────────────────────────────────────

export function MoleculeExplorer() {
  const [activeMolId, setActiveMolId]   = useState(() => {
    return localStorage.getItem('chemai_active_mol_id') || 'water';
  });
  const [selectedAtom, setSelectedAtom] = useState<AtomInfo | null>(null);
  const [isAiLoading, setIsAiLoading]   = useState(false);

  useEffect(() => {
    const handleStateChange = () => {
      const saved = localStorage.getItem('chemai_active_mol_id');
      if (saved) setActiveMolId(saved);
    };
    window.addEventListener('chemai_state_change', handleStateChange);
    return () => window.removeEventListener('chemai_state_change', handleStateChange);
  }, []);

  const activeMol = MOLECULES_LIST.find(m => m.id === activeMolId) || MOLECULES_LIST[0];

  const handleSelectAtom = useCallback((info: AtomInfo | null) => {
    setSelectedAtom(null);
    setIsAiLoading(true);
    setTimeout(() => {
      setSelectedAtom(info);
      setIsAiLoading(false);
    }, 600);
  }, []);

  const switchMolecule = (id: string) => {
    setActiveMolId(id);
    localStorage.setItem('chemai_active_mol_id', id);
    setSelectedAtom(null);
  };

  return (
    <div className="module-container explorer-layout">

      {/* Molecule Selection Sidebar */}
      <div className="mol-sidebar glass-panel">
        <div className="sidebar-header">
          <Library size={20} className="sidebar-icon" />
          <h3>Molecule Library</h3>
        </div>
        <div className="mol-list">
          {MOLECULES_LIST.map(mol => (
            <button
              key={mol.id}
              className={`mol-select-btn ${activeMolId === mol.id ? 'active' : ''}`}
              onClick={() => switchMolecule(mol.id)}
            >
              {mol.name}
            </button>
          ))}
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="canvas-container glass-panel" style={{ background: '#020818', position: 'relative' }}>
        {/* Three.js canvas fills the whole container */}
        <div style={{ position: 'absolute', inset: 0 }}>
          <ThreeCanvas molId={activeMolId} onSelectAtom={handleSelectAtom} />
        </div>

        {/* Molecule name — always on top */}
        <div className="mol-title-overlay" style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', right: '1.5rem', zIndex: 20, pointerEvents: 'none' }}>
          <h2 style={{ fontSize: '1.6rem', margin: 0, color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,0.8)', letterSpacing: '-0.5px', wordWrap: 'break-word', maxWidth: '100%' }}>
            {activeMol.name}
          </h2>
          <p style={{ margin: '0.3rem 0 0', fontSize: '0.78rem', color: 'rgba(255,255,255,0.55)', letterSpacing: '0.03em', fontWeight: 400 }}>
            Drag to rotate · Scroll to zoom · Click atoms for info
          </p>
        </div>

        {/* Bottom hint */}
        <div className="controls-hint" style={{ zIndex: 20, fontWeight: 500 }}>
          Click individual atoms for structural insights
        </div>
      </div>

      {/* AI Analysis Panel */}
      <div className="ai-panel glass-panel">
        <div className="ai-header">
          <Bot className="ai-icon" />
          <h2>AI Analysis</h2>
        </div>

        <div className="ai-content">
          <AnimatePresence mode="wait">
            {isAiLoading && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="ai-loading"
              >
                <div className="typing-indicator">
                  <span></span><span></span><span></span>
                </div>
                <p>Analyzing atomic structure...</p>
              </motion.div>
            )}

            {!isAiLoading && selectedAtom && (
              <motion.div
                key="content"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="atom-info"
              >
                <div className="atom-header">
                  <div className="atom-symbol">{selectedAtom.symbol}</div>
                  <div>
                    <h3>{selectedAtom.name}</h3>
                    <span className="atom-badge">{selectedAtom.type}</span>
                  </div>
                </div>
                <p className="ai-explanation">{selectedAtom.details}</p>
              </motion.div>
            )}

            {!isAiLoading && !selectedAtom && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="empty-state"
              >
                <p>Select an atom in the 3D viewer to receive insights about its properties, bonds, and behavior in this specific molecule.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
