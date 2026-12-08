import { useId, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";

import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/config/registration";
import { formatFileSize } from "@/lib/forms";
import { cx } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton";

/* ----------------------------- Toolbar button ----------------------------- */

function ToolbarButton({ label, active, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      // Preserve the editor selection when the button is pressed
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cx(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-lg",
        "transition-colors duration-150 motion-reduce:transition-none",
        "text-stone-700 hover:bg-stone-100 active:bg-stone-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1",
        "disabled:pointer-events-none disabled:opacity-40",
        "dark:text-stone-300 dark:hover:bg-stone-800 dark:active:bg-stone-700",
        "dark:focus-visible:ring-offset-stone-900",
        active &&
          "bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return (
    <span
      aria-hidden="true"
      className="mx-1 h-6 w-px shrink-0 bg-stone-200 dark:bg-stone-700"
    />
  );
}

/* -------------------------------- Toolbar --------------------------------- */

function Toolbar({ editor, onPickImage, onSetLink, uploading }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      code: current.isActive("code"),
      h2: current.isActive("heading", { level: 2 }),
      h3: current.isActive("heading", { level: 3 }),
      bullet: current.isActive("bulletList"),
      ordered: current.isActive("orderedList"),
      quote: current.isActive("blockquote"),
      codeBlock: current.isActive("codeBlock"),
      link: current.isActive("link"),
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
    }),
  });

  const run = () => editor.chain().focus();
  const icon = "size-4";

  return (
    <div
      role="toolbar"
      aria-label="Text formatting"
      className={cx(
        "sticky top-[6.5rem] z-10 flex flex-wrap items-center gap-0.5 rounded-t-2xl border-b p-2",
        "border-stone-200 bg-white/95 backdrop-blur-sm",
        "dark:border-stone-800 dark:bg-stone-900/95"
      )}
    >
      <ToolbarButton
        label="Bold"
        active={state.bold}
        onClick={() => run().toggleBold().run()}
      >
        <Bold aria-hidden="true" className={icon} />
      </ToolbarButton>

      <ToolbarButton
        label="Italic"
        active={state.italic}
        onClick={() => run().toggleItalic().run()}
      >
        <Italic aria-hidden="true" className={icon} />
      </ToolbarButton>

      <ToolbarButton
        label="Inline code"
        active={state.code}
        onClick={() => run().toggleCode().run()}
      >
        <Code aria-hidden="true" className={icon} />
      </ToolbarButton>

      <Divider />

      <ToolbarButton
        label="Heading"
        active={state.h2}
        onClick={() => run().toggleHeading({ level: 2 }).run()}
      >
        <Heading2 aria-hidden="true" className={icon} />
      </ToolbarButton>

      <ToolbarButton
        label="Subheading"
        active={state.h3}
        onClick={() => run().toggleHeading({ level: 3 }).run()}
      >
        <Heading3 aria-hidden="true" className={icon} />
      </ToolbarButton>

      <Divider />

      <ToolbarButton
        label="Bulleted list"
        active={state.bullet}
        onClick={() => run().toggleBulletList().run()}
      >
        <List aria-hidden="true" className={icon} />
      </ToolbarButton>

      <ToolbarButton
        label="Numbered list"
        active={state.ordered}
        onClick={() => run().toggleOrderedList().run()}
      >
        <ListOrdered aria-hidden="true" className={icon} />
      </ToolbarButton>

      <ToolbarButton
        label="Quote"
        active={state.quote}
        onClick={() => run().toggleBlockquote().run()}
      >
        <Quote aria-hidden="true" className={icon} />
      </ToolbarButton>

      <ToolbarButton
        label="Code block"
        active={state.codeBlock}
        onClick={() => run().toggleCodeBlock().run()}
      >
        <span aria-hidden="true" className="font-mono text-xs">
          {"</>"}
        </span>
      </ToolbarButton>

      <ToolbarButton
        label="Divider line"
        onClick={() => run().setHorizontalRule().run()}
      >
        <Minus aria-hidden="true" className={icon} />
      </ToolbarButton>

      <Divider />

      <ToolbarButton label="Link" active={state.link} onClick={onSetLink}>
        <Link2 aria-hidden="true" className={icon} />
      </ToolbarButton>

      <ToolbarButton
        label={uploading ? "Uploading image…" : "Insert image"}
        disabled={uploading}
        onClick={onPickImage}
      >
        <ImagePlus aria-hidden="true" className={icon} />
      </ToolbarButton>

      <Divider />

      <ToolbarButton
        label="Undo"
        disabled={!state.canUndo}
        onClick={() => run().undo().run()}
      >
        <Undo2 aria-hidden="true" className={icon} />
      </ToolbarButton>

      <ToolbarButton
        label="Redo"
        disabled={!state.canRedo}
        onClick={() => run().redo().run()}
      >
        <Redo2 aria-hidden="true" className={icon} />
      </ToolbarButton>
    </div>
  );
}

