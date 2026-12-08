import { tally, type Tally } from "@/lib/store";

// The totals of a feature's collection for a server page. A page still renders
// when the database can't be reached: it shows an empty total instead.
export async function readTally(name: string): Promise<Tally> {
  try {
    return await tally(name);
  } catch {
    return { total: 0 };
  }
}
