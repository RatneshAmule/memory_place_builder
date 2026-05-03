// ============================================================
// Map Utility Functions
// ============================================================

import type { Coordinates, Waypoint } from '@/types';

/** Predefined city routes with realistic coordinates for demo */
export const PREDEFINED_ROUTES: Record<
  string,
  {
    name: string;
    city: string;
    start: Coordinates;
    end: Coordinates;
    waypoints: Coordinates[];
    description: string;
  }
> = {
  campus: {
    name: 'University Campus',
    city: 'MIT Campus, Cambridge',
    start: { lat: 42.3601, lng: -71.0942 },
    end: { lat: 42.3592, lng: -71.0935 },
    waypoints: [
      { lat: 42.3601, lng: -71.0942 },
      { lat: 42.3598, lng: -71.0940 },
      { lat: 42.3596, lng: -71.0945 },
      { lat: 42.3594, lng: -71.0938 },
      { lat: 42.3592, lng: -71.0935 },
    ],
    description: 'Walk from the main gate through the campus to the library',
  },
  park: {
    name: 'Central Park Walk',
    city: 'New York City',
    start: { lat: 40.7851, lng: -73.9683 },
    end: { lat: 40.7644, lng: -73.9732 },
    waypoints: [
      { lat: 40.7851, lng: -73.9683 },
      { lat: 40.7812, lng: -73.9665 },
      { lat: 40.7768, lng: -73.9690 },
      { lat: 40.7730, lng: -73.9712 },
      { lat: 40.7690, lng: -73.9720 },
      { lat: 40.7644, lng: -73.9732 },
    ],
    description: 'Stroll from the north entrance to Bethesda Fountain',
  },
  market: {
    name: 'Market Street',
    city: 'San Francisco',
    start: { lat: 37.7749, lng: -122.4194 },
    end: { lat: 37.7940, lng: -122.3930 },
    waypoints: [
      { lat: 37.7749, lng: -122.4194 },
      { lat: 37.7780, lng: -122.4160 },
      { lat: 37.7810, lng: -122.4120 },
      { lat: 37.7840, lng: -122.4080 },
      { lat: 37.7870, lng: -122.4040 },
      { lat: 37.7900, lng: -122.4000 },
      { lat: 37.7940, lng: -122.3930 },
    ],
    description: 'Walk from the Embarcadero to the Ferry Building',
  },
  riverside: {
    name: 'Riverside Promenade',
    city: 'Paris',
    start: { lat: 48.8584, lng: 2.2945 },
    end: { lat: 48.8566, lng: 2.3522 },
    waypoints: [
      { lat: 48.8584, lng: 2.2945 },
      { lat: 48.8580, lng: 2.3000 },
      { lat: 48.8575, lng: 2.3080 },
      { lat: 48.8570, lng: 2.3180 },
      { lat: 48.8568, lng: 2.3280 },
      { lat: 48.8566, lng: 2.3522 },
    ],
    description: 'Walk along the Seine from the Eiffel Tower to Notre-Dame',
  },
  heritage: {
    name: 'Heritage Walk',
    city: 'Jaipur, India',
    start: { lat: 26.9239, lng: 75.8267 },
    end: { lat: 26.9525, lng: 75.8513 },
    waypoints: [
      { lat: 26.9239, lng: 75.8267 },
      { lat: 26.9280, lng: 75.8300 },
      { lat: 26.9330, lng: 75.8340 },
      { lat: 26.9380, lng: 75.8380 },
      { lat: 26.9430, lng: 75.8420 },
      { lat: 26.9480, lng: 75.8470 },
      { lat: 26.9525, lng: 75.8513 },
    ],
    description: 'Walk through the Pink City from Hawa Mahal to Amber Fort',
  },
  techpark: {
    name: 'Tech Corridor',
    city: 'Bangalore, India',
    start: { lat: 12.9716, lng: 77.5946 },
    end: { lat: 12.9719, lng: 77.6411 },
    waypoints: [
      { lat: 12.9716, lng: 77.5946 },
      { lat: 12.9730, lng: 77.6020 },
      { lat: 12.9740, lng: 77.6120 },
      { lat: 12.9750, lng: 77.6220 },
      { lat: 12.9750, lng: 77.6320 },
      { lat: 12.9730, lng: 77.6380 },
      { lat: 12.9719, lng: 77.6411 },
    ],
    description: 'Walk through Bangalore tech corridor from MG Road to Whitefield',
  },
};

/**
 * Distributes memory points evenly along a route's waypoints.
 * If there are more memory points than waypoints, it interpolates positions.
 */
export function distributePointsAlongRoute(
  memoryCount: number,
  waypoints: Coordinates[]
): Coordinates[] {
  if (waypoints.length === 0) {
    throw new Error('Cannot distribute points: no waypoints provided');
  }

  const points: Coordinates[] = [];

  for (let i = 0; i < memoryCount; i++) {
    const progress = waypoints.length <= 1 ? 0 : i / (memoryCount - 1);
    const segmentFloat = progress * (waypoints.length - 1);
    const segmentIndex = Math.min(Math.floor(segmentFloat), waypoints.length - 2);
    const segmentProgress = segmentFloat - segmentIndex;

    const start = waypoints[segmentIndex];
    const end = waypoints[Math.min(segmentIndex + 1, waypoints.length - 1)];

    // Slight perpendicular offset to prevent exact overlap
    const offset = (Math.sin(i * 2.39996) * 0.0003); // Golden angle spread
    const perpLat = offset;
    const perpLng = offset * 1.2;

    points.push({
      lat: start.lat + (end.lat - start.lat) * segmentProgress + perpLat,
      lng: start.lng + (end.lng - start.lng) * segmentProgress + perpLng,
    });
  }

  return points;
}

/**
 * Interpolates additional waypoints between existing ones to create a smoother route.
 */
export function interpolateWaypoints(
  waypoints: Coordinates[],
  density: number = 3
): Coordinates[] {
  if (waypoints.length < 2) return waypoints;

  const result: Coordinates[] = [waypoints[0]];

  for (let i = 0; i < waypoints.length - 1; i++) {
    const start = waypoints[i];
    const end = waypoints[i + 1];

    for (let j = 1; j <= density; j++) {
      const t = j / (density + 1);
      result.push({
        lat: start.lat + (end.lat - start.lat) * t,
        lng: start.lng + (end.lng - start.lng) * t,
      });
    }
  }

  result.push(waypoints[waypoints.length - 1]);
  return result;
}

/**
 * Calculates the distance between two coordinates in meters using Haversine formula.
 */
export function haversineDistance(a: Coordinates, b: Coordinates): number {
  const R = 6371000; // Earth's radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;

  return Math.round(R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

/**
 * Returns the bounding box for a set of coordinates for map fitting.
 */
export function getBoundingBox(coords: Coordinates[]): {
  south: number;
  west: number;
  north: number;
  east: number;
} {
  const lats = coords.map((c) => c.lat);
  const lngs = coords.map((c) => c.lng);
  return {
    south: Math.min(...lats) - 0.002,
    west: Math.min(...lngs) - 0.002,
    north: Math.max(...lats) + 0.002,
    east: Math.max(...lngs) + 0.002,
  };
}