/* ------------------------------- Word count ------------------------------- */

function WordCount({ editor }) {
  const words = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current.storage.characterCount.words(),
  });

  const minutes = Math.max(1, Math.round(words / 200));

  return (
    <p
      className={cx(
        "border-t px-4 py-2 text-xs sm:px-6",
        "border-stone-200 text-stone-500",
        "dark:border-stone-800 dark:text-stone-400"
      )}
    >
      {words} {words === 1 ? "word" : "words"}
      {words > 0 && ` · about ${minutes} min read`}
    </p>
  );
}

/* ----------------------------- Rich text editor --------------------------- */

// initialContent is only used when the editor starts;
// after that the editor owns the text.
export default function RichTextEditor({
  initialContent,
  onChange,
  onUploadImage,
  disabled = false,
}) {
  const [startContent] = useState(initialContent || "");
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef(null);
  const inputId = useId();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: false,
      }),

      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
      }),

      Image.configure({ allowBase64: false }),

      Placeholder.configure({
        placeholder: "Tell your story…",
      }),

      CharacterCount,
    ],

    content: startContent,
    editable: !disabled,

    editorProps: {
      attributes: {
        class: cx(
          "story-editor prose max-w-none min-h-80 focus:outline-none",
          "prose-sm sm:prose-base lg:prose-lg",
          "prose-stone dark:prose-invert",
          "prose-headings:font-serif",
          "prose-a:text-emerald-700 dark:prose-a:text-emerald-400",
          "prose-img:rounded-xl"
        ),
        "aria-label": "Story text",
      },
    },

    onUpdate: ({ editor: current }) =>
      onChange(current.isEmpty ? "" : current.getHTML()),
  });

  if (!editor) {
    return <Skeleton className="h-96 w-full rounded-2xl" />;
  }

  /* ------------------------------ Set link ------------------------------- */

  const setLink = () => {
    const previous = editor.getAttributes("link").href ?? "";

    const input = window.prompt(
      "Link address (starting with https://). Leave it empty to remove the link.",
      previous
    );

    if (input === null) return;

    const url = input.trim();

    if (!url) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    if (!/^(https?:\/\/|mailto:)/i.test(url)) {
      toast.error("Links must start with https://, http:// or mailto:");
      return;
    }

    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  /* ------------------------------ Pick image ----------------------------- */

  const pickImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Please choose a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(
        `That image is too large. The limit is ${formatFileSize(MAX_IMAGE_BYTES)}.`
      );
      return;
    }

    setUploading(true);

    try {
      const src = await onUploadImage(file);

      const alt =
        window.prompt(
          "Briefly describe this image for readers who can't see it (optional):"
        ) ?? "";

      editor.chain().focus().setImage({ src, alt }).run();
    } catch (error) {
      toast.error(error.message || "Couldn't upload that image.");
    } finally {
      setUploading(false);
    }
  };

  /* -------------------------------- Render ------------------------------- */

  return (
    <div
      className={cx(
        "rounded-2xl border",
        "border-stone-200 bg-white",
        "dark:border-stone-800 dark:bg-stone-900"
      )}
    >
      {!disabled && (
        <Toolbar
          editor={editor}
          uploading={uploading}
          onSetLink={setLink}
          onPickImage={() => fileInput.current?.click()}
        />
      )}

      <div className="px-4 py-5 sm:px-6">
        <EditorContent editor={editor} />
      </div>

      <WordCount editor={editor} />

      <input
        id={inputId}
        ref={fileInput}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        onChange={pickImage}
        className="sr-only"
        tabIndex={-1}
      />
    </div>
  );
}