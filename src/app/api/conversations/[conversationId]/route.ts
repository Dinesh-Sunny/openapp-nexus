import { market } from "@/features/market";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ conversationId: string }> },
): Promise<Response> {
  const p = await params;
  return market.getConversation(request, p.conversationId);
}
