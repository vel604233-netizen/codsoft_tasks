import { prisma } from "@/lib/prisma";

type Notice = {
  recipientId: string;
  category: string;
  title: string;
  message: string;
  href?: string;
  dedupeKey: string;
};

export async function createNotifications(notices: Notice[]) {
  if (!notices.length) return;
  await Promise.all(notices.map((notice) => prisma.notification.upsert({
    where: { recipientId_dedupeKey: { recipientId: notice.recipientId, dedupeKey: notice.dedupeKey } },
    update: {},
    create: { ...notice, href: notice.href ?? null },
  })));
}
