'use client'

import { create } from 'zustand'

export type View =
  | 'dashboard'
  | 'companies'
  | 'trips'
  | 'tasks'
  | 'knowledge'
  | 'calendar'
  | 'analytics'
  | 'settings'
  | 'admin'

export type CreateDialog = 'company' | 'trip' | 'task' | 'page' | null

interface NavState {
  view: View
  companyId: string | null
  tripId: string | null
  pageId: string | null
  createOpen: CreateDialog
  searchOpen: boolean
  setView: (v: View) => void
  openCompany: (id: string) => void
  openTrip: (id: string) => void
  openPage: (id: string) => void
  openCreate: (d: CreateDialog) => void
  setSearchOpen: (v: boolean) => void
  goBack: () => void
}

export const useNav = create<NavState>((set, get) => ({
  view: 'dashboard',
  companyId: null,
  tripId: null,
  pageId: null,
  createOpen: null,
  searchOpen: false,
  setView: (view) => set({ view, companyId: null, tripId: null, pageId: null, createOpen: null }),
  openCompany: (id) => set({ view: 'companies', companyId: id, tripId: null, pageId: null }),
  openTrip: (id) => set({ view: 'trips', tripId: id, companyId: null, pageId: null }),
  openPage: (id) => set({ view: 'knowledge', pageId: id, companyId: null, tripId: null }),
  openCreate: (createOpen) => set({ createOpen }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  goBack: () => {
    const s = get()
    if (s.companyId) set({ companyId: null })
    else if (s.tripId) set({ tripId: null })
    else if (s.pageId) set({ pageId: null })
  },
}))
