"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { safeHttpUrl } from "@/lib/utils";

export type ModalCourseKey =
  | "workshop"
  | "web_dev"
  | "programming"
  | "cyber"
  | "adv_web"
  | "cyber_range"
  | "ml";

type Props = {
  courseKey: ModalCourseKey;
  courseName: string;
  isWaitlist: boolean;
  freeSlotAvailable: boolean;
  fee: number;
  isAdvanced?: boolean;
  onClose: () => void;
};

type PromoEntry = { code: string; discount: number; active: boolean };

// ── File Upload Zone ──────────────────────────────────────────────────────────

function FileUploadZone({
  id,
  file,
  onFile,
  accept,
  label,
  hint,
}: {
  id: string;
  file: File | null;
  onFile: (f: File) => void;
  accept: string;
  label: string;
  hint: string;
}) {
  return (
    <div
      className="border-2 border-dashed border-forest-300 rounded-lg p-4 text-center cursor-pointer hover:border-forest-500 hover:bg-forest-50 transition"
      onClick={() => document.getElementById(id)?.click()}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
      {file ? (
        <div className="space-y-1">
          <p className="text-sm font-medium text-forest-700">{file.name}</p>
          <p className="text-xs text-forest-500">Click to change</p>
        </div>
      ) : (
        <>
          <svg
            className="h-7 w-7 mx-auto text-forest-400 mb-2"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
            />
          </svg>
          <p className="text-sm font-medium text-forest-600">{label}</p>
          <p className="text-xs text-forest-400 mt-1">{hint}</p>
        </>
      )}
    </div>
  );
}

// ── Main Modal ────────────────────────────────────────────────────────────────

