"use client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGitStore, type StatusEntry } from "@/store/git";
import { cn } from "@/lib/utils";
import {
  FilePlus,
  FileMinus,
  FileEdit,
  MoveRight,
  AlertCircle,
  Plus,
  Minus,
  RotateCcw,
  CheckSquare,
  Square,
  GitCommitHorizontal,
  ArrowUpFromLine,
  Loader2,
} from "lucide-react";

function statusIcon(entry: StatusEntry) {
  const cls = "w-3 h-3 flex-shrink-0";
  switch (entry.status) {
    case "added":    return <FilePlus className={cn(cls, "text-green-500")} />;
    case "deleted":  return <FileMinus className={cn(cls, "text-red-500")} />;
    case "renamed":  return <MoveRight className={cn(cls, "text-blue-500")} />;
    case "untracked": return <Plus className={cn(cls, "text-gray-400")} />;
    case "conflicted": return <AlertCircle className={cn(cls, "text-orange-500")} />;
    default:         return <FileEdit className={cn(cls, "text-orange-400")} />;
  }
}

function statusBadge(status: StatusEntry["status"]) {
  const map: Record<string, string> = {
    added: "A", modified: "M", deleted: "D", renamed: "R",
    untracked: "?", conflicted: "!",
  };
  const color: Record<string, string> = {
    added: "text-green-600", modified: "text-orange-500",
    deleted: "text-red-500", renamed: "text-blue-500",
    untracked: "text-gray-400", conflicted: "text-orange-600",
  };
  return (
    <span className={cn("font-mono text-[10px] font-bold w-3 flex-shrink-0", color[status])}>
      {map[status] ?? "M"}
    </span>
  );
}

