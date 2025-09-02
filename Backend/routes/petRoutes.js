// routes/petRoutes.js
const express = require("express");
const PetController = require("../controllers/PetController");
const auth = require("../middleware/auth");
const router = express.Router();

router.get("/getAllPets", auth, PetController.getAllPets);
router.post("/addPet", auth, PetController.addPet);
router.put("/updatePet/:id", auth, PetController.updatePet);
router.put("/deletePet/:id", auth, PetController.deletePet);

module.exports = router;
