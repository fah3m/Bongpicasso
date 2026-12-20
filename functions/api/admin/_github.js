/**
 * GitHub Git Data API client for atomic single-commit updates.
 *
 * Every admin action reads the current products.json directly from GitHub
 * (never from the deployed static site), creates blobs for changed files,
 * builds a single tree (including deleted image files with sha: null),
 * creates one commit, and updates the branch ref.
 *
 * On ref update conflict (409 / 422), automatically refetches and retries once.
 */

import { ConflictError, HttpError } from './_http.js';

const DEFAULT_PRODUCTS_PATH = 'src/data/products.json';
const DEFAULT_IMAGES_DIR = 'public/images/products';
const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_API_VERSION = '2022-11-28';

export const PUBLISHED_MESSAGE = 'Published, the site updates in about 1–2 minutes.';

export function getGitHubConfig(env) {
  const token = typeof env?.GITHUB_TOKEN === 'string' ? env.GITHUB_TOKEN.trim() : '';
  const repo = typeof env?.GITHUB_REPO === 'string' ? env.GITHUB_REPO.trim() : '';
  const branch = typeof env?.GITHUB_BRANCH === 'string' ? env.GITHUB_BRANCH.trim() : '';

  const missing = [];
  if (!token) missing.push('GITHUB_TOKEN');
  if (!repo) missing.push('GITHUB_REPO');
  if (!branch) missing.push('GITHUB_BRANCH');
  if (missing.length > 0) {
    throw new HttpError(
      500,
      `Missing required environment variable${missing.length === 1 ? '' : 's'}: ${missing.join(', ')}.`
    );
  }

  const repoMatch = /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/.exec(repo);
  if (!repoMatch) {
    throw new HttpError(500, 'GITHUB_REPO must be in "owner/repo" format.');
  }

  const productsPath = normalizeRepoPath(env?.PRODUCTS_PATH || DEFAULT_PRODUCTS_PATH);
  const imagesDir = normalizeRepoPath(env?.IMAGES_DIR || DEFAULT_IMAGES_DIR);
  const publicImagesPrefix = imagesDir.startsWith('public/')
    ? `/${imagesDir.slice('public/'.length)}`
    : `/${imagesDir}`;

  return {
    token,
    owner: repoMatch[1],
    repoName: repoMatch[2],
    repo: `${repoMatch[1]}/${repoMatch[2]}`,
    branch,
    productsPath,
    imagesDir,
    publicImagesPrefix,
  };
}

function normalizeRepoPath(path) {
  const clean = String(path || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '');
  if (!clean || clean.includes('..') || !/^[A-Za-z0-9._/-]+$/.test(clean)) {
    throw new HttpError(500, 'Invalid configured repository path.');
  }
  return clean;
}

function encodeGitRef(branch) {
  return branch.split('/').map(encodeURIComponent).join('/');
}

function decodeBase64Utf8(base64) {
  const clean = String(base64 || '').replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

async function githubFetch(config, path, { method = 'GET', body = undefined, allowConflict = false } = {}) {
  const url = `${GITHUB_API_BASE}${path}`;
  const headers = {
    Authorization: `Bearer ${config.token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': GITHUB_API_VERSION,
    'User-Agent': 'BongPicasso-Admin',
  };

  const init = { method, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  const response = await fetch(url, init);
  if (response.ok) {
    return response.json();
  }

  if (allowConflict && (response.status === 409 || response.status === 422)) {
    let message = 'Branch ref moved before commit could be applied.';
    try {
      const errData = await response.json();
      if (errData?.message) message = errData.message;
    } catch {
      // Ignore parse failure on error body.
    }
    throw new ConflictError(message);
  }

  let upstreamMessage = `GitHub API returned status ${response.status}.`;
  try {
    const errData = await response.json();
    if (errData?.message) {
      upstreamMessage = errData.message;
    }
  } catch {
    // Ignore parse failure on error body.
  }

  console.error(`GitHub API error (${method} ${path}): ${response.status} ${upstreamMessage}`);

  if (response.status === 401) {
    throw new HttpError(502, 'GitHub authentication failed. Check GITHUB_TOKEN.');
  }
  if (response.status === 403) {
    throw new HttpError(502, 'GitHub permission denied or rate limit reached. Check GITHUB_TOKEN scopes.');
  }
  if (response.status === 404) {
    throw new HttpError(502, `GitHub resource not found (${upstreamMessage}). Check GITHUB_REPO, GITHUB_BRANCH, and paths.`);
  }

  throw new HttpError(502, `GitHub API error: ${upstreamMessage}`);
}

/**
 * Fetch the current branch HEAD commit, tree entries, and parsed products.json.
 */
export async function getRepoState(config) {
  const refPath = `/repos/${config.owner}/${config.repoName}/git/ref/heads/${encodeGitRef(config.branch)}`;
  const refData = await githubFetch(config, refPath);
  const commitSha = refData?.object?.sha;
  if (!commitSha) {
    throw new HttpError(502, 'Could not resolve branch HEAD commit SHA.');
  }

  const commitData = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repoName}/git/commits/${commitSha}`
  );
  const treeSha = commitData?.tree?.sha;
  if (!treeSha) {
    throw new HttpError(502, 'Could not resolve branch tree SHA.');
  }

  const treeData = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repoName}/git/trees/${treeSha}?recursive=1`
  );

  const treeEntries = Array.isArray(treeData?.tree) ? treeData.tree : [];
  const treePaths = new Set(
    treeEntries.filter((e) => e.type === 'blob').map((e) => e.path)
  );
  const productsEntry = treeEntries.find(
    (e) => e.type === 'blob' && e.path === config.productsPath
  );

  if (!productsEntry?.sha) {
    throw new HttpError(
      502,
      `Could not find "${config.productsPath}" in ${config.repo}@${config.branch}.`
    );
  }

  const blobData = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repoName}/git/blobs/${productsEntry.sha}`
  );
  if (typeof blobData?.content !== 'string') {
    throw new HttpError(502, `Could not read contents of "${config.productsPath}".`);
  }

  let products;
  try {
    const rawText = decodeBase64Utf8(blobData.content);
    products = JSON.parse(rawText);
    if (!Array.isArray(products)) {
      throw new Error('products.json must contain a JSON array.');
    }
  } catch (err) {
    throw new HttpError(502, `Failed to parse "${config.productsPath}": ${err.message}`);
  }

  return {
    commitSha,
    treeSha,
    productsBlobSha: productsEntry.sha,
    treePaths,
    products,
  };
}

