import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { toAuthUser, signToken, readProfile } from './auth.controller';

export async function completeProfile(req: Request, res: Response) {
  const userId = req.user!.sub;

  const profile = readProfile(req.body);
  if ('error' in profile) {
    return res.status(400).json({ error: profile.error });
  }

  const current = await prisma.user.findUnique({ where: { id: userId } });
  if (!current) {
    return res.status(404).json({ error: 'Account not found.' });
  }

  const usernameTaken = await prisma.user.findFirst({
    where: { username: { equals: profile.username, mode: 'insensitive' }, NOT: { id: userId } },
    select: { id: true },
  });
  if (usernameTaken) {
    return res.status(409).json({ error: 'That username is already taken. Please choose another one.' });
  }

  if (profile.studentId) {
    const idTaken = await prisma.user.findFirst({
      where: { studentId: profile.studentId, NOT: { id: userId } },
      select: { id: true },
    });
    if (idTaken) {
      return res.status(409).json({ error: 'That student ID is already linked to another account.' });
    }
  }

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        username: profile.username,
        studentId: profile.studentId,
        profileCompleted: true,
        firstLogin: false,
        ...(current.role === 'ADMIN' ? {} : { role: profile.role }),
      },
    });
    return res.status(200).json(toAuthUser(updated, signToken(updated)));
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return res.status(409).json({ error: 'That username or student ID is already in use.' });
    }
    throw error;
  }
}