import React, { useState } from "react";
import { Check, ChevronDown, Copy, Info, TriangleAlert } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { isLang } from "@/i18n";
import type { DocumentationBlock } from "@/lib/documentation";
import { documentationImage, documentationImageSize } from "@/lib/documentationImages";

function Screenshot({ image, alt }: { image?: string; alt?: string }) {
  const src = documentationImage(image);
  if (!src) return null;
  const size = documentationImageSize(image);
  return <img src={src} alt={alt || ""} width={size?.[0]} height={size?.[1]} loading="lazy" decoding="async" className="mt-6 h-auto w-full rounded-2xl border border-miiles-gray-200"  />;
}

function DocumentationInline({ text }: { text: string }) {
  const { lang: rawLang } = useParams();
  const lang = isLang(rawLang) ? rawLang : "es";
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).filter(Boolean);

  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**")) {
          return <strong key={index} className="font-normal text-black">{part.slice(2, -2)}</strong>;
        }
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!link) return <React.Fragment key={index}>{part}</React.Fragment>;
        const [, label, href] = link;
        if (/^https?:\/\//.test(href)) {
          return (
            <a key={index} href={href} target="_blank" rel="noopener noreferrer" className="text-black underline decoration-miiles-gray-200 underline-offset-4 transition-colors hover:decoration-black">
              {label}
            </a>
          );
        }
        const localizedHref = href.startsWith("/docs/") ? `/${lang}${href}` : href;
        return (
          <Link key={index} to={localizedHref} className="text-black underline decoration-miiles-gray-200 underline-offset-4 transition-colors hover:decoration-black">
            {label}
          </Link>
        );
      })}
    </>
  );
}

function CodeBlock({ text, language, copyLabel, copiedLabel }: { text: string; language?: string; copyLabel: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-miiles-gray-200 bg-miiles-gray-50">
      <div className="flex items-center justify-between border-b border-miiles-gray-200 px-4 py-2">
        <span className="text-xs font-light text-miiles-gray-400">{language || "code"}</span>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-normal text-miiles-gray-600 transition-colors hover:bg-white hover:text-black">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? copiedLabel : copyLabel}
        </button>
      </div>
      <pre className="overflow-x-auto p-5 text-sm leading-relaxed text-miiles-gray-800"><code>{text}</code></pre>
    </div>
  );
}

export function DocumentationBlocks({ blocks, copyLabel, copiedLabel }: { blocks: DocumentationBlock[]; copyLabel: string; copiedLabel: string }) {
  let step = 0;
  return (
    <div className="space-y-6">
      {blocks.map((block, index) => {
        if (block.type === "step") {
          step += 1;
          return (
            <section key={index} className="flex gap-5 border-b border-miiles-gray-100 py-10 first:pt-0 last:border-b-0">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-sm font-normal text-white">{step}</span>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-normal leading-tight text-black">{block.title}</h3>
                <p className="mt-2 text-base font-light leading-relaxed text-miiles-gray-600"><DocumentationInline text={block.text} /></p>
                <Screenshot image={block.image} alt={block.alt} />
              </div>
            </section>
          );
        }
        if (block.type === "details") {
          return (
            <details key={index} className="group rounded-2xl border border-miiles-gray-200 bg-miiles-gray-50">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-base font-normal text-black [&::-webkit-details-marker]:hidden">
                {block.title}
                <ChevronDown className="h-5 w-5 shrink-0 text-miiles-gray-400 transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-5">
                <p className="text-sm font-light leading-relaxed text-miiles-gray-600"><DocumentationInline text={block.text} /></p>
                <Screenshot image={block.image} alt={block.alt} />
              </div>
            </details>
          );
        }
        if (block.type === "h2") {
          return <h2 key={index} id={`seccion-${index + 1}`} className="scroll-mt-32 pt-7 text-2xl font-normal leading-tight text-black md:text-3xl">{block.text}</h2>;
        }
        if (block.type === "h3") {
          return <h3 key={index} className="pt-3 text-xl font-normal leading-tight text-black">{block.text}</h3>;
        }
        if (block.type === "p") {
          return <p key={index} className="text-base font-light leading-relaxed text-miiles-gray-600"><DocumentationInline text={block.text} /></p>;
        }
        if (block.type === "ul" || block.type === "ol") {
          const Tag = block.type;
          return (
            <Tag key={index} className={`space-y-3 pl-5 text-base font-light leading-relaxed text-miiles-gray-600 ${block.type === "ul" ? "list-disc" : "list-decimal"}`}>
              {block.items.map((item, itemIndex) => <li key={itemIndex}><DocumentationInline text={item} /></li>)}
            </Tag>
          );
        }
        if (block.type === "code") {
          return <CodeBlock key={index} text={block.text} language={block.language} copyLabel={copyLabel} copiedLabel={copiedLabel} />;
        }
        if (block.type !== "note" && block.type !== "warning") return null;
        const warning = block.type === "warning";
        return (
          <aside key={index} className={`rounded-2xl border p-5 ${warning ? "border-miiles-pink bg-miiles-pink-light" : "border-miiles-gray-200 bg-miiles-gray-50"}`}>
            <div className="flex items-start gap-3">
              {warning ? <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-black" /> : <Info className="mt-0.5 h-5 w-5 shrink-0 text-miiles-blue" />}
              <div>
                <p className="text-sm font-normal text-black">{block.title}</p>
                <p className="mt-1 text-sm font-light leading-relaxed text-miiles-gray-600"><DocumentationInline text={block.text} /></p>
              </div>
            </div>
          </aside>
        );
      })}
    </div>
  );
}
