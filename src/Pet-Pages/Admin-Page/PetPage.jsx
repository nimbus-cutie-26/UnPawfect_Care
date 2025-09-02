import React, { useState, useEffect } from "react";
import OVSLogo from "../../assets/Admin-Page-Image/OVSLogo.png";
import Delete from "../../assets/Pet-Page-Image/Delete.svg";
import Edit from "../../assets/Pet-Page-Image/Edit.svg";
import { useNavigate } from "react-router-dom";
import TopNavAdmin from "../../Components/Navigation/TopNavAdmin";

function PetPage() {
  const navigate = useNavigate();
  const [pets, setPets] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingPet, setEditingPet] = useState(null);

  const handleSignOut = () => {
    localStorage.removeItem("loggedInAdmin");
    navigate("/admin/login", { replace: true });
  };

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [petToDelete, setPetToDelete] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    breed: "",
    size: "",
    gender: "",
    weight: "",
    medical_status: [],
    otherMedical: "",
    color: "",
    status: "Available",
    image: "",
    imageFile: null,
  });

  // 🔑 fetch helper that always sends token
  const fetchWithAuth = async (url, options = {}) => {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("No token found");

    const res = await fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`, // ❌ remove "Bearer " if backend doesn't expect it
      },
    });

    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return res.json();
  };

  // Load pets on mount
  useEffect(() => {
    fetchPets();
  }, []);

  const fetchPets = async () => {
    try {
      const data = await fetchWithAuth("http://localhost:8081/pets/getAllPets");
      if (Array.isArray(data)) {
        setPets(data);
      } else if (Array.isArray(data.pets)) {
        setPets(data.pets);
      } else {
        setPets([]);
      }
    } catch (err) {
      console.error("Error fetching pets:", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    let medicalHistory = [...formData.medical_status];

    // Handle "Other" option
    if (medicalHistory.includes("Other")) {
      medicalHistory = medicalHistory.filter((m) => m !== "Other");

      if (formData.otherMedical.trim() !== "") {
        medicalHistory.push(formData.otherMedical.trim());
      }
    }

    // 🔑 Remove duplicates
    medicalHistory = [...new Set(medicalHistory)];

    const payload = {
      name: formData.name,
      breed: formData.breed,
      size: formData.size,
      gender: formData.gender,
      weight: formData.weight,
      color: formData.color,
      status: formData.status,
      medical_status: medicalHistory.join(", "),
      image: formData.image,
    };

    const url = editingPet
      ? `http://localhost:8081/pets/updatePet/${editingPet.pet_id}`
      : "http://localhost:8081/pets/addPet";

    const method = editingPet ? "PUT" : "POST";

    await fetchWithAuth(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    fetchPets();
    closeForm();
  };

  const confirmDelete = async () => {
    if (!petToDelete) return;

    try {
      const data = await fetchWithAuth(
        `http://localhost:8081/pets/deletePet/${petToDelete.pet_id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
        }
      );

      console.log("Delete response:", data);

      // ✅ Update UI
      setPets((prev) =>
        prev.filter((pet) => pet.pet_id !== petToDelete.pet_id)
      );
    } catch (err) {
      console.error(err);
      alert("Failed to delete pet");
    } finally {
      setShowDeleteModal(false);
      setPetToDelete(null);
    }
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (file) {
      // Reset previous error
      setFormData((prev) => ({ ...prev, imageError: "" }));

      // ✅ Validate file size (5MB limit)
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        setFormData((prev) => ({
          ...prev,
          image: null,
          imageFile: null,
          imageError: "File is too large. Max size is 5MB.",
        }));
        return;
      }

      // ✅ Validate file type
      const validTypes = ["image/jpeg", "image/png", "image/jpg"];
      if (!validTypes.includes(file.type)) {
        setFormData((prev) => ({
          ...prev,
          image: null,
          imageFile: null,
          imageError: "File format not accepted. Use JPG or PNG.",
        }));
        return;
      }

      // ✅ If valid → set file + preview
      setFormData((prev) => ({ ...prev, imageFile: file }));

      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, image: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const openForm = (pet = null) => {
    if (pet) {
      let medicalArr = pet.medical_status
        ? pet.medical_status.split(",").map((m) => m.trim())
        : [];

      let otherMedicalList = [];

      // Define fixed statuses
      const fixedStatuses = ["Vaccinated", "Dewormed", "Spayed/Neutered"];

      // Separate fixed from custom
      const filteredArr = [];
      medicalArr.forEach((m) => {
        if (fixedStatuses.includes(m)) {
          filteredArr.push(m);
        } else if (m) {
          otherMedicalList.push(m); // collect all custom diseases
          filteredArr.push("Other");
        }
      });

      setEditingPet(pet);
      setFormData({
        name: pet.name || "",
        breed: pet.breed || "",
        size: pet.size || "",
        gender: pet.gender || "",
        weight: pet.weight || "",
        medical_status: filteredArr,
        otherMedical: otherMedicalList.join(", "), // show all custom ones
        color: pet.color || "",
        status: pet.status || "Available",
        image: pet.imageUrl || "",
        imageFile: null,
      });
    } else {
      setEditingPet(null);
      setFormData({
        name: "",
        breed: "",
        size: "",
        gender: "",
        weight: "",
        medical_status: [],
        otherMedical: "",
        color: "",
        status: "Available",
        image: "",
        imageFile: null,
      });
    }
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingPet(null);
    setFormData({
      name: "",
      breed: "",
      size: "",
      gender: "",
      weight: "",
      medical_status: [],
      otherMedical: "",
      color: "",
      status: "Available",
      image: "",
      imageFile: null,
    });
  };

  const openDeleteModal = (pet) => {
    setPetToDelete(pet);
    setShowDeleteModal(true);
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setPetToDelete(null);
  };

  return (
    <div className="min-h-screen flex carret-transparent">
      <div className="flex-grow p-6 carret-transparent">
        <TopNavAdmin handleSignOut={handleSignOut} />
        {/* Pet Table */}
        <div className="bg-white p-6 rounded-md shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Pet List</h2>
            <button
              onClick={() => openForm()}
              className="bg-[#560705] text-white px-4 py-2 rounded hover:bg-black transition"
            >
              + Add Pet
            </button>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-sm text-gray-600">
                <th className="py-3">Image</th>
                <th className="py-3">Name</th>
                <th className="py-3">Breed</th>
                <th className="py-3">Size</th>
                <th className="py-3">Gender</th>
                <th className="py-3">Color</th>
                <th className="py-3">Weight</th>
                <th className="py-3">medical Status</th>
                <th className="py-3">Status</th>
                <th className="py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pets.map((pet) => (
                <tr
                  key={pet.pet_id}
                  className="border-t border-gray-100 hover:bg-gray-50 transition"
                >
                  <td className="py-2">
                    <img
                      src={pet.imageUrl || pet.image}
                      className="w-12 h-12 rounded object-cover"
                      alt={pet.name}
                    />
                  </td>
                  <td className="py-2">{pet.name}</td>
                  <td className="py-2">{pet.breed}</td>
                  <td className="py-2">{pet.size}</td>
                  <td className="py-2">{pet.gender}</td>
                  <td className="py-2">{pet.color}</td>
                  <td className="py-2">{pet.weight}</td>
                  <td className="py-2">{pet.medical_status}</td>
                  <td className="py-2 font-semibold">
                    {pet.status === "Available" && (
                      <span className="text-green-600">Availble</span>
                    )}
                    {pet.status === "Unavailable" && (
                      <span className="text-yellow-600">Unavailable</span>
                    )}
                  </td>
                  <td className="py-2 space-x-2">
                    <button
                      onClick={() => openForm(pet)}
                      className="text-blue-500 hover:underline"
                    >
                      <img
                        src={Edit}
                        alt="Edit Icon"
                        className="h-6 w-6 relative top-1"
                      />
                    </button>
                    <button
                      onClick={() => openDeleteModal(pet)}
                      className="hover:opacity-70"
                      aria-label={`Delete ${pet.name}`}
                      title="Delete"
                    >
                      <img
                        src={Delete}
                        alt="Delete Icon"
                        className="h-7 w-7 relative top-1"
                      />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
            <div className="bg-white p-6 rounded-md shadow-lg w-96">
              <h2 className="text-lg font-semibold mb-4">
                {editingPet ? "Edit Pet" : "Add Pet"}
              </h2>
              <form className="space-y-3" onSubmit={handleSubmit}>
                <input
                  type="text"
                  name="name"
                  placeholder="Pet Name"
                  value={formData.name}
                  onChange={handleChange}
                  className="border p-2 w-full rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
                  autoComplete="off"
                  required
                />
                <input
                  type="text"
                  name="breed"
                  placeholder="Breed"
                  value={formData.breed}
                  onChange={handleChange}
                  className="border p-2 w-full rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
                  autoComplete="off"
                  required
                />
                <select
                  type="text"
                  name="size"
                  placeholder="Size"
                  value={formData.size}
                  onChange={handleChange}
                  className="border p-2 w-full rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
                  required
                >
                  <option value="" disabled hidden>
                    Select Size
                  </option>
                  <option value="Small">Small</option>
                  <option value="Medium">Medium</option>
                  <option value="Large">Large</option>
                </select>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="border p-2 w-full rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
                  required
                >
                  <option value="" disabled hidden>
                    Select Gender
                  </option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
                <input
                  type="text"
                  name="color"
                  placeholder="Color"
                  value={formData.color}
                  onChange={handleChange}
                  className="border p-2 w-full rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
                  autoComplete="off"
                />
                <input
                  type="text"
                  name="weight"
                  placeholder="Weight"
                  value={formData.weight}
                  onChange={handleChange}
                  className="border p-2 w-full rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
                  autoComplete="off"
                />
                {/* Medical History */}
                <div>
                  <label className="block mb-1 font-medium">
                    Medical Status
                  </label>
                  <div className="space-y-2">
                    {["Vaccinated", "Dewormed", "Spayed/Neutered", "Other"].map(
                      (option) => (
                        <div
                          key={option}
                          className="flex items-center space-x-2"
                        >
                          <input
                            type="checkbox"
                            name="medical_status"
                            value={option}
                            checked={formData.medical_status?.includes(option)}
                            onChange={(e) => {
                              const { value, checked } = e.target;
                              let updatedMedical = [
                                ...(formData.medical_status || []),
                              ];

                              if (checked) {
                                updatedMedical.push(value);
                              } else {
                                updatedMedical = updatedMedical.filter(
                                  (item) => item !== value
                                );
                              }

                              setFormData({
                                ...formData,
                                medical_status: updatedMedical,
                              });
                            }}
                            className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                          />
                          <span>{option}</span>
                        </div>
                      )
                    )}

                    {/* Show text field when "Other" is selected */}
                    {formData.medical_status?.includes("Other") && (
                      <input
                        type="text"
                        name="otherMedical"
                        placeholder="Please specify"
                        value={formData.otherMedical || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            otherMedical: e.target.value,
                          })
                        }
                        className="border p-2 w-full rounded focus:outline-none focus:ring-2 focus:ring-blue-400 mt-2"
                      />
                    )}
                  </div>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Upload Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="border p-2 w-full rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />

                  {formData.image && (
                    <img
                      src={formData.image}
                      alt="Preview"
                      className="mt-2 w-24 h-24 object-cover rounded"
                    />
                  )}

                  {formData.imageError && (
                    <p className="text-red-500 text-sm mt-1">
                      {formData.imageError}
                    </p>
                  )}
                </div>

                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="border p-2 w-full rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
                  required
                >
                  <option value="Available">Available</option>
                  <option value="Unavailable">Unavailable</option>
                </select>
                <div className="flex justify-end space-x-2 pt-3">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="bg-gray-300 px-4 py-2 rounded hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-[#560705] text-white px-4 py-2 rounded hover:bg-black"
                  >
                    Save
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
            <div className="bg-white p-6 rounded-md shadow-lg w-80">
              <h3 className="text-lg font-semibold mb-4">Confirm Delete</h3>
              <p>
                Are you sure you want to delete{" "}
                <strong>{petToDelete?.name}</strong>?
              </p>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={cancelDelete}
                  className="bg-gray-300 px-4 py-2 rounded hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="bg-[#703736] text-white px-4 py-2 rounded hover:bg-slate-500"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PetPage;
