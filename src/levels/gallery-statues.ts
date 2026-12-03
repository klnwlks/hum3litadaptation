import { palette, sculpture } from './stone-sculpture'
import type { SculptureSection } from './stone-sculpture'

// A stepped, square museum plinth; all dimensions use the sculpture builder's local scale.
function plinth(section: SculptureSection, top: number) {
  section('scree', [[0, 0, 0, 0.74, 0.67], [0, 0.09, 0, 0.74, 0.67], [0, 0.13, 0, 0.64, 0.57]], 4)
  section('fold', [[0, 0.13, 0, 0.61, 0.55], [0, top - 0.09, 0, 0.60, 0.54]], 4)
  section('edge', [[0, top - 0.09, 0, 0.60, 0.54], [0, top - 0.05, 0, 0.71, 0.63],
    [0, top, 0, 0.71, 0.63]], 4)
}

function veil() {
  const { section, chip, finish } = sculpture(palette('#e4dfd6', '#817c83', '#f0e4d4', '#5e5559', '#a49b94'), 'marble')
  plinth(section, 0.42)
  // Four broad planes form the skirt. Offset the waist to make the front break diagonally.
  section('stone', [[0.07, 0.42, -0.10, 0.51, 0.31], [-0.10, 1.30, 0.06, 0.20, 0.17],
    [0.05, 1.78, 0.02, 0.32, 0.19], [0.08, 1.92, 0.04, 0.12, 0.12]], 4)
  section('fold', [[-0.23, 0.42, 0.10, 0.13, 0.12], [-0.14, 1.25, 0.19, 0.042, 0.039]], 3)
  section('edge', [[0.27, 0.42, 0.09, 0.16, 0.16], [-0.01, 1.37, 0.20, 0.063, 0.045]], 3)
  section('fold', [[-0.21, 1.77, 0.025, 0.115, 0.11], [-0.24, 1.50, 0.18, 0.086, 0.084],
    [0.11, 1.72, 0.25, 0.069, 0.063]], 3)
  section('stone', [[0.28, 1.76, 0.02, 0.11, 0.11], [0.34, 1.46, 0.06, 0.082, 0.073],
    [0.25, 1.19, 0.13, 0.05, 0.06]], 3)
  chip('edge', [0.11, 2.01, 0.13], [0.18, 0.22, 0.16], -0.35)
  section('fold', [[-0.06, 1.62, -0.09, 0.22, 0.10], [0.035, 2.11, -0.03, 0.24, 0.22],
    [0.07, 2.24, 0.015, 0.041, 0.052]], 4)
  return finish()
}

function owl() {
  const { section, finish } = sculpture(palette('#a09fa6', '#615e68', '#ccc6ba', '#45414b', '#87828b'), 'rock')
  plinth(section, 0.88)
  section('stone', [[0, 0.87, -0.08, 0.22, 0.23], [0, 1.39, 0.035, 0.39, 0.30],
    [0, 1.65, 0.01, 0.24, 0.21]], 5)
  section('stone', [[0, 1.50, 0.04, 0.25, 0.22], [0, 1.89, 0.06, 0.37, 0.29]], 4)
  for (const side of [-1, 1]) {
    section('fold', [[side * 0.20, 0.89, -0.24, 0.046, 0.051], [side * 0.39, 1.43, 0.01, 0.15, 0.19],
      [side * 0.22, 1.61, 0.005, 0.073, 0.11]], 3)
    section('stone', [[side * 0.22, 1.80, 0.04, 0.15, 0.142],
      [side * 0.29, 2.14, 0.01, 0.012, 0.012]], 3)
    section('edge', [[side * 0.14, 1.61, 0.24, 0.084, 0.04],
      [side * 0.18, 1.89, 0.225, 0.157, 0.085]], 3)
    section('fault', [[side * 0.13, 1.74, 0.30, 0.047, 0.013],
      [side * 0.15, 1.82, 0.30, 0.071, 0.013]], 3)
  }
  section('edge', [[0, 1.60, 0.29, 0.012, 0.014], [0, 1.79, 0.31, 0.078, 0.079]], 3)
  return finish()
}

function fragment() {
  const { section, chip, seam, finish } = sculpture(palette('#bf9677', '#835c47', '#dfbb94', '#613d2e', '#aa8569'), 'sandstone')
  plinth(section, 0.78)
  // The shoulder and jaw break into broad, slanted cuts instead of rounded contours.
  section('stone', [[0, 0.78, 0, 0.35, 0.23], [-0.13, 1.30, -0.025, 0.57, 0.29],
    [0.07, 1.45, 0.01, 0.13, 0.15]], 5)
  section('fold', [[-0.44, 1.05, 0.035, 0.09, 0.13],
    [-0.39, 1.30, 0.04, 0.22, 0.18]], 3)
  section('stone', [[0.02, 1.34, -0.015, 0.132, 0.14], [0.07, 1.65, 0.065, 0.121, 0.13]], 4)
  section('stone', [[0.08, 1.53, 0.112, 0.108, 0.11], [0.04, 1.82, 0.069, 0.25, 0.21],
    [-0.04, 2.08, -0.035, 0.175, 0.149]], 5)
  section('edge', [[0.12, 1.71, 0.275, 0.065, 0.043], [0.063, 1.86, 0.211, 0.038, 0.05]], 3)
  seam('fault', [[-0.08, 1.87, 0.214], [-0.018, 1.84, 0.244], [0.035, 1.86, 0.229]], 0.026)
  chip('fold', [0.125, 2.016, 0.073], [0.071, 0.076, 0.085], 0.6)
  section('edge', [[0.12, 0.86, 0.137, 0.068, 0.07], [-0.37, 1.29, 0.14, 0.127, 0.073]], 3)
  return finish()
}

export const veiledFigure = veil()
export const stoneOwl = owl()
export const portraitFragment = fragment()
