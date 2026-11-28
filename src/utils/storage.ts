import type {
  FilterPreset,
  FilterSettings,
  GroupCategory,
  NoteItem,
  RawScheduleItem,
  ScheduleNotes,
  Session,
} from '../types/schedule'
import { getTodayString } from './dateUtils'

const SETTINGS_KEY = 'wieik_pk_plan_settings_v1'
const PRESETS_KEY = 'wieik_pk_plan_filter_presets_v1'
const CACHE_KEY = 'wieik_pk_plan_data_cache_v1'
const NOTES_KEY = 'wieik_pk_plan_notes_v1'

export const ALL_CLASS_TYPES: GroupCategory[] = [
  'lecture',
  'lab',
  'project',
  'exercise',
  'seminar',
  'language',
  'other',
]

export const DEFAULT_FILTER_PRESET: FilterPreset = {
  id: 'default-niwiks3',
  name: 'Domyślny (nIwIKs3)',
  selectedFaculties: ['nIwIKs3'],
  selectedGroups: ['W', 'C2', 'L5', 'Lek2', 'Lk3', 'P3', 'S2'],
  selectedTypes: [...ALL_CLASS_TYPES],
  roomMode: 'all',
  isDefault: true,
}

export function getDefaultSettings(): FilterSettings {
  return {
    selectedFaculties: [...DEFAULT_FILTER_PRESET.selectedFaculties],
    selectedSemesters: [], // empty = all semesters
    selectedGroups: [...DEFAULT_FILTER_PRESET.selectedGroups],
    selectedTypes: [...ALL_CLASS_TYPES],
    roomMode: 'all',
    searchQuery: '',
    theme: 'auto',
    viewMode: 'week',
    selectedDate: getTodayString(),
  }
}

export const DEFAULT_SETTINGS: FilterSettings = getDefaultSettings()

export function loadStoredSettings(): FilterSettings {
  const defaults = getDefaultSettings()
  const todayStr = getTodayString()
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw)
    const sanitizedGroups = Array.isArray(parsed.selectedGroups)
      ? Array.from(
          new Set(
            parsed.selectedGroups
              .flatMap((g: unknown) => (typeof g === 'string' ? g.split(',') : []))
              .map((g: string) => g.trim())
              .filter(Boolean)
          )
        )
      : defaults.selectedGroups

    return {
      ...defaults,
      ...parsed,
      selectedGroups: sanitizedGroups,
      // Always reset to today's actual date on every app launch
      selectedDate: todayStr,
    }
  } catch (e) {
    console.warn('Failed to load settings from localStorage:', e)
    return defaults
  }
}

export function saveStoredSettings(settings: FilterSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch (e) {
    console.warn('Failed to save settings to localStorage:', e)
  }
}

export function loadStoredPresets(): FilterPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_KEY)
    if (!raw) return [DEFAULT_FILTER_PRESET]
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [DEFAULT_FILTER_PRESET]

    const customPresets: FilterPreset[] = parsed
      .filter(
        (p: unknown): p is FilterPreset =>
          Boolean(p) &&
          typeof p === 'object' &&
          typeof (p as FilterPreset).id === 'string' &&
          typeof (p as FilterPreset).name === 'string' &&
          (p as FilterPreset).id !== DEFAULT_FILTER_PRESET.id
      )
      .map((p) => ({
        id: p.id,
        name: p.name.trim(),
        selectedFaculties: Array.isArray(p.selectedFaculties) ? p.selectedFaculties : [],
        selectedGroups: Array.isArray(p.selectedGroups) ? p.selectedGroups : [],
        selectedTypes:
          Array.isArray(p.selectedTypes) && p.selectedTypes.length > 0
            ? p.selectedTypes
            : [...ALL_CLASS_TYPES],
        roomMode: (p.roomMode === 'campus' || p.roomMode === 'remote' ? p.roomMode : 'all') as FilterPreset['roomMode'],
        isDefault: false,
      }))
      .filter((p) => p.name.length > 0)

    return [DEFAULT_FILTER_PRESET, ...customPresets]
  } catch (e) {
    console.warn('Failed to load filter presets from localStorage:', e)
    return [DEFAULT_FILTER_PRESET]
  }
}

export function saveStoredPresets(presets: FilterPreset[]): void {
  try {
    const customOnly = presets.filter((p) => !p.isDefault && p.id !== DEFAULT_FILTER_PRESET.id)
    localStorage.setItem(PRESETS_KEY, JSON.stringify(customOnly))
  } catch (e) {
    console.warn('Failed to save filter presets to localStorage:', e)
  }
}

export interface CachedSchedulePayload {
  timestamp: number
  data: RawScheduleItem[]
  source: 'live-proxy' | 'bundled' | 'cors-proxy'
}

export function loadCachedSchedule(): CachedSchedulePayload | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as CachedSchedulePayload
  } catch (e) {
    console.warn('Failed to read schedule cache:', e)
    return null
  }
}

export function saveCachedSchedule(data: RawScheduleItem[], source: CachedSchedulePayload['source']): void {
  try {
    const payload: CachedSchedulePayload = {
      timestamp: Date.now(),
      data,
      source,
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload))
  } catch (e) {
    console.warn('Failed to save schedule cache to localStorage:', e)
  }
}

export const EMPTY_NOTES: ScheduleNotes = {
  bySession: {},
  bySubject: {},
}

export function loadStoredNotes(): ScheduleNotes {
  try {
    const raw = localStorage.getItem(NOTES_KEY)
    if (!raw) return EMPTY_NOTES
    const parsed = JSON.parse(raw)
    return {
      bySession: parsed && typeof parsed.bySession === 'object' && parsed.bySession ? parsed.bySession : {},
      bySubject: parsed && typeof parsed.bySubject === 'object' && parsed.bySubject ? parsed.bySubject : {},
    }
  } catch (e) {
    console.warn('Failed to load notes from localStorage:', e)
    return EMPTY_NOTES
  }
}

export function saveStoredNotes(notes: ScheduleNotes): void {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes))
  } catch (e) {
    console.warn('Failed to save notes to localStorage:', e)
  }
}

export function getNotesForSession(
  session: Session,
  notes: ScheduleNotes
): { sessionNote?: NoteItem; subjectNote?: NoteItem } {
  const sessionNote = notes.bySession[session.id]
  const subjectKey = session.subject.trim()
  const subjectNote = notes.bySubject[subjectKey]
  return {
    sessionNote: sessionNote?.text?.trim() ? sessionNote : undefined,
    subjectNote: subjectNote?.text?.trim() ? subjectNote : undefined,
  }
}
