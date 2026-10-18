"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Settings = {
  id: string;
  workshop_date: string;
  workshop_time: string;
  workshop_registration_open: boolean;
  workshop_free_slots: number;
  workshop_total_slots: number;
  workshop_slots_visible: boolean;
  workshop_whatsapp_link: string;
  workshop_name: string;
  workshop_description: string;
  stat_students: number;
  stat_batches: number;
  stat_websites: number;
  wd_registration_open: boolean;
  wd_fee_above_16: number;
  wd_fee_under_16: number;
  wd_batch_start: string;
  wd_class_days: string;
  wd_class_time: string;
  wd_seats_left: number;
  wd_total_seats: number;
  wd_free_slots_available: boolean;
  wd_free_slots_total: number;
  wd_free_slots_left: number;
  prog_registration_open: boolean;
  prog_fee_above_16: number;
  prog_fee_under_16: number;
  prog_batch_start: string;
  prog_class_days: string;
  prog_class_time: string;
  prog_seats_left: number;
  prog_total_seats: number;
  prog_free_slots_available: boolean;
  prog_free_slots_total: number;
  prog_free_slots_left: number;
  cyber_registration_open: boolean;
  cyber_fee_above_16: number;
  cyber_fee_under_16: number;
  cyber_batch_start: string;
  cyber_class_days: string;
  cyber_class_time: string;
  cyber_seats_left: number;
  cyber_total_seats: number;
  cyber_free_slots_available: boolean;
  cyber_free_slots_total: number;
  cyber_free_slots_left: number;
  adv_web_registration_open: boolean;
  adv_web_fee: number;
  adv_web_batch_start: string;
  adv_web_class_days: string;
  adv_web_class_time: string;
  adv_web_seats_left: number;
  adv_web_total_seats: number;
  adv_web_free_slots_available: boolean;
  adv_web_free_slots_total: number;
  adv_web_free_slots_left: number;
  cyber_range_registration_open: boolean;
  cyber_range_fee: number;
  cyber_range_batch_start: string;
  cyber_range_class_days: string;
  cyber_range_class_time: string;
  cyber_range_seats_left: number;
  cyber_range_total_seats: number;
  cyber_range_free_slots_available: boolean;
  cyber_range_free_slots_total: number;
  cyber_range_free_slots_left: number;
  ml_registration_open: boolean;
  ml_fee: number;
  ml_batch_start: string;
  ml_class_days: string;
  ml_class_time: string;
  ml_seats_left: number;
  ml_total_seats: number;
  ml_free_slots_available: boolean;
  ml_free_slots_total: number;
  ml_free_slots_left: number;
  // Promo codes
  promo_1_code: string;
  promo_1_discount: number;
  promo_1_active: boolean;
  promo_2_code: string;
  promo_2_discount: number;
  promo_2_active: boolean;
  promo_3_code: string;
  promo_3_discount: number;
  promo_3_active: boolean;
};

