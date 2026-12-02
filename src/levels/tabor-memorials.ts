import { palette, sculpture } from './stone-sculpture'

// Dressed blocks and inset tablets distinguish the commissioned memorials from the summit figures.
function memorial(pose: 'staff' | 'sun' | 'empty') {
  const { section, chip, seam, head, finish } = sculpture(palette('#a6a297', '#787970', '#c1b397', '#56544b', '#696960'))
  section('scree', [[0, 0, 0, 0.60, 0.52], [0, 0.09, 0, 0.60, 0.52], [0, 0.13, 0, 0.49, 0.43]], 4)
  section('stone', [[0, 0.12, 0, 0.48, 0.43], [0, 0.49, 0, 0.48, 0.43]], 4)
  section('edge', [[0, 0.47, 0, 0.47, 0.42], [0, 0.52, 0, 0.55, 0.48], [0, 0.58, 0, 0.55, 0.48],
    [0, 0.62, 0, 0.46, 0.41]], 4)
  section('fault', [[0, 0.22, 0.303, 0.305, 0.022], [0, 0.40, 0.303, 0.305, 0.022]], 4)
  if (pose === 'empty') return finish()

  // The figures stand square to the path, commissioned poses rather than bodies caught mid-fall.
  if (pose === 'staff') {
    for (const x of [-0.13, 0.13]) {
      section('fold', [[x, 0.61, 0.027, 0.115, 0.141], [x, 0.74, -0.02, 0.102, 0.105], [x * 0.85, 1.22, -0.028, 0.124, 0.122]], 4)
    }
    section('stone', [[0, 0.97, -0.037, 0.24, 0.157], [0, 1.29, -0.05, 0.184, 0.116],
      [0, 1.70, -0.032, 0.255, 0.141], [0, 1.76, -0.03, 0.103, 0.089]], 6)
    section('edge', [[0, 0.61, 0.252, 0.036, 0.038], [0, 1.49, 0.252, 0.036, 0.038]], 4)
    chip('edge', [0, 1.50, 0.252], [0.070, 0.075, 0.059], 0.5)
    for (const side of [-1, 1]) {
      section('stone', [[side * 0.243, 1.68, -0.026, 0.110, 0.100], [side * 0.245, 1.42, 0.03, 0.078, 0.079],
        [side * 0.086, 1.39 + side * 0.035, 0.24, 0.060, 0.062], [0, 1.39 + side * 0.035, 0.252, 0.051, 0.053]], 4)
    }
    section('fold', [[0, 1.21, -0.05, 0.202, 0.13], [0, 1.28, -0.052, 0.199, 0.128]], 6)
  } else {
    section('fold', [[0, 0.61, -0.041, 0.29, 0.183], [0, 1.12, -0.077, 0.268, 0.158],
      [0, 1.69, -0.042, 0.273, 0.149], [0, 1.77, -0.035, 0.114, 0.096]], 6, 0.10)
    section('stone', [[0, 0.61, 0.007, 0.186, 0.153], [0, 1.20, 0.008, 0.164, 0.133],
      [0, 1.68, -0.037, 0.225, 0.140], [0, 1.77, -0.028, 0.101, 0.086]], 6)
    for (const side of [-1, 1]) {
      section('stone', [[side * 0.239, 1.672, -0.014, 0.098, 0.090], [side * 0.248, 1.39, 0.066, 0.076, 0.083],
        [side * 0.117, 1.377, 0.195, 0.058, 0.050]], 4)
    }
    chip('fold', [0, 1.43, 0.177], [0.154, 0.158, 0.073])
    chip('edge', [0, 1.43, 0.237], [0.095, 0.097, 0.032])
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * (0.25 + i * 0.5), x = Math.cos(a), y = Math.sin(a)
      seam('edge', [[0.071 * x, 1.43 + 0.071 * y, 0.244], [0.131 * x, 1.43 + 0.131 * y, 0.219]], 0.019)
    }
  }
  section('stone', [[0, 1.69, -0.027, 0.084, 0.077], [0, 1.85, -0.01, 0.063, 0.058]], 4)
  head([0, 1.895, 0.011], pose === 'staff' ? -0.08 : 0.09, 0, pose === 'staff')
  return finish()
}

export const staffMemorial = memorial('staff')
export const sunMemorial = memorial('sun')
export const emptyMemorialPlinth = memorial('empty')
