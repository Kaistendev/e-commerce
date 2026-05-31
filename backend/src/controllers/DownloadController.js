const DownloadService = require('../services/DownloadService');
const path = require('path');

async function download(req, res, next) {
  try {
    const { token } = req.params;
    const downloadService = new DownloadService(req.prisma);
    const { filePath, fileName } = await downloadService.processDownload(token);
    res.download(filePath, fileName);
  } catch (err) {
    next(err);
  }
}

async function myDownloads(req, res, next) {
  try {
    const downloadService = new DownloadService(req.prisma);
    const downloads = await downloadService.getUserDownloads(req.userId);
    res.json(downloads);
  } catch (err) {
    next(err);
  }
}

async function regenerate(req, res, next) {
  try {
    const downloadService = new DownloadService(req.prisma);
    const link = await downloadService.regenerateToken(parseInt(req.params.orderItemId));
    res.json(link);
  } catch (err) {
    next(err);
  }
}

module.exports = { download, myDownloads, regenerate };
