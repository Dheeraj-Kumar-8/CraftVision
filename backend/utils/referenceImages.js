// Private reference-image storage. Files live outside the public /uploads folder and are only
// served through the authorised route in routes/requestImages.js.
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const DIR = path.resolve(process.env.PRIVATE_UPLOAD_DIR || path.join(__dirname, '../private_uploads'), 'references');

// The real type is decided from the file's bytes, never from its name or declared MIME type.
function detectType(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (b.length > 24 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      && b.toString('ascii', 12, 16) === 'IHDR') return { mime: 'image/png', ext: 'png' };
  if (b.length > 16 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP'
      && b.toString('ascii', 12, 15) === 'VP8') return { mime: 'image/webp', ext: 'webp' };
  return null;
}

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: MAX_FILES, fields: 30, fieldSize: 10 * 1024, parts: 40 },
}).array('referenceImages', MAX_FILES);

const MESSAGES = {
  LIMIT_FILE_SIZE: 'Each reference image must be 5 MB or smaller',
  LIMIT_FILE_COUNT: `You can upload up to ${MAX_FILES} reference images`,
  LIMIT_UNEXPECTED_FILE: `You can upload up to ${MAX_FILES} reference images`,
};

// Parses multipart requests (JSON requests pass straight through).
const receiveReferenceImages = (req, res, next) => parser(req, res, (err) => {
  if (err) return res.status(400).json({ message: MESSAGES[err.code] || 'Invalid upload' });
  next();
});

async function saveReferenceImages(files = []) {
  const typed = files.map((f) => ({ f, type: detectType(f.buffer) }));
  if (typed.some((t) => !t.type)) {
    throw Object.assign(new Error('Only JPEG, PNG and WebP images are accepted'), { status: 400 });
  }
  await fs.mkdir(DIR, { recursive: true });
  const saved = [];
  try {
    for (const { f, type } of typed) {
      const filename = `${crypto.randomUUID()}.${type.ext}`;
      await fs.writeFile(path.join(DIR, filename), f.buffer, { flag: 'wx' });
      saved.push({ filename, mimeType: type.mime, size: f.size });
    }
  } catch (err) {
    await removeReferenceImages(saved);
    throw err;
  }
  return saved;
}

const removeReferenceImages = (images) =>
  Promise.all(images.map((i) => fs.unlink(path.join(DIR, i.filename)).catch(() => {})));

const referenceImagePath = (filename) => path.join(DIR, path.basename(filename));

module.exports = { receiveReferenceImages, saveReferenceImages, removeReferenceImages, referenceImagePath, detectType };