function FileRow({
  entry,
  isSelected,
  onSelect,
  onStage,
  onUnstage,
  onDiscard,
}: {
  entry: StatusEntry;
  isSelected: boolean;
  onSelect: () => void;
  onStage?: () => void;
  onUnstage?: () => void;
  onDiscard?: () => void;
}) {
  const filename = entry.path.split("/").pop() ?? entry.path;
  const dir = entry.path.includes("/")
    ? entry.path.substring(0, entry.path.lastIndexOf("/"))
    : "";

  return (
    <div
      className={cn(
        "group flex items-center gap-1.5 px-2 py-1 text-xs border-b border-gray-50 cursor-pointer transition-colors",
        isSelected ? "bg-blue-50" : "hover:bg-gray-50"
      )}
      onClick={onSelect}
      onKeyDown={(e) => { if (e.key === "Enter") onSelect(); }}
      role="button"
      tabIndex={0}
    >
      {statusBadge(entry.status)}
      <span className="truncate flex-1 text-gray-800">
        {filename}
        {dir && <span className="text-gray-400 ml-1">{dir}</span>}
      </span>
      {/* action buttons — reveal on hover */}
      <span className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        {onStage && (
          <button
            type="button"
            title="Stage file"
            className="p-0.5 rounded hover:bg-green-100 text-green-600 transition-colors"
            onClick={(e) => { e.stopPropagation(); onStage(); }}
          >
            <Plus className="w-3 h-3" />
          </button>
        )}
        {onUnstage && (
          <button
            type="button"
            title="Unstage file"
            className="p-0.5 rounded hover:bg-orange-100 text-orange-500 transition-colors"
            onClick={(e) => { e.stopPropagation(); onUnstage(); }}
          >
            <Minus className="w-3 h-3" />
          </button>
        )}
        {onDiscard && (
          <button
            type="button"
            title="Discard changes"
            className="p-0.5 rounded hover:bg-red-100 text-red-500 transition-colors"
            onClick={(e) => { e.stopPropagation(); onDiscard(); }}
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </span>
    </div>
  );
}

export function ChangesPanel() {
  const {
    statusEntries,
    selectedStatusEntry,
    workdirDiff,
    commitMessage,
    committing,
    pushing,
    repoStatus,
    setCommitMessage,
    commitChanges,
    pushChanges,
    stageFile,
    unstageFile,
    stageAll,
    discardFile,
    selectStatusEntry,
  } = useGitStore();

  const staged = statusEntries.filter((e) => e.staged);
  const unstaged = statusEntries.filter((e) => !e.staged);
  const hasStagedChanges = staged.length > 0;
  const canCommit = hasStagedChanges && commitMessage.trim().length > 0;

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* ── Top: file lists ── */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">

        {/* Unstaged section */}
        <div className="flex-1 flex flex-col min-h-0 border-b border-gray-200">
          <div className="flex items-center justify-between px-3 py-1.5 bg-gray-50 border-b border-gray-200 flex-shrink-0">
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
              Unstaged
              <span className="ml-1 text-gray-400 normal-case font-normal tracking-normal">
                ({unstaged.length})
              </span>
            </span>
            {unstaged.length > 0 && (
              <button
                type="button"
                title="Stage all"
                onClick={() => { void stageAll(); }}
                className="flex items-center gap-1 text-[10px] text-green-600 hover:text-green-700 transition-colors px-1.5 py-0.5 rounded hover:bg-green-50"
              >
                <CheckSquare className="w-3 h-3" />
                Stage All
              </button>
            )}
          </div>
          <ScrollArea className="flex-1">
            {unstaged.length === 0 ? (
              <p className="px-3 py-3 text-xs text-gray-400 italic">No unstaged changes</p>
            ) : (
              unstaged.map((entry) => (
                <FileRow
                  key={`unstaged-${entry.path}`}
                  entry={entry}
                  isSelected={selectedStatusEntry?.path === entry.path && !selectedStatusEntry.staged}
                  onSelect={() => { void selectStatusEntry(entry); }}
                  onStage={() => { void stageFile(entry.path); }}
                  onDiscard={entry.status !== "untracked" ? () => { void discardFile(entry.path); } : undefined}
                />
              ))
            )}
          </ScrollArea>
        </div>

        {/* Staged section */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between px-3 py-1.5 bg-gray-50 border-b border-gray-200 flex-shrink-0">
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
              Staged
              <span className="ml-1 text-gray-400 normal-case font-normal tracking-normal">
                ({staged.length})
              </span>
            </span>
            {staged.length > 0 && (
              <button
                type="button"
                title="Unstage all"
                onClick={() => {
                  staged.forEach((e) => { void unstageFile(e.path); });
                }}
                className="flex items-center gap-1 text-[10px] text-orange-500 hover:text-orange-600 transition-colors px-1.5 py-0.5 rounded hover:bg-orange-50"
              >
                <Square className="w-3 h-3" />
                Unstage All
              </button>
            )}
          </div>
          <ScrollArea className="flex-1">
            {staged.length === 0 ? (
              <p className="px-3 py-3 text-xs text-gray-400 italic">No staged changes</p>
            ) : (
              staged.map((entry) => (
                <FileRow
                  key={`staged-${entry.path}`}
                  entry={entry}
                  isSelected={selectedStatusEntry?.path === entry.path && selectedStatusEntry.staged}
                  onSelect={() => { void selectStatusEntry(entry); }}
                  onUnstage={() => { void unstageFile(entry.path); }}
                />
              ))
            )}
          </ScrollArea>
        </div>
      </div>

      {/* ── Bottom: commit + push ── */}
      <div className="flex-shrink-0 border-t border-gray-200 bg-white p-2 space-y-2">
        <textarea
          className="w-full text-xs bg-gray-50 border border-gray-200 rounded px-2 py-1.5 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 placeholder:text-gray-400 resize-none font-sans leading-relaxed"
          rows={3}
          placeholder="Commit message…"
          value={commitMessage}
          onChange={(e) => { setCommitMessage(e.target.value); }}
        />
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!canCommit || committing}
            onClick={() => { void commitChanges(); }}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 text-xs font-medium py-1.5 rounded transition-colors",
              canCommit && !committing
                ? "bg-indigo-600 text-white hover:bg-indigo-700"
                : "bg-gray-100 text-gray-400 cursor-not-allowed"
            )}
          >
            {committing
              ? <Loader2 className="w-3 h-3 animate-spin" />
              : <GitCommitHorizontal className="w-3 h-3" />}
            Commit
          </button>

          {repoStatus?.has_remote && (
            <button
              type="button"
              disabled={pushing || repoStatus.ahead === 0}
              onClick={() => { void pushChanges(); }}
              className={cn(
                "flex items-center justify-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded transition-colors",
                !pushing && repoStatus.ahead > 0
                  ? "bg-green-600 text-white hover:bg-green-700"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed"
              )}
            >
              {pushing
                ? <Loader2 className="w-3 h-3 animate-spin" />
                : <ArrowUpFromLine className="w-3 h-3" />}
              Push
              {repoStatus.ahead > 0 && (
                <span className="bg-white/20 rounded px-1">{repoStatus.ahead}</span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
