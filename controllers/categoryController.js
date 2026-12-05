import prisma from "../lib/prisma.js";

// INDEX - Elenco delle categorie per riempire il select del frontend (GET /api/categories)
export async function index(req, res) {
  const categories = await prisma.category.findMany({
    select: {
      id: true,
      name: true,
    },
    orderBy: {
      name: 'asc',
    },
  });

  res.json(categories);
}