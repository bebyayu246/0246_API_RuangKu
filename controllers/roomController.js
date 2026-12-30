const db = require("../models");
const { Op } = require("sequelize");
const {
    validateRoomCapacity,
    normalizeSpaces,
    validateBookingSchedule
} = require("../validators/commonValidator");

const Room = db.Room;
const Building = db.Building;
const Facility = db.Facility;
const Schedule = db.Schedule;
const Booking = db.Booking;

// Relasi yang ditampilkan bersama data ruangan
const roomIncludes = [
    {
        model: Building,
        as: "building",
        attributes: ["id", "nama_gedung"]
    },
    {
        model: Facility,
        as: "facilities",
        attributes: ["id", "nama_fasilitas", "deskripsi"],
        through: {
            attributes: []
        }
    }
];

// 1. Menampilkan semua ruangan beserta gedung dan fasilitas
async function getAllRooms(req, res) {
    try {
        const rooms = await Room.findAll({
            include: roomIncludes,
            order: [["id", "ASC"]]
        });

        return res.status(200).json({
            success: true,
            message: "Data ruangan berhasil diambil",
            data: rooms
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Gagal mengambil data ruangan",
            error: error.message
        });
    }
}

// 2. Menampilkan detail ruangan beserta fasilitas
async function getRoomById(req, res) {
    try {
        const { id } = req.params;

        const room = await Room.findByPk(id, {
            include: roomIncludes
        });

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Ruangan tidak ditemukan"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Detail ruangan berhasil diambil",
            data: room
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Gagal mengambil detail ruangan",
            error: error.message
        });
    }
}

// 3. Menampilkan ruangan berdasarkan gedung
async function getRoomsByBuilding(req, res) {
    try {
        const { buildingId } = req.params;

        const building = await Building.findByPk(buildingId);

        if (!building) {
            return res.status(404).json({
                success: false,
                message: "Gedung tidak ditemukan"
            });
        }

        const rooms = await Room.findAll({
            where: {
                building_id: buildingId
            },
            include: roomIncludes,
            order: [["id", "ASC"]]
        });

        return res.status(200).json({
            success: true,
            message: "Data ruangan berdasarkan gedung berhasil diambil",
            data: rooms
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Gagal mengambil data ruangan",
            error: error.message
        });
    }
}

// 4. Menambahkan ruangan
async function createRoom(req, res) {
    try {
        const {
            building_id,
            nama_ruangan,
            kapasitas,
            lokasi,
            deskripsi,
            status
        } = req.body || {};

        if (!building_id) {
            return res.status(400).json({
                success: false,
                message: "Gedung wajib dipilih"
            });
        }

        if (typeof nama_ruangan !== "string" || !nama_ruangan.trim()) {
            return res.status(400).json({
                success: false,
                message: "Nama ruangan wajib diisi"
            });
        }

        const cleanName = normalizeSpaces(nama_ruangan);
        if (cleanName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Nama ruangan maksimal 100 karakter"
            });
        }

        const capacityCheck = validateRoomCapacity(kapasitas);
        if (!capacityCheck.valid) {
            return res.status(400).json({
                success: false,
                message: capacityCheck.message
            });
        }

        const roomStatus = status || "tersedia";
        if (!["tersedia", "tidak_tersedia"].includes(roomStatus)) {
            return res.status(400).json({
                success: false,
                message: "Status ruangan tidak valid"
            });
        }

        const building = await Building.findByPk(building_id);

        if (!building) {
            return res.status(404).json({
                success: false,
                message: "Gedung tidak ditemukan"
            });
        }

        const duplicateRoom = await Room.findOne({
            where: {
                building_id,
                nama_ruangan: cleanName
            }
        });

        if (duplicateRoom) {
            return res.status(409).json({
                success: false,
                message: "Nama ruangan sudah ada pada gedung ini"
            });
        }

        const room = await Room.create({
            building_id,
            nama_ruangan: cleanName,
            kapasitas: capacityCheck.value,
            lokasi: typeof lokasi === "string" && lokasi.trim() ? normalizeSpaces(lokasi) : null,
            deskripsi: typeof deskripsi === "string" ? deskripsi.trim() : null,
            status: roomStatus
        });

        const roomDetail = await Room.findByPk(room.id, {
            include: roomIncludes
        });

        return res.status(201).json({
            success: true,
            message: "Ruangan berhasil ditambahkan",
            data: roomDetail
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Gagal menambahkan ruangan",
            error: error.message
        });
    }
}

