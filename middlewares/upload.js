const multer = require("multer");


// Configurazione dell'archiviazione su disco del server
const storage = multer.diskStorage({
  destination: "public/uploads",
  filename: (req, file, cb) => {
  // Timestamp in millisecondi per evitare conflitti nel caso in cui vengano caricati file con lo stesso nome
  const uniqueName = `${Date.now()}-${file.originalname}`;
  cb(null, uniqueName);
  },
});

const upload = multer({ storage });

module.exports = upload;