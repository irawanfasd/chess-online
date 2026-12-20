import { customAlphabet } from 'nanoid';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '@chess/shared';

const nanoidCode = customAlphabet(ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH);
const nanoidId = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 16);

export function generateRoomCode(): string { return nanoidCode(); }
export function generatePlayerId(): string { return nanoidId(); }
