const config = require("../config/validationConfig");

/**
 * Membersihkan spasi berlebih pada teks.
 */
function normalizeSpaces(value) {
    return value.trim().replace(/\s+/g, " ");
}

/**
 * Validasi nama lengkap untuk registrasi dan edit biodata.
 * Mengembalikan { valid: boolean, value?: string, message?: string }.
 */
function validateName(rawName) {
    if (typeof rawName !== "string" || !rawName.trim()) {
        return {
            valid: false,
            message: "Nama tidak boleh kosong"
        };
    }

    const cleaned = normalizeSpaces(rawName);

    if (cleaned.length > config.MAX_NAME_LENGTH) {
        return {
            valid: false,
            message: `Nama maksimal ${config.MAX_NAME_LENGTH} karakter`
        };
    }

    // Hanya izinkan huruf Unicode, spasi, tanda hubung, dan apostrof
    if (!/^[\p{L}\s'-]+$/u.test(cleaned)) {
        return {
            valid: false,
            message: "Nama hanya boleh berisi huruf dan tanda yang valid"
        };
    }

    const letters = cleaned.match(/\p{L}/gu) || [];
    if (letters.length < config.MIN_NAME_LETTERS) {
        return {
            valid: false,
            message: `Nama minimal terdiri dari ${config.MIN_NAME_LETTERS} huruf`
        };
    }

    return {
        valid: true,
        value: cleaned
    };
}

/**
 * Validasi format email umum.
 */
function validateEmailFormat(rawEmail) {
    if (typeof rawEmail !== "string" || !rawEmail.trim()) {
        return {
            valid: false,
            message: "Email tidak boleh kosong"
        };
    }

    const cleanEmail = rawEmail.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
        return {
            valid: false,
            message: "Format email tidak valid"
        };
    }

    return {
        valid: true,
        value: cleanEmail
    };
}

/**
 * Validasi email wajib domain @umy.ac.id (untuk User).
 */
function validateUmyEmail(rawEmail) {
    const base = validateEmailFormat(rawEmail);
    if (!base.valid) {
        return base;
    }

    const parts = base.value.split("@");
    const localPart = parts[0];
    const domain = parts[1];

    if (
        parts.length !== 2 ||
        !localPart ||
        (domain !== "umy.ac.id" && !domain.endsWith(".umy.ac.id"))
    ) {
        return {
            valid: false,
            message: `Email wajib menggunakan domain ${config.REQUIRED_EMAIL_DOMAIN}`
        };
    }

    return base;
}

/**
 * Validasi kapasitas ruangan (bilangan bulat 1..300).
 */
function validateRoomCapacity(rawCapacity) {
    if (
        rawCapacity === undefined ||
        rawCapacity === null ||
        rawCapacity === ""
    ) {
        return {
            valid: false,
            message: "Kapasitas tidak boleh kosong"
        };
    }

    if (typeof rawCapacity === "boolean") {
        return {
            valid: false,
            message: "Kapasitas harus berupa angka bulat"
        };
    }

    const num = Number(rawCapacity);
    if (!Number.isInteger(num)) {
        return {
            valid: false,
            message: "Kapasitas harus berupa angka bulat"
        };
    }

    if (num < config.MIN_ROOM_CAPACITY) {
        return {
            valid: false,
            message: `Kapasitas minimal ${config.MIN_ROOM_CAPACITY} orang`
        };
    }

    if (num > config.MAX_ROOM_CAPACITY) {
        return {
            valid: false,
            message: `Kapasitas maksimal ${config.MAX_ROOM_CAPACITY} orang`
        };
    }

    return {
        valid: true,
        value: num
    };
}

/**
 * Mengambil tanggal dan waktu saat ini pada zona waktu Asia/Jakarta.
 * Parameter referenceDate memudahkan unit test pergantian tahun.
 */
function getJakartaDateTimeParts(referenceDate = new Date()) {
    const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: config.TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    });

    const parts = {};
    for (const part of formatter.formatToParts(referenceDate)) {
        if (part.type !== "literal") {
            parts[part.type] = part.value;
        }
    }

    const hour = parts.hour === "24" ? "00" : parts.hour;
    const year = Number(parts.year);
    const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
    const minutesOfDay = Number(hour) * 60 + Number(parts.minute);

    return {
        year,
        dateStr,
        minutesOfDay
    };
}

