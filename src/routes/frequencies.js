const express = require("express");
const { createResourceController } = require("../controllers/resourceController");

const router = express.Router();
const controller = createResourceController({
  resource: "frequencies",
  table: "frequencies",
  columns: ["id", "satellite_id", "frequency_mhz", "polarization", "symbol_rate", "fec", "modulation", "notes", "created_at", "updated_at"],
  searchColumns: ["fec", "modulation"],
  filterColumns: ["satellite_id", "polarization"],
});

router.get("/", controller.list);
router.post("/", controller.create);
router.get("/:id", controller.get);
router.patch("/:id", controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
