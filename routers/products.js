import express from "express";
import prisma from "../lib/prisma.js";
import { destroy, index, show, store, update } from "../controllers/productController.js";

const router = express.Router();

// Utilities locali per centralizzare errori JSON e validazioni di base
const sendError = (res, status, message) =>
  res.status(status).json({ error: message, status });
// Verifica che il valore sia una stringa non vuota (rimuovendo spazi bianchi)
const isStringValid = (value) =>
  typeof value === "string" && value.trim() !== "";

// Prefisso definito in app.js "/api/products"

// INDEX - Lista dei prodotti attivi con limite opzionale (GET /api/products?limit=3)
router.get("/", index);

// SHOW - Dettagli completi di un singolo prodotto con categoria inclusa (GET /api/products/:id)
router.get("/:id", show);

// STORE - Creazione di un nuovo prodotto (POST /products)
router.post("/", store);

// UPDATE - Modificazione parziale o totale di un prodotto (PATCH /products/:id)
router.patch("/:id", update)
// DESTROY - Eliminazione di un prodotto (DELETE /products/:id)
router.delete("/:id", destroy)

export default router;
