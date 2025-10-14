import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 确保 uploads 目录存在
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

/**
 * 处理文件上传
 * 为每个会话创建独立的文件夹
 */
export async function uploadDocumentController(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const sessionId = req.body.sessionId || `session_${Date.now()}`;
    const sessionDir = path.join(uploadsDir, sessionId);

    // 创建会话目录
    if (!fs.existsSync(sessionDir)) {
      fs.mkdirSync(sessionDir, { recursive: true });
    }

    // 移动文件到会话目录
    const originalName = req.file.originalname;
    const fileExtension = path.extname(originalName);
    const fileName = `document${fileExtension}`;
    const destinationPath = path.join(sessionDir, fileName);

    // 移动临时文件到目标位置
    fs.renameSync(req.file.path, destinationPath);

    // 保存元数据
    const metadata = {
      sessionId,
      fileName,
      originalName,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadTime: new Date().toISOString(),
    };

    fs.writeFileSync(
      path.join(sessionDir, 'metadata.json'),
      JSON.stringify(metadata, null, 2)
    );

    res.json({
      success: true,
      sessionId,
      fileName,
      filePath: `/uploads/${sessionId}/${fileName}`,
      metadata,
    });
  } catch (error) {
    console.error('uploadDocumentController error:', error);
    res.status(500).json({ message: 'Failed to upload file' });
  }
}

/**
 * 获取已上传的文件信息
 */
export async function getUploadedFileController(req, res) {
  try {
    const { sessionId } = req.params;
    const sessionDir = path.join(uploadsDir, sessionId);

    if (!fs.existsSync(sessionDir)) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const metadataPath = path.join(sessionDir, 'metadata.json');
    if (!fs.existsSync(metadataPath)) {
      return res.status(404).json({ message: 'Metadata not found' });
    }

    const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    res.json(metadata);
  } catch (error) {
    console.error('getUploadedFileController error:', error);
    res.status(500).json({ message: 'Failed to get file information' });
  }
}

