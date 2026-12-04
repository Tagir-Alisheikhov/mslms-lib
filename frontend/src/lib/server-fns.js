import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { normalizeText, tokenize, rrfFuse } from "@/lib/arabic";

const ENTITY_ALLOWLIST = [
  "Work",
  "Author",
  "Edition",
  "Category",
  "Page",
  "AudioCollection",
  "AudioTrack",
  "SiteSetting",
  "Asset",
];

const ADMIN_ONLY = (user) => {
  if (!user || user.role !== "admin") {
    const error = new Error("Forbidden: admin role required");
    error.status = 403;
    throw error;
  }
};

async function query(entity, filter, limit = 25) {
  try {
    const result = await entity.filter(filter, { limit });
    return Array.isArray(result) ? result : result?.items || [];
  } catch {
    return [];
  }
}

function buildSearchText(entityName, values = {}) {
  const parts = {
    Work: [values.title, values.original_title, values.description, ...(values.author_names || [])],
    Author: [values.name, values.original_name, values.biography, ...(values.name_variants || [])],
    Edition: [values.title, values.description, values.publisher, values.editor, values.translator],
  }[entityName];
  if (!parts) return undefined;
  return normalizeText(parts.filter(Boolean).join(" "));
}

async function logAudit(service, { user, action, entityType, entityId, summary, details }) {
  try {
    await service.entities.AuditLog.create({
      actor_email: user?.email || "system",
      action,
      entity_type: entityType,
      entity_id: entityId || "",
      summary,
      details: details || {},
    });
  } catch {
    /* auditing must never block the operation */
  }
}

