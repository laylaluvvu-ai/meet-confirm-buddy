import { z } from 'zod';
export const eventIdSchema = z.string().uuid();
export const invitationCodeSchema = z.string().trim().min(4).max(64).regex(/^[a-zA-Z0-9]+$/).transform(s => s.toUpperCase());
export const mediaIdSchema = z.string().uuid();
export const documentSchema = z.array(z.array(z.record(z.string(), z.unknown())).min(1).max(2000)).min(1).max(200);
export type StudioDocument = z.infer<typeof documentSchema>;
export const mediaFields = ['src','music','track','file','ticketArt'] as const;
export function referencedMedia(doc: StudioDocument, id: string) {
  return doc.some(row => row.some(a => mediaFields.some(k => a[k] === `media:${id}`)));
}
/** Existing RSVP/QR is the only authority; imported form layers become navigation buttons. */
export function guestDocument(doc: StudioDocument, code: string, guestName: string, kind: 'invitation' | 'shared' = 'invitation') {
  return doc.map(row => row.map(a => {
    const item = {...a};
    for (const k of mediaFields) {
      const value = item[k];
      if (typeof value === 'string' && /^media:[0-9a-f-]{36}$/.test(value)) item[k] = `/api/public/studio/media/${kind}/${code}/${value.slice(6)}`;
    }
    if (item['attendanceForm']) { item['attendanceForm'] = false; item['zone'] = true; item['action'] = 'rsvp'; item['role'] = 'text'; item['text'] = 'تأكيد الحضور'; item['size'] = 24; item['color'] = '#632D43'; item['h'] = 64; }
    if (typeof item['text'] === 'string') item['text'] = item['text'].replaceAll('{الاسم}', guestName);
    return item;
  }));
}
export function ownerMediaPath(ownerId: string, eventId: string, mediaId: string) {
  return `${z.string().uuid().parse(ownerId)}/${eventIdSchema.parse(eventId)}/${mediaIdSchema.parse(mediaId)}`;
}
