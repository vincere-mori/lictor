import { create } from 'zustand'

export type Screen = 'registry' | 'brain' | 'mode'
export type Theme = 'ink' | 'slate' | 'paper' | 'marble'

function savedTheme(): Theme {
  try {
    const t = localStorage.getItem('lictor-theme')
    if (t === 'ink' || t === 'slate' || t === 'paper' || t === 'marble') return t
  } catch {
    // localStorage недоступен
  }
  return 'paper'
}

interface UI {
  screen: Screen
  setScreen: (s: Screen) => void
  theme: Theme
  setTheme: (t: Theme) => void
  day: number | null
  planVersion: number
  openPlan: (day: number | null) => void
  setDay: (day: number | null) => void
  editingId: string | null
  setEditing: (id: string | null) => void
  adding: boolean
  setAdding: (v: boolean) => void
  onboarding: boolean
  setOnboarding: (v: boolean) => void
}

export const useUI = create<UI>((set) => ({
  screen: 'registry',
  setScreen: (screen) => set({ screen }),
  theme: savedTheme(),
  setTheme: (theme) => {
    try {
      localStorage.setItem('lictor-theme', theme)
    } catch {
      // игнор
    }
    set({ theme })
  },
  day: null,
  planVersion: 0,
  openPlan: (day) => set(s => ({
    day, screen: 'registry', adding: false, editingId: null, planVersion: s.planVersion + 1
  })),
  setDay: (day) => set({ day }),
  editingId: null,
  setEditing: (editingId) => set({ editingId }),
  adding: false,
  setAdding: (adding) => set({ adding }),
  onboarding: false,
  setOnboarding: (onboarding) => set({ onboarding })
}))
