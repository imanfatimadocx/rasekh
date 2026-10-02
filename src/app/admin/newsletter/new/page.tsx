"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { Extension } from "@tiptap/core";
import type { Editor } from "@tiptap/react";

// ── FontSize extension (TipTap free) ──────────────────────────────────────────
const FontSize = Extension.create({
  name: "fontSize",
  addGlobalAttributes() {
    return [
      {
        types: ["textStyle"],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (el: HTMLElement) => el.style.fontSize || null,
            renderHTML: (attrs: Record<string, string | null>) =>
              attrs.fontSize ? { style: `font-size: ${attrs.fontSize}` } : {},
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setFontSize:
        (size: string) =>
        ({ chain }: { chain: () => ReturnType<Editor["chain"]> }) =>
          chain().setMark("textStyle", { fontSize: size }).run(),
      unsetFontSize:
        () =>
        ({ chain }: { chain: () => ReturnType<Editor["chain"]> }) =>
          chain()
            .setMark("textStyle", { fontSize: null })
            .removeEmptyTextStyle()
            .run(),
    } as Record<string, unknown>;
  },
});

// ── Toolbar ───────────────────────────────────────────────────────────────────

const FONTS = [
  "Default",
  "Georgia",
  "Times New Roman",
  "Courier New",
  "Arial",
  "Verdana",
  "Trebuchet MS",
];
const FONT_SIZES = [
  "12px",
  "14px",
  "16px",
  "18px",
  "20px",
  "24px",
  "28px",
  "32px",
  "40px",
  "48px",
];
const COLORS = [
  "#1a1a1a",
  "#2d5a27",
  "#7c4a1e",
  "#dc2626",
  "#2563eb",
  "#7c3aed",
  "#b45309",
  "#065f46",
  "#be185d",
  "#374151",
];

function ToolbarBtn({
  onClick,
  active,
  title,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
      title={title}
      className={`px-2 py-1.5 rounded text-sm transition ${
        active
          ? "bg-forest-600 text-white"
          : "text-chocolate-700 hover:bg-beige-200"
      }`}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor }: { editor: Editor | null }) {
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const imageInputRef = useRef<HTMLInputElement>(null);

  if (!editor) return null;

  function insertImage(url: string) {
    if (url) editor!.chain().focus().setImage({ src: url }).run();
  }

  function setLink() {
    if (linkUrl) {
      editor!.chain().focus().setLink({ href: linkUrl }).run();
    } else {
      editor!.chain().focus().unsetLink().run();
    }
    setShowLinkInput(false);
    setLinkUrl("");
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const supabase = createClient();
    const path = `newsletter/${Date.now()}-${file.name}`;
    const { data } = await supabase.storage
      .from("public-assets")
      .upload(path, file, { upsert: true });
    if (data) {
      const { data: urlData } = supabase.storage
        .from("public-assets")
        .getPublicUrl(path);
      insertImage(urlData.publicUrl);
    }
    e.target.value = "";
  }

  return (
    <div className="border-b border-beige-300 bg-beige-50 px-3 py-2 flex flex-wrap items-center gap-1 rounded-t-xl sticky top-0 z-10">
      {/* Font family */}
      <select
        className="text-xs px-2 py-1.5 rounded border border-beige-300 bg-white text-chocolate-700 focus:outline-none focus:ring-1 focus:ring-forest-500"
        onChange={(e) => {
          if (e.target.value === "Default") {
            editor.chain().focus().unsetFontFamily().run();
          } else {
            editor.chain().focus().setFontFamily(e.target.value).run();
          }
        }}
        defaultValue="Default"
      >
        {FONTS.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>

      {/* Font size */}
      <select
        className="text-xs px-2 py-1.5 rounded border border-beige-300 bg-white text-chocolate-700 focus:outline-none focus:ring-1 focus:ring-forest-500 w-20"
        onChange={(e) => {
          (
            editor.commands as unknown as { setFontSize: (s: string) => void }
          ).setFontSize(e.target.value);
        }}
        defaultValue="16px"
      >
        {FONT_SIZES.map((s) => (
          <option key={s} value={s}>
            {s.replace("px", "")}
          </option>
        ))}
      </select>

      <div className="w-px h-5 bg-beige-300 mx-1" />

      {/* Headings */}
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        active={editor.isActive("heading", { level: 1 })}
        title="Heading 1"
      >
        H1
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        active={editor.isActive("heading", { level: 2 })}
        title="Heading 2"
      >
        H2
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        active={editor.isActive("heading", { level: 3 })}
        title="Heading 3"
      >
        H3
      </ToolbarBtn>

      <div className="w-px h-5 bg-beige-300 mx-1" />

      {/* Formatting */}
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleBold().run()}
        active={editor.isActive("bold")}
        title="Bold"
      >
        <strong>B</strong>
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleItalic().run()}
        active={editor.isActive("italic")}
        title="Italic"
      >
        <em>I</em>
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        active={editor.isActive("underline")}
        title="Underline"
      >
        <u>U</u>
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleStrike().run()}
        active={editor.isActive("strike")}
        title="Strikethrough"
      >
        <s>S</s>
      </ToolbarBtn>

      <div className="w-px h-5 bg-beige-300 mx-1" />

      {/* Alignment */}
      <ToolbarBtn
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
        active={editor.isActive({ textAlign: "left" })}
        title="Align left"
      >
        ≡
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
        active={editor.isActive({ textAlign: "center" })}
        title="Center"
      >
        ≡
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
        active={editor.isActive({ textAlign: "right" })}
        title="Align right"
      >
        ≡
      </ToolbarBtn>

      <div className="w-px h-5 bg-beige-300 mx-1" />

      {/* Lists */}
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        active={editor.isActive("bulletList")}
        title="Bullet list"
      >
        • —
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        active={editor.isActive("orderedList")}
        title="Numbered list"
      >
        1.
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        active={editor.isActive("blockquote")}
        title="Blockquote"
      >
        &ldquo;&rdquo;
      </ToolbarBtn>

      <div className="w-px h-5 bg-beige-300 mx-1" />

      {/* Color */}
      <div className="flex items-center gap-1">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              editor.chain().focus().setColor(c).run();
            }}
            className="w-5 h-5 rounded-full border-2 border-white shadow-sm hover:scale-110 transition"
            style={{ backgroundColor: c }}
            title={c}
          />
        ))}
        <input
          type="color"
          className="w-5 h-5 rounded cursor-pointer border-0"
          title="Custom color"
          onInput={(e) =>
            editor
              .chain()
              .focus()
              .setColor((e.target as HTMLInputElement).value)
              .run()
          }
        />
      </div>

      <div className="w-px h-5 bg-beige-300 mx-1" />

      {/* Link */}
      <div className="relative">
        <ToolbarBtn
          onClick={() => setShowLinkInput(!showLinkInput)}
          active={editor.isActive("link")}
          title="Insert link"
        >
          🔗
        </ToolbarBtn>
        {showLinkInput && (
          <div className="absolute top-9 left-0 bg-white border border-beige-300 rounded-lg shadow-lg p-3 flex gap-2 z-20 w-72">
            <input
              autoFocus
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && setLink()}
              placeholder="https://..."
              className="flex-1 text-xs px-2 py-1.5 rounded border border-beige-300 outline-none focus:ring-1 focus:ring-forest-500"
            />
            <button
              type="button"
              onClick={setLink}
              className="text-xs bg-forest-600 text-white px-3 py-1.5 rounded hover:bg-forest-700"
            >
              Set
            </button>
          </div>
        )}
      </div>

      {/* Image upload */}
      <ToolbarBtn
        onClick={() => imageInputRef.current?.click()}
        title="Insert image"
      >
        🖼
      </ToolbarBtn>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageUpload}
      />

      {/* Divider */}
      <ToolbarBtn
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        title="Divider"
      >
        —
      </ToolbarBtn>

      <div className="w-px h-5 bg-beige-300 mx-1" />

      {/* Undo/redo */}
      <ToolbarBtn
        onClick={() => editor.chain().focus().undo().run()}
        title="Undo"
      >
        ↩
      </ToolbarBtn>
      <ToolbarBtn
        onClick={() => editor.chain().focus().redo().run()}
        title="Redo"
      >
        ↪
      </ToolbarBtn>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

