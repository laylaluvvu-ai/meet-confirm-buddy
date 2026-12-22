import { describe,expect,it } from 'bun:test';
import { documentSchema,guestDocument,ownerMediaPath,referencedMedia } from '../lib/studio-validation';
describe('Studio preserves the existing event and guest system',()=>{
  it('rejects a shared main project instead of a real event',()=>{expect(()=>ownerMediaPath('10000000-0000-4000-8000-000000000001','main','10000000-0000-4000-8000-000000000002')).toThrow();});
  it('isolates media by owner and event',()=>{
    const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002',asset='10000000-0000-4000-8000-000000000003';
    expect(ownerMediaPath(a,a,asset)).not.toBe(ownerMediaPath(b,a,asset));expect(ownerMediaPath(a,a,asset)).not.toBe(ownerMediaPath(a,b,asset));
  });
  it('only authorizes media referenced by the published design',()=>{
    expect(referencedMedia([[{src:'media:asset-a'}]],'asset-a')).toBe(true);expect(referencedMedia([[{src:'media:asset-a'}]],'asset-b')).toBe(false);
  });
  it('turns imported RSVP forms into navigation to the existing response form',()=>{
    const doc=[[{role:'bg'},{role:'form',attendanceForm:true,questions:[{label:'A'}]}]];
    const result=guestDocument(doc,'GUEST123','ضيف');
    expect(result[0]?.[1]?.['attendanceForm']).toBe(false);expect(result[0]?.[1]?.['action']).toBe('rsvp');expect(doc[0]?.[1]?.attendanceForm).toBe(true);
  });
  it('links published media to an existing invitation code and substitutes its name',()=>{
    const result=guestDocument([[{text:'مرحبًا {الاسم}',src:'media:10000000-0000-4000-8000-000000000001'}]],'GUEST123','أحمد');
    expect(result[0]?.[0]?.['text']).toBe('مرحبًا أحمد');expect(result[0]?.[0]?.['src']).toBe('/api/public/studio/media/invitation/GUEST123/10000000-0000-4000-8000-000000000001');
  });
  it('keeps shared links separate from personal invitation codes',()=>{expect(guestDocument([[{music:'media:10000000-0000-4000-8000-000000000001'}]],'SHARED123','','shared')[0]?.[0]?.['music']).toContain('/media/shared/SHARED123/');});
  it('rejects empty and malformed imported documents',()=>{expect(()=>documentSchema.parse([])).toThrow();expect(()=>documentSchema.parse([[]])).toThrow();expect(()=>documentSchema.parse({})).toThrow();});
});
