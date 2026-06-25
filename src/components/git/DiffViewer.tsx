"use client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { type FileDiff } from "@/store/git";
import { cn } from "@/lib/utils";

interface Props {
  diff: FileDiff | null;
  placeholder?: string;
}

export function DiffViewer({ diff, placeholder = "Select a file to view diff" }: Props) {
  if (!diff) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-gray-400">
        {placeholder}
      </div>
    );
  }

  if (diff.hunks.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-gray-400">
        No diff available (binary or empty file)
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="font-mono text-[11px]">
        {diff.hunks.map((hunk, hi) => (
          <div key={hi}>
            <div className="px-3 py-0.5 bg-indigo-50 text-indigo-500 border-y border-indigo-100 text-[10px] select-none">
              {hunk.header}
            </div>
            {hunk.lines.map((line, li) => (
              <div
                key={li}
                className={cn(
                  "flex leading-5 min-w-0",
                  line.line_type === "addition" && "bg-green-50",
                  line.line_type === "deletion" && "bg-red-50"
                )}
              >
                <span className="w-9 text-right pr-2 text-gray-300 select-none border-r border-gray-100 flex-shrink-0 text-[10px]">
                  {line.old_lineno ?? ""}
                </span>
                <span className="w-9 text-right pr-2 text-gray-300 select-none border-r border-gray-100 flex-shrink-0 text-[10px]">
                  {line.new_lineno ?? ""}
                </span>
                <span
                  className={cn(
                    "pl-2 flex-1 whitespace-pre-wrap break-all",
                    line.line_type === "addition" && "text-green-700",
                    line.line_type === "deletion" && "text-red-600",
                    line.line_type === "context" && "text-gray-600"
                  )}
                >
                  {line.line_type === "addition"
                    ? `+${line.content}`
                    : line.line_type === "deletion"
                    ? `-${line.content}`
                    : ` ${line.content}`}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
