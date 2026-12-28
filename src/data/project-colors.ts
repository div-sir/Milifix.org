/** 每個作品的代表色：首頁資料夾與導覽列標籤共用。ink 在 fill 上的對比都超過 4.5:1。 */
export const PROJECT_COLORS = {
  shrineMap: { fill: '#a93a24', ink: '#fff' },
  konbini: { fill: '#f0b24a', ink: '#1c1408' },
  travel: { fill: '#1d4a5c', ink: '#fff' },
  burger: { fill: '#e8793a', ink: '#241005' },
  reports: { fill: '#e4d3b5', ink: '#2a1d0d' },
  ekispell: { fill: '#1f4d3d', ink: '#fff' },
  meridiel: { fill: '#232c40', ink: '#fff' },
  lumiveil: { fill: '#8fd9cf', ink: '#0c2624' },
  blog: { fill: '#dedad0', ink: '#16181d' },
  solilium: { fill: '#3a3c44', ink: '#fff' },
} as const;

export type ProjectColor = (typeof PROJECT_COLORS)[keyof typeof PROJECT_COLORS];
