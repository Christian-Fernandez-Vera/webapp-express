import express from "express";
import { index } from "../controllers/categoryController.js";

const router = express.Router();

//Prefisso definito in app.js: "/api/categories"
router.get("/", index);

export default router;