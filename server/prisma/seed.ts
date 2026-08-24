import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...\n");

  // ─── Admin User ──────────────────────────────────────
  const adminPassword = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@lastmile.com" },
    update: {},
    create: {
      email: "admin@lastmile.com",
      password: adminPassword,
      name: "Admin User",
      phone: "9999999999",
      role: "ADMIN",
      address: "LastMile HQ, Vellore",
    },
  });
  console.log(`✅ Admin: ${admin.email} (password: admin123)`);

  // ─── Sample Customer ─────────────────────────────────
  const customerPassword = await bcrypt.hash("customer123", 12);
  const customer = await prisma.user.upsert({
    where: { email: "customer@lastmile.com" },
    update: {},
    create: {
      email: "customer@lastmile.com",
      password: customerPassword,
      name: "Rahul Kumar",
      phone: "8888888888",
      role: "CUSTOMER",
      address: "123 Main Street, Katpadi, Vellore",
    },
  });
  console.log(`✅ Customer: ${customer.email} (password: customer123)`);

  // ─── Sample Agents ───────────────────────────────────
  const agentPassword = await bcrypt.hash("agent123", 12);
  const agent1 = await prisma.user.upsert({
    where: { email: "agent1@lastmile.com" },
    update: {},
    create: {
      email: "agent1@lastmile.com",
      password: agentPassword,
      name: "Raj Singh",
      phone: "7777777777",
      role: "AGENT",
      agentStatus: "AVAILABLE",
      currentLat: 12.9165,
      currentLng: 79.1325,
    },
  });
  console.log(`✅ Agent 1: ${agent1.email} (password: agent123)`);

  const agent2 = await prisma.user.upsert({
    where: { email: "agent2@lastmile.com" },
    update: {},
    create: {
      email: "agent2@lastmile.com",
      password: agentPassword,
      name: "Aman Verma",
      phone: "6666666666",
      role: "AGENT",
      agentStatus: "AVAILABLE",
      currentLat: 13.0827,
      currentLng: 80.2707,
    },
  });
  console.log(`✅ Agent 2: ${agent2.email} (password: agent123)`);

  // ─── Zones ───────────────────────────────────────────
  const zoneA = await prisma.zone.upsert({
    where: { name: "Zone A - Vellore" },
    update: {},
    create: {
      name: "Zone A - Vellore",
      isActive: true,
    },
  });

  const zoneB = await prisma.zone.upsert({
    where: { name: "Zone B - Chennai" },
    update: {},
    create: {
      name: "Zone B - Chennai",
      isActive: true,
    },
  });

  const zoneC = await prisma.zone.upsert({
    where: { name: "Zone C - Bangalore" },
    update: {},
    create: {
      name: "Zone C - Bangalore",
      isActive: true,
    },
  });

  console.log(`✅ Zones: ${zoneA.name}, ${zoneB.name}, ${zoneC.name}`);

  // ─── Areas ───────────────────────────────────────────
  const areas = [
    { name: "Katpadi", zoneId: zoneA.id },
    { name: "Vellore City", zoneId: zoneA.id },
    { name: "Ranipet", zoneId: zoneA.id },
    { name: "Arcot", zoneId: zoneA.id },
    { name: "T. Nagar", zoneId: zoneB.id },
    { name: "Tambaram", zoneId: zoneB.id },
    { name: "Adyar", zoneId: zoneB.id },
    { name: "Anna Nagar", zoneId: zoneB.id },
    { name: "Koramangala", zoneId: zoneC.id },
    { name: "Whitefield", zoneId: zoneC.id },
    { name: "Indiranagar", zoneId: zoneC.id },
    { name: "HSR Layout", zoneId: zoneC.id },
  ];

  const createdAreas = [];
  for (const area of areas) {
    const created = await prisma.area.upsert({
      where: { name_zoneId: { name: area.name, zoneId: area.zoneId } },
      update: {},
      create: area,
    });
    createdAreas.push(created);
  }
  console.log(`✅ Areas: ${createdAreas.length} areas created`);

  // ─── Rate Cards ──────────────────────────────────────
  const rateCards = [
    // B2B Intra-zone
    {
      name: "B2B Intra-Zone",
      orderType: "B2B" as const,
      routeType: "INTRA_ZONE" as const,
      ratePerKg: 50,
      minCharge: 100,
      codSurcharge: 25,
    },
    // B2B Inter-zone
    {
      name: "B2B Inter-Zone",
      orderType: "B2B" as const,
      routeType: "INTER_ZONE" as const,
      ratePerKg: 80,
      minCharge: 150,
      codSurcharge: 40,
    },
    // B2C Intra-zone
    {
      name: "B2C Intra-Zone",
      orderType: "B2C" as const,
      routeType: "INTRA_ZONE" as const,
      ratePerKg: 40,
      minCharge: 80,
      codSurcharge: 30,
    },
    // B2C Inter-zone
    {
      name: "B2C Inter-Zone",
      orderType: "B2C" as const,
      routeType: "INTER_ZONE" as const,
      ratePerKg: 65,
      minCharge: 120,
      codSurcharge: 50,
    },
  ];

  for (const card of rateCards) {
    const existing = await prisma.rateCard.findFirst({
      where: {
        orderType: card.orderType,
        routeType: card.routeType,
        zoneId: null,
      },
    });

    if (existing) {
      await prisma.rateCard.update({
        where: { id: existing.id },
        data: { ratePerKg: card.ratePerKg, minCharge: card.minCharge, codSurcharge: card.codSurcharge },
      });
    } else {
      await prisma.rateCard.create({
        data: { ...card, isActive: true },
      });
    }
  }
  console.log(`✅ Rate Cards: ${rateCards.length} rate cards created`);

  // ─── Weight Slabs ────────────────────────────────────
  const slabs = [
    { minWeight: 0, maxWeight: 1, ratePerKg: 50 },
    { minWeight: 1, maxWeight: 5, ratePerKg: 45 },
    { minWeight: 5, maxWeight: 10, ratePerKg: 40 },
    { minWeight: 10, maxWeight: 20, ratePerKg: 35 },
    { minWeight: 20, maxWeight: null, ratePerKg: 30 },
  ];

  for (const slab of slabs) {
    await prisma.weightSlab.create({ data: slab });
  }
  console.log(`✅ Weight Slabs: ${slabs.length} slabs created`);

  // ─── Assign agent to area ────────────────────────────
  const katpadiArea = createdAreas.find(
    (a) => a.name === "Katpadi" && a.zoneId === zoneA.id
  );
  if (katpadiArea) {
    await prisma.user.update({
      where: { id: agent1.id },
      data: { currentAreaId: katpadiArea.id },
    });
  }

  const tambaramArea = createdAreas.find(
    (a) => a.name === "Tambaram" && a.zoneId === zoneB.id
  );
  if (tambaramArea) {
    await prisma.user.update({
      where: { id: agent2.id },
      data: { currentAreaId: tambaramArea.id },
    });
  }
  console.log(`✅ Agents assigned to areas`);

  console.log("\n🎉 Seeding complete!");
  console.log("\n📋 Test Credentials:");
  console.log("   Admin:    admin@lastmile.com / admin123");
  console.log("   Customer: customer@lastmile.com / customer123");
  console.log("   Agent 1:  agent1@lastmile.com / agent123");
  console.log("   Agent 2:  agent2@lastmile.com / agent123");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
