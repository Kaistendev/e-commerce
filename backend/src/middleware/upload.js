const multer = require('multer');
const path = require('path');
const os = require('os');
const { v4: uuidv4 } = require('uuid');
const config = require('../config');

const ALLOWED_EXTENSIONS = new Set([
  '.pdf', '.epub', '.mobi', '.txt', '.json', '.xml',
  '.mp4', '.webm', '.mov', '.avi', '.mkv', '.mp3', '.wav', '.aac', '.ogg',
  '.zip', '.rar', '.tar', '.gz', '.7z',
  '.exe', '.msi', '.dmg', '.apk',
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg',
  '.html', '.css', '.js', '.ts', '.jsx', '.tsx',
  '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
  '.csv', '.yaml', '.yml',
]);

const storage = multer.diskStorage({
  destination: path.join(os.tmpdir(), 'ecommerce-uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return cb(new Error(`File type ${ext} is not allowed. Allowed types: ${[...ALLOWED_EXTENSIONS].join(', ')}`));
  }
  cb(null, true);
};

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxFileSize },
  fileFilter,
});

module.exports = upload;
