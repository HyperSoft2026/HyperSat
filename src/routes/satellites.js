const express = require("express");
const { createResourceController } = require("../controllers/resourceController");

const router = express.Router();
const controller = createResourceController({
  resource: "satellites",
  table: "satellites",
  columns: ["id", "name", "orbital_position", "operator", "coverage", "notes", "created_at", "updated_at"],
  searchColumns: ["name", "orbital_position", "operator"],
});

router.get("/", controller.list);
router.post("/", controller.create);
router.get("/:id", controller.get);
router.patch("/:id", controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
