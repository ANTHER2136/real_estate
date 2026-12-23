import type { InteriorLayout } from '@/types/interior'

/**
 * TYPE A — 1 BHK "Grey". PLAN-ONLY reconstruction.
 * The only evidence is the isometric plan-a; there are no eye-level renders. Furniture, finishes and
 * proportions are read off that single illustration (orientation normalised so the balcony faces the
 * facade). Everything here is PROVISIONAL and is labelled as such in the UI.
 */
const H = 2.75

export const typeA: InteriorLayout = {
  id: 'type-a',
  name: '1 BHK · Grey',
  size: [10.8, 8.6],
  wallHeight: H,
  fidelity: 'plan-only',
  outlook: 'S',
  note: 'Plan-only reconstruction from a single isometric illustration. No eye-level references were supplied for this layout.',
  rooms: [
    { id: 'bathroom', name: 'Bathroom', kind: 'bathroom', rect: [0, 0, 2.6, 2.8], floor: 'terrazzo', ceiling: true, blurb: 'Terrazzo shower corner, floating vanity and WC.', referenceAssetIds: ['plan-a'] },
    { id: 'hall', name: 'Entry Foyer', kind: 'hall', rect: [2.6, 0, 6.0, 2.8], floor: 'oak', ceiling: true, blurb: 'Foyer with console and coat hooks.', referenceAssetIds: ['plan-a'] },
    { id: 'living', name: 'Living Room', kind: 'living', rect: [0, 2.8, 6.0, 7.0], floor: 'oak', ceiling: true, blurb: 'Grey corner sofa facing a TV partition, balcony slider on the facade side.', referenceAssetIds: ['plan-a'] },
    { id: 'kitchen', name: 'Kitchen', kind: 'kitchen', rect: [6.0, 0, 10.8, 3.4], floor: 'tile-grey', ceiling: true, blurb: 'Island kitchen with three stools, oak uppers and a tall steel fridge.', referenceAssetIds: ['plan-a'] },
    { id: 'bedroom', name: 'Master Bedroom', kind: 'bedroom', rect: [6.0, 3.4, 10.8, 7.0], floor: 'oak', ceiling: true, blurb: 'White-and-navy bed, bedside lamps and a sliding wardrobe wall.', referenceAssetIds: ['plan-a'] },
    { id: 'balcony', name: 'Balcony', kind: 'balcony', rect: [0.4, 7.0, 4.4, 8.6], floor: 'deck', ceiling: true, blurb: 'Deck with a black bar railing, two chairs and string lights.', referenceAssetIds: ['plan-a'] },
  ],
  walls: [
    { id: 'w-west', from: [0, 0], to: [0, 7.0], thickness: 0.23, exterior: true, finish: ['stucco', 'paint'] },
    { id: 'n-a', from: [0, 0], to: [6.0, 0], thickness: 0.23, exterior: true, finish: ['stucco', 'paint'], openings: [{ kind: 'door-closed', at: 3.2, width: 1.0, head: 2.2 }] },
    { id: 'n-b', from: [6.0, 0], to: [10.8, 0], thickness: 0.23, exterior: true, finish: ['stucco', 'paint'] },
    { id: 'w-east', from: [10.8, 0], to: [10.8, 7.0], thickness: 0.23, exterior: true, finish: ['paint', 'stucco'], openings: [{ kind: 'window', at: 4.4, width: 1.5, sill: 0.95, head: 2.2 }] },
    { id: 's-a', from: [0, 7.0], to: [6.0, 7.0], thickness: 0.23, exterior: true, finish: ['paint', 'stucco'], openings: [{ kind: 'sliding', at: 0.6, width: 3.6, sill: 0, head: 2.4 }] },
    { id: 's-b', from: [6.0, 7.0], to: [10.8, 7.0], thickness: 0.23, exterior: true, finish: ['paint', 'stucco'], openings: [{ kind: 'window', at: 1.6, width: 1.7, sill: 0.95, head: 2.2 }] },
    { id: 'bath-e', from: [2.6, 0], to: [2.6, 2.8], thickness: 0.15, finish: ['tile-beige', 'paint'], openings: [{ kind: 'door', at: 1.55, width: 0.85, head: 2.1 }] },
    { id: 'tv-wall', from: [0, 2.8], to: [3.5, 2.8], thickness: 0.15, finish: ['tile-beige', 'paint'] },
    { id: 'k-part', from: [6.0, 0], to: [6.0, 3.4], thickness: 0.15, finish: ['paint', 'paint'], openings: [{ kind: 'archway', at: 0.25, width: 2.55, head: 2.25 }] },
    { id: 'bed-n', from: [6.0, 3.4], to: [10.8, 3.4], thickness: 0.15, finish: ['paint', 'paint'] },
    { id: 'bed-w', from: [6.0, 3.4], to: [6.0, 7.0], thickness: 0.15, finish: ['paint', 'paint'], openings: [{ kind: 'door', at: 0.5, width: 0.85, head: 2.1 }] },
    { id: 'rail-s', from: [0.4, 8.6], to: [4.4, 8.6], thickness: 0.05, railing: true, railStyle: 'bars', height: 1.05 },
    { id: 'rail-w', from: [0.4, 7.0], to: [0.4, 8.6], thickness: 0.05, railing: true, railStyle: 'bars', height: 1.05 },
    { id: 'rail-e', from: [4.4, 7.0], to: [4.4, 8.6], thickness: 0.05, railing: true, railStyle: 'bars', height: 1.05 },
  ],
  furniture: [
    // Living
    { id: 'rug', type: 'Rug', pos: [2.4, 4.7], props: { w: 2.8, d: 1.9, color: '#b5a68c' } },
    { id: 'sofa', type: 'Sofa', pos: [2.3, 5.5], rot: Math.PI, props: { length: 2.8, chaise: 'right', chaiseLen: 1.45, color: '#8e9096' }, blocks: [2.8, 0.95] },
    { id: 'coffee', type: 'CoffeeTable', pos: [2.4, 4.25], props: { r: 0.42, shape: 'rect', w: 1.05, d: 0.6 }, blocks: [1.05, 0.6] },
    { id: 'tv', type: 'TVWall', pos: [1.8, 3.1], rot: 0, props: { w: 1.6 }, blocks: [1.6, 0.45] },
    { id: 'armchair', type: 'Armchair', pos: [4.4, 3.6], rot: -2.3, props: { color: '#c9bfae' }, blocks: [0.8, 0.8] },
    { id: 'fig', type: 'Plant', pos: [0.55, 6.5], props: { kind: 'fiddle', h: 1.7, pot: '#d8cfc0' }, blocks: [0.5, 0.5] },
    { id: 'monstera', type: 'Plant', pos: [3.55, 3.25], props: { kind: 'monstera', h: 1.0, pot: '#d6cdbf' }, blocks: [0.45, 0.45] },
    { id: 'floor-lamp', type: 'FloorLamp', pos: [4.6, 3.3] },
    // Hall
    { id: 'hooks', type: 'CoatHooks', pos: [2.675, 0.6], rot: Math.PI / 2 },
    { id: 'console', type: 'Console', pos: [5.86, 1.0], rot: -Math.PI / 2, props: { w: 0.9 }, blocks: [0.9, 0.3] },
    // Kitchen
    { id: 'fridge', type: 'Fridge', pos: [6.5, 0.47], blocks: [0.7, 0.7] },
    { id: 'k-back', type: 'KitchenRun', pos: [6.85, 0.115], props: { items: [['cab', 0.6], ['oven', 0.6], ['cab', 0.6], ['sink', 0.8], ['cab', 0.6], ['cab', 0.635]], uppers: [['cab', 0.6], ['hood', 0.6], ['cab', 0.6], ['cab', 0.8], ['cab', 0.6], ['cab', 0.635]] }, blocks: [3.835, 0.6] },
    { id: 'island', type: 'Peninsula', pos: [7.2, 1.85], props: { len: 2.6, island: true }, blocks: [2.6, 0.9] },
    { id: 'stool-1', type: 'Stool', pos: [7.7, 2.95], rot: Math.PI, props: { seat: 'fabric' }, blocks: [0.4, 0.4] },
    { id: 'stool-2', type: 'Stool', pos: [8.35, 2.95], rot: Math.PI, props: { seat: 'fabric' }, blocks: [0.4, 0.4] },
    { id: 'stool-3', type: 'Stool', pos: [9.0, 2.95], rot: Math.PI, props: { seat: 'fabric' }, blocks: [0.4, 0.4] },
    { id: 'k-decor', type: 'KitchenDecor', pos: [6.85, 0.115], props: { pen: [1.65, 2.19] } },
    // Bedroom
    { id: 'rug-b', type: 'Rug', pos: [8.3, 5.0], props: { w: 2.6, d: 2.2, color: '#b8ad98' } },
    { id: 'bed', type: 'Bed', pos: [8.3, 4.55], rot: 0, props: { w: 1.7, l: 2.1, bedding: '#f1eee8', throwColor: '#2f3b57', head: '#cfc6b6' }, blocks: [1.8, 2.2] },
    { id: 'bs-w', type: 'Nightstand', pos: [7.1, 3.75], props: { lamp: 'fabric' }, blocks: [0.45, 0.4] },
    { id: 'bs-e', type: 'Nightstand', pos: [9.5, 3.75], props: { lamp: 'fabric' }, blocks: [0.45, 0.4] },
    { id: 'wardrobe', type: 'Wardrobe', pos: [10.37, 5.4], rot: -Math.PI / 2, props: { w: 2.4, d: 0.62, h: 2.45, panels: ['oak', 'oak', 'clear'] }, blocks: [2.4, 0.62] },
    { id: 'desk', type: 'Desk', pos: [8.3, 6.75], rot: Math.PI, props: { w: 1.2 }, blocks: [1.2, 0.5] },
    // Bathroom
    { id: 'p-t1', type: 'FinishPanel', pos: [0.115, 0.9], rot: Math.PI / 2, props: { w: 1.7, h: 2.5, mat: 'terrazzo' } },
    { id: 'shower', type: 'Shower', pos: [0.6, 0.8], props: { cornerX: 0.115, cornerZ: 0.115, glassX: 1.35, glassZ: 1.7, mirrorX: true }, blocks: [0, 0] },
    { id: 'sh-g', type: 'Nothing', pos: [0.75, 1.7], blocks: [1.3, 0.05] },
    { id: 'vanity', type: 'Vanity', pos: [1.5, 2.5], rot: Math.PI, props: { w: 0.85 }, blocks: [0.85, 0.5] },
    { id: 'wc', type: 'WC', pos: [2.1, 0.55], rot: -Math.PI / 2, blocks: [0.55, 0.4] },
    // Balcony
    { id: 'deck-table', type: 'BistroTable', pos: [2.4, 7.95], blocks: [0.65, 0.65] },
    { id: 'rattan-1', type: 'RattanChair', pos: [1.65, 7.95], rot: Math.PI / 2, blocks: [0.7, 0.7] },
    { id: 'rattan-2', type: 'RattanChair', pos: [3.15, 7.95], rot: -Math.PI / 2, blocks: [0.7, 0.7] },
    { id: 'bal-fig', type: 'Plant', pos: [0.85, 7.4], props: { kind: 'fiddle', h: 1.4, pot: '#d8cfc0' }, blocks: [0.5, 0.5] },
    { id: 'bal-shrub', type: 'Planter', pos: [4.05, 8.35], props: { w: 0.5, d: 0.4 }, blocks: [0.5, 0.4] },
    { id: 'string-lights', type: 'StringLights', pos: [0, 0], props: { from: [0.4, 8.6], to: [4.4, 8.6], y: 2.05, sag: 0.25, count: 14 } },
  ],
  stations: [
    { id: 's-hall', roomId: 'hall', label: 'Entry Foyer', pos: [3.7, 1.0], look: [3.2, 4.6], caption: 'Foyer opening onto the grey-sofa living room.' },
    { id: 's-living', roomId: 'living', label: 'Living Room', pos: [5.0, 6.3], look: [1.6, 3.6], caption: 'Corner sofa facing the TV partition; slider to the balcony behind you.' },
    { id: 's-kitchen', roomId: 'kitchen', label: 'Kitchen', pos: [6.55, 2.25], look: [8.4, 1.1], caption: 'Island kitchen with three stools.' },
    { id: 's-bedroom', roomId: 'bedroom', label: 'Master Bedroom', pos: [6.8, 6.1], look: [9.4, 4.1], caption: 'Bedroom with a sliding wardrobe wall and a study desk.' },
    { id: 's-bath', roomId: 'bathroom', label: 'Bathroom', pos: [1.9, 1.85], look: [0.5, 0.9], caption: 'Compact terrazzo bathroom.' },
    { id: 's-balcony', roomId: 'balcony', label: 'Balcony', pos: [2.4, 7.35], look: [2.4, 9.6], caption: 'Bar-railing balcony with seating.' },
  ],
  hotspots: [
    { id: 'h-living', label: 'Living', pos: [3.0, 1.9, 4.8], goto: 's-living' },
    { id: 'h-kitchen', label: 'Kitchen', pos: [8.3, 1.9, 1.2], goto: 's-kitchen' },
    { id: 'h-bed', label: 'Bedroom', pos: [8.3, 1.9, 5.2], goto: 's-bedroom' },
    { id: 'h-bath', label: 'Bathroom', pos: [1.3, 1.9, 1.4], goto: 's-bath' },
    { id: 'h-bal', label: 'Balcony', pos: [2.4, 1.9, 7.9], goto: 's-balcony' },
    { id: 'h-hall', label: 'Foyer', pos: [4.0, 1.9, 1.4], goto: 's-hall' },
  ],
  lights: [
    { kind: 'point', pos: [4.0, 2.55, 1.3], intensity: 5, distance: 6, color: '#ffe7c4' },
    { kind: 'point', pos: [2.6, 2.55, 4.8], intensity: 9, distance: 7, color: '#ffe3bd' },
    { kind: 'point', pos: [8.3, 2.5, 1.4], intensity: 8, distance: 6, color: '#ffe0b3' },
    { kind: 'point', pos: [8.3, 2.5, 5.2], intensity: 7, distance: 6, color: '#ffe4c2' },
    { kind: 'point', pos: [1.3, 2.5, 1.4], intensity: 5, distance: 4, color: '#fff1dd' },
    { kind: 'point', pos: [2.4, 2.5, 7.8], intensity: 3, distance: 5, color: '#ffe2b8' },
  ],
  spawn: { pos: [3.7, 1.0], look: [3.2, 4.6] },
}
