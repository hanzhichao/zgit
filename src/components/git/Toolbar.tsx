"use client";
import { useGitStore } from "@/store/git";
import { FolderOpen, RefreshCw, X, GitBranch, ArrowUpFromLine, ArrowDownToLine } from "lucide-react";
import { useState } from "react";

export function Toolbar() {
  const {
    repoPath, openRepo, loadBranches, loadCommits, loadStatus, loadRepoStatus,
    loading, error, repoStatus, pushing, pushChanges,
  } = useGitStore();
  const [inputPath, setInputPath] = useState(repoPath ?? "");
  const [editing, setEditing] = useState(!repoPath);

  const handleOpen = async () => {
    const path = inputPath.trim();
    if (!path) return;
    setEditing(false);
    await openRepo(path);
  };

  const handleRefresh = async () => {
    await Promise.all([loadBranches(), loadCommits(), loadStatus(), loadRepoStatus()]);
  };

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-white border-b border-gray-200 h-10 flex-shrink-0">
      <span className="font-bold text-sm text-gray-800 mr-1 select-none">zgit</span>

      {/* Repo path */}
      <div className="flex items-center gap-1 flex-1 min-w-0 max-w-xs">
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
            <button
              type="button"
              className="text-xs px-2 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors disabled:opacity-50"
              onClick={() => { void handleOpen(); }}
              disabled={!inputPath.trim() || loading}
            >
              Open
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => { setInputPath(repoPath ?? ""); setEditing(true); }}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 transition-colors min-w-0"
          >
            <FolderOpen className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate font-mono">{repoPath?.split("/").pop()}</span>
          </button>
        )}
      </div>

      {/* Branch + ahead/behind */}
      {repoStatus && !editing && (
        <div className="flex items-center gap-2 text-xs text-gray-500 border-l border-gray-200 pl-2">
          <span className="flex items-center gap-1">
            <GitBranch className="w-3 h-3 text-indigo-400" />
            <span className="font-medium text-gray-700">{repoStatus.branch}</span>
          </span>
          {repoStatus.has_remote && (
            <span className="flex items-center gap-1 text-gray-400">
              {repoStatus.ahead > 0 && (
                <span className="flex items-center gap-0.5 text-green-600">
                  <ArrowUpFromLine className="w-3 h-3" />{repoStatus.ahead}
                </span>
              )}
              {repoStatus.behind > 0 && (
                <span className="flex items-center gap-0.5 text-orange-500">
                  <ArrowDownToLine className="w-3 h-3" />{repoStatus.behind}
                </span>
              )}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-1 ml-auto">
        {/* Push shortcut */}
        {repoStatus?.has_remote && repoStatus.ahead > 0 && !editing && (
          <button
            type="button"
            title="Push"
            disabled={pushing}
            onClick={() => { void pushChanges(); }}
            className="flex items-center gap-1 text-xs px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            <ArrowUpFromLine className="w-3 h-3" />
            Push {repoStatus.ahead}
          </button>
        )}

        {/* Refresh */}
        {repoPath && !editing && (
          <button
            type="button"
            title="Refresh"
            onClick={() => { void handleRefresh(); }}
            disabled={loading}
            className="h-7 w-7 flex items-center justify-center rounded hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-gray-500 ${loading ? "animate-spin" : ""}`} />
          </button>
        )}
      </div>

      {/* Error badge */}
      {error && (
        <div className="flex items-center gap-1 text-xs text-red-600 bg-red-50 border border-red-200 rounded px-2 py-0.5 max-w-xs">
          <span className="truncate">{error}</span>
          <button type="button" onClick={() => { useGitStore.setState({ error: null }); }}>
            <X className="w-3 h-3 flex-shrink-0" />
          </button>
        </div>
      )}
    </div>
  );
}
