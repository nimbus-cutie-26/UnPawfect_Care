const express = require("express");
const AdminController = require("../controllers/AdminController");
const auth = require("../middleware/auth");
const router = express.Router();

router.post("/login", AdminController.login);
// Optional register route; comment out if not needed in production
// router.post("/register", AdminController.register);

module.exports = router;
