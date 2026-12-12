import 'server-only'
import * as webpush from 'web-push'
import { createAdminClient } from '@/lib/supabase/admin'
import { safeInternalPath } from '@/lib/utils'

export const NOTIFICATION_TYPES = [
  'lecture',
  'announcement',
  'general',
  'session',
] as const
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export interface SendNotificationInput {
  title: string
  body: string
  type?: NotificationType
  /** Same-site path such as /dashboard. Anything else is dropped. */
  link?: string | null
  /** When set, only students enrolled in this batch can see / receive it. */
  batchId?: string | null
}

export type SendNotificationResult =
  | { ok: true; pushed: number; recipients: number | null }
  | { ok: false; error: string }

let vapidReady: boolean | null = null

function initWebPush(): boolean {
  if (vapidReady !== null) return vapidReady
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!publicKey || !privateKey) {
    vapidReady = false
    return false
  }
  webpush.setVapidDetails('mailto:rasekh.pk@gmail.com', publicKey, privateKey)
  vapidReady = true
  return true
}

/**
 * Stores an in-app notification (picked up live by the bell through Supabase
 * Realtime) and sends a Web Push message to the matching subscribers.
 *
 * Runs with the service role, so callers MUST authorize the request first.
 */
export async function sendNotification(
  input: SendNotificationInput,
): Promise<SendNotificationResult> {
  const title = input.title.trim().slice(0, 120)
  const body = input.body.trim().slice(0, 500)
  const type: NotificationType = NOTIFICATION_TYPES.includes(
    input.type as NotificationType,
  )
    ? (input.type as NotificationType)
    : 'general'
  const link = safeInternalPath(input.link) ?? null
  const batchId = input.batchId ?? null

  if (!title || !body) return { ok: false, error: 'title and body are required' }

  const admin = createAdminClient()

  const { error: insertError } = await admin.from('notifications').insert({
    title,
    body,
    type,
    link,
    batch_id: batchId,
  })
  if (insertError) {
    console.error('[notifications] insert failed', insertError.message)
    return { ok: false, error: 'Could not save the notification' }
  }

  // Work out who should get the browser push.
  let studentIds: string[] | null = null
  if (batchId) {
    const { data: enrolled } = await admin
      .from('enrollments')
      .select('student_id')
      .eq('batch_id', batchId)
    studentIds = (enrolled ?? []).map((e) => e.student_id as string)
  }

  if (!initWebPush() || (studentIds && studentIds.length === 0)) {
    return { ok: true, pushed: 0, recipients: studentIds?.length ?? null }
  }

  let subsQuery = admin
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth')
  if (studentIds) subsQuery = subsQuery.in('user_id', studentIds)
  const { data: subs } = await subsQuery

  const payload = JSON.stringify({ title, body, link })
  const expired: string[] = []
  let pushed = 0

  const CHUNK = 50
  for (let i = 0; i < (subs?.length ?? 0); i += CHUNK) {
    const chunk = subs!.slice(i, i + CHUNK)
    await Promise.allSettled(
      chunk.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload,
          )
          pushed += 1
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode
          if (status === 404 || status === 410) expired.push(sub.endpoint)
        }
      }),
    )
  }

  if (expired.length > 0) {
    await admin.from('push_subscriptions').delete().in('endpoint', expired)
  }

  return { ok: true, pushed, recipients: studentIds?.length ?? null }
}
