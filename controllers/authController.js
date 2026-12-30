
const db = require("../models");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const validationConfig = require("../config/validationConfig");
const {
    validateName,
    validateEmailFormat,
    validateUmyEmail
} = require("../validators/commonValidator");

const User = db.User;

// Membuat Access Token
function generateAccessToken(user) {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "15m" }
    );
}

// Membuat Refresh Token
function generateRefreshToken(user) {
    return jwt.sign(
        {
            id: user.id,
            type: "refresh"
        },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
    );
}

// Hash Refresh Token sebelum disimpan ke database
function hashRefreshToken(token) {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
}

// REGISTER USER
async function register(req, res) {
    try {
        const { nama, email, password } = req.body || {};

        const nameCheck = validateName(nama);
        if (!nameCheck.valid) {
            return res.status(400).json({
                success: false,
                message: nameCheck.message
            });
        }

        const emailCheck = validateUmyEmail(email);
        if (!emailCheck.valid) {
            return res.status(400).json({
                success: false,
                message: emailCheck.message
            });
        }

        if (typeof password !== "string" || !password) {
            return res.status(400).json({
                success: false,
                message: "Password wajib diisi"
            });
        }

        if (password.length < validationConfig.MIN_PASSWORD_LENGTH) {
            return res.status(400).json({
                success: false,
                message: `Password minimal ${validationConfig.MIN_PASSWORD_LENGTH} karakter`
            });
        }

        const cleanEmail = emailCheck.value;

        const existingUser = await User.findOne({
            where: { email: cleanEmail }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email sudah terdaftar"
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const user = await User.create({
            nama: nameCheck.value,
            email: cleanEmail,
            password_hash: passwordHash,
            role: "user"
        });

        return res.status(201).json({
            success: true,
            message: "Registrasi berhasil",
            data: {
                id: user.id,
                nama: user.nama,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// LOGIN
async function login(req, res) {
    try {
        const { email, password } = req.body || {};

        const emailCheck = validateEmailFormat(email);
        if (!emailCheck.valid) {
            return res.status(400).json({
                success: false,
                message: emailCheck.message
            });
        }

        if (typeof password !== "string" || !password) {
            return res.status(400).json({
                success: false,
                message: "Password wajib diisi"
            });
        }

        const cleanEmail = emailCheck.value;

        const user = await User.findOne({
            where: { email: cleanEmail }
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Email atau kata sandi salah"
            });
        }

        // User wajib menggunakan domain @umy.ac.id; Admin dipertahankan sesuai mekanisme pengelola
        if (user.role === "user") {
            const umyCheck = validateUmyEmail(cleanEmail);
            if (!umyCheck.valid) {
                return res.status(403).json({
                    success: false,
                    message: umyCheck.message
                });
            }
        }

        const passwordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordValid) {
            return res.status(401).json({
                success: false,
                message: "Email atau kata sandi salah"
            });
        }

        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        user.refresh_token = hashRefreshToken(refreshToken);
        user.refresh_token_expires_at = new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000
        );

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Login berhasil",
            data: {
                accessToken,
                refreshToken,
                token: accessToken,
                user: {
                    id: user.id,
                    nama: user.nama,
                    email: user.email,
                    role: user.role
                }
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// REFRESH TOKEN
async function refreshToken(req, res) {
    try {
        const { refreshToken: oldRefreshToken } = req.body;

        if (!oldRefreshToken) {
            return res.status(400).json({
                success: false,
                message: "Refresh Token wajib diisi"
            });
        }

        const decoded = jwt.verify(
            oldRefreshToken,
            process.env.JWT_REFRESH_SECRET
        );

        if (decoded.type !== "refresh") {
            return res.status(401).json({
                success: false,
                message: "Jenis token tidak valid"
            });
        }

        const user = await User.findByPk(decoded.id);

        if (!user || !user.refresh_token) {
            return res.status(401).json({
                success: false,
                message: "Refresh Token tidak valid"
            });
        }

        const tokenHash = hashRefreshToken(oldRefreshToken);

        if (user.refresh_token !== tokenHash) {
            return res.status(401).json({
                success: false,
                message: "Refresh Token sudah tidak berlaku"
            });
        }

        if (
            !user.refresh_token_expires_at ||
            new Date(user.refresh_token_expires_at) <= new Date()
        ) {
            return res.status(401).json({
                success: false,
                message: "Refresh Token sudah kedaluwarsa"
            });
        }

        const newAccessToken = generateAccessToken(user);
        const newRefreshToken = generateRefreshToken(user);

        user.refresh_token = hashRefreshToken(newRefreshToken);
        user.refresh_token_expires_at = new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000
        );

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Token berhasil diperbarui",
            data: {
                accessToken: newAccessToken,
                refreshToken: newRefreshToken,
                token: newAccessToken,
                user: {
                    id: user.id,
                    nama: user.nama,
                    email: user.email,
                    role: user.role
                }
            }
        });

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Refresh Token tidak valid atau sudah kedaluwarsa"
        });
    }
}

// LOGOUT
async function logout(req, res) {
    try {
        const { refreshToken: token } = req.body;

        if (token) {
            try {
                const decoded = jwt.verify(
                    token,
                    process.env.JWT_REFRESH_SECRET
                );

                if (decoded.type === "refresh") {
                    const user = await User.findByPk(decoded.id);

                    if (
                        user &&
                        user.refresh_token === hashRefreshToken(token)
                    ) {
                        user.refresh_token = null;
                        user.refresh_token_expires_at = null;
                        await user.save();
                    }
                }
            } catch (error) {
                // Token tidak valid, tetap berikan respons logout
            }
        }

        return res.status(200).json({
            success: true,
            message: "Logout berhasil. Hapus token pada aplikasi."
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

module.exports = {
    register,
    login,
    refreshToken,
    logout
};
