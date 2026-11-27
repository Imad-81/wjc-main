import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import SetupForm from "./setup-form"

export const metadata = {
  title: "Admin Setup | Woxsen Japan Centre",
}

export default async function AdminSetupPage() {
  let shouldRedirect = false
  let dbError = false
  try {
    const userCount = await prisma.user.count()
    if (userCount > 0) {
      shouldRedirect = true
    }
  } catch (err) {
    console.error("Error checking user count:", err)
    dbError = true
  }

  if (shouldRedirect) {
    redirect("/admin/login")
  }

  if (dbError) {
    return (
      <div className="w-full max-w-md p-8 rounded-lg bg-[#141414] border border-rose-800/50 text-center space-y-3">
        <h1 className="font-serif text-xl text-[#F7F5F0]">Database Unavailable</h1>
        <p className="text-xs text-neutral-400 font-mono">
          Unable to verify initial administrator status. Please check database connectivity and try again.
        </p>
      </div>
    )
  }

  return <SetupForm />
}
