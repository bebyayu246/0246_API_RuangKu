const assert = require("assert");
const {
    validateName,
    validateUmyEmail,
    validateRoomCapacity,
    validateBookingSchedule,
    validatePurpose,
    validateActivityName,
    getJakartaDateTimeParts
} = require("../validators/commonValidator");

// 1. Validasi Nama
assert.strictEqual(validateName("Nur Aini").valid, true);
assert.strictEqual(validateName("Muhammad Ali").valid, true);
assert.strictEqual(validateName("Siti Nur-Aini").valid, true);
assert.strictEqual(validateName("  Nur   Aini  ").value, "Nur Aini");
assert.strictEqual(validateName("").valid, false);
assert.strictEqual(validateName("   ").valid, false);
assert.strictEqual(validateName(".").valid, false);
assert.strictEqual(validateName(",").valid, false);
assert.strictEqual(validateName("...").valid, false);
assert.strictEqual(validateName("12345").valid, false);
assert.strictEqual(validateName("@#$%").valid, false);
assert.strictEqual(validateName("A1").valid, false);

// 2. Validasi Email UMY
assert.strictEqual(validateUmyEmail("udin@mail.umy.ac.id").valid, true);
assert.strictEqual(validateUmyEmail("mahasiswa@umy.ac.id").valid, true);
assert.strictEqual(validateUmyEmail("  DOSEN@UMY.AC.ID ").value, "dosen@umy.ac.id");
assert.strictEqual(validateUmyEmail("user@gmail.com").valid, false);
assert.strictEqual(validateUmyEmail("user@yahoo.com").valid, false);
assert.strictEqual(validateUmyEmail("user@umy.ac.id.com").valid, false);
assert.strictEqual(validateUmyEmail("user@fakeumy.ac.id").valid, false);
assert.strictEqual(validateUmyEmail("@umy.ac.id").valid, false);
assert.strictEqual(validateUmyEmail("user").valid, false);
assert.strictEqual(validateUmyEmail("").valid, false);

// 3. Validasi Kapasitas Ruangan (1..300)
assert.strictEqual(validateRoomCapacity(1).valid, true);
assert.strictEqual(validateRoomCapacity(100).valid, true);
assert.strictEqual(validateRoomCapacity(300).valid, true);
assert.strictEqual(validateRoomCapacity(0).valid, false);
assert.strictEqual(validateRoomCapacity(-10).valid, false);
assert.strictEqual(validateRoomCapacity(301).valid, false);
assert.strictEqual(validateRoomCapacity(500).valid, false);
assert.strictEqual(validateRoomCapacity(10.5).valid, false);
assert.strictEqual(validateRoomCapacity("abc").valid, false);
assert.strictEqual(validateRoomCapacity("").valid, false);

// 4. Validasi Kalender Dinamis & Jam Peminjaman (07:00 - 19:00 WIB)
const ref2027 = new Date("2027-01-15T01:00:00Z"); // 08:00 WIB
assert.strictEqual(getJakartaDateTimeParts(ref2027).year, 2027);
assert.strictEqual(validateBookingSchedule("2027-01-15", "09:00:00", "11:00:00", ref2027).valid, true);
assert.strictEqual(validateBookingSchedule("2027-01-16", "08:00:00", "13:00:00", ref2027).valid, true); // > 3 jam diperbolehkan
assert.strictEqual(validateBookingSchedule("2027-01-16", "17:00:00", "19:00:00", ref2027).valid, true); // maks 19:00
assert.strictEqual(validateBookingSchedule("2027-01-16", "06:00:00", "08:00:00", ref2027).valid, false); // < 07:00
assert.strictEqual(validateBookingSchedule("2027-01-16", "18:00:00", "20:00:00", ref2027).valid, false); // > 19:00 lapor satpam
assert.strictEqual(validateBookingSchedule("2027-01-16", "10:00:00", "10:00:00", ref2027).valid, false); // 0 jam
assert.strictEqual(validateBookingSchedule("2027-01-16", "13:00:00", "11:00:00", ref2027).valid, false); // negatif
assert.strictEqual(validateBookingSchedule("2027-01-14", "09:00:00", "11:00:00", ref2027).valid, false); // kemarin
assert.strictEqual(validateBookingSchedule("2026-01-15", "09:00:00", "11:00:00", ref2027).valid, false); // tahun sebelumnya
assert.strictEqual(validateBookingSchedule("2028-01-15", "09:00:00", "11:00:00", ref2027).valid, false); // tahun berikutnya
assert.strictEqual(validateBookingSchedule("900000-01-15", "09:00:00", "11:00:00", ref2027).valid, false); // tahun ekstrem

// Pergantian tahun otomatis ke 2028
const ref2028 = new Date("2028-01-02T01:00:00Z"); // 08:00 WIB
assert.strictEqual(getJakartaDateTimeParts(ref2028).year, 2028);
assert.strictEqual(validateBookingSchedule("2028-01-10", "08:00:00", "10:00:00", ref2028).valid, true);
assert.strictEqual(validateBookingSchedule("2027-01-10", "08:00:00", "10:00:00", ref2028).valid, false);

// 5. Validasi Tujuan & Nama Kegiatan
assert.strictEqual(validatePurpose("Rapat organisasi mahasiswa").valid, true);
assert.strictEqual(validatePurpose("99999").valid, false);
assert.strictEqual(validatePurpose("...").valid, false);
assert.strictEqual(validatePurpose("   ").valid, false);

assert.strictEqual(validateActivityName("Praktikum Web Service 2").valid, true);
assert.strictEqual(validateActivityName("99999").valid, false);
assert.strictEqual(validateActivityName("...").valid, false);
assert.strictEqual(validateActivityName("   ").valid, false);

console.log("ALL_BACKEND_VALIDATION_TESTS_PASSED");
