"use client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGitStore, type CommitInfo } from "@/store/git";
import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";
import { ChangesPanel } from "./ChangesPanel";

function formatDate(timestamp: number): string {
  const d = new Date(timestamp * 1000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${year}/${month}/${day} ${h}:${m}`;
}

function RefBadge({ name }: { name: string }) {
  const isRemote = name.includes("/");
  return (
    <span
      className={cn(
        "inline-flex items-center px-1.5 py-0 text-[10px] rounded border font-medium mr-1 shrink-0",
        isRemote
          ? "bg-orange-50 text-orange-600 border-orange-200"
          : "bg-green-50 text-green-700 border-green-200"
      )}
    >
      {name}
    </span>
  );
}

function CommitRow({
  commit,
  isSelected,
  onSelect,
}: {
  commit: CommitInfo;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full grid grid-cols-[1fr_72px_104px] px-3 py-1.5 text-xs border-b border-gray-100 text-left transition-colors",
        isSelected ? "bg-blue-50 border-blue-100" : "hover:bg-gray-50"
      )}
    >
      <div className="flex items-center gap-1 min-w-0 pr-2">
        <span className="font-mono text-[10px] text-gray-400 flex-shrink-0">
          {commit.short_hash}
        </span>
        {commit.refs.slice(0, 2).map((r) => <RefBadge key={r} name={r} />)}
        <span className="truncate text-gray-800">{commit.message}</span>
      </div>
      <span className="truncate text-gray-500 text-[11px]">{commit.author}</span>
      <span className="text-gray-400 font-mono text-[10px] whitespace-nowrap">{formatDate(commit.timestamp)}</span>
    </button>
  );
}

export function CommitGraph() {
  const { commits, selectedCommit, selectCommit, loading, activeTab, setActiveTab, statusEntries } = useGitStore();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return commits;
    const q = search.toLowerCase();
    return commits.filter(
      (c) =>
        c.message.toLowerCase().includes(q) ||
        c.author.toLowerCase().includes(q) ||
        c.short_hash.includes(q) ||
        c.hash.includes(q)
    );
  }, [commits, search]);

  const changesCount = statusEntries.length;

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Tab bar */}
      <div className="flex items-center border-b border-gray-200 bg-white flex-shrink-0">
        <button
          type="button"
          onClick={() => { setActiveTab("history"); }}
          className={cn(
            "px-4 py-2 text-xs font-medium border-b-2 -mb-px transition-colors",
            activeTab === "history"
              ? "border-indigo-500 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          )}
        >
          History
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab("changes"); }}
          className={cn(
            "px-4 py-2 text-xs font-medium border-b-2 -mb-px transition-colors flex items-center gap-1",
            activeTab === "changes"
              ? "border-indigo-500 text-indigo-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          )}
        >
          Changes
          {changesCount > 0 && (
            <span className={cn(
              "text-[10px] px-1.5 py-0 rounded-full font-semibold",
              activeTab === "changes" ? "bg-indigo-100 text-indigo-600" : "bg-gray-200 text-gray-600"
            )}>
              {changesCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === "history" ? (
        <>
          {/* Search bar */}
          <div className="flex items-center gap-2 px-3 py-1.5 border-b border-gray-200 bg-white flex-shrink-0">
            <input
              className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded px-2 py-1 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 placeholder:text-gray-400"
              placeholder="Search commits…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); }}
            />
            <span className="text-xs text-gray-400 whitespace-nowrap">{filtered.length}</span>
          </div>

          {/* Column headers */}
          <div className="grid grid-cols-[1fr_72px_104px] text-[11px] font-semibold text-gray-500 border-b border-gray-200 bg-gray-50 px-3 py-1.5 flex-shrink-0">
            <span>Message</span>
            <span>Author</span>
            <span>Date</span>
          </div>

          {/* Commit list */}
          <ScrollArea className="flex-1 min-h-0">
            {loading && (
              <div className="flex items-center justify-center h-16 text-xs text-gray-400">Loading…</div>
            )}
            {!loading && filtered.length === 0 && (
              <div className="flex items-center justify-center h-16 text-xs text-gray-400">No commits</div>
            )}
            {filtered.map((commit) => (
              <CommitRow
                key={commit.hash}
                commit={commit}
                isSelected={selectedCommit?.hash === commit.hash}
                onSelect={() => { void selectCommit(commit); }}
              />
            ))}
          </ScrollArea>
        </>
      ) : (
        <div className="flex-1 min-h-0 overflow-hidden">
          <ChangesPanel />
        </div>
      )}
    </div>
  );
}
