import type { ComponentType } from 'react'
import { Bed, Chair, Desk, FinishPanel, FlushPlate, LEDMirror, Nightstand, OvalMirror, RomanBlind, Shower, TowelRadiator, Towels, Vanity, WC, Wardrobe } from './bedBath'
import { Fridge, KitchenDecor, KitchenRun, Peninsula, Stool } from './kitchen'
import { Armchair, Basket, CoatHooks, CoffeeTable, Console, FloorLamp, Frame, Nothing, Pendant, Plant, Rug, Sofa, TVWall } from './living'
import { BistroTable, Planter, RattanChair, StringLights } from './outdoor'

/** Furniture registry. `type` strings in layout data resolve here. Drop in a GLB-backed component to replace any item. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const furnitureRegistry: Record<string, ComponentType<any>> = {
  Sofa, TVWall, CoffeeTable, Rug, Plant, FloorLamp, Armchair, Frame, Pendant, CoatHooks, Console, Basket, Nothing,
  KitchenRun, Peninsula, Fridge, Stool, KitchenDecor,
  Bed, Nightstand, Desk, Chair, OvalMirror, Wardrobe, RomanBlind,
  FinishPanel, Shower, Vanity, LEDMirror, WC, FlushPlate, TowelRadiator, Towels,
  BistroTable, RattanChair, Planter, StringLights,
}

/** Components whose props carry absolute plan coordinates; rendered at the layout origin. */
export const ABSOLUTE = new Set(['Shower', 'StringLights'])
