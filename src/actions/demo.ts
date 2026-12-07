"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { seedDemo } from "@/db/seed";
import { requireAdmin } from "@/lib/auth";

export async function resetDemo() {
  await requireAdmin();
  await seedDemo(db);
  revalidatePath("/", "layout");
  redirect("/?ok=reiniciado");
}
