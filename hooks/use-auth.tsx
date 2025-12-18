"use client"
import { useState, useEffect, useCallback, useMemo } from 'react'
import { userStorage, StoredUser } from '@/lib/storage'

// Mock user type to match what components expect
export interface User {
  id: string
  email?: string
  created_at?: string
  user_metadata?: {
    display_name?: string
    name?: string
    full_name?: string
  }
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get current user from localStorage
    const storedUser = userStorage.getCurrent()
    if (storedUser) {
      // Convert StoredUser to User format
      setUser({
        id: storedUser.id,
        email: storedUser.email,
        created_at: storedUser.created_at,
        user_metadata: {
          display_name: storedUser.name,
          name: storedUser.name,
          full_name: storedUser.name
        }
      })
    } else {
      // Create a default mock user for frontend-only mode
      const defaultUser: StoredUser = {
        id: 'default_user_' + Date.now(),
        name: 'Demo User',
        email: 'demo@example.com',
        created_at: new Date().toISOString()
      }
      userStorage.setCurrent(defaultUser)
      setUser({
        id: defaultUser.id,
        email: defaultUser.email,
        created_at: defaultUser.created_at,
        user_metadata: {
          display_name: defaultUser.name,
          name: defaultUser.name,
          full_name: defaultUser.name
        }
      })
    }
    setLoading(false)
  }, [])

  // Memoize the return value to prevent unnecessary re-renders
  const authValue = useMemo(() => ({ user, loading }), [user, loading])

  return authValue
}

