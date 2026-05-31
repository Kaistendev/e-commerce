const path = require('path');
const fs = require('fs');
const StorageDriver = require('./StorageDriver');

class S3Driver extends StorageDriver {
  constructor(config = {}) {
    super();
    this.bucket = config.bucket || process.env.S3_BUCKET;
    this.region = config.region || process.env.S3_REGION;
    this.accessKeyId = config.accessKeyId || process.env.S3_ACCESS_KEY_ID;
    this.secretAccessKey = config.secretAccessKey || process.env.S3_SECRET_ACCESS_KEY;
    this.endpoint = config.endpoint || process.env.S3_ENDPOINT;
    this.cdnUrl = config.cdnUrl || process.env.S3_CDN_URL;
  }

  async getClient() {
    if (!this._client) {
      const { S3Client } = require('@aws-sdk/client-s3');
      this._client = new S3Client({
        region: this.region,
        endpoint: this.endpoint,
        credentials: { accessKeyId: this.accessKeyId, secretAccessKey: this.secretAccessKey },
      });
    }
    return this._client;
  }

  async save(file, folder = '') {
    const { PutObjectCommand } = require('@aws-sdk/client-s3');
    const ext = path.extname(file.originalname);
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    const key = folder ? `${folder}/${filename}` : filename;

    const client = await this.getClient();
    await client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: fs.createReadStream(file.path),
      ContentType: file.mimetype,
    }));

    fs.unlinkSync(file.path);

    return {
      filePath: key,
      fileName: file.originalname,
      fileSize: file.size,
    };
  }

  async delete(filePath) {
    const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
    const client = await this.getClient();
    await client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: filePath }));
  }

  getUrl(filePath) {
    if (this.cdnUrl) return `${this.cdnUrl}/${filePath}`;
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${filePath}`;
  }

  getLocalPath(filePath) {
    return filePath;
  }
}

module.exports = S3Driver;