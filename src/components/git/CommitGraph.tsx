"use client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGitStore, type CommitInfo } from "@/store/git";
import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";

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
        "inline-flex items-center px-1.5 py-0 text-[10px] rounded border font-medium mr-1",
        isRemote
          ? "bg-orange-50 text-orange-600 border-orange-200"
          : "bg-green-50 text-green-700 border-green-200"
      )}
    >
      {name}
    </span>
  );
}

export function CommitGraph() {
  const { commits, selectedCommit, selectCommit, loading } = useGitStore();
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

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-200 bg-white">
        <input
          className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded px-2 py-1 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 placeholder:text-gray-400"
          placeholder="Search commits..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); }}
        />
        <span className="text-xs text-gray-400 whitespace-nowrap">
          {filtered.length} commits
        </span>
      </div>

      {/* Table header */}
      <div className="grid grid-cols-[1fr_80px_100px] gap-0 text-[11px] font-semibold text-gray-500 border-b border-gray-200 bg-gray-50 px-3 py-1.5">
        <span>Message</span>
        <span>Author</span>
        <span>Date</span>
      </div>

      {/* Commit list */}
      <ScrollArea className="flex-1">
        {loading && (
          <div className="flex items-center justify-center h-20 text-xs text-gray-400">
            Loading...
          </div>
        )}
        {!loading && filtered.length === 0 && (
          <div className="flex items-center justify-center h-20 text-xs text-gray-400">
            No commits
          </div>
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
    </div>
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
        "w-full grid grid-cols-[1fr_80px_100px] gap-0 px-3 py-1.5 text-xs border-b border-gray-100 text-left transition-colors",
        isSelected
          ? "bg-blue-50 border-blue-100"
          : "hover:bg-gray-50"
      )}
    >
      {/* Message + refs */}
      <div className="flex items-center gap-1 min-w-0 pr-2">
        <span className="font-mono text-[10px] text-gray-400 flex-shrink-0">
          {commit.short_hash}
        </span>
        {commit.refs.slice(0, 3).map((r) => (
          <RefBadge key={r} name={r} />
        ))}
        <span className="truncate text-gray-800">{commit.message}</span>
      </div>
      {/* Author */}
      <span className="truncate text-gray-500">{commit.author}</span>
      {/* Date */}
      <span className="text-gray-400 font-mono text-[10px] whitespace-nowrap">
        {formatDate(commit.timestamp)}
      </span>
    </button>
  );
}
