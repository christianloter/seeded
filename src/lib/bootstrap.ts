import { seedIfEmpty } from "./seed";
import { publishDueScheduled } from "./content";

let bootstrapped = false;

export async function ensureBootstrap() {
  if (bootstrapped) {
    await publishDueScheduled();
    return;
  }
  bootstrapped = true;
  await seedIfEmpty();
  await publishDueScheduled();
}
