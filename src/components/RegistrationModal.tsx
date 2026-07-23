'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export type ModalCourseKey =
  | 'workshop' | 'web_dev' | 'programming' | 'cyber' | 'adv_web' | 'cyber_range'

type Props = {
  courseKey: ModalCourseKey
  courseName: string
  isWaitlist: boolean
  freeSlotAvailable: boolean
  fee: number
  isAdvanced?: boolean
  onClose: () => void
}

export default function RegistrationModal({
  courseKey, courseName, isWaitlist, freeSlotAvailable, fee, isAdvanced = false, onClose
}: Props) {
  const supabase = createClient()

  const [form, setForm] = useState({
    name: '', email: '', whatsapp: '',
    can_afford: '' as 'yes' | 'no' | '',
    age_group: '' as 'above_16' | 'under_16' | '',
    affordable_amount: '',
    free_slot_reason: '',
    foc_age_group: '' as 'above_16' | 'under_16' | '',
    queries: '',
    course_interest: '',
    heard_from: '',
  })
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [idFile, setIdFile] = useState<File | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const isWorkshop = courseKey === 'workshop'

  async function uploadFile(file: File, path: string): Promise<string | null> {
    const { error } = await supabase.storage
      .from('registrations')
      .upload(path, file, { upsert: true })
    if (error) throw new Error(error.message)
    const { data } = supabase.storage.from('registrations').getPublicUrl(path)
    return data.publicUrl
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    try {
      let receipt_url: string | null = null
      let id_proof_url: string | null = null

      if (form.can_afford === 'yes') {
        if (!receiptFile) {
          setErrorMsg('Please upload your payment receipt.')
          setStatus('error')
          return
        }
        const ext = receiptFile.name.split('.').pop()
        receipt_url = await uploadFile(receiptFile, `receipts/${courseKey}-${Date.now()}.${ext}`)

        if (form.age_group === 'under_16') {
          if (!idFile) {
            setErrorMsg('Please upload your B-Form or Smart Card.')
            setStatus('error')
            return
          }
          const idExt = idFile.name.split('.').pop()
          id_proof_url = await uploadFile(idFile, `id-proofs/${courseKey}-${Date.now()}.${idExt}`)
        }
      }

      const { error } = await supabase.from('registrations').insert({
        form_type: courseKey,
        name: form.name,
        email: form.email,
        whatsapp: form.whatsapp,
        can_afford: form.can_afford || null,
        age_group: form.can_afford === 'yes' ? form.age_group : form.foc_age_group || null,
        receipt_url,
        id_proof_url,
        affordable_amount: form.can_afford === 'no' ? form.affordable_amount : null,
        free_slot_reason: form.can_afford === 'no' ? form.free_slot_reason : null,
        course_interest: isWorkshop ? form.course_interest : null,
        heard_from: isWorkshop ? form.heard_from : null,
        queries: form.queries || null,
        is_waitlist: isWaitlist,
      })

      if (error) {
        setErrorMsg('Submission failed. Please try again.')
        setStatus('error')
        return
      }

      setStatus('success')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setStatus('error')
    }
  }

  // For advanced courses, flat fee — no age-based pricing
  const displayFee = (!isAdvanced && form.age_group === 'under_16')
    ? `₨${Math.round(fee * 0.5).toLocaleString()} (under 16 rate)`
    : `₨${fee.toLocaleString()}`

  const canSubmit =
    form.name.trim() &&
    form.email.trim() &&
    form.whatsapp.trim() &&
    (
      isWaitlist ||
      (
        form.can_afford === 'yes' &&
        (isAdvanced || form.age_group) &&
        receiptFile &&
        (isAdvanced || form.age_group === 'above_16' || idFile)
      ) ||
      (
        freeSlotAvailable &&
        form.can_afford === 'no' &&
        form.affordable_amount.trim() &&
        form.free_slot_reason.trim()
      )
    )

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`px-6 py-5 border-b border-beige-200 flex items-center justify-between ${isWaitlist ? 'bg-amber-50' : 'bg-forest-50'}`}>
          <div>
            <h3 className="font-bold text-chocolate-700 text-base">
              {isWaitlist ? `Join Waitlist — ${courseName}` : `Register for ${courseName}`}
            </h3>
            {isWaitlist && (
              <p className="text-xs text-amber-700 mt-0.5">
                Registration is currently closed. We&apos;ll notify you on WhatsApp when it opens.
              </p>
            )}
            {!isWaitlist && freeSlotAvailable && (
              <p className="text-xs text-forest-700 mt-0.5">
                Fee: ₨{fee.toLocaleString()} (above 16) · Limited free slots available for those who qualify.
              </p>
            )}
            {!isWaitlist && !freeSlotAvailable && (
              <p className="text-xs text-chocolate-500 mt-0.5">
                Fee: ₨{fee.toLocaleString()} (above 16) · Please have your payment receipt ready.
              </p>
            )}
          </div>
          <button onClick={onClose} className="text-chocolate-400 hover:text-chocolate-700 text-xl leading-none ml-4">✕</button>
        </div>

        {/* Success */}
        {status === 'success' ? (
          <div className="px-6 py-12 text-center">
            <div className="w-16 h-16 bg-forest-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="h-8 w-8 text-forest-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-forest-700 font-bold text-lg">
              {isWaitlist ? "You're on the waitlist!" : 'Registration received!'}
            </p>
            <p className="text-sm text-chocolate-500 mt-2 leading-relaxed">
              {isWaitlist
                ? "We'll message you on WhatsApp as soon as registration opens. Jazakillah!"
                : form.can_afford === 'yes'
                  ? "We'll verify your payment and confirm your seat via WhatsApp. Jazakillah!"
                  : "We'll review your application and get back to you via WhatsApp. Jazakillah!"}
            </p>
            <button onClick={onClose} className="mt-6 text-sm text-forest-600 hover:underline">Close</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">

            {/* Basic fields */}
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">Full Name <span className="text-red-500">*</span></label>
              <input required type="text" value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="Fatima Ahmed" />
            </div>

            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">Email <span className="text-red-500">*</span></label>
              <input required type="email" value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="fatima@example.com" />
            </div>

            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">WhatsApp Number <span className="text-red-500">*</span></label>
              <input required type="tel" value={form.whatsapp}
                onChange={e => setForm({ ...form, whatsapp: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="03XX XXXXXXX" />
            </div>

            {/* Workshop-specific */}
            {isWorkshop && (
              <>
                <div>
                  <label className="block text-sm font-medium text-chocolate-700 mb-1">Which course are you interested in?</label>
                  <select value={form.course_interest} onChange={e => setForm({ ...form, course_interest: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100">
                    <option value="">Select a course</option>
                    <option value="Programming">Programming</option>
                    <option value="Cyber Security">Cyber Security</option>
                    <option value="Web Development">Web Development</option>
                    <option value="Not sure yet">Not sure yet</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-chocolate-700 mb-1">How did you hear about Rasekh? <span className="text-red-500">*</span></label>
                  <select required value={form.heard_from} onChange={e => setForm({ ...form, heard_from: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100">
                    <option value="">Select</option>
                    <option value="Instagram">Instagram</option>
                    <option value="Someone who has been a Rasekh member">Someone who has been a Rasekh member</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </>
            )}

            {/* Paid/Waitlist flow */}
            {!isWaitlist && (
              <>
                {/* Can you afford? */}
                <div>
                  <label className="block text-sm font-medium text-chocolate-700 mb-2">
                    Can you afford the course fee? <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-3">
                    {(['yes', 'no'] as const).map(opt => {
                      if (opt === 'no' && !freeSlotAvailable) return null
                      return (
                        <label key={opt}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer transition flex-1 justify-center ${
                            form.can_afford === opt
                              ? opt === 'yes' ? 'border-forest-500 bg-forest-50' : 'border-amber-400 bg-amber-50'
                              : 'border-beige-300 hover:border-beige-400'
                          }`}>
                          <input type="radio" name="can_afford" value={opt}
                            checked={form.can_afford === opt}
                            onChange={() => setForm({ ...form, can_afford: opt, age_group: '', affordable_amount: '', free_slot_reason: '', foc_age_group: '' })}
                            className="accent-forest-600" />
                          <span className="text-sm font-medium text-chocolate-700">{opt === 'yes' ? 'Yes, I can' : 'No, I cannot'}</span>
                        </label>
                      )
                    })}
                  </div>
                  {!freeSlotAvailable && (
                    <p className="text-xs text-chocolate-400 mt-1.5">Free slots are not available for this batch.</p>
                  )}
                </div>

                {/* YES path */}
                {form.can_afford === 'yes' && (
                  <div className="bg-forest-50 border border-forest-200 rounded-xl p-4 space-y-4">
                    {/* Age group — beginner courses only */}
                    {!isAdvanced && (
                      <div>
                        <label className="block text-sm font-semibold text-forest-700 mb-2">
                          How old are you? <span className="text-red-500">*</span>
                        </label>
                        <div className="flex gap-3">
                          {([
                            { val: 'above_16', label: 'Older than 16' },
                            { val: 'under_16', label: '16 or younger' },
                          ] as const).map(opt => (
                            <label key={opt.val}
                              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer transition flex-1 justify-center ${
                                form.age_group === opt.val
                                  ? 'border-forest-500 bg-forest-100'
                                  : 'border-forest-200 bg-white hover:border-forest-400'
                              }`}>
                              <input type="radio" name="age_group" value={opt.val}
                                checked={form.age_group === opt.val}
                                onChange={() => setForm({ ...form, age_group: opt.val })}
                                className="accent-forest-600" />
                              <span className="text-sm font-medium text-forest-800">{opt.label}</span>
                            </label>
                          ))}
                        </div>
                        {form.age_group && (
                          <p className="text-xs text-forest-600 mt-1.5">
                            Your fee: <strong>{displayFee}</strong>
                          </p>
                        )}
                      </div>
                    )}

                    {/* Receipt upload — for advanced shown immediately, for beginner shown once age selected */}
                    {(isAdvanced || form.age_group) && (
                      <div>
                        <p className="text-sm font-semibold text-forest-700 mb-1">Payment Receipt <span className="text-red-500">*</span></p>
                        <p className="text-xs text-forest-600 mb-2">
                          Send the payment to our account first, then upload the screenshot here. Your seat will be confirmed after verification.
                        </p>
                        <FileUploadZone
                          id="receipt-upload"
                          file={receiptFile}
                          onFile={setReceiptFile}
                          accept="image/*,application/pdf"
                          label="Upload payment screenshot"
                          hint="JPG, PNG, or PDF · Max 10 MB"
                        />
                      </div>
                    )}

                    {/* B-Form / Smart Card — only for under 16 beginner students */}
                    {!isAdvanced && form.age_group === 'under_16' && (
                      <div>
                        <p className="text-sm font-semibold text-forest-700 mb-1">B-Form / Smart Card <span className="text-red-500">*</span></p>
                        <p className="text-xs text-forest-600 mb-2">
                          Since you are 16 or younger, please also upload a photo of your B-Form or Smart Card to confirm your age and get the discounted rate.
                        </p>
                        <FileUploadZone
                          id="id-upload"
                          file={idFile}
                          onFile={setIdFile}
                          accept="image/*,application/pdf"
                          label="Upload B-Form or Smart Card"
                          hint="JPG, PNG, or PDF · Max 10 MB"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* NO path — free slot */}
                {form.can_afford === 'no' && freeSlotAvailable && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-4">
                    <p className="text-sm font-semibold text-amber-800">Free Slot Application</p>
                    <p className="text-xs text-amber-700">
                      We have limited free slots for students who genuinely cannot afford the fee. Please answer honestly.
                    </p>

                    {/* Age group for FOC */}
                    <div>
                      <label className="block text-sm font-medium text-chocolate-700 mb-2">How old are you?</label>
                      <div className="flex gap-3">
                        {([
                          { val: 'above_16', label: 'Older than 16' },
                          { val: 'under_16', label: '16 or younger' },
                        ] as const).map(opt => (
                          <label key={opt.val}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer transition flex-1 justify-center text-sm ${
                              form.foc_age_group === opt.val
                                ? 'border-amber-500 bg-amber-100'
                                : 'border-amber-200 bg-white hover:border-amber-400'
                            }`}>
                            <input type="radio" name="foc_age_group" value={opt.val}
                              checked={form.foc_age_group === opt.val}
                              onChange={() => setForm({ ...form, foc_age_group: opt.val })}
                              className="accent-amber-600" />
                            <span className="font-medium text-chocolate-700">{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-chocolate-700 mb-1">
                        How much can you comfortably pay? <span className="text-red-500">*</span>
                      </label>
                      <input type="text" required value={form.affordable_amount}
                        onChange={e => setForm({ ...form, affordable_amount: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-white"
                        placeholder="e.g. ₨500 or nothing right now" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-chocolate-700 mb-1">
                        Why do you deserve a free slot? <span className="text-red-500">*</span>
                      </label>
                      <textarea required rows={4} value={form.free_slot_reason}
                        onChange={e => setForm({ ...form, free_slot_reason: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-white resize-none"
                        placeholder="Tell us about your situation and why you want to learn..." />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Queries */}
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">Any questions or concerns? (optional)</label>
              <textarea rows={2} value={form.queries}
                onChange={e => setForm({ ...form, queries: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100 resize-none"
                placeholder="Ask us anything..." />
            </div>

            {status === 'error' && <p className="text-red-500 text-sm">{errorMsg}</p>}

            <button
              type="submit"
              disabled={status === 'loading' || (!isWaitlist && !canSubmit)}
              className={`w-full text-white font-medium py-3 rounded-xl transition disabled:opacity-50 ${
                isWaitlist ? 'bg-amber-600 hover:bg-amber-700'
                : form.can_afford === 'no' ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-forest-600 hover:bg-forest-700'
              }`}>
              {status === 'loading'
                ? 'Submitting...'
                : isWaitlist
                  ? 'Join Waitlist'
                  : form.can_afford === 'no'
                    ? 'Apply for Free Slot'
                    : 'Register Now'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

// ── File Upload Zone ──────────────────────────────────────────────────────────

function FileUploadZone({
  id, file, onFile, accept, label, hint
}: {
  id: string; file: File | null; onFile: (f: File) => void
  accept: string; label: string; hint: string
}) {
  return (
    <div
      className="border-2 border-dashed border-forest-300 rounded-lg p-4 text-center cursor-pointer hover:border-forest-500 hover:bg-forest-100 transition"
      onClick={() => document.getElementById(id)?.click()}>
      <input id={id} type="file" accept={accept} className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f) }} />
      {file ? (
        <div className="space-y-1">
          <p className="text-sm font-medium text-forest-700">✓ {file.name}</p>
          <p className="text-xs text-forest-500">Click to change</p>
        </div>
      ) : (
        <>
          <svg className="h-7 w-7 mx-auto text-forest-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          <p className="text-sm font-medium text-forest-600">{label}</p>
          <p className="text-xs text-forest-400 mt-1">{hint}</p>
        </>
      )}
    </div>
  )
}