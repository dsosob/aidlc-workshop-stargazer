/**
 * SPEC § 7 mirror — TypeScript types matching the Pydantic models on the
 * backend. Keep this file synchronised with `backend/models/response.py`.
 */

export interface ObserveRequest {
  latitude: number;
  longitude: number;
  datetime_utc: string;
  bortle_class: number;
}

export interface VisibleStar {
  hip: number;
  ra: number;
  dec: number;
  mag: number;
  proper: string | null;
  con: string;
  alt: number;
  az: number;
}

export interface StarPoint {
  hip: number;
  alt: number;
  az: number;
}

export interface LinePairWithCoords {
  from: StarPoint;
  to: StarPoint;
}

export interface ConstellationOut {
  code: string;
  name_ko: string;
  score: number;
  visible_star_count: number;
  total_star_count: number;
  avg_altitude: number;
  line_pairs_with_coords: LinePairWithCoords[];
}

export interface SunInfo {
  sunset: string | null;
  sunrise: string | null;
  civil_twilight_end: string | null;
  astronomical_twilight_end: string | null;
  astronomical_twilight_start: string | null;
}

export interface MoonInfo {
  phase: number;
  illumination: number;
  phase_name: string;
  emoji: string;
}

export interface ObserveResponse {
  visible_stars: VisibleStar[];
  constellations: ConstellationOut[];
  top3: string[];
  sun: SunInfo;
  moon: MoonInfo;
  limiting_magnitude: number;
}

export interface Location {
  key: string;
  name: string;
  lat: number;
  lon: number;
  default_bortle: number;
}

export interface ConstellationStarSummary {
  hip: number;
  proper: string | null;
  bayer: string | null;
  mag: number;
}

export interface ConstellationDetailType {
  code: string;
  name_ko: string;
  name_en: string;
  name_la: string;
  myth: string;
  stars: ConstellationStarSummary[];
}
