const db = require("../config/db");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

function signToken(user) {
  return jwt.sign(
    { id: user.user_id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
}
// Backward-compatible check: supports hashed or legacy plaintext in DB
async function verifyPassword(inputPassword, storedPassword) {
  // bcrypt hashes usually start with $2...
  const looksHashed =
    typeof storedPassword === "string" && storedPassword.startsWith("$2");
  if (looksHashed) {
    return await bcrypt.compare(inputPassword, storedPassword);
  }
  // Legacy plaintext fallback
  return inputPassword === storedPassword;
}

class AdminController {
  static async login(req, res) {
    const { email, password } = req.body;
    if (!email || !password)
      return res
        .status(400)
        .json({ message: "Email and password are required" });

    const sql = "SELECT * FROM user WHERE email = ? AND role = 'admin' LIMIT 1";
    db.query(sql, [email], async (err, results) => {
      if (err) return res.status(500).json({ message: "Server error" });
      if (!results || results.length === 0)
        return res.status(401).json({ message: "Invalid email or password" });

      const user = results[0];
      const ok = await verifyPassword(password, user.password);
      if (!ok)
        return res.status(401).json({ message: "Invalid email or password" });

      const token = signToken(user);
      // Return minimal safe user info
      const safeUser = {
        id: user.user_id,
        email: user.email,
        role: user.role,
        first_name: user.first_name,
        last_name: user.last_name,
      };

      return res.json({ token, user: safeUser });
    });
  }
}

module.exports = AdminController;
