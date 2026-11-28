"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import Image from "@tiptap/extension-image";
import { useEffect } from "react";

export function RichTextEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      Link.configure({ openOnClick: false }),
      Image,
      Placeholder.configure({
        placeholder: "Write the main body here…",
      }),
    ],
    content: value || "",
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => onChange(ed.getHTML()),
    editorProps: {
      attributes: {
        class: "tiptap focus:outline-none",
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) return <div className="tiptap text-ink-subtle">Loading editor…</div>;

  function btn(
    label: string,
    action: () => void,
    active = false,
  ) {
    return (
      <button
        type="button"
        className={`px-2 py-1 text-[0.65rem] uppercase tracking-kicker ${
          active ? "bg-ink text-white" : "text-ink-muted hover:text-ink"
        }`}
        onClick={action}
      >
        {label}
      </button>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1 border border-b-0 border-rule-strong bg-[#f3f2ee] px-2 py-2">
        {btn("H2", () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive("heading", { level: 2 }))}
        {btn("H3", () => editor.chain().focus().toggleHeading({ level: 3 }).run(), editor.isActive("heading", { level: 3 }))}
        {btn("Bold", () => editor.chain().focus().toggleBold().run(), editor.isActive("bold"))}
        {btn("Italic", () => editor.chain().focus().toggleItalic().run(), editor.isActive("italic"))}
        {btn("Underline", () => editor.chain().focus().toggleUnderline().run(), editor.isActive("underline"))}
        {btn("Quote", () => editor.chain().focus().toggleBlockquote().run(), editor.isActive("blockquote"))}
        {btn("List", () => editor.chain().focus().toggleBulletList().run(), editor.isActive("bulletList"))}
        {btn("Numbered", () => editor.chain().focus().toggleOrderedList().run(), editor.isActive("orderedList"))}
        {btn("Divider", () => editor.chain().focus().setHorizontalRule().run())}
        {btn("Link", () => {
          const prev = editor.getAttributes("link").href as string | undefined;
          const url = window.prompt("URL", prev || "https://");
          if (url === null) return;
          if (url === "") {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            return;
          }
          editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
        }, editor.isActive("link"))}
        {btn("Image", () => {
          const url = window.prompt("Image URL (upload via Media, then paste /api/media/ID)");
          if (!url) return;
          editor.chain().focus().setImage({ src: url }).run();
        })}
        {btn("Scripture", () => {
          editor
            .chain()
            .focus()
            .insertContent(
              `<blockquote><p>“Scripture text here.”</p><p>— Reference (NKJV)</p></blockquote>`,
            )
            .run();
        })}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
