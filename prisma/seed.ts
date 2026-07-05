import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Password@123", 12);

  const user = await prisma.user.upsert({
    where: { email: "owner@example.com" },
    update: {},
    create: {
      name: "Project Owner",
      email: "owner@example.com",
      passwordHash
    }
  });

  const member = await prisma.user.upsert({
    where: { email: "member@example.com" },
    update: {},
    create: {
      name: "Team Member",
      email: "member@example.com",
      passwordHash
    }
  });

  const project = await prisma.project.create({
    data: {
      name: "Demo Project",
      description: "Seeded project for API testing",
      ownerId: user.id,
      members: {
        create: [
          { userId: user.id, role: "OWNER" },
          { userId: member.id, role: "MEMBER" }
        ]
      }
    }
  });

  await prisma.task.create({
    data: {
      projectId: project.id,
      title: "Setup API environment",
      description: "Configure env variables and run migrations",
      status: "OPEN",
      priority: "HIGH",
      createdById: user.id,
      assigneeId: member.id
    }
  });

  console.log("Seed data inserted successfully");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
