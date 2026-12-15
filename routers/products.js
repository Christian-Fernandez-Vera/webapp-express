import express from "express";
import {
  destroy,
  index,
  show,
  store,
  update,
} from "../controllers/productController.js";
import upload from "../middlewares/upload.js";

const router = express.Router();

// Prefisso definito in app.js "/api/products"

// INDEX - Lista dei prodotti attivi con limite opzionale (GET /api/products?limit=3)
router.get("/", index);

// SHOW - Dettagli completi di un singolo prodotto con categoria inclusa (GET /api/products/:id)
router.get("/:id", show);

// STORE - Creazione di un nuovo prodotto (POST /products)
router.post("/", upload.single("simple"), store);

// UPDATE - Modificazione parziale o totale di un prodotto (PATCH /api/products/:id)
router.patch("/:id", upload.single("simple"), update);
// DESTROY - Eliminazione di un prodotto (DELETE /api/products/:id)
router.delete("/:id", destroy);

export default router;
