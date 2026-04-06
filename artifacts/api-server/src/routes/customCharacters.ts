import { Router } from "express";
import { db } from "@workspace/db";
import { customCharacters } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/custom-characters", async (req, res) => {
  const all = await db.select().from(customCharacters).orderBy(customCharacters.createdAt);
  res.json(all.map((c) => ({ ...c, id: `custom_${c.id}`, isCustom: true })));
});

router.post("/custom-characters", async (req, res) => {
  const { name, description, personality, avatarEmoji, accentColor, scenario, greeting, physicalDescription } =
    req.body as {
      name: string;
      description?: string;
      personality: string;
      avatarEmoji?: string;
      accentColor?: string;
      scenario?: string;
      greeting?: string;
      physicalDescription?: string;
    };

  if (!name || !personality) {
    res.status(400).json({ error: "name and personality required" });
    return;
  }

  const [created] = await db
    .insert(customCharacters)
    .values({
      name,
      description: description ?? "",
      personality,
      avatarEmoji: avatarEmoji ?? "🧙",
      accentColor: accentColor ?? "#9B59B6",
      scenario: scenario ?? "",
      greeting: greeting ?? `Hello, I'm ${name}. How can I help you?`,
      physicalDescription: physicalDescription ?? "",
    })
    .returning();

  res.status(201).json({ ...created, id: `custom_${created.id}`, isCustom: true });
});

router.put("/custom-characters/:id", async (req, res) => {
  const numId = parseInt(req.params["id"] ?? "0", 10);
  const { name, description, personality, avatarEmoji, accentColor, scenario, greeting, physicalDescription } =
    req.body as Partial<{
      name: string;
      description: string;
      personality: string;
      avatarEmoji: string;
      accentColor: string;
      scenario: string;
      greeting: string;
      physicalDescription: string;
    }>;

  const [updated] = await db
    .update(customCharacters)
    .set({
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(personality !== undefined && { personality }),
      ...(avatarEmoji !== undefined && { avatarEmoji }),
      ...(accentColor !== undefined && { accentColor }),
      ...(scenario !== undefined && { scenario }),
      ...(greeting !== undefined && { greeting }),
      ...(physicalDescription !== undefined && { physicalDescription }),
    })
    .where(eq(customCharacters.id, numId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Character not found" });
    return;
  }
  res.json({ ...updated, id: `custom_${updated.id}`, isCustom: true });
});

router.delete("/custom-characters/:id", async (req, res) => {
  const numId = parseInt(req.params["id"] ?? "0", 10);
  await db.delete(customCharacters).where(eq(customCharacters.id, numId));
  res.status(204).end();
});

export default router;
