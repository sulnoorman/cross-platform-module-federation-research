import { create } from 'zustand'

export const MOCK_DIRECTORY_ITEMS = [
  { id: 'USR-001', name: 'Alya Pratama', title: 'Product Designer' },
  { id: 'USR-002', name: 'Bima Santoso', title: 'Frontend Engineer' },
  { id: 'USR-003', name: 'Citra Wijaya', title: 'QA Lead' },
  { id: 'USR-004', name: 'Dimas Nugroho', title: 'Platform Architect' },
]

export const useFeatureStore = create((set) => ({
  counter: 0,
  notes: [
    { id: '1', title: 'Baseline React 19 Federation', status: 'Active' },
    { id: '2', title: 'Tailwind v4 + PostCSS Prefix Isolation', status: 'Active' },
  ],
  increment: () => set((state) => ({ counter: state.counter + 1 })),
  addNote: (title) =>
    set((state) => ({
      notes: [
        ...state.notes,
        { id: String(Date.now()), title, status: 'Draft' },
      ],
    })),
}))
