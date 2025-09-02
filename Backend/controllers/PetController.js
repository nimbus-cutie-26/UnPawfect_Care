const db = require("../config/db");

class PetController {
  static getAllPets(req, res) {
    const sql = "SELECT * FROM pet WHERE softDeleted = 0";

    db.query(sql, (err, rows) => {
      if (err) return res.status(500).json({ error: err });

      const pets = rows.map((pet) => ({
        ...pet,
        imageUrl: pet.image
          ? `data:image/jpeg;base64,${pet.image.toString("base64")}`
          : null,
      }));

      res.json(pets);
    });
  }

  static addPet(req, res) {
    try {
      const {
        name,
        breed,
        size,
        gender,
        weight,
        medical_status,
        color,
        status,
        image, // base64 string from frontend
      } = req.body;

      // Convert image to buffer if provided
      const imageBuffer = image
        ? Buffer.from(image.replace(/^data:image\/\w+;base64,/, ""), "base64")
        : null;

      const sql = `
        INSERT INTO pet 
        (name, breed, size, gender, weight, medical_status, color, status, image) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const params = [
        name || null,
        breed || null,
        size || null,
        gender || null,
        weight || null,
        medical_status || null,
        color || null,
        status || null,
        imageBuffer,
      ];

      db.query(sql, params, (err, result) => {
        if (err) {
          console.error("Error inserting pet:", err);
          return res.status(500).json({ error: "Failed to add pet" });
        }

        res.json({
          message: "Pet added successfully",
          id: result.insertId,
        });
      });
    } catch (error) {
      console.error("Unexpected error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static updatePet(req, res) {
    const { id } = req.params;
    const {
      name,
      breed,
      size,
      gender,
      weight,
      medical_status,
      color,
      status,
      image, // base64 string from frontend
    } = req.body;

    const imageBuffer = image
      ? Buffer.from(image.replace(/^data:image\/\w+;base64,/, ""), "base64")
      : null;

    let sql = `
      UPDATE pet 
      SET name=?, breed=?, size=?, gender=?, weight=?, medical_status=?, color=?, status=?`;
    const params = [
      name,
      breed,
      size,
      gender,
      weight,
      medical_status,
      color,
      status,
    ];

    if (imageBuffer) {
      sql += ", image=?";
      params.push(imageBuffer);
    }

    sql += " WHERE pet_id=?";
    params.push(id);

    db.query(sql, params, (err) => {
      if (err) return res.status(500).json({ error: "Database update failed" });
      res.json({ message: "Pet updated successfully" });
    });
  }

  static deletePet(req, res) {
    const { id } = req.params;

    const sql = `
      UPDATE pet
      SET softDeleted = 1
      WHERE pet_id = ?
    `;

    db.query(sql, [id], (err, result) => {
      if (err)
        return res
          .status(500)
          .json({ error: err.sqlMessage || "Database error" });

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Pet not found" });
      }

      res.json({ message: "Pet soft deleted successfully" });
    });
  }
}

module.exports = PetController;
