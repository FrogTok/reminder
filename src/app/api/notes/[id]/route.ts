import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 본인 소유가 아닌 노트는 존재하지 않는 것과 똑같이 404로 응답합니다.

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid request" }, { status: 400 });
  }

  const data: { title?: string; content?: string | null } = {};

  if ("title" in body) {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json({ error: "제목을 입력해주세요." }, { status: 400 });
    }
    data.title = title;
  }
  if ("content" in body) {
    data.content =
      typeof body.content === "string" && body.content.trim() ? body.content.trim() : null;
  }
  if (!("title" in body) && !("content" in body)) {
    return NextResponse.json({ error: "invalid request" }, { status: 400 });
  }

  const result = await prisma.note.updateMany({
    where: { id, ownerId: session.user.id },
    data,
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const note = await prisma.note.findUnique({ where: { id } });
  return NextResponse.json(note);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const result = await prisma.note.deleteMany({
    where: { id, ownerId: session.user.id },
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