/**
 * Mengonversi string HH:mm atau HH:mm:ss menjadi total menit.
 */
function timeToMinutes(timeStr) {
    const [h, m] = timeStr.split(":").map(Number);
    return h * 60 + m;
}

/**
 * Validasi tanggal peminjaman (hanya tahun berjalan dan tidak di masa lalu)
 * serta jam operasional kampus dan batas durasi maksimal.
 */
function validateBookingSchedule(
    tanggal,
    jamMulai,
    jamSelesai,
    referenceDate = new Date()
) {
    const jakartaNow = getJakartaDateTimeParts(referenceDate);
    const bookingYear = Number(tanggal.slice(0, 4));

    if (bookingYear !== jakartaNow.year) {
        return {
            valid: false,
            message: "Tanggal hanya dapat dipilih pada tahun berjalan"
        };
    }

    if (tanggal < jakartaNow.dateStr) {
        return {
            valid: false,
            message: "Tanggal peminjaman tidak boleh berada di masa lalu"
        };
    }

    const startMinutes = timeToMinutes(jamMulai);
    const endMinutes = timeToMinutes(jamSelesai);
    const openMinutes = config.CAMPUS_OPEN_HOUR * 60;
    const closeMinutes = config.CAMPUS_CLOSE_HOUR * 60;

    if (endMinutes <= startMinutes) {
        return {
            valid: false,
            message: "Jam selesai harus lebih besar dari jam mulai"
        };
    }

    if (startMinutes < openMinutes) {
        return {
            valid: false,
            message: "Jam peminjaman dimulai paling awal pukul 07.00 WIB"
        };
    }

    if (endMinutes > closeMinutes) {
        return {
            valid: false,
            message: "Maksimal peminjaman ruangan hingga pukul 19.00 WIB, lewat dari itu harus melapor ke satpam"
        };
    }

    if (
        tanggal === jakartaNow.dateStr &&
        startMinutes < jakartaNow.minutesOfDay
    ) {
        return {
            valid: false,
            message: "Jam mulai tidak boleh berada di masa lalu"
        };
    }

    return { valid: true };
}

/**
 * Validasi tujuan peminjaman agar tidak kosong atau hanya angka/simbol.
 */
function validatePurpose(rawPurpose) {
    if (typeof rawPurpose !== "string" || !rawPurpose.trim()) {
        return {
            valid: false,
            message: "Tujuan peminjaman wajib diisi"
        };
    }

    const cleaned = normalizeSpaces(rawPurpose);
    const letters = cleaned.match(/\p{L}/gu) || [];
    if (letters.length < 2) {
        return {
            valid: false,
            message: "Tujuan peminjaman harus berisi teks yang jelas (minimal 2 huruf)"
        };
    }

    return {
        valid: true,
        value: cleaned
    };
}

/**
 * Validasi nama kegiatan jadwal agar tidak kosong atau hanya angka/simbol.
 */
function validateActivityName(rawName) {
    if (typeof rawName !== "string" || !rawName.trim()) {
        return {
            valid: false,
            message: "Nama kegiatan wajib diisi"
        };
    }

    const cleaned = normalizeSpaces(rawName);
    if (cleaned.length > 150) {
        return {
            valid: false,
            message: "Nama kegiatan maksimal 150 karakter"
        };
    }

    const letters = cleaned.match(/\p{L}/gu) || [];
    if (letters.length < 2) {
        return {
            valid: false,
            message: "Nama kegiatan harus berisi huruf yang jelas, tidak boleh hanya angka atau simbol"
        };
    }

    return {
        valid: true,
        value: cleaned
    };
}

module.exports = {
    normalizeSpaces,
    validateName,
    validateEmailFormat,
    validateUmyEmail,
    validateRoomCapacity,
    getJakartaDateTimeParts,
    validateBookingSchedule,
    validatePurpose,
    validateActivityName
};
