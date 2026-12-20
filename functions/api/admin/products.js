/**
 * GET  /api/admin/products  -> List all products read directly from GitHub.
 * POST /api/admin/products  -> Create a product + upload new images in one commit.
 */

import {
  PUBLISHED_MESSAGE,
  applyProductChange,
  getGitHubConfig,
  getRepoState,
} from './_github.js';
import { errorResponse, jsonResponse, readJsonBody } from './_http.js';
import {
  MAX_REQUEST_BYTES,
  generateImageFilename,
  generateUniqueId,
  validateProductPayload,
} from './_validation.js';

export async function onRequestGet(context) {
  try {
    const config = getGitHubConfig(context.env);
    const state = await getRepoState(config);

    return jsonResponse({
      products: state.products,
      commitSha: state.commitSha,
      repo: config.repo,
      branch: config.branch,
      productsPath: config.productsPath,
      imagesDir: config.imagesDir,
      adminEmail: context.data.adminEmail,
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function onRequestPost(context) {
  try {
    const config = getGitHubConfig(context.env);
    const body = await readJsonBody(context.request, MAX_REQUEST_BYTES);
    const { fields, imagePlan } = validateProductPayload(body, { isCreate: true });

    const outcome = await applyProductChange(config, ({ products }) => {
      const id = generateUniqueId(fields.name, products);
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

      const newProduct = {
        id,
        name: fields.name,
        category: fields.category,
        price: fields.price,
        status: fields.status,
        featured: fields.featured,
        material: fields.material,
        summary: fields.summary,
        craftNote: '',
        images: finalImages,
      };

      // Prepend or append? Appending preserves existing hero/featured order safely.
      const nextProducts = [...products, newProduct];

      return {
        nextProducts,
        upserts,
        deletes: [],
        message: `admin: add product "${newProduct.name}" (${id})`,
        result: newProduct,
      };
    });

    return jsonResponse(
      {
        ok: true,
        message: PUBLISHED_MESSAGE,
        product: outcome.result,
        products: outcome.products,
        commitSha: outcome.commitSha,
        addedFiles: outcome.addedFiles,
      },
      201
    );
  } catch (err) {
    return errorResponse(err);
  }
}
