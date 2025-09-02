const db = require("../config/db");

class DashboardController {
  static getUserCount(req, res) {
    const sql = `SELECT 
      (SELECT COUNT(*) FROM pet_owner) + (SELECT COUNT(*) FROM pet_adopter) AS count`;
    db.query(sql, (err, results) => {
      if (err) return res.status(500).json({ message: "Error fetching users" });
      res.json({ count: results[0].count });
    });
  }

  static getAdoptionsCount(req, res) {
    const sql = `SELECT COUNT(*) AS count FROM adoption`;
    db.query(sql, (err, results) => {
      if (err)
        return res.status(500).json({ message: "Error fetching adoptions" });
      res.json({ count: results[0].count });
    });
  }

  static getAppointmentsCount(req, res) {
    const sql = `SELECT COUNT(*) AS count FROM appointment`;
    db.query(sql, (err, results) => {
      if (err)
        return res.status(500).json({ message: "Error fetching appointments" });
      res.json({ count: results[0].count });
    });
  }
}

module.exports = DashboardController;
