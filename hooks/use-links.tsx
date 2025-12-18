"use client"
import React, { useState, createContext, useContext, ReactNode, useEffect, useCallback, useMemo } from 'react'
import { linksStorage, StoredLink } from '@/lib/storage'
import { showErrorToast } from '@/lib/utils'


// Define the Link type for UI (different from database schema)
export interface Link {
  id: string
  favicon: string
  shortUrl: string
  originalUrl: string
  description: string
  clicks: number
  createdAt: string
  isActive: boolean
  tags?: string
  folder?: string
  conversionTracking?: boolean
}

// Helper function to convert stored link to UI link
const convertStoredLinkToUI = (storedLink: StoredLink, clicks: number = 0): Link => {
  return {
    id: storedLink.id,
    favicon: "/placeholder.svg",
    shortUrl: `localhost:3000/${storedLink.slug || 'unknown'}`,
    originalUrl: storedLink.destination_url || '',
    description: storedLink.description || 'Untitled Link',
    clicks,
    createdAt: new Date(storedLink.created_at).toLocaleDateString(),
    isActive: true, // Default to active
    tags: storedLink.tags && storedLink.tags.length > 0 ? storedLink.tags.join(', ') : '',
    folder: storedLink.folder || 'links',
    conversionTracking: storedLink.conversion_tracking || false,
  }
}

interface LinksContextType {
  links: Link[]
  updateLink: (id: string, updates: Partial<Link>) => void
  updateLinkInDatabase: (id: string, updates: Partial<StoredLink>) => Promise<boolean>
  addLink: (link: Omit<Link, 'id'>) => void
  getLinkById: (id: string) => Link | undefined
  addDatabaseLink: (dbLink: StoredLink, clicks?: number) => void
  fetchUserLinks: (userId: string) => Promise<void>
  forceRefreshLinks: (userId: string) => Promise<void>
  isLoading: boolean
  isConnecting: boolean
  hasInitialized: boolean
  error: string | null
  isRealtimeConnected: boolean
}

const LinksContext = createContext<LinksContextType | undefined>(undefined)

export function LinksProvider({ children }: { children: ReactNode }) {
  const [links, setLinks] = useState<Link[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [hasInitialized, setHasInitialized] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  const fetchUserLinks = useCallback(async (userId: string) => {
    // Don't fetch if we already have data and are initialized
    if (hasInitialized && links.length > 0) {
      return
    }
    
    try {
      console.log('Starting to fetch user links for:', userId);
      setCurrentUserId(userId)
      setIsConnecting(true)
      setError(null)
      
      setIsConnecting(false)
      setIsLoading(true)
      
      // Get links from localStorage
      const storedLinks = linksStorage.getAll(userId)
      console.log('Received links from storage:', storedLinks.length);
      
      // Get click counts for each link
      const uiLinks = storedLinks.map(storedLink => {
        const clicks = linksStorage.getClickCount(storedLink.id)
        return convertStoredLinkToUI(storedLink, clicks)
      })
      console.log('Converted to UI links:', uiLinks.length);
      
      setLinks(uiLinks)
      setHasInitialized(true)
    } catch (error) {
      console.error('Error fetching user links:', error)
      setError(error instanceof Error ? error.message : 'Failed to fetch links')
      // Set empty array instead of keeping previous state to prevent flashing
      setLinks([])
      setHasInitialized(true)
    } finally {
      setIsLoading(false)
      setIsConnecting(false)
    }
  }, [hasInitialized, links.length])

  const updateLink = useCallback((id: string, updates: Partial<Link>) => {
    setLinks(prevLinks =>
      prevLinks.map(link =>
        link.id === id ? { ...link, ...updates } : link
      )
    )
  }, [])

  const updateLinkInDatabase = useCallback(async (id: string, updates: Partial<StoredLink>): Promise<boolean> => {
    try {
      const updatedLink = linksStorage.update(id, updates)
      if (updatedLink) {
        // Update local state to reflect storage changes
        setLinks(prevLinks =>
          prevLinks.map(link => {
            if (link.id === id) {
              return {
                ...link,
                originalUrl: updatedLink.destination_url || link.originalUrl,
                shortUrl: `localhost:3000/${updatedLink.slug || 'unknown'}`,
                tags: updatedLink.tags && updatedLink.tags.length > 0 ? updatedLink.tags.join(', ') : '',
                folder: updatedLink.folder || link.folder,
                conversionTracking: updatedLink.conversion_tracking || link.conversionTracking,
                description: updatedLink.description || link.description,
              }
            }
            return link
          })
        )
        return true
      }
      return false
    } catch (error) {
      console.error('Error updating link in storage:', error)
      const errorMessage = showErrorToast(error, 'Failed to update link in storage')
      setError(errorMessage)
      return false
    }
  }, [])

  const addLink = useCallback((linkData: Omit<Link, 'id'>) => {
    const newLink: Link = {
      ...linkData,
      id: typeof crypto !== 'undefined' && (crypto as any).randomUUID ? (crypto as any).randomUUID() : String(Date.now()),
    }
    setLinks(prevLinks => [newLink, ...prevLinks])
  }, [])

  const addDatabaseLink = useCallback((dbLink: StoredLink, clicks: number = 0) => {
    const uiLink = convertStoredLinkToUI(dbLink, clicks)
    setLinks(prevLinks => [uiLink, ...prevLinks])
  }, [])

  const getLinkById = useCallback((id: string) => {
    return links.find(link => link.id === id)
  }, [links])

  const forceRefreshLinks = useCallback(async (userId: string) => {
    try {
      setIsLoading(true)
      setError(null)
      // Get links from localStorage
      const storedLinks = linksStorage.getAll(userId)
      const uiLinks = storedLinks.map(storedLink => {
        const clicks = linksStorage.getClickCount(storedLink.id)
        return convertStoredLinkToUI(storedLink, clicks)
      })
      setLinks(uiLinks)
    } catch (error) {
      console.error('Error refreshing user links:', error)
      const errorMessage = showErrorToast(error, 'Failed to refresh links')
      setError(errorMessage)
      // Set empty array on error to prevent flashing
      setLinks([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(() => ({ 
    links, 
    updateLink, 
    updateLinkInDatabase,
    addLink, 
    getLinkById, 
    addDatabaseLink, 
    fetchUserLinks,
    forceRefreshLinks,
    isLoading,
    isConnecting,
    hasInitialized,
    error,
    isRealtimeConnected: false // Frontend-only, no realtime
  }), [
    links, 
    updateLink, 
    updateLinkInDatabase,
    addLink, 
    getLinkById, 
    addDatabaseLink, 
    fetchUserLinks,
    forceRefreshLinks,
    isLoading,
    isConnecting,
    hasInitialized,
    error
  ])

  return (
    <LinksContext.Provider value={contextValue}>
      {children}
    </LinksContext.Provider>
  )
}

export function useLinks() {
  const context = useContext(LinksContext)
  if (context === undefined) {
    throw new Error('useLinks must be used within a LinksProvider')
  }
  return context
} 