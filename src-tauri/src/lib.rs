use git2::{BranchType, Oid, Repository, Sort};
use std::cell::RefCell;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct BranchInfo {
    pub name: String,
    pub kind: String, // "local" | "remote"
    pub is_head: bool,
    pub target_hash: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct CommitInfo {
    pub hash: String,
    pub short_hash: String,
    pub message: String,
    pub author: String,
    pub author_email: String,
    pub timestamp: i64,
    pub refs: Vec<String>,
    pub parent_hashes: Vec<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct FileChange {
    pub path: String,
    pub old_path: Option<String>,
    pub status: String, // "added" | "deleted" | "modified" | "renamed" | "untracked"
    pub additions: usize,
    pub deletions: usize,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct CommitDetail {
    pub commit: CommitInfo,
    pub files: Vec<FileChange>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct DiffHunk {
    pub header: String,
    pub lines: Vec<DiffLine>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct DiffLine {
    pub content: String,
    pub line_type: String, // "context" | "addition" | "deletion"
    pub old_lineno: Option<u32>,
    pub new_lineno: Option<u32>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct FileDiff {
    pub path: String,
    pub hunks: Vec<DiffHunk>,
}

fn map_err(e: git2::Error) -> String {
    e.to_string()
}

#[tauri::command]
fn git_open(path: String) -> Result<bool, String> {
    Repository::open(&path).map(|_| true).map_err(map_err)
}

#[tauri::command]
fn git_branches(path: String) -> Result<Vec<BranchInfo>, String> {
    let repo = Repository::open(&path).map_err(map_err)?;
    let head_oid = repo.head().ok().and_then(|h| h.target());

    let mut branches = Vec::new();

    for branch_result in repo.branches(None).map_err(map_err)? {
        let (branch, btype) = branch_result.map_err(map_err)?;
        let name = branch.name().map_err(map_err)?.unwrap_or("").to_string();
        let kind = match btype {
            BranchType::Local => "local",
            BranchType::Remote => "remote",
        }
        .to_string();
        let target_hash = branch.get().target().map(|oid| oid.to_string());
        let is_head = head_oid
            .zip(branch.get().target())
            .map(|(h, t)| h == t)
            .unwrap_or(false)
            && btype == BranchType::Local;
        branches.push(BranchInfo {
            name,
            kind,
            is_head,
            target_hash,
        });
    }

    // Get tags
    let tag_names = repo.tag_names(None).map_err(map_err)?;
    for tag in tag_names.iter().flatten() {
        let target_hash = repo
            .revparse_single(&format!("refs/tags/{}", tag))
            .ok()
            .map(|obj| obj.id().to_string());
        branches.push(BranchInfo {
            name: tag.to_string(),
            kind: "tag".to_string(),
            is_head: false,
            target_hash,
        });
    }

    Ok(branches)
}

#[tauri::command]
fn git_commits(
    path: String,
    branch: Option<String>,
    limit: usize,
    skip: usize,
) -> Result<Vec<CommitInfo>, String> {
    let repo = Repository::open(&path).map_err(map_err)?;

    let mut revwalk = repo.revwalk().map_err(map_err)?;
    revwalk.set_sorting(Sort::TIME | Sort::TOPOLOGICAL).map_err(map_err)?;

    if let Some(ref branch_name) = branch {
        let oid = repo
            .revparse_single(branch_name)
            .map_err(map_err)?
            .id();
        revwalk.push(oid).map_err(map_err)?;
    } else {
        revwalk.push_head().map_err(map_err)?;
    }

    // Build a ref map: hash -> list of ref names
    let mut ref_map: std::collections::HashMap<String, Vec<String>> = std::collections::HashMap::new();
    for reference in repo.references().map_err(map_err)? {
        let reference = reference.map_err(map_err)?;
        if let (Some(name), Some(oid)) = (reference.shorthand(), reference.target()) {
            ref_map.entry(oid.to_string()).or_default().push(name.to_string());
        }
    }

    let commits: Vec<CommitInfo> = revwalk
        .skip(skip)
        .take(limit)
        .filter_map(|oid| {
            let oid = oid.ok()?;
            let commit = repo.find_commit(oid).ok()?;
            let message = commit.summary().unwrap_or("").to_string();
            let author = commit.author();
            let name = author.name().unwrap_or("").to_string();
            let email = author.email().unwrap_or("").to_string();
            let timestamp = commit.time().seconds();
            let hash = oid.to_string();
            let short_hash = hash[..8].to_string();
            let refs = ref_map.get(&hash).cloned().unwrap_or_default();
            let parent_hashes = commit.parent_ids().map(|p| p.to_string()).collect();
            Some(CommitInfo {
                hash,
                short_hash,
                message,
                author: name,
                author_email: email,
                timestamp,
                refs,
                parent_hashes,
            })
        })
        .collect();

    Ok(commits)
}

#[tauri::command]
fn git_commit_detail(path: String, hash: String) -> Result<CommitDetail, String> {
    let repo = Repository::open(&path).map_err(map_err)?;
    let oid = Oid::from_str(&hash).map_err(map_err)?;
    let commit = repo.find_commit(oid).map_err(map_err)?;

    let message = commit.summary().unwrap_or("").to_string();
    let author = commit.author();
    let short_hash = hash[..8].to_string();
    let refs: Vec<String> = vec![];
    let parent_hashes: Vec<String> = commit.parent_ids().map(|p| p.to_string()).collect();

    let commit_info = CommitInfo {
        hash: hash.clone(),
        short_hash,
        message,
        author: author.name().unwrap_or("").to_string(),
        author_email: author.email().unwrap_or("").to_string(),
        timestamp: commit.time().seconds(),
        refs,
        parent_hashes,
    };

    let old_tree = commit.parent(0).ok().and_then(|p| p.tree().ok());
    let new_tree = commit.tree().ok();

    let mut diff_opts = git2::DiffOptions::new();
    let diff = repo
        .diff_tree_to_tree(old_tree.as_ref(), new_tree.as_ref(), Some(&mut diff_opts))
        .map_err(map_err)?;

    let stats = diff.stats().map_err(map_err)?;
    let _ = stats;

    let mut files: Vec<FileChange> = Vec::new();
    diff.foreach(
        &mut |delta, _| {
            let status = match delta.status() {
                git2::Delta::Added => "added",
                git2::Delta::Deleted => "deleted",
                git2::Delta::Modified => "modified",
                git2::Delta::Renamed => "renamed",
                _ => "modified",
            };
            let path = delta
                .new_file()
                .path()
                .or_else(|| delta.old_file().path())
                .and_then(|p| p.to_str())
                .unwrap_or("")
                .to_string();
            let old_path = if status == "renamed" {
                delta
                    .old_file()
                    .path()
                    .and_then(|p| p.to_str())
                    .map(|s| s.to_string())
            } else {
                None
            };
            files.push(FileChange {
                path,
                old_path,
                status: status.to_string(),
                additions: 0,
                deletions: 0,
            });
            true
        },
        None,
        None,
        None,
    )
    .map_err(map_err)?;

    // Get line stats per file
    let mut file_stats: std::collections::HashMap<String, (usize, usize)> =
        std::collections::HashMap::new();
    diff.foreach(
        &mut |_, _| true,
        None,
        None,
        Some(&mut |delta, _, line| {
            let path = delta
                .new_file()
                .path()
                .or_else(|| delta.old_file().path())
                .and_then(|p| p.to_str())
                .unwrap_or("")
                .to_string();
            let entry = file_stats.entry(path).or_insert((0, 0));
            match line.origin() {
                '+' => entry.0 += 1,
                '-' => entry.1 += 1,
                _ => {}
            }
            true
        }),
    )
    .ok();

    for fc in &mut files {
        if let Some((add, del)) = file_stats.get(&fc.path) {
            fc.additions = *add;
            fc.deletions = *del;
        }
    }

    Ok(CommitDetail {
        commit: commit_info,
        files,
    })
}

#[tauri::command]
fn git_file_diff(
    path: String,
    hash: String,
    file_path: String,
) -> Result<FileDiff, String> {
    let repo = Repository::open(&path).map_err(map_err)?;
    let oid = Oid::from_str(&hash).map_err(map_err)?;
    let commit = repo.find_commit(oid).map_err(map_err)?;

    let old_tree = commit.parent(0).ok().and_then(|p| p.tree().ok());
    let new_tree = commit.tree().ok();

    let mut diff_opts = git2::DiffOptions::new();
    diff_opts.pathspec(&file_path);
    let diff = repo
        .diff_tree_to_tree(old_tree.as_ref(), new_tree.as_ref(), Some(&mut diff_opts))
        .map_err(map_err)?;

    let hunks: RefCell<Vec<DiffHunk>> = RefCell::new(Vec::new());

    diff.foreach(
        &mut |_, _| true,
        None,
        Some(&mut |_, hunk| {
            let header = std::str::from_utf8(hunk.header())
                .unwrap_or("")
                .trim_end()
                .to_string();
            hunks.borrow_mut().push(DiffHunk {
                header,
                lines: Vec::new(),
            });
            true
        }),
        Some(&mut |_, _, line| {
            let content = std::str::from_utf8(line.content())
                .unwrap_or("")
                .trim_end()
                .to_string();
            let line_type = match line.origin() {
                '+' => "addition",
                '-' => "deletion",
                _ => "context",
            };
            let entry = DiffLine {
                content,
                line_type: line_type.to_string(),
                old_lineno: line.old_lineno(),
                new_lineno: line.new_lineno(),
            };
            if let Some(h) = hunks.borrow_mut().last_mut() {
                h.lines.push(entry);
            }
            true
        }),
    )
    .map_err(map_err)?;

    Ok(FileDiff {
        path: file_path,
        hunks: hunks.into_inner(),
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            git_open,
            git_branches,
            git_commits,
            git_commit_detail,
            git_file_diff,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
