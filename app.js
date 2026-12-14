import express from "express";
import cors from "cors";
import productsRouter from "./routers/products.js";
import categoriesRouter from "./routers/categories.js";
import notFound from "./middlewares/notFound.js";
import errorsHandler from "./middlewares/errorsHandler.js";

// Sezione principale del server Express
const app = express();
const port = process.env.PORT || 3000;

// Abilitare CORS solo per il nostro frontend Vite (IMPORTANTE: senza slash finale)
app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);

// Middleware per parsare JSON e URL-encoded body requests
app.use(express.json());

// Espone la cartella pubblica come radice dei file statici (accessibile senza includere "public" nell'URL)
app.use(express.static("public"));

// Ruta principale del server
app.get("/", (req, res) => {
  res.send("Quipurati API - Home Page");
});

// Registro del router di prodotti
// Lasciamo api/products in modo da poter aggiungere altre rotte in futuro come api/users, api/orders, etc.
// Dobbiamo ricordarci che in questo modo se avremo una rotta / in futuro dovremo usare /api/products/
app.use("/api/products", productsRouter);
app.use("/api/categories", categoriesRouter);

// Middlewares di chiusura (sempre dopo tutti i percorsi)
app.use(notFound);
app.use(errorsHandler);

// Server listening port
app.listen(port, () => {
  console.log(`Server attivo su http://localhost:${port}`);
});