export const searchLibrary = createServerFn({ method: "GET" })
  .validator(z.object({ q: z.string().min(1).max(120), categoryId: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const tokens = tokenize(data.q);
    const probe = tokens.length ? tokens : [normalizeText(data.q)].filter(Boolean);
    if (!probe.length) {
      return { works: [], authors: [], categories: [], editions: [], tokens: [] };
    }

    // Round 1: every lexical engine runs at once for each query token.
    const categoryPromise = query(base44.entities.Category, { is_active: true }, 100);
    const settingPromise = query(base44.entities.SiteSetting, { key: "search_rrf_k" }, 1);

    const batches = await Promise.all(
      probe.map((token) =>
        Promise.all([
          query(
            base44.entities.Work,
            { publication_status: "published", search_text: { $regex: token } },
            24,
          ),
          query(base44.entities.Author, { search_text: { $regex: token } }, 16),
          query(base44.entities.Edition, { status: "published", search_text: { $regex: token } }, 16),
        ]).then(([works, authors, editions]) => ({ works, authors, editions })),
      ),
    );

    const [categoryRows, settingRows] = await Promise.all([categoryPromise, settingPromise]);

    // Round 2: works reached through their contributors.
    const authorIds = [...new Set(batches.flatMap((batch) => batch.authors.map((author) => author.id)))];
    const links = authorIds.length
      ? await query(base44.entities.WorkContributor, { author_id: { $in: authorIds } }, 80)
      : [];
    const authorWorkIds = [...new Set(links.map((link) => link.work_id))];

    // Round 3: hydrate those works.
    const viaAuthor = authorWorkIds.length
      ? await query(
          base44.entities.Work,
          { id: { $in: authorWorkIds }, publication_status: "published" },
          60,
        )
      : [];

    const workLists = [];
    const authorLists = [];
    const editionLists = [];
    batches.forEach((batch) => {
      workLists.push(batch.works.map((work) => ({ ...work, source: "title" })));
      authorLists.push(batch.authors.map((author) => ({ ...author, source: "author" })));
      editionLists.push(batch.editions.map((edition) => ({ ...edition, source: "edition" })));
    });
    if (viaAuthor.length) workLists.push(viaAuthor.map((work) => ({ ...work, source: "author" })));

    const categories = categoryRows.filter((category) =>
      probe.some((token) => normalizeText(category.name).includes(token)),
    );

    const rrfK = Number(settingRows[0]?.value) || 60;

    const works = rrfFuse(workLists, { k: rrfK }).slice(0, 40);
    const authors = rrfFuse(authorLists, { k: rrfK }).slice(0, 10);
    const editions = rrfFuse(editionLists, { k: rrfK }).slice(0, 10);

    return { works, authors, categories: categories.slice(0, 8), editions, tokens: probe };
  });

export const getAssetUrl = createServerFn({ method: "GET" })
  .validator(z.object({ assetId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const asset = await service.entities.Asset.get(data.assetId);
    if (!asset) throw new Error("File not found");

    if (asset.visibility !== "public" || asset.status !== "ready") {
      const me = await context
        .getBase44()
        .auth.me()
        .catch(() => null);
      if (me?.role !== "admin") {
        const error = new Error("This file is restricted");
        error.status = 403;
        throw error;
      }
    }

    const downloadSetting = await query(service.entities.SiteSetting, { key: "public_downloads" }, 1);
    if (downloadSetting[0]?.value === "false") {
      const me = await context
        .getBase44()
        .auth.me()
        .catch(() => null);
      if (me?.role !== "admin") {
        const error = new Error("Публичная выдача файлов отключена в настройках библиотеки");
        error.status = 403;
        throw error;
      }
    }

    const { signed_url } = await service.integrations.Core.CreateFileSignedUrl({
      file_uri: asset.file_uri,
      expires_in: 3600,
    });

    return {
      url: signed_url,
      filename: asset.original_filename || "",
      mime_type: asset.mime_type || "",
      pages_count: asset.pages_count || 0,
      asset_type: asset.asset_type,
      edition_id: asset.edition_id || "",
      visibility: asset.visibility,
    };
  });

export const getTrackUrl = createServerFn({ method: "GET" })
  .validator(z.object({ trackId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const track = await service.entities.AudioTrack.get(data.trackId);
    if (!track) throw new Error("Track not found");
    if (track.audio_url) return { url: track.audio_url };
    if (!track.file_uri) throw new Error("Track has no audio file");
    const { signed_url } = await service.integrations.Core.CreateFileSignedUrl({
      file_uri: track.file_uri,
      expires_in: 3600,
    });
    return { url: signed_url };
  });

export const listPublicAssets = createServerFn({ method: "GET" })
  .validator(z.object({ workId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const editions = await query(service.entities.Edition, { work_id: data.workId, status: "published" }, 50);
    if (!editions.length) return { editions: [], assets: [] };
    const editionIds = editions.map((e) => e.id);
    const assets = await query(
      service.entities.Asset,
      { edition_id: { $in: editionIds }, status: "ready", visibility: "public" },
      100,
    );
    return {
      editions: editions.map((e) => ({
        id: e.id,
        title: e.title,
        edition_type: e.edition_type,
        language: e.language,
        publisher: e.publisher,
        publication_year: e.publication_year,
        volume_number: e.volume_number,
        translator: e.translator,
        editor: e.editor,
        description: e.description,
      })),
      assets: assets.map((a) => ({
        id: a.id,
        edition_id: a.edition_id,
        asset_type: a.asset_type,
        pages_count: a.pages_count || 0,
        file_size: a.file_size || 0,
        language: a.language || "",
        original_filename: a.original_filename || "",
      })),
    };
  });

export const getAdminStats = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    ADMIN_ONLY(context.user);
    const service = context.getBase44().asServiceRole;

    const [works, editions, authors, assets, pages, tracks, published, drafts] = await Promise.all([
      service.entities.Work.count({}),
      service.entities.Edition.count({}),
      service.entities.Author.count({}),
      service.entities.Asset.count({}),
      service.entities.Page.count({}),
      service.entities.AudioTrack.count({}),
      service.entities.Work.count({ publication_status: "published" }),
      service.entities.Work.count({ publication_status: "draft" }),
    ]);

    let assetStats = { rows: [] };
    try {
      assetStats = await service.entities.Asset.aggregate({ query: {}, groupBy: "status", sum: ["file_size"] });
    } catch {
      assetStats = { rows: [] };
    }

    let recent = [];
    try {
      const audit = await service.entities.AuditLog.list({ sort: "-created_date", limit: 8 });
      recent = Array.isArray(audit) ? audit : audit?.items || [];
    } catch {
      recent = [];
    }

    const totalBytes = (assetStats.rows || []).reduce((sum, row) => sum + (row.sum_file_size || 0), 0);
    const byStatus = Object.fromEntries((assetStats.rows || []).map((row) => [row.status || "pending", row]));

    return {
      counts: { works, editions, authors, assets, pages, tracks, published, drafts },
      totalBytes,
      byStatus,
      recent,
    };
  });

export const adminMutate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      entity: z.string(),
      action: z.enum(["create", "update", "delete"]),
      id: z.string().optional(),
      values: z.record(z.string(), z.any()).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    ADMIN_ONLY(context.user);
    if (!ENTITY_ALLOWLIST.includes(data.entity)) throw new Error("Entity is not managed here");

    const service = context.getBase44().asServiceRole;
    const repo = service.entities[data.entity];
    const values = { ...(data.values || {}) };

    const searchText = buildSearchText(data.entity, values);
    if (searchText !== undefined) values.search_text = searchText;

    let record;
    let action = data.action;

    if (data.action === "create") {
      record = await repo.create(values);
    } else if (data.action === "update") {
      if (!data.id) throw new Error("Missing record id");
      record = await repo.update(data.id, values);
    } else {
      if (!data.id) throw new Error("Missing record id");
      await repo.delete(data.id);
      record = { id: data.id };
    }

    if (values.status === "published" || values.publication_status === "published") action = "publish";

    const label =
      values.title || values.name || values.key || values.original_filename || data.id || "";
    await logAudit(service, {
      user: context.user,
      action,
      entityType: data.entity,
      entityId: record?.id,
      summary: `${data.action} ${data.entity}${label ? `: ${label}` : ""}`,
      details: { fields: Object.keys(values) },
    });

    return record;
  });

