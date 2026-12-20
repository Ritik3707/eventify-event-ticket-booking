
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, "..", ".env")
});

const fs = require("fs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const exportPath = path.join(__dirname, "..", "sqlite-export.json");

function convertDates(rows, fields) {
  return rows.map((row) => {
    const converted = { ...row };

    for (const field of fields) {
      if (converted[field]) {
        converted[field] = new Date(converted[field]);
      }
    }

    return converted;
  });
}

async function main() {
  if (!fs.existsSync(exportPath)) {
    throw new Error("SQLite export file not found.");
  }

  const data = JSON.parse(fs.readFileSync(exportPath, "utf8"));

  const counts = await Promise.all([
    prisma.user.count(),
    prisma.event.count(),
    prisma.booking.count()
  ]);

  if (counts.some((count) => count !== 0)) {
    throw new Error(
      "Target tables are not empty. Import cancelled."
    );
  }

  const users = convertDates(data.User, ["createdAt", "updatedAt"]);
  const events = convertDates(data.Event, [
    "dateTime",
    "createdAt",
    "updatedAt"
  ]);
  const bookings = convertDates(data.Booking, ["bookedAt"]);

  await prisma.$transaction(async (tx) => {
    await tx.user.createMany({ data: users });
    await tx.event.createMany({ data: events });
    await tx.booking.createMany({ data: bookings });
  });

  console.log("Data migration successful!");
  console.log("Users:", users.length);
  console.log("Events:", events.length);
  console.log("Bookings:", bookings.length);
}

main()
  .catch((error) => {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
