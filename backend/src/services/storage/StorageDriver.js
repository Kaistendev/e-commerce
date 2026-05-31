class StorageDriver {
  async save(file, folder) {
    throw new Error('Method not implemented');
  }

  async delete(filePath) {
    throw new Error('Method not implemented');
  }

  getUrl(filePath) {
    throw new Error('Method not implemented');
  }

  getLocalPath(filePath) {
    throw new Error('Method not implemented');
  }
}

module.exports = StorageDriver;