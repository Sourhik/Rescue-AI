import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { analyzeEmergencyText, analyzeEmergencyImage } from '../services/aiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const aiUploadsDir = path.resolve(__dirname, '../../uploads/ai-temp');

if (!fs.existsSync(aiUploadsDir)) {
  fs.mkdirSync(aiUploadsDir, { recursive: true });
}

const upload = multer({
  dest: aiUploadsDir,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      return cb(null, true);
    }
    return cb(new Error('Only image files are supported for AI image analysis.'));
  },
});

const router = express.Router();

/**
 * POST /api/ai/analyze-text
 */
router.post('/analyze-text', async (req, res, next) => {
  try {
    const { text, hasLocation = true } = req.body || {};
    const result = await analyzeEmergencyText(text, hasLocation);
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/ai/analyze-image
 */
router.post('/analyze-image', upload.single('image'), async (req, res, next) => {
  try {
    const result = await analyzeEmergencyImage(req.file, req.body?.hint || '');
    // Cleanup temporary analysis file
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }
    return res.json({ success: true, data: result });
  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }
    return next(err);
  }
});

export default router;
