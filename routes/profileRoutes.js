const express = require("express");
const router = express.Router();

const {
    getProfile,
    updateProfile,
    changePassword,
    getAllUsers
} = require("../controllers/profileController");

const {
    verifyToken,
    authorizeRole
} = require("../middleware/authMiddleware");

// Daftar semua pengguna (Khusus Admin)
router.get(
    "/users",
    verifyToken,
    authorizeRole("admin"),
    getAllUsers
);

// Melihat profil sendiri
router.get(
    "/",
    verifyToken,
    getProfile
);

// Mengubah profil sendiri
router.put(
    "/",
    verifyToken,
    updateProfile
);

// Mengubah password sendiri
router.put(
    "/password",
    verifyToken,
    changePassword
);

module.exports = router;