import multer from "multer";

const imageFilter = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  const allowedImageMimes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
  ]);
  const lowerName = file.originalname.toLowerCase();
  const hasImageExtension = [".jpg", ".jpeg", ".png", ".webp", ".gif"].some(
    (ext) => lowerName.endsWith(ext),
  );
  if (allowedImageMimes.has(file.mimetype) && hasImageExtension) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"));
  }
};

const pdfFilter = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  const lowerName = file.originalname.toLowerCase();
  if (file.mimetype === "application/pdf" && lowerName.endsWith(".pdf")) {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed"));
  }
};

const storage = multer.memoryStorage();

export const uploadReceipt = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFilter,
});

export const uploadPdf = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: pdfFilter,
});
