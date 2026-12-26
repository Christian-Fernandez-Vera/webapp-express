import prisma from "../lib/prisma.js";
import path from "path";
import fs from "fs/promises";

// Utilities locali per centralizzare errori JSON e validazioni di base
const sendError = (res, status, message) =>
  res.status(status).json({ error: message, status });
// Verifica che il valore sia una stringa non vuota (rimuovendo spazi bianchi)
const isStringValid = (value) =>
  typeof value === "string" && value.trim() !== "";

export async function index(req, res) {
  const { limit } = req.query;

  // Se il client invia limit non vuoto, verifichiamo che sia un intero positivo
  if (limit && (!Number.isInteger(Number(limit)) || Number(limit) <= 0)) {
    return sendError(res, 400, "Invalid limit parameter");
  }
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
    },
    orderBy: {
      id: "desc",
    },
    // Restituisci solo i campi indicati
    select: {
      id: true,
      name: true,
      brand: true,
      price: true,
      stock: true,
      isActive: true,
      image: true,
    },
    // Se presente, limita il numero di risultati
    take: limit ? Number(limit) : undefined,
  });

  res.json(products);
  // res.send("Lista dei prodotti Quipurati");
}
export async function show(req, res) {
  const id = Number(req.params.id);

  // Validazione formato numerico
  if (!Number.isInteger(id)) {
    return sendError(res, 400, "Invalid product ID");
  }
  // Cerca il prodotto e include la categoria
  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true },
    omit: { categoryId: true },
  });

  // Validazione esistenza della risorsa nel DB
  if (!product) {
    return sendError(res, 404, "Product not found");
  }
  // Se il prodotto viene trovato, lo restituisco in JSON
  res.json(product);
  // res.send(`Dettagli del prodotto con ID: ${id}`);
}
export async function store(req, res) {
  // Destrutturazione esplicita per non passare mai req.body direttamente a Prisma
  const { name, brand, description, price, stock, isActive, categoryId } =
    req.body || {};

  // Lettura del file elaborato da Multer (senza includere "public/" nel percorso salvato nel DB)
  const image = req.file ? `uploads/${req.file.filename}` : null;

  // Validazione campi testuali obbligatori
  if (!isStringValid(name) || !isStringValid(brand)) {
    return sendError(res, 400, "Name and brand are required");
  }

  // Convalida del prezzo obbligatorio (FormData lo invia come stringa)
  const parsedPrice = Number(price);
  if (
    price === undefined ||
    price === "" ||
    Number.isNaN(parsedPrice) ||
    parsedPrice < 0
  ) {
    return sendError(res, 400, "A valid price is required");
  }

  // Convalida del casting e dello stock (opzionale, predefinito 0)
  const parsedStock = stock !== undefined && stock !== "" ? Number(stock) : 0;
  if (!Number.isInteger(parsedStock) || parsedStock < 0) {
    return sendError(res, 400, "Invalid stock");
  }

  // Conversione booleana sicura per supportare FormData ("true"/"false") e JSON (true/false)
  const parsedIsActive =
    isActive !== undefined ? isActive === true || isActive === "true" : true;

  // Validazione facoltativa di categoryId (per evitare la conversione di "" o "null" in 0)

  // Validazione categoryId se presente (nel nostro schema e opzionale)
  let parsedCategoryId = null;
  // Converto a numero solo se non è nullo o indefinito
  if (
    categoryId !== undefined &&
    categoryId !== null &&
    categoryId !== "" &&
    categoryId !== "null"
  ) {
    parsedCategoryId = Number(categoryId);

    // Validazione formato numerico intero
    if (!Number.isInteger(parsedCategoryId)) {
      return sendError(res, 400, "Invalid categoryId");
    }
    //Controllo che la categoria esista nel database
    const category = await prisma.category.findUnique({
      where: { id: parsedCategoryId },
    });
    // Se la categoria non esiste, restituisco errore
    if (!category) {
      return sendError(res, 400, "Category ID not valid");
    }
  }

  // Creazione del prodotto en MySQL
  const newProduct = await prisma.product.create({
    data: {
      name: name.trim(),
      brand: brand.trim(),
      description: isStringValid(description) ? description.trim() : null,
      price: parsedPrice,
      stock: parsedStock,
      isActive: parsedIsActive,
      categoryId: parsedCategoryId,
      image,
    },
  });

  // const body = req.body;
  // console.log(body);
  // res.send(`Creazione di un nuovo prodotto Quipurati`);

  // Restituisco il prodotto appena creato con i suoi dati originali, più l'id generato automaticamente
  res.status(201).json(newProduct);
}
export async function update(req, res) {
  const id = Number(req.params.id);

  // Validazione di formato ID riceuto nella URL
  if (!Number.isInteger(id)) {
    return sendError(res, 400, "Invalid product ID");
  }

  // Verificare l'esistenza del prodotto prima di tentare un aggiornamento
  const existingProduct = await prisma.product.findUnique({
    where: { id },
  });
  // Controllo l'esistenza della risorsa e restituisco errore se non trovo nulla
  if (!existingProduct) {
    return sendError(res, 404, "Product not found");
  }

  // In PATCH tutti i campi sono facoltativi; se non arrivano rimangono in undefined
  const { name, brand, description, price, stock, isActive, categoryId } =
    req.body || {};

  // In PATCH, se non arriva una nuova immagine usiamo undefined in modo che Prisma mantenga quella corrente

  const image = req.file ? `uploads/${req.file.filename}` : undefined;

  // Validazione Stringhe
  if (name !== undefined && !isStringValid(name)) {
    return sendError(res, 400, "Invalid product name");
  }
  if (brand !== undefined && !isStringValid(brand)) {
    return sendError(res, 400, "Invalid product brand");
  }
  if (
    description !== undefined &&
    description !== null &&
    typeof description !== "string"
  ) {
    return sendError(res, 400, "Invalid product description");
  }
  // Validazione Numeri (stock e price)
  let parsedPrice;
  if (price !== undefined) {
    parsedPrice = Number(price);
    if (price === "" || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      return sendError(res, 400, "Invalid price");
    }
  }
  let parsedStock;
  if (stock !== undefined) {
    parsedStock = Number(stock);
    if (stock === "" || !Number.isInteger(parsedStock) || parsedStock < 0) {
      return sendError(res, 400, "Invalid stock");
    }
  }

  // Validazione booleana e conversione compatibile con FormData ("true"/"false") e JSON

  let parsedIsActive;
  if (isActive !== undefined) {
    if (typeof isActive === "boolean") {
      parsedIsActive = isActive;
    } else if (isActive === "true" || isActive === "false") {
      parsedIsActive = isActive === "true";
    } else {
      return sendError(res, 400, "Invalid isActive value");
    }
  }

  // Validazione condizionale di categoryId (consente null per rimuovere una categoria o un ID esistente)
  let parsedCategoryId;
  if (categoryId !== undefined) {
    if (categoryId === null || categoryId === "" || categoryId === "null") {
      parsedCategoryId = null;
    } else {
      parsedCategoryId = Number(categoryId);
      if (!Number.isInteger(parsedCategoryId)) {
        return sendError(res, 400, "Invalid categoryId");
      }
      // Cerco se l'ID della categoria fornito è presente nel database
      const category = await prisma.category.findUnique({
        where: { id: parsedCategoryId },
      });
      // Controllo l'esistenza della categoria e restituisco errore se non trovo nulla
      if (!category) {
        return sendError(res, 400, "Category not valid");
      }
    }
  }

  // Prisma ignora le proprietà che rimangono in undefined
  const updatedProduct = await prisma.product.update({
    where: { id },
    data: {
      name: name !== undefined ? name.trim() : undefined,
      brand: brand !== undefined ? brand.trim() : undefined,
      description:
        description !== undefined
          ? isStringValid(description)
            ? description.trim()
            : null
          : undefined,
      price: parsedPrice,
      stock: parsedStock,
      isActive: parsedIsActive,
      categoryId: parsedCategoryId,
      image,
    },
  });

  // Status 200 di default restituendo il prodotto aggiornato (alternativa senza body: res.sendStatus(204))
  res.json(updatedProduct);
}
export async function destroy(req, res) {
  const id = Number(req.params.id);

  // Validazione formato numerico intero
  if (!Number.isInteger(id)) {
    return sendError(res, 400, "Invalid product ID");
  }

  // Controlliamo se il prodotto esiste prima di eliminarlo
  const product = await prisma.product.findUnique({
    where: { id },
  });
  // Controllo l'esistenza della risorsa e restituisco errore se non trovo nulla
  if (!product) {
    return sendError(res, 404, "Product not found");
  }

  // Prima eliminiamo il record dal DB per sicurezza
  await prisma.product.delete({
    where: { id },
  });

  // Se il prodotto aveva un'immagine associata, rimuoviamo il file fisico dal disco
  if (product.image) {
    const filePath = path.join(process.cwd(), "public", product.image);
    try {
      await fs.unlink(filePath);
    } catch (err) {
      // Se il file non è più presente su disco, evitiamo di bloccare la risposta 204
      console.error("Impossibile eliminare il file fisico:", err.message);
    }
  }
  // res.send(`Eliminazione del prodotto con id: ${id}`);
  res.sendStatus(204);
}
