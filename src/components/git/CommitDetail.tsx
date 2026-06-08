"use client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGitStore, type FileChange } from "@/store/git";
import { cn } from "@/lib/utils";
import { FilePlus, FileMinus, FileEdit, MoveRight } from "lucide-react";

function fileIcon(status: FileChange["status"]) {
  switch (status) {
    case "added":
      return <FilePlus className="w-3 h-3 text-green-500 flex-shrink-0" />;
    case "deleted":
      return <FileMinus className="w-3 h-3 text-red-500 flex-shrink-0" />;
    case "renamed":
      return <MoveRight className="w-3 h-3 text-blue-500 flex-shrink-0" />;
    default:
      return <FileEdit className="w-3 h-3 text-orange-400 flex-shrink-0" />;
  }
}

function formatDate(timestamp: number): string {
  const d = new Date(timestamp * 1000);
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CommitDetail() {
  const {
    selectedCommit,
    commitDetail,
    selectedFile,
    fileDiff,
    selectFile,
  } = useGitStore();

  if (!selectedCommit) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-gray-400">
        Select a commit to view details
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Commit metadata */}
      <div className="px-3 py-2.5 border-b border-gray-200 bg-gray-50 flex-shrink-0">
        <p className="text-sm font-medium text-gray-800 leading-snug mb-1 line-clamp-2">
          {selectedCommit.message}
        </p>
        <div className="flex items-center gap-2 text-[11px] text-gray-500 flex-wrap">
          <span className="font-mono text-gray-400">{selectedCommit.short_hash}</span>
          <span className="text-gray-700 font-medium">{selectedCommit.author}</span>
          <span>&lt;{selectedCommit.author_email}&gt;</span>
          <span className="ml-auto">{formatDate(selectedCommit.timestamp)}</span>
        </div>
        {commitDetail && (
          <div className="flex gap-3 mt-1 text-[11px] text-gray-500">
            <span className="text-green-600">
              +{commitDetail.files.reduce((s, f) => s + f.additions, 0)}
            </span>
            <span className="text-red-500">
              -{commitDetail.files.reduce((s, f) => s + f.deletions, 0)}
            </span>
            <span>{commitDetail.files.length} files changed</span>
          </div>
        )}
      </div>

      {/* File list */}
      <div className="flex-shrink-0 border-b border-gray-200" style={{ maxHeight: "40%" }}>
        <ScrollArea style={{ maxHeight: "160px" }}>
          {commitDetail?.files.map((file) => (
            <button
              key={file.path}
              type="button"
              onClick={() => { void selectFile(file); }}
              className={cn(
                "w-full flex items-center gap-1.5 px-3 py-1 text-xs text-left transition-colors border-b border-gray-50 last:border-0",
                selectedFile?.path === file.path
                  ? "bg-blue-50"
                  : "hover:bg-gray-50"
              )}
            >
              {fileIcon(file.status)}
              <span className="truncate text-gray-700 flex-1">{file.path}</span>
              <span className="flex-shrink-0 text-[10px] text-green-600 font-mono">
                +{file.additions}
              </span>
              <span className="flex-shrink-0 text-[10px] text-red-500 font-mono ml-1">
                -{file.deletions}
              </span>
            </button>
          ))}
        </ScrollArea>
      </div>

      {/* Diff view */}
      <ScrollArea className="flex-1">
        {!selectedFile && (
          <div className="flex items-center justify-center h-20 text-xs text-gray-400">
            Select a file to view diff
          </div>
        )}
        {fileDiff && (
          <div className="font-mono text-[11px]">
            {fileDiff.hunks.map((hunk, hi) => (
              <div key={hi}>
                <div className="px-3 py-0.5 bg-blue-50 text-blue-600 border-y border-blue-100 text-[10px]">
                  {hunk.header}
                </div>
                {hunk.lines.map((line, li) => (
                  <div
                    key={li}
                    className={cn(
                      "flex px-0 leading-5",
                      line.line_type === "addition" && "bg-green-50",
                      line.line_type === "deletion" && "bg-red-50"
                    )}
                  >
                    <span className="w-8 text-right pr-2 text-gray-300 select-none border-r border-gray-100 flex-shrink-0">
                      {line.old_lineno ?? ""}
                    </span>
                    <span className="w-8 text-right pr-2 text-gray-300 select-none border-r border-gray-100 flex-shrink-0">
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
        )}
      </ScrollArea>
    </div>
  );
}
