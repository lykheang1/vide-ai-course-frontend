"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { userStorage } from "@/lib/storage"

export default function MagicLinkAuth() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  // Email validation regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  
  const signInWithEmail = async (email: string) => {
    try {
      // Frontend-only: create a mock user and store in localStorage
      const userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
      const newUser = userStorage.create({
        id: userId,
        name: name || undefined,
        email: email
      })
      userStorage.setCurrent(newUser)
      
      return { error: null }
    } catch (err) {
      console.error('Auth error:', err)
      return { error: { message: 'Authentication error occurred' } }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate email using regex
    if (!emailRegex.test(email)) {
      toast.error("Invalid email format", {
        description: "Please enter a valid email address.",
      })
      return
    }

    setIsLoading(true)

    try {
      const { error } = await signInWithEmail(email)

      if (error) {
        toast.error("Failed to sign in", {
          description: error.message || "Please try again later.",
        })
      } else {
        toast.success("Signed in successfully!", {
          description: "Welcome back!",
        })
        // Redirect to home page
        router.push('/')
      }
    } catch {
      toast.error("An unexpected error occurred", {
        description: "Please try again later.",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const router = useRouter()


  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: "#090909" }}>
      <Card className="w-full max-w-md" style={{ backgroundColor: "#090909", borderColor: "#2E2E2E" }}>
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-white text-center">Welcome</CardTitle>
          <CardDescription className="text-center" style={{ color: "#BCBCBC" }}>
            Enter your details to get started
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-white">
                Name
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="text-white placeholder:text-[#BCBCBC] border-[#2E2E2E] focus:border-white bg-transparent"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-white">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="text-white placeholder:text-[#BCBCBC] border-[#2E2E2E] focus:border-white bg-transparent"
              />
            </div>
            <Button
              type="submit"
              className="w-full text-white hover:opacity-90 transition-opacity"
              style={{ backgroundColor: "#1F1F1F" }}
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Signing in...</span>
                </div>
              ) : (
                "Sign In"
              )}
            </Button>

          </form>
          <div className="mt-6 text-center">
            <p className="text-xs" style={{ color: "#BCBCBC" }}>
              By continuing, you agree to our terms of service and privacy policy.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
