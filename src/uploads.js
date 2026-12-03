'use strict';
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const multer = require('multer');
const sharp = require('sharp');
const { UPLOAD_DIR } = require('./db');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 12 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif|heic|heif|avif|svg\+xml)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('نوع الملف غير مدعوم — ارفعي صورة'));
  }
});

const id = () => crypto.randomBytes(12).toString('hex');

// Photos: auto-rotate (iPhone EXIF), cap at 2000px, re-encode to WebP and make a 640px thumbnail.
// Re-encoding also strips metadata (location etc.) and anything that isn't image data.
async function savePhoto(buffer) {
  const name = id();
  const img = sharp(buffer, { failOn: 'error' }).rotate();
  const meta = await img.metadata();
  if (!meta.width || !meta.height) throw new Error('ملف الصورة غير صالح');
  await img.clone().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 }).toFile(path.join(UPLOAD_DIR, `${name}.webp`));
  await img.clone().resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 }).toFile(path.join(UPLOAD_DIR, `${name}-sm.webp`));
  return { path: `/uploads/${name}.webp`, width: meta.width, height: meta.height };
}

// The logo is stored byte-for-byte as uploaded, so it is never altered.
async function saveOriginal(file) {
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/gif': 'gif' }[file.mimetype];
  if (!ext) throw new Error('الشعار يجب أن يكون PNG أو SVG أو JPG أو WebP');
  if (ext === 'svg') {
    const text = file.buffer.toString('utf8');
    if (!/<svg[\s>]/i.test(text)) throw new Error('ملف SVG غير صالح');
  } else {
    const meta = await sharp(file.buffer).metadata();
    if (!meta.width) throw new Error('ملف الصورة غير صالح');
  }
  const name = `${id()}.${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { path: `/uploads/${name}` };
}

module.exports = { upload, savePhoto, saveOriginal };
