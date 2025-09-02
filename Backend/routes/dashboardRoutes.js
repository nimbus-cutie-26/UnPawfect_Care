// routes/dashboardRoutes.js
const express = require("express");
const DashboardController = require("../controllers/DashboardController");
const auth = require("../middleware/auth");
const router = express.Router();

router.get("/users/count", auth, DashboardController.getUserCount);
router.get(
  "/adoptions/pending/count",
  auth,
  DashboardController.getAdoptionsCount
);
router.get(
  "/appointments/scheduled/count",
  auth,
  DashboardController.getAppointmentsCount
);

module.exports = router;
