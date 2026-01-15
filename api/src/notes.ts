import express from 'express';
import { authGuard } from './middleware/auth';
import { tokenGateGuard } from './middleware/token-gate';
import { createNote, deleteNote, getNote, listNotes, updateNote } from './db';

const router = express.Router();

router.use(authGuard, tokenGateGuard);

function parseNoteInput(body: any) {
  const title = typeof body?.title === 'string' ? body.title.trim() : undefined;
  const noteBody = typeof body?.body === 'string' ? body.body.trim() : undefined;
  if (!title && !noteBody) {
    return { error: 'Provide a title or body' } as const;
  }
  return { title: title || null, body: noteBody || null } as const;
}

// POST /notes
router.post('/', async (req, res) => {
  const input = parseNoteInput(req.body);
  if ('error' in input) return res.status(400).json({ error: input.error });
  const ownerAddress = ((req as any).user.address as string).toLowerCase();
  const note = await createNote({ ownerAddress, title: input.title, body: input.body });
  return res.status(201).json(note);
});

// GET /notes
router.get('/', async (req, res) => {
  const ownerAddress = ((req as any).user.address as string).toLowerCase();
  const notes = await listNotes(ownerAddress);
  return res.json({ notes });
});

// GET /notes/:id
router.get('/:id', async (req, res) => {
  const ownerAddress = ((req as any).user.address as string).toLowerCase();
  const note = await getNote(req.params.id);
  if (!note || note.ownerAddress !== ownerAddress) {
    return res.status(404).json({ error: 'Not found' });
  }
  return res.json(note);
});

// PUT /notes/:id
router.put('/:id', async (req, res) => {
  const ownerAddress = ((req as any).user.address as string).toLowerCase();
  const existing = await getNote(req.params.id);
  if (!existing || existing.ownerAddress !== ownerAddress) {
    return res.status(404).json({ error: 'Not found' });
  }
  const input = parseNoteInput(req.body);
  if ('error' in input) return res.status(400).json({ error: input.error });
  const note = await updateNote(req.params.id, { title: input.title, body: input.body });
  return res.json(note);
});

// DELETE /notes/:id
router.delete('/:id', async (req, res) => {
  const ownerAddress = ((req as any).user.address as string).toLowerCase();
  const existing = await getNote(req.params.id);
  if (!existing || existing.ownerAddress !== ownerAddress) {
    return res.status(404).json({ error: 'Not found' });
  }
  await deleteNote(req.params.id);
  return res.json({ ok: true });
});

export default router;