export default function RegistrationModal({
  courseKey,
  courseName,
  isWaitlist,
  freeSlotAvailable,
  fee,
  isAdvanced = false,
  onClose,
}: Props) {
  const supabase = createClient();
  const isWorkshop = courseKey === "workshop";
  const isBeginner = !isAdvanced && !isWorkshop;

  const [form, setForm] = useState({
    name: "",
    email: "",
    whatsapp: "",
    message: "",
    // paid flow
    can_afford: "" as "yes" | "no" | "",
    age_group: "" as "above_16" | "under_16" | "", // beginner paid only
    // free slot flow
    foc_age_group: "" as "above_16" | "under_16" | "",
    affordable_amount: "",
    free_slot_reason: "",
  });
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [idFile, setIdFile] = useState<File | null>(null);
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [workshopLink, setWorkshopLink] = useState<string | null>(null);

  // ── Promo code state ──────────────────────────────────────────────────────
  const [promos, setPromos] = useState<PromoEntry[]>([]);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<PromoEntry | null>(null);
  const [promoError, setPromoError] = useState("");

  // Fetch promo codes from site_settings once
  useEffect(() => {
    if (isWorkshop || isWaitlist) return;
    const run = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select(
          "promo_1_code,promo_1_discount,promo_1_active,promo_2_code,promo_2_discount,promo_2_active,promo_3_code,promo_3_discount,promo_3_active",
        )
        .single();
      if (!data) return;
      const list: PromoEntry[] = [
        {
          code: data.promo_1_code ?? "",
          discount: data.promo_1_discount ?? 0,
          active: data.promo_1_active ?? false,
        },
        {
          code: data.promo_2_code ?? "",
          discount: data.promo_2_discount ?? 0,
          active: data.promo_2_active ?? false,
        },
        {
          code: data.promo_3_code ?? "",
          discount: data.promo_3_discount ?? 0,
          active: data.promo_3_active ?? false,
        },
      ].filter((p) => p.code && p.discount > 0 && p.active);
      setPromos(list);
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyPromo() {
    setPromoError("");
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError("Enter a promo code.");
      return;
    }
    const match = promos.find((p) => p.code.toUpperCase() === code);
    if (!match) {
      setPromoError("Invalid or expired promo code.");
      setAppliedPromo(null);
      return;
    }
    setAppliedPromo(match);
    setPromoError("");
  }

  function removePromo() {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoError("");
  }

  // ── Effective fee calculation ─────────────────────────────────────────────
  // Under-16 gets 50% off the base fee; promo applies on top of the age-adjusted fee
  const baseFee =
    isBeginner && form.age_group === "under_16" ? Math.round(fee * 0.5) : fee;
  const effectiveFee = appliedPromo
    ? Math.round(baseFee * (1 - appliedPromo.discount / 100))
    : baseFee;
  const saving = baseFee - effectiveFee;

  const feeLabel = appliedPromo
    ? `₨${effectiveFee.toLocaleString()} (${appliedPromo.discount}% off)`
    : isBeginner && form.age_group === "under_16"
      ? `₨${baseFee.toLocaleString()} (under 16 rate)`
      : `₨${fee.toLocaleString()}`;

  // Uploads go to a random, unguessable path and never overwrite an existing
  // file. The storage PATH is saved (not a public URL); admins open the file
  // through a short-lived signed URL on the Registrations page.
  async function uploadFile(
    file: File,
    folder: "receipts" | "id-proofs",
  ): Promise<string> {
    const EXT_BY_TYPE: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "application/pdf": "pdf",
    };
    const ext = EXT_BY_TYPE[file.type];
    if (!ext) throw new Error("Please upload a JPG, PNG, WebP or PDF file.");
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("That file is too large. The limit is 5 MB.");
    }
    const path = `${folder}/${courseKey}-${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from("registrations")
      .upload(path, file, { upsert: false, contentType: file.type });
    if (error) throw new Error("Upload failed. Please try again.");
    return path;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    try {
      let receipt_url: string | null = null;
      let id_proof_url: string | null = null;

      // Upload receipt for paid path
      if (!isWaitlist && !isWorkshop && form.can_afford === "yes") {
        if (!receiptFile) {
          setErrorMsg("Please upload your payment receipt.");
          setStatus("error");
          return;
        }
        receipt_url = await uploadFile(receiptFile, "receipts");

        // B-Form only for beginner under 16
        if (isBeginner && form.age_group === "under_16") {
          if (!idFile) {
            setErrorMsg("Please upload your B-Form or Smart Card.");
            setStatus("error");
            return;
          }
          id_proof_url = await uploadFile(idFile, "id-proofs");
        }
      }

      const { error } = await supabase.from("registrations").insert({
        form_type: courseKey,
        name: form.name,
        email: form.email,
        whatsapp: form.whatsapp,
        // workshop: save message, no payment fields
        queries: isWorkshop ? form.message || null : null,
        // non-workshop fields
        can_afford: isWorkshop ? null : form.can_afford || null,
        age_group: isWorkshop
          ? null
          : form.can_afford === "yes"
            ? isBeginner
              ? form.age_group
              : null
            : form.foc_age_group || null,
        receipt_url,
        id_proof_url,
        affordable_amount:
          form.can_afford === "no" ? form.affordable_amount : null,
        free_slot_reason:
          form.can_afford === "no" ? form.free_slot_reason : null,
        is_waitlist: isWaitlist,
        // promo info
        promo_code: appliedPromo?.code ?? null,
        promo_discount: appliedPromo?.discount ?? null,
        fee_paid: form.can_afford === "yes" ? effectiveFee : null,
      });

      if (error) {
        setErrorMsg("Submission failed. Please try again.");
        setStatus("error");
        return;
      }

      // Fetch WhatsApp group link for workshop
      if (isWorkshop) {
        const { data: s } = await supabase
          .from("site_settings")
          .select("workshop_whatsapp_link")
          .single();
        setWorkshopLink(s?.workshop_whatsapp_link || null);
      }

      setStatus("success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }

  // Validate submit button
  const canSubmit = Boolean(
    form.name.trim() &&
    form.email.trim() &&
    form.whatsapp.trim() &&
    (isWaitlist ||
      isWorkshop ||
      // paid - beginner needs age + receipt, and under 16 needs ID
      (form.can_afford === "yes" &&
        receiptFile &&
        (isAdvanced ||
          form.age_group === "above_16" ||
          (form.age_group === "under_16" && idFile))) ||
      // FOC slot
      (freeSlotAvailable &&
        form.can_afford === "no" &&
        form.affordable_amount.trim() &&
        form.free_slot_reason.trim())),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`px-6 py-5 border-b border-beige-200 flex items-start justify-between ${isWaitlist ? "bg-amber-50" : "bg-forest-50"}`}
        >
          <div>
            <h3 className="font-bold text-chocolate-700 text-base">
              {isWaitlist
                ? `Join Waitlist - ${courseName}`
                : `Register for ${courseName}`}
            </h3>
            <p className="text-sm">
              Please ensure that Rasekh is a{" "}
              <span className="font-bold">Women Only</span> Platform.
              Registrations from men will be refunded.
            </p>
            {isWaitlist && (
              <p className="text-xs text-amber-700 mt-0.5">
                Registration is closed. We&apos;ll notify you on WhatsApp when
                it opens.
              </p>
            )}
            {!isWaitlist && !isWorkshop && freeSlotAvailable && (
              <p className="text-xs text-forest-700 mt-0.5">
                Fee: ₨{fee.toLocaleString()} · Limited free slots available for
                those who qualify.
              </p>
            )}
            {!isWaitlist && !isWorkshop && !freeSlotAvailable && (
              <p className="text-xs text-chocolate-500 mt-0.5">
                Fee: ₨{fee.toLocaleString()} · Please have your payment receipt
                ready.
              </p>
            )}
            {isWorkshop && (
              <p className="text-xs text-forest-700 mt-0.5">
                Free · You&apos;ll receive a WhatsApp group link after
                registration.
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-chocolate-400 hover:text-chocolate-700 text-xl leading-none ml-4 shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Success */}
        {status === "success" ? (
          <div className="px-6 py-12 text-center">
            <div className="w-16 h-16 bg-forest-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="h-8 w-8 text-forest-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <p className="text-forest-700 font-bold text-lg">
              {isWaitlist
                ? "You're on the waitlist!"
                : isWorkshop
                  ? "You're registered!"
                  : "Registration received!"}
            </p>
            {isWorkshop ? (
              safeHttpUrl(workshopLink) ? (
                <div className="mt-3 space-y-3">
                  <p className="text-sm text-chocolate-600">
                    Join the WhatsApp group for this session:
                  </p>
                  <a
                    href={safeHttpUrl(workshopLink) ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-forest-600 hover:bg-forest-700 text-white font-semibold px-6 py-2.5 rounded-xl transition text-sm"
                  >
                    Join WhatsApp Group
                  </a>
                </div>
              ) : (
                <p className="text-sm text-chocolate-500 mt-2">
                  We will send you the WhatsApp group link before the session.
                  Jazakillah!
                </p>
              )
            ) : (
              <p className="text-sm text-chocolate-500 mt-2 leading-relaxed">
                {isWaitlist
                  ? "We'll message you on WhatsApp when registration opens. Jazakillah!"
                  : form.can_afford === "yes"
                    ? "We'll verify your payment and confirm your seat via WhatsApp. Jazakillah!"
                    : "We'll review your application and get back to you via WhatsApp. Jazakillah!"}
              </p>
            )}
            <button
              onClick={onClose}
              className="mt-6 text-sm text-forest-600 hover:underline"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
            {/* ── Basic fields - all forms ── */}
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="Fatima Ahmed"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="fatima@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-700 mb-1">
                WhatsApp Number <span className="text-red-500">*</span>
              </label>
              <input
                required
                type="tel"
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
                placeholder="03XX XXXXXXX"
              />
            </div>

            {/* ── WORKSHOP: message only, then done ── */}
            {isWorkshop && (
              <div>
                <label className="block text-sm font-medium text-chocolate-700 mb-1">
                  Message (optional)
                </label>
                <textarea
                  rows={3}
                  value={form.message}
                  onChange={(e) =>
                    setForm({ ...form, message: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100 resize-none"
                  placeholder="Any questions before the session?"
                />
              </div>
            )}

            {/* ── WAITLIST: just basic fields + submit ── */}

            {/* ── PAID COURSES (beginner + advanced, not waitlist) ── */}
            {!isWorkshop && !isWaitlist && (
              <>
                {/* Can you afford? */}
                <div>
                  <label className="block text-sm font-medium text-chocolate-700 mb-2">
                    Can you afford the course fee of ₨{fee.toLocaleString()}?{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-3">
                    {(["yes", "no"] as const).map((opt) => {
                      if (opt === "no" && !freeSlotAvailable) return null;
                      return (
                        <label
                          key={opt}
                          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer transition flex-1 justify-center ${
                            form.can_afford === opt
                              ? opt === "yes"
                                ? "border-forest-500 bg-forest-50"
                                : "border-amber-400 bg-amber-50"
                              : "border-beige-300 hover:border-beige-400"
                          }`}
                        >
                          <input
                            type="radio"
                            name="can_afford"
                            value={opt}
                            checked={form.can_afford === opt}
                            onChange={() =>
                              setForm({
                                ...form,
                                can_afford: opt,
                                age_group: "",
                                affordable_amount: "",
                                free_slot_reason: "",
                                foc_age_group: "",
                              })
                            }
                            className="accent-forest-600"
                          />
                          <span className="text-sm font-medium text-chocolate-700">
                            {opt === "yes" ? "Yes, I can" : "No, I cannot"}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {!freeSlotAvailable && (
                    <p className="text-xs text-chocolate-400 mt-1.5">
                      Free slots are not available for this batch.
                    </p>
                  )}
                </div>

                {/* ── YES path ── */}
                {form.can_afford === "yes" && (
                  <div className="bg-forest-50 border border-forest-200 rounded-xl p-4 space-y-4">
                    {/* Age group - beginner only */}
                    {isBeginner && (
                      <div>
                        <label className="block text-sm font-semibold text-forest-700 mb-2">
                          How old are you?{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <div className="flex gap-3">
                          {(
                            [
                              { val: "above_16", label: "Older than 16" },
                              { val: "under_16", label: "16 or younger" },
                            ] as const
                          ).map((opt) => (
                            <label
                              key={opt.val}
                              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer transition flex-1 justify-center ${
                                form.age_group === opt.val
                                  ? "border-forest-500 bg-forest-100"
                                  : "border-forest-200 bg-white hover:border-forest-400"
                              }`}
                            >
                              <input
                                type="radio"
                                name="age_group"
                                value={opt.val}
                                checked={form.age_group === opt.val}
                                onChange={() =>
                                  setForm({ ...form, age_group: opt.val })
                                }
                                className="accent-forest-600"
                              />
                              <span className="text-sm font-medium text-forest-800">
                                {opt.label}
                              </span>
                            </label>
                          ))}
                        </div>
                        {form.age_group && !appliedPromo && (
                          <p className="text-xs text-forest-600 mt-1.5">
                            Your fee: <strong>{feeLabel}</strong>
                          </p>
                        )}
                      </div>
                    )}

                    {/* ── Promo Code ── */}
                    {promos.length > 0 && (
                      <div>
                        <label className="block text-sm font-semibold text-forest-700 mb-2">
                          Promo Code{" "}
                          <span className="text-xs font-normal text-forest-500">
                            (optional)
                          </span>
                        </label>
                        {appliedPromo ? (
                          <div className="flex items-center gap-3 bg-forest-100 border border-forest-400 rounded-lg px-4 py-2.5">
                            <svg
                              className="h-4 w-4 text-forest-600 shrink-0"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                              />
                            </svg>
                            <div className="flex-1">
                              <span className="font-mono font-bold text-forest-700 text-sm">
                                {appliedPromo.code}
                              </span>
                              <span className="text-forest-600 text-sm">
                                {" "}
                                — {appliedPromo.discount}% off applied!
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={removePromo}
                              className="text-forest-500 hover:text-red-500 text-xs underline transition"
                            >
                              Remove
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={promoInput}
                              onChange={(e) => {
                                setPromoInput(e.target.value.toUpperCase());
                                setPromoError("");
                              }}
                              onKeyDown={(e) =>
                                e.key === "Enter" &&
                                (e.preventDefault(), applyPromo())
                              }
                              placeholder="Enter code"
                              className="flex-1 px-4 py-2.5 rounded-lg border border-forest-200 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-white font-mono uppercase tracking-wider"
                            />
                            <button
                              type="button"
                              onClick={applyPromo}
                              className="px-4 py-2.5 bg-forest-600 hover:bg-forest-700 text-white text-sm font-medium rounded-lg transition shrink-0"
                            >
                              Apply
                            </button>
                          </div>
                        )}
                        {promoError && (
                          <p className="text-xs text-red-500 mt-1">
                            {promoError}
                          </p>
                        )}
                      </div>
                    )}

                    {/* ── Fee summary (shown when age chosen or advanced) ── */}
                    {(isAdvanced || form.age_group) && (
                      <div
                        className={`rounded-lg px-4 py-3 border ${appliedPromo ? "bg-forest-100 border-forest-400" : "bg-white border-forest-200"}`}
                      >
                        <p className="text-xs font-semibold text-forest-700 mb-1">
                          Fee Summary
                        </p>
                        {isBeginner && form.age_group === "under_16" && (
                          <div className="flex justify-between text-xs text-forest-600">
                            <span>Base fee (under 16)</span>
                            <span>₨{baseFee.toLocaleString()}</span>
                          </div>
                        )}
                        {!appliedPromo && (
                          <div className="flex justify-between text-sm font-bold text-forest-700">
                            <span>Total</span>
                            <span>₨{baseFee.toLocaleString()}</span>
                          </div>
                        )}
                        {appliedPromo && (
                          <>
                            <div className="flex justify-between text-xs text-forest-600">
                              <span>Original fee</span>
                              <span className="line-through">
                                ₨{baseFee.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between text-xs text-forest-600">
                              <span>
                                Promo discount ({appliedPromo.discount}%)
                              </span>
                              <span className="text-forest-600">
                                − ₨{saving.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm font-bold text-forest-700 border-t border-forest-300 pt-1 mt-1">
                              <span>You pay</span>
                              <span>₨{effectiveFee.toLocaleString()}</span>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {/* Receipt - shown when age is selected (beginner) or immediately (advanced) */}
                    {(isAdvanced || form.age_group) && (
                      <div>
                        <p className="text-sm font-semibold text-forest-700 mb-1">
                          Payment Receipt{" "}
                          <span className="text-red-500">*</span>
                        </p>
                        <div className="grid">
                          <p className="text-sm font-lg text-forest-700 mb-1">
                            Bank Name: Askari Bank ltd{" "}
                          </p>
                          <p className="text-sm font-lg text-forest-700 mb-1">
                            Account Title: Rasekh{" "}
                          </p>
                          <p className="text-sm font-lg text-forest-700 mb-1">
                            Account no. 00081202000166{" "}
                          </p>
                          <p className="text-sm font-lg text-forest-700 mb-1">
                            IBAN: PK75ASCM0008120200010166{" "}
                          </p>
                        </div>
                        <p className="text-xs text-forest-600 mb-2">
                          {appliedPromo
                            ? `Send ₨${effectiveFee.toLocaleString()} to our account (promo applied), then upload the screenshot here.`
                            : "Send the payment to our account first, then upload the screenshot here."}
                        </p>
                        <FileUploadZone
                          id="receipt-upload"
                          file={receiptFile}
                          onFile={setReceiptFile}
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          label="Upload payment screenshot"
                          hint="JPG, PNG, or PDF · Max 10 MB"
                        />
                      </div>
                    )}

                    {/* B-Form - beginner under 16 only */}
                    {isBeginner && form.age_group === "under_16" && (
                      <div>
                        <p className="text-sm font-semibold text-forest-700 mb-1">
                          B-Form / Smart Card{" "}
                          <span className="text-red-500">*</span>
                        </p>
                        <p className="text-xs text-forest-600 mb-2">
                          Upload your B-Form or Smart Card to confirm your age
                          and receive the discounted rate.
                        </p>
                        <FileUploadZone
                          id="id-upload"
                          file={idFile}
                          onFile={setIdFile}
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          label="Upload B-Form or Smart Card"
                          hint="JPG, PNG, or PDF · Max 10 MB"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* ── NO path - FOC slot ── */}
                {form.can_afford === "no" && freeSlotAvailable && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-4">
                    <p className="text-sm font-semibold text-amber-800">
                      Free Slot Application
                    </p>
                    <p className="text-xs text-amber-700">
                      We have limited free slots for students who genuinely
                      cannot afford the fee. Please answer honestly.
                    </p>

                    {/* Age group for FOC - beginner only */}
                    {isBeginner && (
                      <div>
                        <label className="block text-sm font-medium text-chocolate-700 mb-2">
                          How old are you?
                        </label>
                        <div className="flex gap-3">
                          {(
                            [
                              { val: "above_16", label: "Older than 16" },
                              { val: "under_16", label: "16 or younger" },
                            ] as const
                          ).map((opt) => (
                            <label
                              key={opt.val}
                              className={`flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer transition flex-1 justify-center text-sm ${
                                form.foc_age_group === opt.val
                                  ? "border-amber-500 bg-amber-100"
                                  : "border-amber-200 bg-white hover:border-amber-400"
                              }`}
                            >
                              <input
                                type="radio"
                                name="foc_age_group"
                                value={opt.val}
                                checked={form.foc_age_group === opt.val}
                                onChange={() =>
                                  setForm({ ...form, foc_age_group: opt.val })
                                }
                                className="accent-amber-600"
                              />
                              <span className="font-medium text-chocolate-700">
                                {opt.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-chocolate-700 mb-1">
                        How much can you comfortably pay?{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={form.affordable_amount}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            affordable_amount: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-white"
                        placeholder="e.g. ₨500 or nothing right now"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-chocolate-700 mb-1">
                        Why do you deserve a free slot?{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={form.free_slot_reason}
                        onChange={(e) =>
                          setForm({ ...form, free_slot_reason: e.target.value })
                        }
                        className="w-full px-4 py-2.5 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-white resize-none"
                        placeholder="Tell us about your situation and why you want to learn..."
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {status === "error" && (
              <p className="text-red-500 text-sm">{errorMsg}</p>
            )}

            <button
              type="submit"
              disabled={
                status === "loading" ||
                (!isWaitlist && !isWorkshop && !canSubmit)
              }
              className={`w-full text-white font-medium py-3 rounded-xl transition disabled:opacity-50 ${
                isWaitlist
                  ? "bg-amber-600 hover:bg-amber-700"
                  : form.can_afford === "no"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-forest-600 hover:bg-forest-700"
              }`}
            >
              {status === "loading"
                ? "Submitting..."
                : isWaitlist
                  ? "Join Waitlist"
                  : isWorkshop
                    ? "Register for Workshop"
                    : form.can_afford === "no"
                      ? "Apply for Free Slot"
                      : "Register Now"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