function Toggle({
  value,
  onChange,
  label,
  description,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-start justify-between py-2 gap-4">
      <div>
        <p className="text-sm text-chocolate-700">{label}</p>
        {description && (
          <p className="text-xs text-chocolate-400 mt-0.5">{description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${value ? "bg-forest-600" : "bg-beige-400"}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${value ? "translate-x-6" : "translate-x-1"}`}
        />
      </button>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  hint,
  placeholder,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  hint?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-chocolate-600 mb-1">
        {label}
      </label>
      <input
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
      />
      {hint && <p className="text-xs text-chocolate-400 mt-1">{hint}</p>}
    </div>
  );
}

/** Seats row: shows total + remaining side by side with a visual fill bar */
function SeatsRow({
  totalKey,
  leftKey,
  settings,
  onChange,
  label = "Seats",
}: {
  totalKey: keyof Settings;
  leftKey: keyof Settings;
  settings: Settings;
  onChange: (key: keyof Settings, value: number) => void;
  label?: string;
}) {
  const total = settings[totalKey] as number;
  const left = settings[leftKey] as number;
  const taken = Math.max(0, total - left);
  const pct = total > 0 ? Math.round((taken / total) * 100) : 0;

  return (
    <div className="col-span-2 bg-beige-50 border border-beige-200 rounded-xl p-4 space-y-3">
      <p className="text-xs font-semibold text-chocolate-600">{label}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Total seats"
          type="number"
          value={total}
          onChange={(v) => onChange(totalKey, Number(v))}
          hint="Set when opening a new batch"
        />
        <Field
          label="Seats remaining"
          type="number"
          value={left}
          onChange={(v) => onChange(leftKey, Number(v))}
          hint="Auto-decrements on registration"
        />
      </div>
      {total > 0 && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-chocolate-500">
            <span>
              {taken} taken · {left} left
            </span>
            <span>{pct}% full</span>
          </div>
          <div className="h-2 rounded-full bg-beige-200 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${pct >= 90 ? "bg-red-400" : pct >= 60 ? "bg-amber-400" : "bg-forest-500"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/** Free-slots row: total free + remaining */
function FreeSlotsRow({
  totalKey,
  leftKey,
  settings,
  onChange,
}: {
  totalKey: keyof Settings;
  leftKey: keyof Settings;
  settings: Settings;
  onChange: (key: keyof Settings, value: number) => void;
}) {
  const total = (settings[totalKey] as number | undefined) ?? 0;
  const left = settings[leftKey] as number;
  const taken = Math.max(0, total - left);

  return (
    <div className="col-span-2 bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
      <p className="text-xs font-semibold text-amber-800">
        Free / Subsidised Slots{" "}
        <span className="font-normal text-amber-600">
          (toggle above controls visibility on the public form)
        </span>
      </p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-chocolate-600 mb-1">
            Total free slots
          </label>
          <input
            type="number"
            value={total}
            onChange={(e) => onChange(totalKey, Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-amber-300 focus:ring-2 focus:ring-amber-400 outline-none text-sm bg-white"
          />
          <p className="text-xs text-chocolate-400 mt-1">
            Set when opening batch
          </p>
        </div>
        <div>
          <label className="block text-xs font-medium text-chocolate-600 mb-1">
            Free slots remaining
          </label>
          <input
            type="number"
            value={left}
            onChange={(e) => onChange(leftKey, Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-amber-300 focus:ring-2 focus:ring-amber-400 outline-none text-sm bg-white"
          />
          <p className="text-xs text-chocolate-400 mt-1">
            Auto-decrements on free-slot application
          </p>
        </div>
      </div>
      {total > 0 && (
        <p className="text-xs text-amber-700">
          {taken} awarded · {left} available
        </p>
      )}
    </div>
  );
}

function BeginnerCourseSection({
  title,
  prefix,
  settings,
  onChange,
}: {
  title: string;
  prefix: string;
  settings: Settings;
  onChange: (key: keyof Settings, value: string | number | boolean) => void;
}) {
  const openKey = `${prefix}_registration_open` as keyof Settings;
  const feeAboveKey = `${prefix}_fee_above_16` as keyof Settings;
  const feeUnderKey = `${prefix}_fee_under_16` as keyof Settings;
  const batchKey = `${prefix}_batch_start` as keyof Settings;
  const daysKey = `${prefix}_class_days` as keyof Settings;
  const timeKey = `${prefix}_class_time` as keyof Settings;
  const seatsKey = `${prefix}_seats_left` as keyof Settings;
  const totalKey = `${prefix}_total_seats` as keyof Settings;
  const freeSlotsKey = `${prefix}_free_slots_available` as keyof Settings;
  const freeLeftKey = `${prefix}_free_slots_left` as keyof Settings;
  const isOpen = settings[openKey] as boolean;
  const freeSlots = settings[freeSlotsKey] as boolean;

  return (
    <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-chocolate-700">{title}</h3>
        <div className="flex gap-2">
          {freeSlots && (
            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-amber-100 text-amber-700">
              Free slots on
            </span>
          )}
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full ${isOpen ? "bg-forest-100 text-forest-700" : "bg-red-100 text-red-600"}`}
          >
            {isOpen ? "Open" : "Waitlist"}
          </span>
        </div>
      </div>
      <div className="space-y-2 border-b border-beige-200 pb-3">
        <Toggle
          label="Registration open"
          description="Off = waitlist form shown instead"
          value={isOpen}
          onChange={(v) => onChange(openKey, v)}
        />
        <Toggle
          label="Free slots available"
          description="On = students who cannot afford can apply for a free slot"
          value={freeSlots}
          onChange={(v) => onChange(freeSlotsKey, v)}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Fee above 16 (₨)"
          type="number"
          value={settings[feeAboveKey] as number}
          onChange={(v) => onChange(feeAboveKey, Number(v))}
        />
        <Field
          label="Fee under 16 (₨)"
          type="number"
          value={settings[feeUnderKey] as number}
          onChange={(v) => onChange(feeUnderKey, Number(v))}
        />
        <Field
          label="Batch start date"
          value={settings[batchKey] as string}
          onChange={(v) => onChange(batchKey, v)}
        />
        <Field
          label="Class time"
          value={settings[timeKey] as string}
          onChange={(v) => onChange(timeKey, v)}
        />
        <div className="col-span-2">
          <Field
            label="Class days"
            value={settings[daysKey] as string}
            onChange={(v) => onChange(daysKey, v)}
          />
        </div>
        <SeatsRow
          totalKey={totalKey}
          leftKey={seatsKey}
          settings={settings}
          onChange={(k, v) => onChange(k, v)}
        />
        <FreeSlotsRow
          totalKey={`${prefix}_free_slots_total` as keyof Settings}
          leftKey={freeLeftKey}
          settings={settings}
          onChange={(k, v) => onChange(k, v)}
        />
      </div>
    </div>
  );
}

function AdvancedCourseSection({
  title,
  prefix,
  settings,
  onChange,
}: {
  title: string;
  prefix: string;
  settings: Settings;
  onChange: (key: keyof Settings, value: string | number | boolean) => void;
}) {
  const openKey = `${prefix}_registration_open` as keyof Settings;
  const feeKey = `${prefix}_fee` as keyof Settings;
  const batchKey = `${prefix}_batch_start` as keyof Settings;
  const daysKey = `${prefix}_class_days` as keyof Settings;
  const timeKey = `${prefix}_class_time` as keyof Settings;
  const seatsKey = `${prefix}_seats_left` as keyof Settings;
  const totalKey = `${prefix}_total_seats` as keyof Settings;
  const freeSlotsKey = `${prefix}_free_slots_available` as keyof Settings;
  const freeLeftKey = `${prefix}_free_slots_left` as keyof Settings;
  const isOpen = settings[openKey] as boolean;
  const freeSlots = settings[freeSlotsKey] as boolean;

  return (
    <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-chocolate-700">{title}</h3>
          <p className="text-xs text-chocolate-400 mt-0.5">
            Advanced - single flat fee
          </p>
        </div>
        <div className="flex gap-2">
          {freeSlots && (
            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-amber-100 text-amber-700">
              Free slots on
            </span>
          )}
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full ${isOpen ? "bg-forest-100 text-forest-700" : "bg-red-100 text-red-600"}`}
          >
            {isOpen ? "Open" : "Waitlist"}
          </span>
        </div>
      </div>
      <div className="space-y-2 border-b border-beige-200 pb-3">
        <Toggle
          label="Registration open"
          description="Off = waitlist form shown instead"
          value={isOpen}
          onChange={(v) => onChange(openKey, v)}
        />
        <Toggle
          label="Free slots available"
          description="On = students who cannot afford can apply for a free slot"
          value={freeSlots}
          onChange={(v) => onChange(freeSlotsKey, v)}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Course fee (₨)"
          type="number"
          value={settings[feeKey] as number}
          onChange={(v) => onChange(feeKey, Number(v))}
        />
        <Field
          label="Batch start date"
          value={settings[batchKey] as string}
          onChange={(v) => onChange(batchKey, v)}
        />
        <Field
          label="Class time"
          value={settings[timeKey] as string}
          onChange={(v) => onChange(timeKey, v)}
        />
        <div className="col-span-2">
          <Field
            label="Class days"
            value={settings[daysKey] as string}
            onChange={(v) => onChange(daysKey, v)}
          />
        </div>
        <SeatsRow
          totalKey={totalKey}
          leftKey={seatsKey}
          settings={settings}
          onChange={(k, v) => onChange(k, v)}
        />
        <FreeSlotsRow
          totalKey={`${prefix}_free_slots_total` as keyof Settings}
          leftKey={freeLeftKey}
          settings={settings}
          onChange={(k, v) => onChange(k, v)}
        />
      </div>
    </div>
  );
}

/** Single promo code row */
function PromoRow({
  n,
  code,
  discount,
  active,
  onChange,
}: {
  n: 1 | 2 | 3;
  code: string;
  discount: number;
  active: boolean;
  onChange: (key: keyof Settings, value: string | number | boolean) => void;
}) {
  const codeKey = `promo_${n}_code` as keyof Settings;
  const discountKey = `promo_${n}_discount` as keyof Settings;
  const activeKey = `promo_${n}_active` as keyof Settings;

  return (
    <div
      className={`rounded-xl border p-4 space-y-3 transition ${active ? "border-forest-300 bg-forest-50" : "border-beige-200 bg-beige-50"}`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-chocolate-600">Promo {n}</p>
        <button
          type="button"
          onClick={() => onChange(activeKey, !active)}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0 ${active ? "bg-forest-600" : "bg-beige-400"}`}
        >
          <span
            className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${active ? "translate-x-5" : "translate-x-1"}`}
          />
        </button>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <label className="block text-xs font-medium text-chocolate-600 mb-1">
            Code
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => onChange(codeKey, e.target.value.toUpperCase())}
            placeholder="e.g. RASEKH20"
            className="w-full px-3 py-2 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-white font-mono uppercase tracking-wider"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-chocolate-600 mb-1">
            Discount %
          </label>
          <div className="relative">
            <input
              type="number"
              min={1}
              max={100}
              value={discount}
              onChange={(e) => onChange(discountKey, Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-white"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-chocolate-400 pointer-events-none">
              %
            </span>
          </div>
        </div>
      </div>
      {code && discount > 0 && (
        <p className="text-xs text-forest-700">
          <span className="font-mono font-semibold">{code}</span> gives{" "}
          <span className="font-semibold">{discount}% off</span> ·{" "}
          {active ? "Active" : "Inactive (won't work on forms)"}
        </p>
      )}
    </div>
  );
}

export default function SiteSettingsPage() {
  const supabase = createClient();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    const run = async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("*")
        .single();
      if (data) setSettings(data as Settings);
      setLoading(false);
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function update(key: keyof Settings, value: string | number | boolean) {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function save() {
    if (!settings) return;
    setSaving(true);
    await supabase
      .from("site_settings")
      .update({ ...settings, updated_at: new Date().toISOString() })
      .eq("id", settings.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  if (loading)
    return (
      <div className="py-16 text-center text-chocolate-500 text-sm">
        Loading...
      </div>
    );
  if (!settings)
    return (
      <div className="py-16 text-center text-red-500 text-sm">
        Settings not found. Run the SQL migration first.
      </div>
    );

  const workshopTaken = Math.max(
    0,
    settings.workshop_total_slots - settings.workshop_free_slots,
  );
  const workshopPct =
    settings.workshop_total_slots > 0
      ? Math.round((workshopTaken / settings.workshop_total_slots) * 100)
      : 0;

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-chocolate-700">
            Site Settings
          </h2>
          <p className="text-sm text-chocolate-500 mt-1">
            All changes reflect live on the public website instantly.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {saved && (
            <span className="text-forest-600 text-sm font-medium">
              ✓ Saved!
            </span>
          )}
          <button
            onClick={save}
            disabled={saving}
            className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition"
          >
            {saving ? "Saving..." : "Save All Changes"}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-semibold text-chocolate-700">Stats Strip</h3>
          <p className="text-xs text-chocolate-400 mt-1">
            Shown on the homepage to build social proof.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field
            label="Students Trained"
            type="number"
            value={settings.stat_students}
            onChange={(v) => update("stat_students", Number(v))}
          />
          <Field
            label="Batches Run"
            type="number"
            value={settings.stat_batches}
            onChange={(v) => update("stat_batches", Number(v))}
          />
          <Field
            label="Websites Built"
            type="number"
            value={settings.stat_websites}
            onChange={(v) => update("stat_websites", Number(v))}
          />
        </div>
      </div>

      {/* Promo Codes */}
      <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-semibold text-chocolate-700">Promo Codes</h3>
          <p className="text-xs text-chocolate-400 mt-1">
            Students enter these on the registration form to get a discount on
            the course fee. Toggle off to deactivate without deleting.
          </p>
        </div>
        <div className="space-y-3">
          <PromoRow
            n={1}
            code={settings.promo_1_code ?? ""}
            discount={settings.promo_1_discount ?? 0}
            active={settings.promo_1_active ?? false}
            onChange={update}
          />
          <PromoRow
            n={2}
            code={settings.promo_2_code ?? ""}
            discount={settings.promo_2_discount ?? 0}
            active={settings.promo_2_active ?? false}
            onChange={update}
          />
          <PromoRow
            n={3}
            code={settings.promo_3_code ?? ""}
            discount={settings.promo_3_discount ?? 0}
            active={settings.promo_3_active ?? false}
            onChange={update}
          />
        </div>
      </div>

      {/* Workshop */}
      <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-chocolate-700">
            Free Workshop &mdash; &ldquo;Are you safe?&rdquo;
          </h3>
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full ${settings.workshop_registration_open ? "bg-forest-100 text-forest-700" : "bg-red-100 text-red-600"}`}
          >
            {settings.workshop_registration_open ? "Open" : "Closed"}
          </span>
        </div>
        <div className="space-y-2 border-b border-beige-200 pb-3">
          <Toggle
            label="Registration open"
            value={settings.workshop_registration_open}
            onChange={(v) => update("workshop_registration_open", v)}
          />
          <Toggle
            label="Show slots count on public site"
            value={settings.workshop_slots_visible}
            onChange={(v) => update("workshop_slots_visible", v)}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <Field
              label="Next Session Date (e.g. June 28, 2026)"
              value={settings.workshop_date}
              onChange={(v) => update("workshop_date", v)}
            />
          </div>
          <Field
            label="Time"
            value={settings.workshop_time}
            onChange={(v) => update("workshop_time", v)}
          />
        </div>

        {/* Workshop seats */}
        <div className="bg-beige-50 border border-beige-200 rounded-xl p-4 space-y-3">
          <p className="text-xs font-semibold text-chocolate-600">
            Workshop Slots
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Total slots"
              type="number"
              value={settings.workshop_total_slots}
              onChange={(v) => update("workshop_total_slots", Number(v))}
              hint="Set when scheduling a new session"
            />
            <Field
              label="Slots remaining"
              type="number"
              value={settings.workshop_free_slots}
              onChange={(v) => update("workshop_free_slots", Number(v))}
              hint="Auto-decrements on each registration"
            />
          </div>
          {settings.workshop_total_slots > 0 && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-chocolate-500">
                <span>
                  {workshopTaken} registered · {settings.workshop_free_slots}{" "}
                  left
                </span>
                <span>{workshopPct}% full</span>
              </div>
              <div className="h-2 rounded-full bg-beige-200 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${workshopPct >= 90 ? "bg-red-400" : workshopPct >= 60 ? "bg-amber-400" : "bg-forest-500"}`}
                  style={{ width: `${workshopPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3">
          <Field
            label="Workshop Name (shown on registration modal)"
            value={settings.workshop_name ?? ""}
            onChange={(v) => update("workshop_name", v)}
          />
          <div>
            <label className="block text-xs font-medium text-chocolate-600 mb-1">
              Workshop Description (shown on homepage card)
            </label>
            <textarea
              value={settings.workshop_description ?? ""}
              onChange={(e) => update("workshop_description", e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100 resize-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-chocolate-600 mb-1">
            WhatsApp Group Link
          </label>
          <input
            type="url"
            value={settings.workshop_whatsapp_link ?? ""}
            onChange={(e) => update("workshop_whatsapp_link", e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-beige-400 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-beige-100"
            placeholder="https://chat.whatsapp.com/..."
          />
          <p className="text-xs text-chocolate-400 mt-1">
            Shown to students after they register for the workshop.
          </p>
        </div>
      </div>

      {/* Beginner courses */}
      <p className="text-xs font-semibold text-chocolate-500 uppercase tracking-wide">
        Beginner Courses
      </p>
      <BeginnerCourseSection
        title="Web Development"
        prefix="wd"
        settings={settings}
        onChange={update}
      />
      <BeginnerCourseSection
        title="Programming - Intro to AI"
        prefix="prog"
        settings={settings}
        onChange={update}
      />
      <BeginnerCourseSection
        title="Cyber Security"
        prefix="cyber"
        settings={settings}
        onChange={update}
      />

      {/* Advanced courses */}
      <p className="text-xs font-semibold text-chocolate-500 uppercase tracking-wide">
        Advanced Courses
      </p>
      <AdvancedCourseSection
        title="Advanced Web Technologies"
        prefix="adv_web"
        settings={settings}
        onChange={update}
      />
      <AdvancedCourseSection
        title="Cyber Range"
        prefix="cyber_range"
        settings={settings}
        onChange={update}
      />
      <AdvancedCourseSection
        title="Machine Learning"
        prefix="ml"
        settings={settings}
        onChange={update}
      />

      <div className="flex items-center gap-3 pb-8">
        {saved && (
          <span className="text-forest-600 text-sm font-medium">✓ Saved!</span>
        )}
        <button
          onClick={save}
          disabled={saving}
          className="bg-forest-600 hover:bg-forest-700 disabled:opacity-60 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition"
        >
          {saving ? "Saving..." : "Save All Changes"}
        </button>
      </div>
    </div>
  );
}
