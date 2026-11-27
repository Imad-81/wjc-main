import { Suspense } from "react"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import LoginForm from "./login-form"

export const metadata = {
  title: "Admin Login | Woxsen Japan Centre",
}

export default async function AdminLoginPage() {
  try {
    const reqHeaders = await headers()
    const session = await auth.api.getSession({ headers: reqHeaders })
    if (session?.user && session.user.role === "admin") {
      redirect("/admin")
    }
  } catch (err: unknown) {
    const digest = (err as { digest?: string })?.digest || ""
    if (digest.startsWith("NEXT_REDIRECT")) {
      throw err
    }
  }

  let hasUsers = true
  try {
    const userCount = await prisma.user.count()
    hasUsers = userCount > 0
  } catch (err) {
    console.error("Error checking user count:", err)
  }

  return (
    <Suspense fallback={<div className="text-neutral-400 font-mono text-xs">Loading portal...</div>}>
      <LoginForm hasUsers={hasUsers} />
    </Suspense>
  )
}
