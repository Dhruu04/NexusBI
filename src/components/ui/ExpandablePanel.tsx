import React, { useState, useEffect } from "react";
import { Maximize2, Minimize2, X, Download } from "lucide-react";

interface ExpandablePanelProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode | ((isExpanded: boolean) => React.ReactNode);
  className?: string;
  actionButtons?: React.ReactNode;
}

export function ExpandablePanel({
  title,
  subtitle,
  children,
  className = "",
  actionButtons,
}: ExpandablePanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isExpanded) {
        setIsExpanded(false);
      }
    };
    if (isExpanded) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isExpanded]);

  const renderContent = () => {
    if (typeof children === "function") {
      return children(isExpanded);
    }
    return children;
  };

  return (
    <>
      {/* Standard In-Page Panel View */}
      <div className={`panel p-5 space-y-4 transition-all ${className}`}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">{title}</h3>
            {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-1.5">
            {actionButtons}
            <button
              onClick={() => setIsExpanded(true)}
              title="Expand to Full View"
              className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors shadow-2xs"
            >
              <Maximize2 className="size-3.5" />
              <span className="hidden sm:inline">Full View</span>
            </button>
          </div>
        </div>

        <div>{renderContent()}</div>
      </div>

      {/* Fullscreen Overlay Modal View */}
      {isExpanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-3 sm:p-6 animate-in fade-in duration-150">
          <div className="flex flex-col h-full max-h-[92vh] w-full max-w-7xl rounded-2xl border border-border bg-surface p-6 shadow-lift overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-foreground">{title}</h2>
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    Full High-Resolution View
                  </span>
                </div>
                {subtitle && (
                  <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {actionButtons}
                <button
                  onClick={() => setIsExpanded(false)}
                  className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-secondary transition-colors"
                >
                  <Minimize2 className="size-3.5" />
                  <span>Exit Full View (Esc)</span>
                </button>
                <button
                  onClick={() => setIsExpanded(false)}
                  className="flex size-8 items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Modal Body with Scrollable / Full Canvas Area */}
            <div className="flex-1 overflow-auto py-4">
              {renderContent()}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
