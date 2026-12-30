const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

async function addLokasiToRooms() {
    try {
        await sequelize.authenticate();
        console.log("Database berhasil terhubung");

        const queryInterface = sequelize.getQueryInterface();
        const tableInfo = await queryInterface.describeTable("rooms");

        if (!tableInfo.lokasi) {
            await queryInterface.addColumn("rooms", "lokasi", {
                type: DataTypes.STRING(100),
                allowNull: true,
                after: "kapasitas"
            });
            console.log("Kolom lokasi berhasil ditambahkan ke tabel rooms");
        } else {
            console.log("Kolom lokasi sudah ada pada tabel rooms");
        }
    } catch (error) {
        console.error("Gagal menambahkan kolom lokasi:", error.message);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
}

addLokasiToRooms();
