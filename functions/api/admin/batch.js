/**
 * POST /api/admin/batch -> apply many product changes in ONE commit.
 * Body: { changes: [{ type: 'create' | 'update' | 'delete', id, data }] }
 */

import { PUBLISHED_MESSAGE, applyProductChange, getGitHubConfig } from './_github.js';
import { HttpError, errorResponse, jsonResponse, readJsonBody } from './_http.js';
import {
  MAX_REQUEST_BYTES,
  generateImageFilename,
  generateUniqueId,
  imageSrcToRepoPath,
  validateProductPayload,
} from './_validation.js';

const MAX_CHANGES = 50;
const MAX_UPLOADS = 15; // Workers Free allows 50 subrequests; each photo uses one

export async function onRequestPost(context) {
  try {
    const config = getGitHubConfig(context.env);
    const { changes } = await readJsonBody(context.request, MAX_REQUEST_BYTES);

    if (!Array.isArray(changes) || !changes.length || changes.length > MAX_CHANGES) {
      throw new HttpError(400, `Send between 1 and ${MAX_CHANGES} changes.`);
    }
    const uploadCount = changes
      .flatMap((c) => c?.data?.images || [])
      .filter((im) => im?.dataBase64).length;
    if (uploadCount > MAX_UPLOADS) {
      throw new HttpError(400, `Max ${MAX_UPLOADS} new photos per save.`);
    }

    const outcome = await applyProductChange(config, ({ products }) => {
      const next = [...products];
      const upserts = [];
      const counts = { create: 0, update: 0, delete: 0 };
      let uploadIndex = 0;

      for (const change of changes) {
        const { type, id, data = {} } = change || {};
        if (!Object.hasOwn(counts, type)) throw new HttpError(400, 'Unknown change type.');

        const index = next.findIndex((p) => p.id === id);
        if (type !== 'create' && index === -1) {
          throw new HttpError(409, `"${id}" no longer exists. Discard changes and try again.`);
        }
        counts[type] += 1;

        if (type === 'delete') {
          next.splice(index, 1);
          continue;
        }

        const existing = type === 'create' ? null : next[index];
        let checked;
        try {
          checked = validateProductPayload(data, { isCreate: !existing, existing });
        } catch (err) {
          throw new HttpError(err.status || 400, `${data.title || id}: ${err.message}`);
        }
        const { fields, imagePlan } = checked;
        const productId = existing ? existing.id : generateUniqueId(fields.name, next);

        const images = imagePlan.map((item, i) => {
          if (item.kind !== 'new') return item.entry;
          const { upload } = item;
          const filename = generateImageFilename(productId, upload.ext, uploadIndex++);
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
          return entry;
        });

        if (existing) next[index] = { ...existing, ...fields, images };
        else next.push({ id: productId, ...fields, craftNote: '', images });
      }

      // Delete photo files that no product uses any more.
      const paths = (list) =>
        list
          .flatMap((p) => p.images || [])
          .map((im) => imageSrcToRepoPath(im.src, config.imagesDir))
          .filter(Boolean);
      const kept = new Set(paths(next));

      return {
        nextProducts: next,
        upserts,
        deletes: paths(products).filter((path) => !kept.has(path)),
        message: `admin: ${counts.create} added, ${counts.update} edited, ${counts.delete} deleted`,
      };
    });

    return jsonResponse({
      ok: true,
      message: PUBLISHED_MESSAGE,
      products: outcome.products,
      commitSha: outcome.commitSha,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
