const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// Register a new user
exports.registerUser = async (req, res) => {
  try {
    // ✅ Destructure fields from req.body
    const {
      first_name,
      last_name,
      email,
      monthly_salary,
      birthdate,
      age,
      sex,
      address,
      password,
    } = req.body;

    // ✅ Check for missing fields
    if (
      !first_name ||
      !last_name ||
      !email ||
      !monthly_salary ||
      !birthdate ||
      !age ||
      !sex ||
      !address ||
      !password
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // ✅ Normalize enum fields
    const normalizedSex = sex.toLowerCase();
    const role = "pet owner"; // default

    // ✅ Check if email already exists
    const checkEmailQuery = "SELECT * FROM user WHERE email = ?";
    db.query(checkEmailQuery, [email], async (err, result) => {
      if (err) {
        console.error("Email check error:", err);
        return res.status(500).json({ message: "Database error" });
      }

      if (result.length > 0) {
        return res.status(400).json({ message: "Email already registered" });
      }

      // ✅ Hash password properly
      const hashedPassword = await bcrypt.hash(password, 10);

      // ✅ Insert query
      const insertUser = `
        INSERT INTO user 
        (first_name, last_name, email, monthly_salary, birthdate, age, sex, address, password, role)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      db.query(
        insertUser,
        [
          first_name,
          last_name,
          email,
          monthly_salary,
          birthdate,
          age,
          normalizedSex,
          address || null,
          hashedPassword,
          role,
        ],
        (err) => {
          if (err) {
            console.error("Insert error:", err);
            return res.status(500).json({ message: "Error inserting user" });
          }

          return res
            .status(201)
            .json({ message: "User registered successfully" });
        }
      );
    });
  } catch (error) {
    console.error("Server error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

// User login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    db.query(
      "SELECT * FROM user WHERE email = ?",
      [email],
      async (err, results) => {
        if (err) return res.status(500).json({ message: "Database error" });

        if (results.length === 0) {
          return res.status(401).json({ message: "Invalid email or password" });
        }

        const user = results[0];

        // Compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          return res.status(401).json({ message: "Invalid email or password" });
        }

        // Generate JWT token
        const token = jwt.sign(
          { user_id: user.user_id, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        res.status(200).json({
          message: "Login successful",
          token,
          user: {
            user_id: user.user_id,
            first_name: user.first_name,
            last_name: user.last_name,
            email: user.email,
            role: user.role,
          },
        });
      }
    );
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error", error });
  }
};

// Get logged-in user info
exports.me = (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    db.query(
      "SELECT * FROM user WHERE user_id = ?",
      [decoded.user_id],
      (err, results) => {
        if (err) return res.status(500).json({ message: "Database error" });

        if (results.length === 0) {
          return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json(results[0]);
      }
    );
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};