function slugify(str: string) {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

export default function NewsletterEditorPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const isNew = !params?.id || params.id === "new";

  const [title, setTitle] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [loading, setLoading] = useState(!isNew);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const supabase = createClient();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // disable the ones we're adding separately
      }),
      Underline,
      Link.configure({ openOnClick: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      // `inline` is the correct option (not resizable) for standard TipTap Image
      Image.configure({ inline: false }),
      Link.configure({ openOnClick: false }),
    ],
    editorProps: {
      attributes: {
        class:
          "prose prose-chocolate max-w-none focus:outline-none min-h-[500px] px-8 py-6 text-chocolate-800",
      },
    },
    content: "",
  });

  // Load existing newsletter
  useEffect(() => {
    if (isNew || !params?.id) {
      return;
    }
    const id = params.id;
    async function load() {
      const { data } = await supabase
        .from("newsletters")
        .select("*")
        .eq("id", id)
        .single();
      if (data) {
        setTitle(data.title);
        setCoverUrl(data.cover_image_url ?? "");
        setStatus(data.status as "draft" | "published");
        editor?.commands.setContent(data.content);
      }
      setLoading(false);
    }
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.id, editor]);

  const save = useCallback(
    async (publish = false) => {
      if (!title.trim()) {
        setSaveMsg("Please add a title.");
        return;
      }
      if (publish) setPublishing(true);
      else setSaving(true);
      setSaveMsg("");

      const content = editor?.getJSON() ?? {};
      const slug = slugify(title);
      const payload = {
        title: title.trim(),
        slug,
        cover_image_url: coverUrl || null,
        content,
        status: publish ? "published" : "draft",
        ...(publish ? { published_at: new Date().toISOString() } : {}),
      };

      let id = isNew ? null : (params?.id ?? null);

      if (isNew) {
        const { data, error } = await supabase
          .from("newsletters")
          .insert(payload)
          .select("id")
          .single();
        if (error) {
          setSaveMsg("Error saving: " + error.message);
          setSaving(false);
          setPublishing(false);
          return;
        }
        id = data.id as string;
        router.replace(`/admin/newsletter/${id}/edit`);
      } else {
        const { error } = await supabase
          .from("newsletters")
          .update(payload)
          .eq("id", id!);
        if (error) {
          setSaveMsg("Error saving: " + error.message);
          setSaving(false);
          setPublishing(false);
          return;
        }
      }

      if (publish && id) {
        const res = await fetch("/api/newsletter/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newsletterId: id }),
        });
        const result = (await res.json()) as { sent?: number; error?: string };
        if (!res.ok) {
          setSaveMsg(
            `Published but email failed: ${result.error ?? "unknown error"}`,
          );
        } else {
          setSaveMsg(`Published and sent to ${result.sent ?? 0} subscribers!`);
        }
        setStatus("published");
      } else {
        setSaveMsg("Draft saved.");
      }

      setSaving(false);
      setPublishing(false);
    },
    [title, coverUrl, editor, isNew, params?.id, router, supabase],
  );

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const path = `newsletter/covers/${Date.now()}-${file.name}`;
    const { data } = await supabase.storage
      .from("public-assets")
      .upload(path, file, { upsert: true });
    if (data) {
      const { data: urlData } = supabase.storage
        .from("public-assets")
        .getPublicUrl(path);
      setCoverUrl(urlData.publicUrl);
    }
    e.target.value = "";
  }

  if (loading)
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-4 border-forest-300 border-t-forest-600 rounded-full animate-spin" />
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <button
            onClick={() => router.push("/admin/newsletter")}
            className="text-sm text-forest-600 hover:underline"
          >
            ← All Newsletters
          </button>
          <h2 className="text-2xl font-bold text-chocolate-700 mt-1">
            {isNew ? "New Newsletter" : "Edit Newsletter"}
          </h2>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {saveMsg && (
            <span
              className={`text-sm ${saveMsg.startsWith("Error") ? "text-red-500" : "text-forest-600"}`}
            >
              {saveMsg}
            </span>
          )}
          <span
            className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
              status === "published"
                ? "bg-forest-100 text-forest-700"
                : "bg-beige-300 text-chocolate-600"
            }`}
          >
            {status === "published" ? "Published" : "Draft"}
          </span>
          <button
            onClick={() => {
              void save(false);
            }}
            disabled={saving || publishing}
            className="bg-beige-300 hover:bg-beige-400 text-chocolate-700 text-sm font-medium px-4 py-2 rounded-lg transition disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save Draft"}
          </button>
          {status === "draft" && (
            <button
              onClick={() => {
                void save(true);
              }}
              disabled={saving || publishing}
              className="bg-forest-600 hover:bg-forest-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition disabled:opacity-50"
            >
              {publishing ? "Publishing…" : "Publish & Send"}
            </button>
          )}
        </div>
      </div>

      {/* Title */}
      <div>
        <label className="block text-sm font-medium text-chocolate-700 mb-1.5">
          Newsletter Title *
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. October 2026 — Finding Your Path"
          className="w-full px-4 py-3 rounded-lg border border-beige-300 focus:ring-2 focus:ring-forest-500 outline-none text-sm bg-white"
        />
        {title && (
          <p className="text-xs text-chocolate-400 mt-1">
            Slug:{" "}
            <code className="bg-beige-100 px-1 rounded">{slugify(title)}</code>
          </p>
        )}
      </div>

      {/* Cover image */}
      <div>
        <label className="block text-sm font-medium text-chocolate-700 mb-1.5">
          Cover Image
        </label>
        {coverUrl ? (
          <div className="relative rounded-xl overflow-hidden h-48 border border-beige-300">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverUrl}
              alt="Cover"
              className="w-full h-full object-cover"
            />
            <button
              onClick={() => setCoverUrl("")}
              className="absolute top-2 right-2 bg-white/90 text-red-500 text-xs font-medium px-2.5 py-1 rounded-lg hover:bg-white shadow"
            >
              Remove
            </button>
          </div>
        ) : (
          <button
            onClick={() => coverInputRef.current?.click()}
            className="w-full h-28 border-2 border-dashed border-beige-300 rounded-xl flex items-center justify-center text-chocolate-400 text-sm hover:border-forest-400 hover:text-forest-600 transition"
          >
            + Upload cover image
          </button>
        )}
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleCoverUpload}
        />
      </div>

      {/* Editor */}
      <div>
        <label className="block text-sm font-medium text-chocolate-700 mb-1.5">
          Content *
        </label>
        <div className="border border-beige-300 rounded-xl overflow-hidden bg-white shadow-sm">
          <Toolbar editor={editor} />
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
