import { useCallback, useEffect, useMemo, useState } from "react";
import { ConfirmDeleteModal } from "./ConfirmDeleteModal.jsx";
import { ProductFormModal } from "./ProductFormModal.jsx";
import { adminFetch as fetch, SaveBar } from "./batch.jsx";

const API_BASE = "/api/admin/products";
const LOGIN_URL = "/api/admin/login";
const LOGOUT_URL = "/api/admin/logout";
const PUBLISHED_TEXT = "Published, the site updates in about 1–2 minutes.";

const STATUS_META = {
  live: { label: "Available", badge: "border-line text-text bg-raised" },
  sold: { label: "Sold", badge: "border-accent text-accent bg-transparent" },
  hidden: {
    label: "Hidden",
    badge: "border-hairline text-muted bg-transparent",
  },
  placeholder: {
    label: "Placeholder",
    badge: "border-dashed border-line text-muted bg-transparent",
  },
};

function formatPrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return "Price on request";
  return `₹${num.toLocaleString("en-IN")}`;
}

function getCoverSrc(product) {
  if (!Array.isArray(product?.images)) return null;
  const found = product.images.find(
    (im) => typeof im?.src === "string" && im.src.trim() !== "",
  );
  return found ? found.src : null;
}

export default function AdminApp() {
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({
    repo: "",
    branch: "",
    productsPath: "",
    adminEmail: "",
  });
  const [loading, setLoading] = useState(true);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [loginPassword, setLoginPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loadError, setLoadError] = useState("");

  // Status banner: { kind: 'saving' | 'success' | 'error', text: string } | null
  const [banner, setBanner] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [savingForm, setSavingForm] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [formState, setFormState] = useState(null); // { mode: 'create' | 'edit', product: object | null }
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadProductsRequest = useCallback(async (signal) => {
    const res = await fetch(API_BASE, {
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 401) {
      return { unauthorized: true, error: data.error || "" };
    }

    if (!res.ok) {
      throw new Error(
        data.error ||
          (res.status === 403
            ? "Your request is not authorized (HTTP 403)."
            : `Failed to load products (HTTP ${res.status}).`),
      );
    }

    return {
      unauthorized: false,
      products: Array.isArray(data.products) ? data.products : [],
      meta: {
        repo: data.repo || "",
        branch: data.branch || "",
        productsPath: data.productsPath || "src/data/products.json",
        adminEmail: data.adminEmail || "",
      },
    };
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const result = await loadProductsRequest();
      if (result.unauthorized) {
        setNeedsLogin(true);
        setProducts([]);
        return;
      }
      setNeedsLogin(false);
      setProducts(result.products);
      setMeta(result.meta);
    } catch (err) {
      setLoadError(err.message || "Could not load products from the backend.");
    } finally {
      setLoading(false);
    }
  }, [loadProductsRequest]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    loadProductsRequest(controller.signal)
      .then((result) => {
        if (!active) return;
        if (result.unauthorized) {
          setNeedsLogin(true);
          setProducts([]);
          setLoading(false);
          return;
        }
        setNeedsLogin(false);
        setProducts(result.products);
        setMeta(result.meta);
        setLoadError("");
        setLoading(false);
      })
      .catch((err) => {
        if (!active || err?.name === "AbortError") return;
        setLoadError(
          err.message || "Could not load products from the backend.",
        );
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [loadProductsRequest]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loginBusy) return;
    setLoginBusy(true);
    setLoginError("");
    try {
      const res = await fetch(LOGIN_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({ password: loginPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.error || `Sign in failed (HTTP ${res.status}).`);
        return;
      }
      setLoginPassword("");
      setNeedsLogin(false);
      setBanner(null);
      await fetchProducts();
    } catch (err) {
      setLoginError(err.message || "Network error while signing in.");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(LOGOUT_URL, {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      setProducts([]);
      setFormState(null);
      setDeleteTarget(null);
      setBanner(null);
      setLoginError("");
      setNeedsLogin(true);
    }
  };

  const handleSessionExpired = (message) => {
    setFormState(null);
    setDeleteTarget(null);
    setBanner(null);
    setProducts([]);
    setLoginError(message || "Session expired. Please sign in again.");
    setNeedsLogin(true);
  };

  const existingCategories = useMemo(() => {
    const set = new Set(["Jackets", "Cuffs & belts", "Bags", "Straps"]);
    products.forEach((p) => {
      if (p?.category && typeof p.category === "string") set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const counts = useMemo(() => {
    const map = {
      all: products.length,
      live: 0,
      sold: 0,
      hidden: 0,
      placeholder: 0,
    };
    products.forEach((p) => {
      const st = p?.status || "live";
      if (map[st] !== undefined) map[st] += 1;
    });
    return map;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== "all" && (p?.status || "live") !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(p?.name || "")
          .toLowerCase()
          .includes(q) ||
        String(p?.id || "")
          .toLowerCase()
          .includes(q) ||
        String(p?.category || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [products, search, statusFilter]);

  const handleToggleSold = async (product) => {
    if (busyId || savingForm) return;
    const nextStatus = product.status === "sold" ? "live" : "sold";

    setBusyId(product.id);
    setBanner({ kind: "saving", text: "Saving…" });
    try {
      const res = await fetch(`${API_BASE}/${encodeURIComponent(product.id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        handleSessionExpired(data.error);
        return;
      }
      if (!res.ok) {
        throw new Error(
          data.error || `Failed to update status (HTTP ${res.status}).`,
        );
      }

      if (Array.isArray(data.products)) {
        setProducts(data.products);
      } else {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, status: nextStatus } : p,
          ),
        );
      }

      setBanner({
        kind: "success",
        text: data.message || PUBLISHED_TEXT,
      });
    } catch (err) {
      setBanner({
        kind: "error",
        text: err.message || "Could not update product status.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleFormSubmit = async (payload) => {
    const isCreate = formState?.mode === "create";
    const targetId = formState?.product?.id;

    setSavingForm(true);
    setBanner({ kind: "saving", text: "Saving…" });

    try {
      const url = isCreate
        ? API_BASE
        : `${API_BASE}/${encodeURIComponent(targetId)}`;
      const res = await fetch(url, {
        method: isCreate ? "POST" : "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        handleSessionExpired(data.error);
        return null;
      }
      if (!res.ok) {
        setBanner({
          kind: "error",
          text: data.error || `Save failed (HTTP ${res.status}).`,
        });
        return data.fieldErrors || null;
      }

      if (Array.isArray(data.products)) {
        setProducts(data.products);
      } else {
        await fetchProducts();
      }

      setFormState(null);
      setBanner({ kind: "success", text: data.message || PUBLISHED_TEXT });
      return null;
    } catch (err) {
      setBanner({
        kind: "error",
        text: err.message || "Network error while saving.",
      });
      return null;
    } finally {
      setSavingForm(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setBusyId(deleteTarget.id);
    setBanner({ kind: "saving", text: "Saving…" });
    try {
      const res = await fetch(
        `${API_BASE}/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: "DELETE",
          headers: { Accept: "application/json" },
          credentials: "same-origin",
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        handleSessionExpired(data.error);
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || `Delete failed (HTTP ${res.status}).`);
      }

      if (Array.isArray(data.products)) {
        setProducts(data.products);
      } else {
        setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      }

      setDeleteTarget(null);
      setBanner({ kind: "success", text: data.message || PUBLISHED_TEXT });
    } catch (err) {
      setBanner({
        kind: "error",
        text: err.message || "Could not delete piece.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const anyBusy = Boolean(busyId) || savingForm;

  return (
    <div className="min-h-screen bg-page text-text">
      <header className="sticky top-0 z-30 border-b border-hairline bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-8">
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-card text-text md:text-[1.5rem]">
              BongPicasso
            </h1>
            <span className="border border-line px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-muted">
              Admin
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {meta.adminEmail && (
              <span className="hidden text-small text-muted sm:inline">
                {meta.adminEmail}
              </span>
            )}
            <a
              href="/"
              className="border border-hairline px-3 py-1.5 text-small text-muted hover:border-line hover:text-text"
            >
              View site
            </a>
            <button
              type="button"
              disabled={loading || anyBusy || needsLogin}
              onClick={fetchProducts}
              className="border border-hairline px-3 py-1.5 text-small text-text hover:border-line disabled:opacity-50"
            >
              Refresh
            </button>
            {!needsLogin && !loading && (
              <button
                type="button"
                disabled={anyBusy}
                onClick={handleLogout}
                className="border border-hairline px-3 py-1.5 text-small text-muted hover:border-line hover:text-text disabled:opacity-50"
              >
                Log out
              </button>
            )}
            <button
              type="button"
              disabled={loading || anyBusy || needsLogin || Boolean(loadError)}
              onClick={() => setFormState({ mode: "create", product: null })}
              className="border border-accent bg-accent px-4 py-1.5 text-small font-semibold text-on-accent hover:opacity-90 disabled:opacity-50"
            >
              + Add piece
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 md:px-8">
        {/* Live status banner */}
        {banner && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-6 flex items-center justify-between gap-4 border px-4 py-3 text-small ${
              banner.kind === "saving"
                ? "border-line bg-raised text-text"
                : banner.kind === "success"
                  ? "border-line bg-surface text-text"
                  : "border-accent bg-surface text-accent"
            }`}
          >
            <p className="font-semibold">
              {banner.kind === "saving" ? "Saving…" : banner.text}
            </p>
            {banner.kind !== "saving" && (
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="shrink-0 text-xs underline opacity-80 hover:opacity-100"
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {/* Repo context line */}
        {meta.repo && !loadError && (
          <p className="mb-5 text-xs text-muted">
            Editing <code>{meta.productsPath}</code> in{" "}
            <code>
              {meta.repo}@{meta.branch}
            </code>{" "}
            · Each save creates one commit.
          </p>
        )}

        {loading ? (
          <div className="border border-hairline bg-surface p-10 text-center text-muted">
            Loading pieces from GitHub…
          </div>
        ) : needsLogin ? (
          <form
            onSubmit={handleLogin}
            className="mx-auto max-w-md border border-line bg-surface p-6"
          >
            <h2 className="font-display text-card text-text">Admin sign in</h2>
            <p className="mt-1 text-small text-muted">
              Enter the admin password to manage products.
            </p>
            <label
              htmlFor="admin-password"
              className="mt-5 mb-1.5 block text-small font-semibold"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              className="w-full border border-line bg-page px-3.5 py-2 text-body text-text"
            />
            {loginError && (
              <p role="alert" className="mt-3 text-small text-accent">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              disabled={loginBusy || !loginPassword}
              className="mt-5 w-full border border-accent bg-accent px-4 py-2 text-small font-semibold text-on-accent hover:opacity-90 disabled:opacity-50"
            >
              {loginBusy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        ) : loadError ? (
          <div className="border border-accent bg-surface p-8">
            <h2 className="font-display text-card text-accent">
              Cannot load admin data
            </h2>
            <p className="mt-2 text-small text-text">{loadError}</p>
            <p className="mt-3 text-xs text-muted">
              Check that the required Pages environment variables (
              <code>GITHUB_TOKEN</code>, <code>GITHUB_REPO</code>,{" "}
              <code>GITHUB_BRANCH</code>, <code>ADMIN_PASSWORD</code>,{" "}
              <code>SESSION_SECRET</code>) are configured.
            </p>
            <button
              type="button"
              onClick={fetchProducts}
              className="mt-5 border border-line px-4 py-2 text-small font-semibold text-text hover:bg-raised"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {/* Filters & search */}
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="group"
                aria-label="Filter by status"
                className="flex flex-wrap gap-2"
              >
                {[
                  { key: "all", label: `All (${counts.all})` },
                  { key: "live", label: `Available (${counts.live})` },
                  { key: "sold", label: `Sold (${counts.sold})` },
                  { key: "hidden", label: `Hidden (${counts.hidden})` },
                  {
                    key: "placeholder",
                    label: `Placeholder (${counts.placeholder})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={statusFilter === tab.key}
                    onClick={() => setStatusFilter(tab.key)}
                    className={`border px-3 py-1.5 text-small transition-colors ${
                      statusFilter === tab.key
                        ? "border-accent bg-accent font-semibold text-on-accent"
                        : "border-hairline bg-transparent text-muted hover:border-line hover:text-text"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, ID, category…"
                aria-label="Search pieces"
                className="w-full border border-line bg-surface px-3.5 py-1.5 text-small text-text placeholder:text-muted/70 sm:w-64"
              />
            </div>

            {filteredProducts.length === 0 ? (
              <div className="border border-hairline bg-surface p-10 text-center text-muted">
                No pieces match your filter.
              </div>
            ) : (
              <div className="border border-hairline bg-surface">
                <ul className="divide-y divide-hairline">
                  {filteredProducts.map((product) => {
                    const cover = getCoverSrc(product);
                    const statusInfo =
                      STATUS_META[product.status] || STATUS_META.live;
                    const isSold = product.status === "sold";
                    const isRowBusy = busyId === product.id;
                    const realImageCount = (product.images || []).filter(
                      (im) =>
                        typeof im?.src === "string" && im.src.trim() !== "",
                    ).length;

                    return (
                      <li
                        key={product.id}
                        className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between md:px-5"
                      >
                        <div className="flex min-w-0 items-center gap-4">
                          {cover ? (
                            <img
                              src={cover}
                              alt={product.name}
                              loading="lazy"
                              className="h-20 w-16 shrink-0 border border-hairline bg-raised object-cover object-top"
                            />
                          ) : (
                            <div className="flex h-20 w-16 shrink-0 items-center justify-center border border-dashed border-line bg-raised px-1 text-center text-[11px] text-muted">
                              No photo
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="truncate font-display text-card text-text">
                                {product.name}
                              </h2>
                              <span
                                className={`border px-2 py-0.5 text-xs font-semibold leading-tight ${statusInfo.badge}`}
                              >
                                {statusInfo.label}
                              </span>
                              {product.featured && (
                                <span className="border border-hairline px-2 py-0.5 text-xs text-muted leading-tight">
                                  Featured
                                </span>
                              )}
                            </div>

                            <p className="mt-1 text-small text-muted">
                              <span className="font-semibold text-text">
                                {formatPrice(product.price)}
                              </span>
                              {product.category ? ` · ${product.category}` : ""}
                              {` · ${realImageCount} photo${realImageCount === 1 ? "" : "s"}`}
                            </p>

                            {product.summary && (
                              <p className="mt-0.5 max-w-xl truncate text-xs text-muted">
                                {product.summary}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                          <button
                            type="button"
                            disabled={anyBusy}
                            onClick={() => handleToggleSold(product)}
                            className={`border px-3 py-1.5 text-small font-semibold transition-colors disabled:opacity-50 ${
                              isSold
                                ? "border-line bg-raised text-text hover:bg-page"
                                : "border-accent bg-transparent text-accent hover:bg-accent hover:text-on-accent"
                            }`}
                          >
                            {isRowBusy
                              ? "Saving…"
                              : isSold
                                ? "Mark available"
                                : "Mark sold"}
                          </button>

                          <button
                            type="button"
                            disabled={anyBusy}
                            onClick={() =>
                              setFormState({ mode: "edit", product })
                            }
                            className="border border-line bg-transparent px-3 py-1.5 text-small font-semibold text-text hover:bg-raised disabled:opacity-50"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            disabled={anyBusy}
                            onClick={() => setDeleteTarget(product)}
                            className="border border-hairline bg-transparent px-3 py-1.5 text-small text-accent hover:border-accent disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </>
        )}
      </main>
      {!needsLogin && <SaveBar onSaved={fetchProducts} />}

      {formState && (
        <ProductFormModal
          mode={formState.mode}
          product={formState.product}
          existingCategories={existingCategories}
          busy={savingForm}
          onCancel={() => setFormState(null)}
          onSubmit={handleFormSubmit}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          product={deleteTarget}
          busy={busyId === deleteTarget.id}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
