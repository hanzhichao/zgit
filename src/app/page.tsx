"use client";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { BranchSidebar } from "@/components/git/BranchSidebar";
import { CommitGraph } from "@/components/git/CommitGraph";
import { RightPanel } from "@/components/git/RightPanel";
import { Toolbar } from "@/components/git/Toolbar";
import { useGitStore } from "@/store/git";
import { useEffect, useCallback, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { cn } from "@/lib/utils";

export default function Home() {
  const { repoPath, openRepo } = useGitStore();
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // ── Folder drag-drop via Tauri webview API ───────────────────────────────
  useEffect(() => {
    let unlisten: (() => void) | null = null;

    getCurrentWebview()
      .onDragDropEvent((event) => {
        const payload = event.payload as { type: string; paths?: string[] };
        if (payload.type === "enter" || payload.type === "over") {
          setIsDraggingOver(true);
        } else if (payload.type === "leave" || payload.type === "cancelled") {
          setIsDraggingOver(false);
        } else if (payload.type === "drop") {
          setIsDraggingOver(false);
          const paths = payload.paths ?? [];
          if (paths.length > 0) {
            void openRepo(paths[0]);
          }
        }
      })
      .then((fn) => { unlisten = fn; })
      .catch(console.error);

    return () => { unlisten?.(); };
  }, [openRepo]);

  return (
    <div
      className={cn(
        "flex flex-col h-screen bg-white text-gray-900 overflow-hidden select-none transition-colors",
        isDraggingOver && "ring-2 ring-inset ring-indigo-400 bg-indigo-50/30"
      )}
    >
      <Toolbar />

      {repoPath ? (
        <ResizablePanelGroup orientation="horizontal" className="flex-1 min-h-0">
          {/* Left: Branch sidebar — wider default, sensible min */}
          <ResizablePanel defaultSize={22} minSize={15} maxSize={35}>
            <BranchSidebar />
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Middle: History / Changes */}
          <ResizablePanel defaultSize={42} minSize={28}>
            <CommitGraph />
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Right: Commit detail or workdir diff */}
          <ResizablePanel defaultSize={36} minSize={22}>
            <RightPanel />
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : (
        <WelcomeScreen isDragging={isDraggingOver} />
      )}
    </div>
  );
}

function WelcomeScreen({ isDragging }: { isDragging: boolean }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
      <div
        className={cn(
          "w-20 h-20 rounded-2xl flex items-center justify-center mb-2 transition-colors",
          isDragging ? "bg-indigo-100 ring-2 ring-indigo-400" : "bg-gray-100"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className={cn("w-10 h-10 transition-colors", isDragging ? "text-indigo-500" : "text-gray-400")}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"
          />
        </svg>
      </div>
      <div>
        <h1 className="text-xl font-semibold text-gray-800">
          {isDragging ? "Drop to open repository" : "Welcome to zgit"}
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          {isDragging
            ? "Release to open this folder"
            : "Enter a path in the toolbar or drag a folder here"}
        </p>
      </div>
    </div>
  );
}
