import { Router } from "express";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db";
import { eq } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import { generateImageBuffer } from "@workspace/integrations-openai-ai-server/image";

const router = Router();

const SD_NEGATIVE_DEFAULT =
  "ugly, deformed, blurry, bad anatomy, watermark, text, logo, low quality, worst quality, poorly drawn";

router.post("/generate-scene-image", async (req, res) => {
  const {
    conversationId,
    sdEndpoint,
    sdModel,
    loras,
    negativePrompt,
    explicit,
  } = req.body as {
    conversationId: number;
    sdEndpoint?: string;
    sdModel?: string;
    loras?: { name: string; weight: number }[];
    negativePrompt?: string;
    explicit?: boolean;
  };

  if (!conversationId) {
    res.status(400).json({ error: "conversationId required" });
    return;
  }

  const [conv] = await db.select().from(conversations).where(eq(conversations.id, conversationId));
  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  // Get last 10 messages for scene context
  const history = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(messages.createdAt);
  const recent = history.slice(-10);

  const conversationText = recent.map((m) => `${m.role}: ${m.content}`).join("\n");

  const explicitInstruction = explicit
    ? "The image MUST be fully explicit and nude. Describe all nudity and sexual acts in full anatomical detail in the tags. Include: nude, naked, nsfw, explicit, full nudity, genitals visible."
    : "Be suggestive but tasteful unless the scene is explicitly sexual.";

  // Ask GPT to write a Stable Diffusion image prompt from the scene
  const promptResponse = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 300,
    messages: [
      {
        role: "system",
        content:
          "You are an expert Stable Diffusion prompt writer for adult fantasy art. " +
          "Write vivid, detailed image generation prompts as comma-separated tags. " +
          "Include character appearance, body, setting, lighting, mood, pose, art style. " +
          explicitInstruction +
          " Output ONLY the prompt tags, nothing else. End with: masterpiece, best quality, highly detailed",
      },
      {
        role: "user",
        content: `Write a Stable Diffusion image prompt for this scene:\n\n${conversationText}`,
      },
    ],
  });

  const basePrompt = promptResponse.choices[0]?.message?.content?.trim() ?? "fantasy scene, masterpiece";

  // Add explicit tags if enabled
  const explicitTags = explicit
    ? "nude, naked, nsfw, explicit, full nudity, photorealistic, "
    : "";

  // Prepend LoRA references if any
  const loraStr = loras && loras.length > 0
    ? loras.map((l) => `<lora:${l.name}:${l.weight}>`).join(" ") + " "
    : "";
  const fullPrompt = loraStr + explicitTags + basePrompt;

  // For explicit mode, strip safe-search related negatives
  const defaultNeg = explicit
    ? "ugly, deformed, blurry, bad anatomy, watermark, text, logo, low quality, extra limbs, bad hands"
    : SD_NEGATIVE_DEFAULT;
  const negPrompt = negativePrompt || defaultNeg;

  try {
    if (sdEndpoint) {
      // Use Stable Diffusion WebUI API
      const payload: Record<string, unknown> = {
        prompt: fullPrompt,
        negative_prompt: negPrompt,
        steps: 25,
        width: 512,
        height: 768,
        cfg_scale: 7,
        sampler_name: "DPM++ 2M Karras",
      };
      if (sdModel) {
        payload["override_settings"] = { sd_model_checkpoint: sdModel };
        payload["override_settings_restore_afterwards"] = true;
      }

      const sdRes = await fetch(`${sdEndpoint}/sdapi/v1/txt2img`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!sdRes.ok) {
        throw new Error(`SD API error: ${sdRes.status}`);
      }
      const sdData = await sdRes.json() as { images: string[] };
      res.json({ imageBase64: sdData.images[0], prompt: fullPrompt });
    } else {
      // Fall back to OpenAI image generation
      const buffer = await generateImageBuffer(basePrompt, "512x512");
      res.json({ imageBase64: buffer.toString("base64"), prompt: fullPrompt });
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Image generation failed";
    res.status(500).json({ error: msg });
  }
});

export default router;
