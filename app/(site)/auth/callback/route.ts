import { NextResponse, after } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '@/lib/supabase/service'
import { notifyWelcome } from '@/lib/email/notify'

const DAY = 24 * 60 * 60 * 1000

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      // Welcome email: only brand-new accounts, only once
      const isNew = !!user && Date.now() - new Date(user.created_at).getTime() < DAY
      if (user?.email && isNew && !user.app_metadata?.welcomed) {
        const email = user.email
        const name = (user.user_metadata?.full_name as string | undefined) ?? ''
        after(async () => {
          try {
            await serviceClient().auth.admin.updateUserById(user.id, {
              app_metadata: { ...user.app_metadata, welcomed: true },
            })
            await notifyWelcome({ email, name })
          } catch (err) {
            console.error('[email] welcome failed:', err)
          }
        })
      }

      return NextResponse.redirect(`${origin}${safeNext}`)
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth`)
}