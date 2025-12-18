// Frontend-only storage utility using localStorage

export interface StoredLink {
  id: string
  user_id: string
  description: string
  destination_url: string
  slug: string
  conversion_tracking: boolean
  tags: string[]
  folder: string
  created_at: string
}

export interface StoredAnalytics {
  id: string
  link_id: string
  clicked_at: string
}

export interface StoredUser {
  id: string
  name?: string
  email?: string
  created_at: string
}

const STORAGE_KEYS = {
  LINKS: 'vibe_links',
  ANALYTICS: 'vibe_analytics',
  USERS: 'vibe_users',
  CURRENT_USER: 'vibe_current_user'
}

// Helper to get data from localStorage
function getFromStorage<T>(key: string, defaultValue: T[]): T[] {
  if (typeof window === 'undefined') return defaultValue
  try {
    const item = localStorage.getItem(key)
    return item ? JSON.parse(item) : defaultValue
  } catch (error) {
    console.error(`Error reading from localStorage (${key}):`, error)
    return defaultValue
  }
}

// Helper to save data to localStorage
function saveToStorage<T>(key: string, data: T[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (error) {
    console.error(`Error writing to localStorage (${key}):`, error)
  }
}

// Links storage
export const linksStorage = {
  getAll: (userId?: string): StoredLink[] => {
    const links = getFromStorage<StoredLink>(STORAGE_KEYS.LINKS, [])
    if (userId) {
      return links.filter(link => link.user_id === userId)
    }
    return links
  },

  getById: (id: string): StoredLink | null => {
    const links = getFromStorage<StoredLink>(STORAGE_KEYS.LINKS, [])
    return links.find(link => link.id === id) || null
  },

  getBySlug: (slug: string): StoredLink | null => {
    const links = getFromStorage<StoredLink>(STORAGE_KEYS.LINKS, [])
    return links.find(link => link.slug === slug) || null
  },

  create: (link: Omit<StoredLink, 'id' | 'created_at'>): StoredLink => {
    const links = getFromStorage<StoredLink>(STORAGE_KEYS.LINKS, [])
    const newLink: StoredLink = {
      ...link,
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `link_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      created_at: new Date().toISOString()
    }
    links.push(newLink)
    saveToStorage(STORAGE_KEYS.LINKS, links)
    return newLink
  },

  update: (id: string, updates: Partial<StoredLink>): StoredLink | null => {
    const links = getFromStorage<StoredLink>(STORAGE_KEYS.LINKS, [])
    const index = links.findIndex(link => link.id === id)
    if (index === -1) return null
    links[index] = { ...links[index], ...updates }
    saveToStorage(STORAGE_KEYS.LINKS, links)
    return links[index]
  },

  delete: (id: string): boolean => {
    const links = getFromStorage<StoredLink>(STORAGE_KEYS.LINKS, [])
    const filtered = links.filter(link => link.id !== id)
    if (filtered.length === links.length) return false
    saveToStorage(STORAGE_KEYS.LINKS, filtered)
    return true
  },

  getClickCount: (linkId: string): number => {
    const analytics = getFromStorage<StoredAnalytics>(STORAGE_KEYS.ANALYTICS, [])
    return analytics.filter(a => a.link_id === linkId).length
  }
}

// Analytics storage
export const analyticsStorage = {
  recordClick: (linkId: string): void => {
    const analytics = getFromStorage<StoredAnalytics>(STORAGE_KEYS.ANALYTICS, [])
    const newAnalytics: StoredAnalytics = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `analytics_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      link_id: linkId,
      clicked_at: new Date().toISOString()
    }
    analytics.push(newAnalytics)
    saveToStorage(STORAGE_KEYS.ANALYTICS, analytics)
  },

  getByLinkId: (linkId: string): StoredAnalytics[] => {
    const analytics = getFromStorage<StoredAnalytics>(STORAGE_KEYS.ANALYTICS, [])
    return analytics.filter(a => a.link_id === linkId)
  },

  getByUserId: (userId: string): StoredAnalytics[] => {
    const links = linksStorage.getAll(userId)
    const linkIds = links.map(l => l.id)
    const analytics = getFromStorage<StoredAnalytics>(STORAGE_KEYS.ANALYTICS, [])
    return analytics.filter(a => linkIds.includes(a.link_id))
  }
}

// User storage
export const userStorage = {
  getCurrent: (): StoredUser | null => {
    if (typeof window === 'undefined') return null
    try {
      const item = localStorage.getItem(STORAGE_KEYS.CURRENT_USER)
      return item ? JSON.parse(item) : null
    } catch (error) {
      console.error('Error reading current user:', error)
      return null
    }
  },

  setCurrent: (user: StoredUser): void => {
    if (typeof window === 'undefined') return
    try {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user))
    } catch (error) {
      console.error('Error saving current user:', error)
    }
  },

  clearCurrent: (): void => {
    if (typeof window === 'undefined') return
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
  },

  getById: (id: string): StoredUser | null => {
    const users = getFromStorage<StoredUser>(STORAGE_KEYS.USERS, [])
    return users.find(user => user.id === id) || null
  },

  create: (user: Omit<StoredUser, 'created_at'>): StoredUser => {
    const users = getFromStorage<StoredUser>(STORAGE_KEYS.USERS, [])
    const newUser: StoredUser = {
      ...user,
      created_at: new Date().toISOString()
    }
    // Check if user already exists
    const existingIndex = users.findIndex(u => u.id === newUser.id)
    if (existingIndex !== -1) {
      users[existingIndex] = newUser
    } else {
      users.push(newUser)
    }
    saveToStorage(STORAGE_KEYS.USERS, users)
    return newUser
  }
}

