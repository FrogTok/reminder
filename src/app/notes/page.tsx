import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NotesBoard } from "@/components/NotesBoard";
import type { NoteDto } from "@/lib/types";

export default async function NotesPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const notes = await prisma.note.findMany({
    where: { ownerId: session.user.id },
    orderBy: { updatedAt: "desc" },
  });

  const initialNotes: NoteDto[] = notes.map((note) => ({
    id: note.id,
    title: note.title,
    content: note.content,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  }));

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-bold">노트</h1>
        <p className="mt-1 text-sm text-muted">
          아이디어를 자유롭게 적어두는 개인 공간입니다. 본인만 볼 수 있어요.
        </p>
      </div>

      <NotesBoard initialNotes={initialNotes} />
    </div>
  );
}