/**
 * Create a single commit using the Git Data API containing all upserts and deletes.
 */
async function commitAtomically(config, { baseCommitSha, baseTreeSha, message, upserts, deletes }) {
  const treeItems = [];

  for (const file of upserts) {
    const blob = await githubFetch(
      config,
      `/repos/${config.owner}/${config.repoName}/git/blobs`,
      {
        method: 'POST',
        body: {
          content: file.content,
          encoding: file.encoding, // 'utf-8' or 'base64'
        },
      }
    );

    if (!blob?.sha) {
      throw new HttpError(502, `Failed to create Git blob for "${file.path}".`);
    }

    treeItems.push({
      path: file.path,
      mode: '100644',
      type: 'blob',
      sha: blob.sha,
    });
  }

  for (const deletePath of deletes) {
    treeItems.push({
      path: deletePath,
      mode: '100644',
      type: 'blob',
      sha: null,
    });
  }

  const newTree = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repoName}/git/trees`,
    {
      method: 'POST',
      body: {
        base_tree: baseTreeSha,
        tree: treeItems,
      },
    }
  );

  if (!newTree?.sha) {
    throw new HttpError(502, 'Failed to create Git tree.');
  }

  const newCommit = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repoName}/git/commits`,
    {
      method: 'POST',
      body: {
        message,
        tree: newTree.sha,
        parents: [baseCommitSha],
      },
    }
  );

  if (!newCommit?.sha) {
    throw new HttpError(502, 'Failed to create Git commit.');
  }

  const refPath = `/repos/${config.owner}/${config.repoName}/git/refs/heads/${encodeGitRef(config.branch)}`;
  await githubFetch(config, refPath, {
    method: 'PATCH',
    body: {
      sha: newCommit.sha,
      force: false,
    },
    allowConflict: true,
  });

  return newCommit.sha;
}

/**
 * Execute an admin mutation as a single atomic commit.
 * If the branch ref moved (conflict), refetches current repo state and retries once.
 */
export async function applyProductChange(config, buildChange) {
  const maxAttempts = 2;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const state = await getRepoState(config);
    const change = buildChange(state);

    const upserts = [
      ...(change.upserts || []),
      {
        path: config.productsPath,
        content: `${JSON.stringify(change.nextProducts, null, 2)}\n`,
        encoding: 'utf-8',
      },
    ];

    // Only delete paths that actually exist in the current tree and aren't being re-upserted.
    const upsertPathSet = new Set(upserts.map((u) => u.path));
    const uniqueDeletes = [...new Set(change.deletes || [])].filter(
      (p) => state.treePaths.has(p) && !upsertPathSet.has(p)
    );

    try {
      const commitSha = await commitAtomically(config, {
        baseCommitSha: state.commitSha,
        baseTreeSha: state.treeSha,
        message: change.message,
        upserts,
        deletes: uniqueDeletes,
      });

      return {
        commitSha,
        products: change.nextProducts,
        result: change.result,
        deletedFiles: uniqueDeletes,
        addedFiles: (change.upserts || []).map((u) => u.path),
      };
    } catch (err) {
      if (err instanceof ConflictError && attempt < maxAttempts) {
        lastError = err;
        continue;
      }
      throw err;
    }
  }

  throw lastError || new ConflictError();
}
