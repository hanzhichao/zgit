"use client";
import { useGitStore } from "@/store/git";
import { FolderOpen, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export function Toolbar() {
  const { repoPath, openRepo, loadBranches, loadCommits, loading, error } =
    useGitStore();
  const [inputPath, setInputPath] = useState(repoPath ?? "");
  const [editing, setEditing] = useState(!repoPath);

  const handleOpen = async () => {
    const path = inputPath.trim();
    if (!path) return;
    setEditing(false);
    await openRepo(path);
  };

  const handleRefresh = async () => {
    await loadBranches();
    await loadCommits();
  };

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-white border-b border-gray-200 h-10 flex-shrink-0">
      <span className="font-bold text-sm text-gray-800 mr-1 select-none">zgit</span>

      <div className="flex items-center gap-1 flex-1 min-w-0 max-w-md">
        {editing ? (
          <>
            <FolderOpen className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
            <input
              autoFocus
              className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded px-2 py-1 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 placeholder:text-gray-400 font-mono"
              placeholder="/path/to/git/repo"
              value={inputPath}
              onChange={(e) => { setInputPath(e.target.value); }}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleOpen();
                if (e.key === "Escape") { setEditing(false); }
              }}
            />
            <Button
              size="sm"
              variant="default"
              className="h-6 px-2 text-xs"
              onClick={() => { void handleOpen(); }}
              disabled={!inputPath.trim() || loading}
            >
              Open
            </Button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              setInputPath(repoPath ?? "");
              setEditing(true);
            }}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 transition-colors truncate"
          >
            <FolderOpen className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate font-mono">{repoPath}</span>
          </button>
        )}
      </div>

      {repoPath && !editing && (
        <button
          type="button"
          title="Refresh"
          onClick={() => { void handleRefresh(); }}
          disabled={loading}
          className="h-7 w-7 flex items-center justify-center rounded hover:bg-gray-100 transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-gray-500 ${loading ? "animate-spin" : ""}`}
          />
        </button>
      )}

      {error && (
        <div className="flex items-center gap-1 text-xs text-red-600 bg-red-50 border border-red-200 rounded px-2 py-0.5 max-w-xs">
          <span className="truncate">{error}</span>
          <button
            type="button"
            onClick={() => { useGitStore.setState({ error: null }); }}
          >
            <X className="w-3 h-3 flex-shrink-0" />
          </button>
        </div>
      )}
    </div>
  );
}
