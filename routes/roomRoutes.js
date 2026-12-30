const express = require("express");
const router = express.Router();

const {
    getAllRooms,
    getRoomById,
    getRoomsByBuilding,
    createRoom,
    updateRoom,
    deleteRoom,
    getRoomAvailability
} = require("../controllers/roomController");

const {
    verifyToken,
    authorizeRole
} = require("../middleware/authMiddleware");

// GET semua ruangan
router.get("/", getAllRooms);

// GET ruangan berdasarkan gedung
router.get("/building/:buildingId", getRoomsByBuilding);

// GET ketersediaan ruangan berdasarkan tanggal dan jam
router.get("/:id/availability", getRoomAvailability);

// GET detail ruangan
router.get("/:id", getRoomById);

// POST menambahkan ruangan (Admin)
router.post("/", verifyToken, authorizeRole("admin"), createRoom);

// PUT mengubah ruangan (Admin)
router.put("/:id", verifyToken, authorizeRole("admin"), updateRoom);

// DELETE menghapus ruangan (Admin)
router.delete("/:id", verifyToken, authorizeRole("admin"), deleteRoom);

module.exports = router;
