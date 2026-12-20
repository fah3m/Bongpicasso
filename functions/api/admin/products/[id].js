/**
 * GET    /api/admin/products/:id  -> Read a single product from GitHub.
 * PUT    /api/admin/products/:id  -> Update product, add new images, delete removed images (one commit).
 * PATCH  /api/admin/products/:id  -> Partial update (e.g. sold/available status toggle) (one commit).
 * DELETE /api/admin/products/:id  -> Delete product and its managed image files (one commit).
 */

import {
  PUBLISHED_MESSAGE,
  applyProductChange,
  getGitHubConfig,
  getRepoState,
} from '../_github.js';
import { HttpError, errorResponse, jsonResponse, readJsonBody } from '../_http.js';
import {
  MAX_REQUEST_BYTES,
  generateImageFilename,
  imageSrcToRepoPath,
  isValidProductId,
  validateProductPayload,
} from '../_validation.js';

function getProductId(context) {
  const rawId = context.params?.id;
  const id = typeof rawId === 'string' ? rawId.trim() : '';
  if (!isValidProductId(id)) {
    throw new HttpError(400, 'Invalid product id.');
  }
  return id;
}

function collectReferencedImagePaths(products, imagesDir) {
  const refs = new Set();
  for (const product of products) {
    if (!Array.isArray(product?.images)) continue;
    for (const img of product.images) {
      const repoPath = imageSrcToRepoPath(img?.src, imagesDir);
      if (repoPath) refs.add(repoPath);
    }
  }
  return refs;
}

export async function onRequestGet(context) {
  try {
    const id = getProductId(context);
    const config = getGitHubConfig(context.env);
    const state = await getRepoState(config);
    const product = state.products.find((p) => p?.id === id);

    if (!product) {
      throw new HttpError(404, `Product "${id}" not found.`);
    }

    return jsonResponse({ product, commitSha: state.commitSha });
  } catch (err) {
    return errorResponse(err);
  }
}

async function handleUpdate(context) {
  const id = getProductId(context);
  const config = getGitHubConfig(context.env);
  const body = await readJsonBody(context.request, MAX_REQUEST_BYTES);

  // Fail fast on invalid fields or images before querying GitHub.
  validateProductPayload(body, { isCreate: false, existing: null });

  const outcome = await applyProductChange(config, ({ products }) => {
    const index = products.findIndex((p) => p?.id === id);
    if (index === -1) {
      throw new HttpError(404, `Product "${id}" not found.`);
    }

    const existing = products[index];
    const { fields, imagePlan } = validateProductPayload(body, {
      isCreate: false,
      existing,
    });

    const upserts = [];
    const finalImages = [];
    let uploadIndex = 0;

    for (let i = 0; i < imagePlan.length; i += 1) {
      const item = imagePlan[i];
      if (item.kind === 'new') {
        const upload = item.upload;
        const filename = generateImageFilename(id, upload.ext, uploadIndex);
        uploadIndex += 1;

        upserts.push({
          path: `${config.imagesDir}/${filename}`,
          content: upload.base64,
          encoding: 'base64',
        });

        const entry = {
          src: `${config.publicImagesPrefix}/${filename}`,
          alt: upload.alt || `${fields.name} photo ${i + 1}`,
        };
        if (upload.label) entry.label = upload.label;
        if (upload.width) entry.width = upload.width;
        if (upload.height) entry.height = upload.height;
        finalImages.push(entry);
      } else {
        finalImages.push(item.entry);
      }
    }

    // Preserve any extra fields on the existing record (e.g. craftNote, hotspots).
    const updatedProduct = {
      ...existing,
      id: existing.id,
      name: fields.name,
      category: fields.category,
      price: fields.price,
      status: fields.status,
      featured: fields.featured,
      material: fields.material,
      summary: fields.summary,
      images: finalImages,
    };

    const nextProducts = products.map((p, idx) => (idx === index ? updatedProduct : p));

    // Delete managed image files removed from this product if no other product references them.
    const stillReferenced = collectReferencedImagePaths(nextProducts, config.imagesDir);
    const oldPaths = (Array.isArray(existing.images) ? existing.images : [])
      .map((img) => imageSrcToRepoPath(img?.src, config.imagesDir))
      .filter(Boolean);
    const deletes = oldPaths.filter((repoPath) => !stillReferenced.has(repoPath));

    const isStatusOnly =
      Object.keys(body).length === 1 && Object.prototype.hasOwnProperty.call(body, 'status');
    const message = isStatusOnly
      ? `admin: mark "${updatedProduct.name}" (${id}) as ${updatedProduct.status}`
      : `admin: update product "${updatedProduct.name}" (${id})`;

    return {
      nextProducts,
      upserts,
      deletes,
      message,
      result: updatedProduct,
    };
  });

  return jsonResponse({
    ok: true,
    message: PUBLISHED_MESSAGE,
    product: outcome.result,
    products: outcome.products,
    commitSha: outcome.commitSha,
    addedFiles: outcome.addedFiles,
    deletedFiles: outcome.deletedFiles,
  });
}

export async function onRequestPut(context) {
  try {
    return await handleUpdate(context);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function onRequestPatch(context) {
  try {
    return await handleUpdate(context);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function onRequestDelete(context) {
  try {
    const id = getProductId(context);
    const config = getGitHubConfig(context.env);

    const outcome = await applyProductChange(config, ({ products }) => {
      const target = products.find((p) => p?.id === id);
      if (!target) {
        throw new HttpError(404, `Product "${id}" not found.`);
      }

      const nextProducts = products.filter((p) => p?.id !== id);
      const stillReferenced = collectReferencedImagePaths(nextProducts, config.imagesDir);
      const targetPaths = (Array.isArray(target.images) ? target.images : [])
        .map((img) => imageSrcToRepoPath(img?.src, config.imagesDir))
        .filter(Boolean);

      const deletes = targetPaths.filter((repoPath) => !stillReferenced.has(repoPath));

      return {
        nextProducts,
        upserts: [],
        deletes,
        message: `admin: delete product "${target.name || id}" (${id})`,
        result: target,
      };
    });

    return jsonResponse({
      ok: true,
      message: PUBLISHED_MESSAGE,
      deletedProduct: outcome.result,
      products: outcome.products,
      commitSha: outcome.commitSha,
      deletedFiles: outcome.deletedFiles,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
