const LocalDriver = require('./LocalDriver');
const config = require('../../config');

let instance = null;

function getStorageDriver() {
  if (instance) return instance;

  const driver = config.upload.driver || 'local';
  if (driver === 's3') {
    try {
      require.resolve('@aws-sdk/client-s3');
    } catch (e) {
      throw new Error('@aws-sdk/client-s3 is required for S3 storage. Run: npm install @aws-sdk/client-s3');
    }
    const S3Driver = require('./S3Driver');
    instance = new S3Driver();
  } else {
    instance = new LocalDriver();
  }
  return instance;
}

module.exports = { getStorageDriver };