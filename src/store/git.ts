import { invoke } from "@tauri-apps/api/core";
import { create } from "zustand";

export interface BranchInfo {
  name: string;
  kind: "local" | "remote" | "tag";
  is_head: boolean;
  target_hash: string | null;
}

export interface CommitInfo {
  hash: string;
  short_hash: string;
  message: string;
  author: string;
  author_email: string;
  timestamp: number;
  refs: string[];
  parent_hashes: string[];
}

export interface FileChange {
  path: string;
  old_path: string | null;
  status: "added" | "deleted" | "modified" | "renamed" | "untracked";
  additions: number;
  deletions: number;
}

export interface CommitDetail {
  commit: CommitInfo;
  files: FileChange[];
}

export interface DiffLine {
  content: string;
  line_type: "context" | "addition" | "deletion";
  old_lineno: number | null;
  new_lineno: number | null;
}

export interface DiffHunk {
  header: string;
  lines: DiffLine[];
}

export interface FileDiff {
  path: string;
  hunks: DiffHunk[];
}

export interface StatusEntry {
  path: string;
  staged: boolean;
  status: "added" | "modified" | "deleted" | "renamed" | "untracked" | "conflicted";
}

export interface RepoStatus {
  branch: string;
  remote: string | null;
  ahead: number;
  behind: number;
  has_remote: boolean;
}

export type MainTab = "history" | "changes";

interface GitStore {
  // repo
  repoPath: string | null;
  repoStatus: RepoStatus | null;
  // branches
  branches: BranchInfo[];
  selectedBranch: string | null;
  // history view
  commits: CommitInfo[];
  selectedCommit: CommitInfo | null;
  commitDetail: CommitDetail | null;
  selectedFile: FileChange | null;
  fileDiff: FileDiff | null;
  // changes (working tree) view
  activeTab: MainTab;
  statusEntries: StatusEntry[];
  selectedStatusEntry: StatusEntry | null;
  workdirDiff: FileDiff | null;
  commitMessage: string;
  committing: boolean;
  pushing: boolean;
  // global
  loading: boolean;
  error: string | null;

  // actions
  openRepo: (path: string) => Promise<void>;
  loadBranches: () => Promise<void>;
  loadCommits: (branch?: string, skip?: number) => Promise<void>;
  selectBranch: (branch: string) => void;
  selectCommit: (commit: CommitInfo) => Promise<void>;
  selectFile: (file: FileChange) => Promise<void>;
  setActiveTab: (tab: MainTab) => void;
  loadStatus: () => Promise<void>;
  selectStatusEntry: (entry: StatusEntry) => Promise<void>;
  stageFile: (path: string) => Promise<void>;
  unstageFile: (path: string) => Promise<void>;
  stageAll: () => Promise<void>;
  discardFile: (path: string) => Promise<void>;
  commitChanges: () => Promise<void>;
  pushChanges: () => Promise<void>;
  setCommitMessage: (msg: string) => void;
  loadRepoStatus: () => Promise<void>;
}

