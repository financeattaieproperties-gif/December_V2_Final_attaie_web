import type { ProjectUnit } from './dbService';


export interface FloorGroup {
  floor: number;
  label: string;
  elevationMeters: number | null;
  bandTopPct: number;
  bandHeightPct: number;
  units: ProjectUnit[];
  totalUnits: number;
  availableUnits: number;
  reservedUnits: number;
  soldUnits: number;
  startingPriceUsd: number;
  status: 'available' | 'limited' | 'reserved' | 'sold';
}

export interface RoomHotspot {
  id: string;
  nameEn: string;
  nameFa: string;
  areaSqm: number;
  dimensions: string;
  xPct: number;
  yPct: number;
  orientation: string;
  finishSpec: string;
  structuralNote: string;
}

export interface UnitPlansResult {
  technicalPlan: string;
  furnishedPlan: string;
  legendImg?: string;
  masterplanImg?: string;
}

/**
 * Resolves high-resolution 2D Technical Blueprint and 3D Furnished Plan URLs
 * for any project unit, honoring admin uploads as well as matched project blueprints.
 */
export function resolveUnitPlans(
  unit?: Partial<ProjectUnit> | null,
  project?: {
    id?: number | string;
    image_url?: string | null;
    masterplan_image?: string | null;
  } | null
): UnitPlansResult {
  // Check for admin-specified technical plan URL directly or via encoded tag
  let technicalPlan = unit?.technical_plan_url || '';
  if (!technicalPlan && unit?.description) {
    technicalPlan = unit.description.match(/\[TECHNICAL_PLAN:\s*([^\]]+)\]/)?.[1]?.trim() || '';
  }
  // Photos and generic sample images are not evidence of an apartment floor plan.
  const furnishedPlan = unit?.description?.match(/\[FURNISHED_PLAN:\s*([^\]]+)\]/)?.[1]?.trim() || '';
  return { technicalPlan, furnishedPlan, masterplanImg: project?.masterplan_image || undefined };

}

/**
 * Builds dynamic floor groups from real project units entered by the admin,
 * or gracefully generates proportional floors if units are not yet assigned.
 */
export function buildFloorGroups(
  units: ProjectUnit[],
  projectId?: number | string,
  totalUnitsHint?: number
): FloorGroup[] {
  // Collect distinct floor numbers from units
  const floorMap = new Map<number, ProjectUnit[]>();

  units.forEach((u) => {
    if (u.floor === null || !Number.isFinite(u.floor)) return;
    const f = Number(u.floor);
    if (!floorMap.has(f)) {
      floorMap.set(f, []);
    }
    floorMap.get(f)!.push(u);
  });

  // If units have defined floors, use those
  let floorNumbers = Array.from(floorMap.keys()).sort((a, b) => b - a);

  // If no floors found in units, derive clean proportional floors
  // Empty records do not establish a floor count or inventory.
  if (floorNumbers.length === 0) return [];

  const numFloors = floorNumbers.length;
  const topMarginPct = 9;
  const bottomMarginPct = 16;
  const availableHeightPct = 100 - topMarginPct - bottomMarginPct;

  // Calculate clean band height and spacing
  const rawBandHeight = availableHeightPct / Math.max(1, numFloors);
  const bandHeightPct = Math.max(3.8, Math.min(6.5, rawBandHeight * 0.86));
  const spacingPct =
    numFloors > 1
      ? (availableHeightPct - numFloors * bandHeightPct) / (numFloors - 1)
      : 0;

  return floorNumbers.map((floorNum, idx) => {
    const floorUnits = floorMap.get(floorNum) || [];
    const available = floorUnits.filter((u) => u.status === 'available').length;
    const reserved = floorUnits.filter((u) => u.status === 'reserved').length;
    const sold = floorUnits.filter((u) => u.status === 'sold').length;

    const totalUnits = floorUnits.length;
    const availableUnits = available;
    const reservedUnits = reserved;
    const soldUnits = sold;

    let status: FloorGroup['status'] = 'available';
    if (availableUnits === 0 && reservedUnits > 0) status = 'reserved';
    else if (availableUnits === 0) status = 'sold';
    else if (availableUnits <= 1 && totalUnits > 1) status = 'limited';

    const prices = floorUnits.filter(unit => unit.currency === 'USD').map(unit => unit.price).filter((price): price is number => price !== null && Number.isFinite(price));
    const minPrice = prices.length ? Math.min(...prices) : 0;

    const elevationMeters = null;
    const bandTopPct = Number((topMarginPct + idx * (bandHeightPct + spacingPct)).toFixed(2));

    const label = 'Level ' + String(floorNum).padStart(2, '0');

    return {
      floor: floorNum,
      label,
      elevationMeters,
      bandTopPct,
      bandHeightPct,
      units: floorUnits,
      totalUnits,
      availableUnits,
      reservedUnits,
      soldUnits,
      startingPriceUsd: minPrice,
      status,
    };
  });
}

/**
 * Generates interactive room hotspot pins for a selected unit plan
 */
export function getUnitRooms(unit?: Partial<ProjectUnit> | null): RoomHotspot[] {
  // Inventory records do not contain measured rooms or verified finish specifications.
  // Keep this interface available for future published room data without inventing it.
  return [];
}
