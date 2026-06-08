"use client";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { BranchSidebar } from "@/components/git/BranchSidebar";
import { CommitGraph } from "@/components/git/CommitGraph";
import { CommitDetail } from "@/components/git/CommitDetail";
import { Toolbar } from "@/components/git/Toolbar";
import { useGitStore } from "@/store/git";

export default function Home() {
  const { repoPath } = useGitStore();

  return (
    <div className="flex flex-col h-screen bg-white text-gray-900 overflow-hidden select-none">
      <Toolbar />
      {repoPath ? (
        <ResizablePanelGroup orientation="horizontal" className="flex-1 min-h-0">
          {/* Left: Branch sidebar */}
          <ResizablePanel defaultSize={18} minSize={12} maxSize={30}>
            <BranchSidebar />
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Middle: Commit history */}
          <ResizablePanel defaultSize={45} minSize={30}>
            <CommitGraph />
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Right: Commit detail + diff */}
          <ResizablePanel defaultSize={37} minSize={25}>
            <CommitDetail />
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : (
        <WelcomeScreen />
      )}
    </div>
  );
}

function WelcomeScreen() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-2">
        <svg
          viewBox="0 0 24 24"
          className="w-8 h-8 text-gray-400"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"
          />
        </svg>
      </div>
      <div>
        <h1 className="text-xl font-semibold text-gray-800">Welcome to zgit</h1>
        <p className="text-sm text-gray-400 mt-1">
          Enter a repository path in the toolbar to get started
        </p>
      </div>
    </div>
  );
}
