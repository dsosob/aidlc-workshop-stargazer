import { create } from 'zustand';
import type {
  Location,
  ObserveResponse,
} from './types/api';
import { nowKstHHMM, todayKstYYYYMMDD } from './utils/time';

export interface InputState {
  locationKey: string | null;
  locationName: string;
  latitude: number;
  longitude: number;
  date: string; // YYYY-MM-DD (KST) — observation moment date
  time: string; // HH:MM (KST)
  bortle: number;
  /**
   * The "evening date" of the observation session — the date whose sunset
   * begins the night the user is observing. The TimeSlider locks its range
   * to this date's sunset/sunrise. When the slider crosses midnight, ``date``
   * advances but ``nightStartDate`` stays so the slider's bounds remain stable.
   */
  nightStartDate: string;
}

export interface AppState {
  input: InputState;
  lastResponse: ObserveResponse | null;
  locations: Location[];
  selectedCode: string | null;
  isLoading: boolean;
  errorMessage: string | null;

  setInput(patch: Partial<InputState>): void;
  setLocation(loc: Location): void;
  setLocations(list: Location[]): void;
  setNightDate(date: string): void;
  setResponse(r: ObserveResponse): void;
  selectConstellation(code: string | null): void;
  setError(msg: string | null): void;
  setLoading(b: boolean): void;
  dismissError(): void;
}

const TODAY = todayKstYYYYMMDD();

const DEFAULT_INPUT: InputState = {
  locationKey: 'seoul-gangnam',
  locationName: '서울 강남',
  latitude: 37.498,
  longitude: 127.028,
  date: TODAY,
  time: nowKstHHMM(),
  bortle: 8,
  nightStartDate: TODAY,
};

export const useStore = create<AppState>((set, get) => ({
  input: DEFAULT_INPUT,
  lastResponse: null,
  locations: [],
  selectedCode: null,
  isLoading: false,
  errorMessage: null,

  setInput(patch) {
    set((state) => ({ input: { ...state.input, ...patch } }));
  },
  setLocation(loc) {
    set((state) => ({
      input: {
        ...state.input,
        locationKey: loc.key,
        locationName: loc.name,
        latitude: loc.lat,
        longitude: loc.lon,
        bortle: loc.default_bortle,
        // Picking a different city is a full session change — anchor the
        // slider on today again (the response will refresh sun info).
        nightStartDate: state.input.date,
      },
    }));
  },
  setLocations(list) {
    set({ locations: list });
  },
  setNightDate(date) {
    // User picked a new date in Controls — reset both the moment and the
    // "night session" anchor so the TimeSlider rebases.
    set((state) => ({
      input: {
        ...state.input,
        date,
        nightStartDate: date,
      },
    }));
  },
  setResponse(r) {
    set({ lastResponse: r });
  },
  selectConstellation(code) {
    // Toggle: same code → null
    const current = get().selectedCode;
    set({ selectedCode: current === code ? null : code });
  },
  setError(msg) {
    set({ errorMessage: msg });
  },
  setLoading(b) {
    set({ isLoading: b });
  },
  dismissError() {
    set({ errorMessage: null });
  },
}));
