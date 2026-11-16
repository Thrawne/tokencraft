import { getGoogleFonts } from "@/lib/google-fonts";

export async function GET() {
  try {
    return Response.json(await getGoogleFonts());
  } catch {
    return Response.json({ error: "Could not load Google Fonts" }, { status: 502 });
  }
}
