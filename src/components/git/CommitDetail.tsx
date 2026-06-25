"use client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGitStore, type FileChange } from "@/store/git";
import { DiffViewer } from "./DiffViewer";
import { cn } from "@/lib/utils";
import { FilePlus, FileMinus, FileEdit, MoveRight } from "lucide-react";

function fileIcon(status: FileChange["status"]) {
  const cls = "w-3 h-3 flex-shrink-0";
  switch (status) {
    case "added":   return <FilePlus className={cn(cls, "text-green-500")} />;
    case "deleted": return <FileMinus className={cn(cls, "text-red-500")} />;
    case "renamed": return <MoveRight className={cn(cls, "text-blue-500")} />;
    default:        return <FileEdit className={cn(cls, "text-orange-400")} />;
  }
}

function formatDate(ts: number): string {
  return new Date(ts * 1000).toLocaleString("en-US", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export function CommitDetail() {
  const { selectedCommit, commitDetail, selectedFile, fileDiff, selectFile } = useGitStore();

  if (!selectedCommit) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-gray-400">
        Select a commit to view details
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Commit metadata */}
      <div className="px-3 py-2.5 border-b border-gray-200 bg-gray-50 flex-shrink-0">
        <p className="text-sm font-medium text-gray-800 leading-snug mb-1 line-clamp-2">
          {selectedCommit.message}
        </p>
        <div className="flex items-center gap-2 text-[11px] text-gray-500 flex-wrap">
          <span className="font-mono text-gray-400">{selectedCommit.short_hash}</span>
          <span className="text-gray-700 font-medium">{selectedCommit.author}</span>
          <span className="text-gray-400">&lt;{selectedCommit.author_email}&gt;</span>
          <span className="ml-auto">{formatDate(selectedCommit.timestamp)}</span>
        </div>
        {commitDetail && (
          <div className="flex gap-3 mt-1 text-[11px]">
            <span className="text-green-600">+{commitDetail.files.reduce((s, f) => s + f.additions, 0)}</span>
            <span className="text-red-500">-{commitDetail.files.reduce((s, f) => s + f.deletions, 0)}</span>
            <span className="text-gray-400">{commitDetail.files.length} files</span>
          </div>
        )}
      </div>

      {/* File list — fixed height */}
      <div className="flex-shrink-0 border-b border-gray-200" style={{ maxHeight: "160px", overflow: "hidden" }}>
        <ScrollArea style={{ maxHeight: "160px" }}>
          {commitDetail?.files.map((file) => (
            <button
              key={file.path}
              type="button"
              onClick={() => { void selectFile(file); }}
              className={cn(
                "w-full flex items-center gap-1.5 px-3 py-1 text-xs text-left transition-colors border-b border-gray-50 last:border-0",
                selectedFile?.path === file.path ? "bg-blue-50" : "hover:bg-gray-50"
              )}
            >
              {fileIcon(file.status)}
              <span className="truncate text-gray-700 flex-1">{file.path}</span>
              <span className="flex-shrink-0 text-[10px] text-green-600 font-mono">+{file.additions}</span>
              <span className="flex-shrink-0 text-[10px] text-red-500 font-mono ml-1">-{file.deletions}</span>
            </button>
          ))}
        </ScrollArea>
      </div>

      {/* Diff */}
      <div className="flex-1 min-h-0">
        <DiffViewer diff={fileDiff} />
      </div>
    </div>
  );
}
