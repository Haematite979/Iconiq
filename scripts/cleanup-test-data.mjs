import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const del = await db.inquiry.deleteMany({ where: { name: "Test Person" } });
console.log("deleted inquiries:", del.count);
// keep the enrollment + order from the purchase test as demo state, but reset the lesson progress
const prog = await db.progress?.deleteMany?.({}) ?? null;
if (prog) console.log("reset progress rows:", prog.count);
await db.$disconnect();
