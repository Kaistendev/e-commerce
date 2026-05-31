const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const StorageDriver = require('./StorageDriver');

class LocalDriver extends StorageDriver {
  constructor(basePath = path.join(__dirname, '../../uploads')) {
    super();
    this.basePath = basePath;
  }

  async save(file, folder = '') {
    const destFolder = folder ? path.join(this.basePath, folder) : this.basePath;
    if (!fs.existsSync(destFolder)) fs.mkdirSync(destFolder, { recursive: true });

    const ext = path.extname(file.originalname);
    const filename = `${uuidv4()}${ext}`;
    const filePath = path.join(destFolder, filename);

    fs.copyFileSync(file.path, filePath);
    fs.unlinkSync(file.path);

    return {
      filePath: folder ? `/uploads/${folder}/${filename}` : `/uploads/${filename}`,
      fileName: file.originalname,
      fileSize: file.size,
    };
  }

  async delete(filePath) {
    const absolute = path.resolve(path.join(__dirname, '../..', filePath));
    if (fs.existsSync(absolute)) fs.unlinkSync(absolute);
  }

  getUrl(filePath) {
    return filePath;
  }

  getLocalPath(filePath) {
    return path.resolve(path.join(__dirname, '../..', filePath));
  }
}

module.exports = LocalDriver;