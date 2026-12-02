const express = require("express");
const { createResourceController } = require("../controllers/resourceController");

const router = express.Router();
const controller = createResourceController({
  resource: "channels",
  table: "channels",
  columns: ["id", "frequency_id", "name", "logo_url", "encryption_status", "status", "metadata", "created_at", "updated_at"],
  searchColumns: ["name"],
  filterColumns: ["frequency_id", "encryption_status", "status"],
});

router.get("/", controller.list);
router.post("/", controller.create);
router.get("/:id", controller.get);
router.patch("/:id", controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
