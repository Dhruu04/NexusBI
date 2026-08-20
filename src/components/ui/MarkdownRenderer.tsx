import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check, Info, FileText } from "lucide-react";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
  // Pre-process content to handle raw <br> and <br/> tags inside markdown table cells
  const processedContent = content
    .replace(/<br\s*\/?>/gi, "\n\n")
    .replace(/&nbsp;/gi, " ");

  const [copiedCode, setCopiedCode] = React.useState<string | null>(null);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className={`markdown-body space-y-4 text-xs leading-relaxed text-foreground ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="font-display text-lg font-bold tracking-tight text-foreground border-b border-border pb-2 mt-4 mb-2 flex items-center gap-2">
              <span className="inline-block size-2 rounded-full bg-primary" />
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-display text-base font-bold tracking-tight text-foreground border-b border-border/60 pb-1.5 mt-4 mb-2 flex items-center gap-2">
              <span className="inline-block size-1.5 rounded-full bg-primary/80" />
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-display text-sm font-semibold text-foreground mt-3.5 mb-1.5 flex items-center gap-1.5">
              <span className="inline-block size-1 rounded-full bg-primary/60" />
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground mt-3 mb-1">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="my-1.5 leading-relaxed text-foreground text-xs">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="my-2 space-y-1.5 pl-4 list-disc marker:text-primary/70">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 space-y-1.5 pl-4 list-decimal marker:text-primary/70">{children}</ol>
          ),
          li: ({ children }) => (
            <li className="text-xs leading-relaxed pl-0.5">{children}</li>
          ),
          blockquote: ({ children }) => (
            <div className="my-3 rounded-xl border-l-4 border-l-primary border border-border bg-primary/5 p-3.5 text-xs text-foreground shadow-2xs">
              <div className="flex items-start gap-2">
                <Info className="size-4 shrink-0 text-primary mt-0.5" />
                <div className="space-y-1 italic">{children}</div>
              </div>
            </div>
          ),
          table: ({ children }) => (
            <div className="my-3 w-full overflow-hidden rounded-xl border border-border shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse bg-surface">
                  {children}
                </table>
              </div>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-border bg-surface-strong text-muted-foreground uppercase text-[10px] font-semibold tracking-wider">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-border/40 font-sans">{children}</tbody>
          ),
          tr: ({ children }) => (
            <tr className="transition-colors hover:bg-secondary/40">{children}</tr>
          ),
          th: ({ children }) => (
            <th className="py-2.5 px-3 font-semibold text-foreground whitespace-nowrap">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="py-2.5 px-3 align-top text-foreground leading-normal">
              {children}
            </td>
          ),
          hr: () => <hr className="my-4 border-t border-border" />,
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          em: ({ children }) => <em className="italic text-foreground/90">{children}</em>,
          code: ({ inline, className: codeClassName, children, ...props }: any) => {
            const codeString = String(children).replace(/\n$/, "");
            if (inline) {
              return (
                <code
                  className="rounded-md border border-border/80 bg-secondary/80 px-1.5 py-0.5 font-mono text-[11px] text-foreground font-medium"
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <div className="relative my-3 rounded-xl border border-border bg-surface-strong p-3.5 font-mono text-xs overflow-x-auto group">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/50 text-[10px] text-muted-foreground uppercase tracking-wider">
                  <span>Code Snippet</span>
                  <button
                    onClick={() => handleCopy(codeString)}
                    className="flex items-center gap-1 hover:text-foreground text-[10px] transition-colors"
                  >
                    {copiedCode === codeString ? (
                      <>
                        <Check className="size-3 text-success" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-foreground text-xs leading-relaxed">
                  <code>{children}</code>
                </pre>
              </div>
            );
          },
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  );
}
