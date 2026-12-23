import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import {
  FaBold,
  FaItalic,
  FaUnderline,
  FaStrikethrough,
  FaListUl,
  FaListOl,
  FaQuoteRight,
  FaCode,
  FaUndo,
  FaRedo,
  FaMinus,
  FaLink,
  FaImage,
} from "react-icons/fa";
import { useEffect, useRef, useState } from "react";
import "@/components/Admin/editor.css";

interface RichTextEditorProps {
  content: string;
  onContentChange: (html: string) => void;
  /** Envia o arquivo e devolve a URL, ou null se falhar (o aviso fica com quem chama). */
  onUploadImage: (file: File) => Promise<string | null>;
  disabled?: boolean;
}

function ToolbarButton({
  onClick,
  isActive = false,
  disabled: btnDisabled = false,
  title,
  children,
}: {
  onClick: () => void;
  isActive?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={btnDisabled}
      aria-label={title}
      aria-pressed={isActive}
      className={`toolbar-btn ${isActive ? "is-active" : ""}`}
      title={title}
    >
      {children}
    </button>
  );
}

/** Campo de uma linha abaixo da barra, para o endereço de um link ou a descrição de uma imagem.
 *  Não é um <form>: ele já está dentro do formulário do post. */
function InlineField({ label, initialValue, placeholder, onSave, onRemove, onClose }: {
  label: string;
  initialValue: string;
  placeholder: string;
  onSave: (value: string) => void;
  onRemove?: () => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState(initialValue);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onSave(value.trim());
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  return (
    <div className="editor-inline-field">
      <label>
        {label}
        <input autoFocus type="text" value={value} placeholder={placeholder} onChange={(e) => setValue(e.target.value)} onKeyDown={handleKeyDown} />
      </label>
      <button type="button" onClick={() => onSave(value.trim())}>Aplicar</button>
      {onRemove && <button type="button" onClick={onRemove}>Remover</button>}
      <button type="button" onClick={onClose}>Cancelar</button>
    </div>
  );
}

const normalizeUrl = (url: string) => (/^(https?:|mailto:|\/|#)/i.test(url) ? url : `https://${url}`);

const imageFiles = (list?: FileList | null) => Array.from(list ?? []).filter((f) => f.type.startsWith("image/"));

export default function RichTextEditor({ content, onContentChange, onUploadImage, disabled = false }: RichTextEditorProps) {
  const [openField, setOpenField] = useState<"link" | "alt" | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, defaultProtocol: "https" },
      }),
      Image,
      Placeholder.configure({ placeholder: "Escreva o artigo aqui. Você pode colar ou arrastar imagens." }),
    ],
    content,
    editable: !disabled,
    // Sem isso, os botões da barra não acompanham o cursor
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => {
      onContentChange(editor.isEmpty ? "" : editor.getHTML());
    },
    editorProps: {
      attributes: {
        // Mesma tipografia da página publicada
        class: "ProseMirror post-content text-gray-700 dark:text-gray-300",
        "aria-label": "Conteúdo do artigo",
      },
      handlePaste: (_view, event) => {
        const files = imageFiles(event.clipboardData?.files);
        // Word e similares colam texto junto de uma imagem dele: nesse caso vale o texto
        if (files.length === 0 || event.clipboardData?.getData("text/plain")) return false;
        void insertImages(files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = imageFiles(event.dataTransfer?.files);
        if (moved || files.length === 0) return false;
        event.preventDefault();
        void insertImages(files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos);
        return true;
      },
    },
  });

  const insertImages = async (files: File[], position?: number) => {
    if (!editor) return;
    setIsUploading(true);
    for (const file of files) {
      const url = await onUploadImage(file);
      if (!url || editor.isDestroyed) continue;
      const at = Math.min(position ?? editor.state.selection.to, editor.state.doc.content.size);
      editor.chain().focus().insertContentAt(at, { type: "image", attrs: { src: url, alt: "" } }).run();
    }
    setIsUploading(false);
  };

  useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled, false);
    }
  }, [disabled, editor]);

  // Só quando o conteúdo muda por fora: outro post aberto, rascunho descartado
  useEffect(() => {
    if (editor && content !== (editor.isEmpty ? "" : editor.getHTML())) {
      editor.commands.setContent(content, { emitUpdate: false });
    }
  }, [content, editor]);

  if (!editor) return null;

  return (
    <div className="rich-editor-wrapper">
      <div className="editor-toolbar">
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive("bold")}
          title="Negrito"
        >
          <FaBold />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive("italic")}
          title="Itálico"
        >
          <FaItalic />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          isActive={editor.isActive("underline")}
          title="Sublinhado"
        >
          <FaUnderline />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleStrike().run()}
          isActive={editor.isActive("strike")}
          title="Tachado"
        >
          <FaStrikethrough />
        </ToolbarButton>

        <div className="divider" />

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          isActive={editor.isActive("heading", { level: 1 })}
          title="Título 1"
        >
          H1
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          isActive={editor.isActive("heading", { level: 2 })}
          title="Título 2"
        >
          H2
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          isActive={editor.isActive("heading", { level: 3 })}
          title="Título 3"
        >
          H3
        </ToolbarButton>

        <div className="divider" />

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          isActive={editor.isActive("bulletList")}
          title="Lista de itens"
        >
          <FaListUl />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          isActive={editor.isActive("orderedList")}
          title="Lista numerada"
        >
          <FaListOl />
        </ToolbarButton>

        <div className="divider" />

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          isActive={editor.isActive("blockquote")}
          title="Citação"
        >
          <FaQuoteRight />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          isActive={editor.isActive("codeBlock")}
          title="Bloco de código"
        >
          <FaCode />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          title="Linha horizontal"
        >
          <FaMinus />
        </ToolbarButton>

        <div className="divider" />

        <ToolbarButton
          onClick={() => setOpenField(openField === "link" ? null : "link")}
          isActive={editor.isActive("link")}
          disabled={editor.state.selection.empty && !editor.isActive("link")}
          title="Link (selecione um texto antes)"
        >
          <FaLink />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading || disabled}
          title="Inserir imagem"
        >
          <FaImage />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => setOpenField(openField === "alt" ? null : "alt")}
          disabled={!editor.isActive("image")}
          title="Descrição da imagem (selecione uma imagem antes)"
        >
          ALT
        </ToolbarButton>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void insertImages(imageFiles(e.target.files));
            e.target.value = "";
          }}
        />

        <div className="divider" />

        <ToolbarButton
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          title="Desfazer"
        >
          <FaUndo />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          title="Refazer"
        >
          <FaRedo />
        </ToolbarButton>
      </div>

      {openField === "link" && (
        <InlineField
          label="Endereço do link"
          initialValue={editor.getAttributes("link").href ?? ""}
          placeholder="https://..."
          onSave={(url) => {
            const chain = editor.chain().focus().extendMarkRange("link");
            if (url) chain.setLink({ href: normalizeUrl(url) }).run();
            else chain.unsetLink().run();
            setOpenField(null);
          }}
          onRemove={editor.isActive("link") ? () => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            setOpenField(null);
          } : undefined}
          onClose={() => setOpenField(null)}
        />
      )}
      {openField === "alt" && editor.isActive("image") && (
        <InlineField
          label="Descrição da imagem"
          initialValue={editor.getAttributes("image").alt ?? ""}
          placeholder="Para quem usa leitor de tela"
          onSave={(alt) => {
            editor.chain().focus().updateAttributes("image", { alt }).run();
            setOpenField(null);
          }}
          onClose={() => setOpenField(null)}
        />
      )}
      {isUploading && <p role="status" className="editor-status">Enviando imagem...</p>}

      <EditorContent editor={editor} />
    </div>
  );
}