// 5. Memperbarui ruangan
async function updateRoom(req, res) {
    try {
        const { id } = req.params;

        const room = await Room.findByPk(id);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Ruangan tidak ditemukan"
            });
        }

        const {
            building_id,
            nama_ruangan,
            kapasitas,
            lokasi,
            deskripsi,
            status
        } = req.body || {};

        const targetBuildingId = building_id ?? room.building_id;
        if (building_id !== undefined) {
            const building = await Building.findByPk(building_id);

            if (!building) {
                return res.status(404).json({
                    success: false,
                    message: "Gedung tidak ditemukan"
                });
            }
        }

        let targetName = room.nama_ruangan;
        if (nama_ruangan !== undefined) {
            if (typeof nama_ruangan !== "string" || !nama_ruangan.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Nama ruangan wajib diisi"
                });
            }
            targetName = normalizeSpaces(nama_ruangan);
            if (targetName.length > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Nama ruangan maksimal 100 karakter"
                });
            }
        }

        let targetCapacity = room.kapasitas;
        if (kapasitas !== undefined) {
            const capacityCheck = validateRoomCapacity(kapasitas);
            if (!capacityCheck.valid) {
                return res.status(400).json({
                    success: false,
                    message: capacityCheck.message
                });
            }
            targetCapacity = capacityCheck.value;
        }

        if (
            status !== undefined &&
            !["tersedia", "tidak_tersedia"].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Status ruangan tidak valid"
            });
        }

        const duplicateRoom = await Room.findOne({
            where: {
                building_id: targetBuildingId,
                nama_ruangan: targetName,
                id: { [Op.ne]: room.id }
            }
        });

        if (duplicateRoom) {
            return res.status(409).json({
                success: false,
                message: "Nama ruangan sudah ada pada gedung ini"
            });
        }

        await room.update({
            building_id: targetBuildingId,
            nama_ruangan: targetName,
            kapasitas: targetCapacity,
            lokasi:
                lokasi !== undefined
                    ? (typeof lokasi === "string" && lokasi.trim() ? normalizeSpaces(lokasi) : null)
                    : room.lokasi,
            deskripsi:
                deskripsi !== undefined
                    ? (typeof deskripsi === "string" ? deskripsi.trim() : null)
                    : room.deskripsi,
            status: status ?? room.status
        });

        const roomDetail = await Room.findByPk(room.id, {
            include: roomIncludes
        });

        return res.status(200).json({
            success: true,
            message: "Ruangan berhasil diperbarui",
            data: roomDetail
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Gagal memperbarui ruangan",
            error: error.message
        });
    }
}

// 6. Menghapus ruangan
async function deleteRoom(req, res) {
    try {
        const { id } = req.params;

        const room = await Room.findByPk(id);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Ruangan tidak ditemukan"
            });
        }

        await room.destroy();

        return res.status(200).json({
            success: true,
            message: "Ruangan berhasil dihapus"
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Gagal menghapus ruangan",
            error: error.message
        });
    }
}

// 7. Mengecek ketersediaan ruangan pada tanggal (dan opsional rentang jam)
async function getRoomAvailability(req, res) {
    try {
        const { id } = req.params;
        const { tanggal, jam_mulai, jam_selesai } = req.query;

        const room = await Room.findByPk(id, {
            include: roomIncludes
        });

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Ruangan tidak ditemukan"
            });
        }

        if (
            typeof tanggal !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)
        ) {
            return res.status(400).json({
                success: false,
                message: "Format tanggal harus YYYY-MM-DD"
            });
        }

        const schedules = await Schedule.findAll({
            where: {
                room_id: id,
                tanggal
            },
            attributes: ["id", "nama_kegiatan", "tanggal", "jam_mulai", "jam_selesai"],
            order: [["jam_mulai", "ASC"]]
        });

        const approvedBookings = await Booking.findAll({
            where: {
                room_id: id,
                tanggal_peminjaman: tanggal,
                status: {
                    [Op.in]: ["approved", "cancellation_requested"]
                }
            },
            attributes: ["id", "tanggal_peminjaman", "jam_mulai", "jam_selesai", "status"],
            order: [["jam_mulai", "ASC"]]
        });

        let isAvailable = room.status === "tersedia";
        let conflictReason = room.status !== "tersedia"
            ? "Ruangan sedang tidak tersedia"
            : null;

        if (isAvailable && jam_mulai && jam_selesai) {
            const normStart = jam_mulai.length === 5 ? `${jam_mulai}:00` : jam_mulai;
            const normEnd = jam_selesai.length === 5 ? `${jam_selesai}:00` : jam_selesai;

            const scheduleValidation = validateBookingSchedule(
                tanggal,
                normStart,
                normEnd
            );

            if (!scheduleValidation.valid) {
                isAvailable = false;
                conflictReason = scheduleValidation.message;
            } else {
                const hasScheduleConflict = schedules.some(
                    (s) => s.jam_mulai < normEnd && s.jam_selesai > normStart
                );
                const hasBookingConflict = approvedBookings.some(
                    (b) => b.jam_mulai < normEnd && b.jam_selesai > normStart
                );

                if (hasScheduleConflict) {
                    isAvailable = false;
                    conflictReason = "Ruangan sudah digunakan untuk jadwal kegiatan pada waktu tersebut";
                } else if (hasBookingConflict) {
                    isAvailable = false;
                    conflictReason = "Ruangan sudah digunakan pada waktu tersebut";
                }
            }
        }

        return res.status(200).json({
            success: true,
            message: "Status ketersediaan ruangan berhasil diambil",
            data: {
                room_id: room.id,
                nama_ruangan: room.nama_ruangan,
                status_ruangan: room.status,
                tanggal,
                available: isAvailable,
                reason: conflictReason,
                schedules,
                booked_slots: approvedBookings.map((b) => ({
                    jam_mulai: b.jam_mulai,
                    jam_selesai: b.jam_selesai
                }))
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Gagal memeriksa ketersediaan ruangan",
            error: error.message
        });
    }
}

module.exports = {
    getAllRooms,
    getRoomById,
    getRoomsByBuilding,
    createRoom,
    updateRoom,
    deleteRoom,
    getRoomAvailability
};