const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Magic-byte signatures for allowed file types (first 8 bytes)
const MAGIC_BYTES = {
  pdf:  [0x25, 0x50, 0x44, 0x46],           // %PDF
  jpg:  [0xFF, 0xD8, 0xFF],                  // JPEG
  png:  [0x89, 0x50, 0x4E, 0x47],           // .PNG
  gif:  [0x47, 0x49, 0x46, 0x38],           // GIF8
  doc:  [0xD0, 0xCF, 0x11, 0xE0],           // MSCFv3 (DOC/XLS/PPT)
  docx: [0x50, 0x4B, 0x03, 0x04],           // PK.. (ZIP-based OOXML)
};

const matchesMagic = (buffer, signatures) =>
  signatures.some(sig => sig.every((byte, i) => buffer[i] === byte));

// Post-write magic-byte validator — called after multer saves the file
const validateMagicBytes = (req, res, next) => {
  if (!req.file && (!req.files || !Object.keys(req.files).length)) return next();
  const files = req.file ? [req.file] : Object.values(req.files).flat();

  for (const file of files) {
    const fd = fs.openSync(file.path, 'r');
    const buf = Buffer.alloc(8);
    fs.readSync(fd, buf, 0, 8, 0);
    fs.closeSync(fd);

    const isImage = matchesMagic(buf, [MAGIC_BYTES.jpg, MAGIC_BYTES.png, MAGIC_BYTES.gif]);
    const isDoc = matchesMagic(buf, [MAGIC_BYTES.pdf, MAGIC_BYTES.doc, MAGIC_BYTES.docx]);

    if (!isImage && !isDoc) {
      fs.unlinkSync(file.path); // delete the dangerous file
      return res.status(400).json({
        success: false,
        message: `File "${file.originalname}" failed content validation. Only PDF, DOC, DOCX, JPG, PNG, GIF are allowed.`
      });
    }
  }
  next();
};

// Create uploads directories if they don't exist
const createUploadDirectories = () => {
  const directories = [
    'uploads/images',
    'uploads/documents',
    'uploads/resumes',
    'uploads/marksheets',
    'uploads/pdfs'
  ];
  directories.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
};

createUploadDirectories();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'profileImage') {
      cb(null, 'uploads/images');
    } else if (file.fieldname === 'resume') {
      cb(null, 'uploads/resumes');
    } else if (file.fieldname === 'resumes' || file.fieldname === 'pdf') {
      cb(null, 'uploads/pdfs');
    } else if (file.fieldname.includes('marksheet') || file.fieldname.includes('Marksheet')) {
      cb(null, 'uploads/marksheets');
    } else {
      cb(null, 'uploads/documents');
    }
  },
  filename: (req, file, cb) => {
    const userEmail = req.body.email
      ? req.body.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '_')
      : 'file';
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const originalName = path.basename(file.originalname, ext);
    const safeName = `${userEmail}_${originalName.replace(/[^a-zA-Z0-9]/g, '_')}_${timestamp}${ext}`;
    cb(null, safeName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
  const allowedDocTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  if (file.fieldname === 'profileImage') {
    if (allowedImageTypes.includes(file.mimetype)) return cb(null, true);
    return cb(new Error('Only JPEG, JPG, PNG images allowed'));
  }

  if (
    file.fieldname === 'resume' ||
    file.fieldname === 'resumes' ||
    file.fieldname === 'pdf' ||
    file.fieldname === 'document' ||
    file.fieldname.includes('marksheet') ||
    file.fieldname.includes('Marksheet')
  ) {
    if (allowedDocTypes.includes(file.mimetype)) return cb(null, true);
    return cb(new Error('Only PDF, DOC, DOCX files allowed'));
  }

  // Fallback: allow pdf/doc for any other field
  if (allowedDocTypes.includes(file.mimetype) || allowedImageTypes.includes(file.mimetype)) {
    return cb(null, true);
  }
  return cb(new Error('Invalid file type'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 20
  }
});

const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'File size exceeded (max 10MB)' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ success: false, message: 'Maximum file count exceeded' });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ success: false, message: 'Unexpected file field' });
    }
  }
  if (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
  next();
};

module.exports = { upload, handleUploadError, validateMagicBytes };
