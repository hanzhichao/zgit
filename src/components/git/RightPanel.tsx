"use client";
import { useGitStore } from "@/store/git";
import { CommitDetail } from "./CommitDetail";
import { DiffViewer } from "./DiffViewer";

export function RightPanel() {
  const { activeTab, workdirDiff, selectedStatusEntry } = useGitStore();

  if (activeTab === "changes") {
    return (
      <div className="h-full flex flex-col min-h-0">
        {selectedStatusEntry && (
          <div className="px-3 py-1.5 border-b border-gray-200 bg-gray-50 flex-shrink-0 text-xs text-gray-600 flex items-center gap-2 truncate">
            <span className={selectedStatusEntry.staged ? "text-green-600" : "text-orange-500"}>
              {selectedStatusEntry.staged ? "Staged" : "Unstaged"}
            </span>
            <span className="text-gray-400">·</span>
            <span className="truncate font-mono">{selectedStatusEntry.path}</span>
          </div>
        )}
        <div className="flex-1 min-h-0">
          <DiffViewer
            diff={workdirDiff}
            placeholder="Select a file to see its diff"
          />
        </div>
      </div>
    );
  }

  return <CommitDetail />;
}
