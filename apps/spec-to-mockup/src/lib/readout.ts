import { ROI_EXAMPLE } from '../data/engagement.ts'

export type RoiPreview = {
  autonomousTasks: number
  unitCostUsd: number
  modelCostUsd: number
  laborValueUsd: number
  netUsd: number
  label: string
}

export function exampleRoi(
  autonomousTasks = ROI_EXAMPLE.autonomousTasks,
  unitCostUsd = ROI_EXAMPLE.unitCostUsd,
  modelCostUsd = ROI_EXAMPLE.modelCostUsd,
): RoiPreview {
  const laborValueUsd = autonomousTasks * unitCostUsd
  return {
    autonomousTasks,
    unitCostUsd,
    modelCostUsd,
    laborValueUsd,
    netUsd: laborValueUsd - modelCostUsd,
    label: 'example data, not a measured customer result',
  }
}

export function formatUsd(value: number): string {
  return `$${value.toLocaleString('en-US')}`
}
