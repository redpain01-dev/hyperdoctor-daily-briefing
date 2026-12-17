import { noticeImageResponse } from "../../../../../lib/publication";

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  return noticeImageResponse((await params).filename);
}