function sniffMime(bytes) {
  const head = Array.from(bytes.slice(0, 5));
  const asText = String.fromCharCode(...head);
  if (asText.startsWith("%PDF")) return "application/pdf";
  if (head[0] === 0x50 && head[1] === 0x4b) return "application/zip";
  if (head[0] === 0x89 && head[1] === 0x50) return "image/png";
  if (head[0] === 0xff && head[1] === 0xd8) return "image/jpeg";
  if (asText.startsWith("ID3")) return "audio/mpeg";
  if (head[0] === 0x1a && head[1] === 0x45) return "video/webm";
  return null;
}

export const processAsset = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ assetId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    ADMIN_ONLY(context.user);
    const service = context.getBase44().asServiceRole;
    const asset = await service.entities.Asset.get(data.assetId);
    if (!asset) throw new Error("File not found");
    if (!asset.file_uri) throw new Error("File has no stored object");

    await service.entities.Asset.update(asset.id, { status: "processing" });

    try {
      const { signed_url } = await service.integrations.Core.CreateFileSignedUrl({
        file_uri: asset.file_uri,
        expires_in: 600,
      });
      const response = await fetch(signed_url);
      if (!response.ok) throw new Error(`Storage responded ${response.status}`);
      const buffer = await response.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", buffer);
      const checksum = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      const sniffed = sniffMime(new Uint8Array(buffer.slice(0, 12)));

      const updated = await service.entities.Asset.update(asset.id, {
        status: "ready",
        checksum,
        file_size: buffer.byteLength,
        mime_type: sniffed || asset.mime_type || "application/octet-stream",
        metadata: {
          ...(asset.metadata || {}),
          processed_at: new Date().toISOString(),
          checksum_algorithm: "sha256",
        },
      });

      await logAudit(service, {
        user: context.user,
        action: "process",
        entityType: "Asset",
        entityId: asset.id,
        summary: `processed ${asset.original_filename || asset.id}`,
        details: { checksum, size: buffer.byteLength },
      });

      return { ok: true, checksum, size: buffer.byteLength, mime_type: updated.mime_type };
    } catch (error) {
      await service.entities.Asset.update(asset.id, {
        status: "failed",
        metadata: { ...(asset.metadata || {}), error: String(error.message || error) },
      });
      throw new Error(`Processing failed: ${error.message || error}`);
    }
  });