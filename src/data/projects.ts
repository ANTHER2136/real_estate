import type { PropertyConfig } from '@/types/property'
import { ddsrHeights } from './property.config'

/** Project registry — one entry per builder project. Routes resolve `/project/:slug` from here. */
export const projects: Record<string, PropertyConfig> = {
  [ddsrHeights.project.slug]: ddsrHeights,
}
export const defaultProject = ddsrHeights
