import { hasContractKeys, isContractArray, isContractObject } from './colonization-contract-validation';
import type { GeographicGeometry, GeographicPolygonCoordinates,
  GeographicRing } from './colonization-geometry.model';
import { locateInRing, ringSegments, segmentsTouch } from './colonization-geometry-math';
import { validateGeographicRing } from './colonization-geometry-ring.validation';
import { rejectPieceOverlaps } from './colonization-geometry-sweep';

function ringsTouch(a: GeographicRing, b: GeographicRing): boolean {
  return ringSegments(a).some(left => ringSegments(b).some(right => segmentsTouch(left, right)));
}

function validatePiece(value: unknown): asserts value is GeographicPolygonCoordinates {
  if (!isContractArray(value) || value.length === 0) throw new Error('Polygon requires an exterior');
  value.forEach(validateGeographicRing);
  const rings = value as readonly GeographicRing[];
  const exterior = rings[0], holes = rings.slice(1);
  for (const hole of holes) {
    if (ringsTouch(exterior, hole) || hole.some(point => locateInRing(point, exterior) !== 1)) {
      throw new Error('Hole must be strictly inside exterior without crossing or touching');
    }
  }
  for (let i = 0; i < holes.length; i += 1) {
    for (let j = i + 1; j < holes.length; j += 1) {
      if (ringsTouch(holes[i], holes[j]) || locateInRing(holes[i][0], holes[j]) !== -1
        || locateInRing(holes[j][0], holes[i]) !== -1) {
        throw new Error('Holes overlap, nest or touch');
      }
    }
  }
}

export function validateGeographicGeometry(value: unknown): asserts value is GeographicGeometry {
  if (!isContractObject(value) || !hasContractKeys(value, ['type', 'coordinates'])) {
    throw new Error('Geometry requires a plain Polygon/MultiPolygon object');
  }
  if (value['type'] === 'Polygon') {
    validatePiece(value['coordinates']);
  } else if (value['type'] === 'MultiPolygon') {
    const pieces = value['coordinates'];
    if (!isContractArray(pieces) || pieces.length === 0) throw new Error('MultiPolygon requires pieces');
    pieces.forEach(validatePiece);
    rejectPieceOverlaps(pieces as readonly GeographicPolygonCoordinates[]);
  } else {
    throw new Error('Only planar Polygon/MultiPolygon geometry supported');
  }
}