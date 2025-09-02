const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");

const adminRoutes = require("./routes/adminRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const petRoutes = require("./routes/petRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();

const corsOptions = {
  origin: [process.env.FRONTEND_URL1, process.env.FRONTEND_URL2].filter(
    Boolean
  ),
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"],
};
app.use(cors(corsOptions));

// Increase payload limit (e.g. 10MB)
app.use(bodyParser.json({ limit: "10mb" }));
app.use(bodyParser.urlencoded({ limit: "10mb", extended: true }));
// OR you can rely only on express.json:
app.use(express.json({ limit: "10mb" }));

app.use("/admin", adminRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/pets", petRoutes);
app.use("/users", userRoutes);

app.listen(process.env.PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on http://localhost:${process.env.PORT}`);
});
