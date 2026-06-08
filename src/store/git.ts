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

interface GitStore {
  repoPath: string | null;
  branches: BranchInfo[];
  commits: CommitInfo[];
  selectedBranch: string | null;
  selectedCommit: CommitInfo | null;
  commitDetail: CommitDetail | null;
  selectedFile: FileChange | null;
  fileDiff: FileDiff | null;
  loading: boolean;
  error: string | null;

  openRepo: (path: string) => Promise<void>;
  loadBranches: () => Promise<void>;
  loadCommits: (branch?: string, skip?: number) => Promise<void>;
  selectBranch: (branch: string) => void;
  selectCommit: (commit: CommitInfo) => Promise<void>;
  selectFile: (file: FileChange) => Promise<void>;
}

export const useGitStore = create<GitStore>((set, get) => ({
  repoPath: null,
  branches: [],
  commits: [],
  selectedBranch: null,
  selectedCommit: null,
  commitDetail: null,
  selectedFile: null,
  fileDiff: null,
  loading: false,
  error: null,

  openRepo: async (path: string) => {
    set({ loading: true, error: null });
    try {
      await invoke("git_open", { path });
      set({ repoPath: path });
      await get().loadBranches();
      await get().loadCommits();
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
        limit: 200,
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
}));