export const useGitStore = create<GitStore>((set, get) => ({
  repoPath: null,
  repoStatus: null,
  branches: [],
  selectedBranch: null,
  commits: [],
  selectedCommit: null,
  commitDetail: null,
  selectedFile: null,
  fileDiff: null,
  activeTab: "history",
  statusEntries: [],
  selectedStatusEntry: null,
  workdirDiff: null,
  commitMessage: "",
  committing: false,
  pushing: false,
  loading: false,
  error: null,

  openRepo: async (path: string) => {
    set({ loading: true, error: null });
    try {
      await invoke("git_open", { path });
      set({ repoPath: path, commits: [], branches: [], statusEntries: [] });
      await Promise.all([
        get().loadBranches(),
        get().loadCommits(),
        get().loadStatus(),
        get().loadRepoStatus(),
      ]);
    } catch (e) {
      set({ error: String(e) });
    } finally {
      set({ loading: false });
    }
  },

  loadBranches: async () => {
    const { repoPath } = get();
    if (!repoPath) return;
    try {
      const branches = await invoke<BranchInfo[]>("git_branches", { path: repoPath });
      set({ branches });
    } catch (e) {
      set({ error: String(e) });
    }
  },

  loadCommits: async (branch?: string, skip = 0) => {
    const { repoPath } = get();
    if (!repoPath) return;
    set({ loading: true });
    try {
      const commits = await invoke<CommitInfo[]>("git_commits", {
        path: repoPath,
        branch: branch ?? null,
        limit: 300,
        skip,
      });
      set({ commits });
    } catch (e) {
      set({ error: String(e) });
    } finally {
      set({ loading: false });
    }
  },

  selectBranch: (branch: string) => {
    set({ selectedBranch: branch, selectedCommit: null, commitDetail: null, fileDiff: null });
    void get().loadCommits(branch);
  },

  selectCommit: async (commit: CommitInfo) => {
    const { repoPath } = get();
    if (!repoPath) return;
    set({ selectedCommit: commit, selectedFile: null, fileDiff: null });
    try {
      const detail = await invoke<CommitDetail>("git_commit_detail", {
        path: repoPath,
        hash: commit.hash,
      });
      set({ commitDetail: detail });
    } catch (e) {
      set({ error: String(e) });
    }
  },

  selectFile: async (file: FileChange) => {
    const { repoPath, selectedCommit } = get();
    if (!repoPath || !selectedCommit) return;
    set({ selectedFile: file, fileDiff: null });
    try {
      const diff = await invoke<FileDiff>("git_file_diff", {
        path: repoPath,
        hash: selectedCommit.hash,
        filePath: file.path,
      });
      set({ fileDiff: diff });
    } catch (e) {
      set({ error: String(e) });
    }
  },

  setActiveTab: (tab: MainTab) => {
    set({ activeTab: tab });
    if (tab === "changes") {
      void get().loadStatus();
    }
  },

  loadStatus: async () => {
    const { repoPath } = get();
    if (!repoPath) return;
    try {
      const statusEntries = await invoke<StatusEntry[]>("git_status", { path: repoPath });
      set({ statusEntries });
    } catch (e) {
      set({ error: String(e) });
    }
  },

  loadRepoStatus: async () => {
    const { repoPath } = get();
    if (!repoPath) return;
    try {
      const repoStatus = await invoke<RepoStatus>("git_repo_status", { path: repoPath });
      set({ repoStatus });
    } catch (e) {
      // non-fatal — repo might have no commits yet
    }
  },

  selectStatusEntry: async (entry: StatusEntry) => {
    const { repoPath } = get();
    if (!repoPath) return;
    set({ selectedStatusEntry: entry, workdirDiff: null });
    try {
      const diff = await invoke<FileDiff>("git_workdir_diff", {
        path: repoPath,
        filePath: entry.path,
        staged: entry.staged,
      });
      set({ workdirDiff: diff });
    } catch (e) {
      set({ error: String(e) });
    }
  },

  stageFile: async (path: string) => {
    const { repoPath } = get();
    if (!repoPath) return;
    try {
      await invoke("git_stage", { path: repoPath, filePath: path });
      await get().loadStatus();
      await get().loadRepoStatus();
    } catch (e) {
      set({ error: String(e) });
    }
  },

  unstageFile: async (path: string) => {
    const { repoPath } = get();
    if (!repoPath) return;
    try {
      await invoke("git_unstage", { path: repoPath, filePath: path });
      await get().loadStatus();
    } catch (e) {
      set({ error: String(e) });
    }
  },

  stageAll: async () => {
    const { repoPath } = get();
    if (!repoPath) return;
    try {
      await invoke("git_stage_all", { path: repoPath });
      await get().loadStatus();
    } catch (e) {
      set({ error: String(e) });
    }
  },

  discardFile: async (path: string) => {
    const { repoPath } = get();
    if (!repoPath) return;
    try {
      await invoke("git_discard", { path: repoPath, filePath: path });
      await get().loadStatus();
    } catch (e) {
      set({ error: String(e) });
    }
  },

  commitChanges: async () => {
    const { repoPath, commitMessage } = get();
    if (!repoPath || !commitMessage.trim()) return;
    set({ committing: true, error: null });
    try {
      await invoke("git_commit", { path: repoPath, message: commitMessage.trim() });
      set({ commitMessage: "" });
      await Promise.all([
        get().loadStatus(),
        get().loadCommits(),
        get().loadBranches(),
        get().loadRepoStatus(),
      ]);
    } catch (e) {
      set({ error: String(e) });
    } finally {
      set({ committing: false });
    }
  },

  pushChanges: async () => {
    const { repoPath, repoStatus } = get();
    if (!repoPath || !repoStatus) return;
    set({ pushing: true, error: null });
    try {
      const remote = repoStatus.remote ?? "origin";
      await invoke("git_push", { path: repoPath, remote, branch: repoStatus.branch });
      await get().loadRepoStatus();
    } catch (e) {
      set({ error: String(e) });
    } finally {
      set({ pushing: false });
    }
  },

  setCommitMessage: (msg: string) => {
    set({ commitMessage: msg });
  },
}));
