import { createPiece } from '@activepieces/pieces-framework';
import { aceAuth } from './lib/auth';
import { generateVideo } from './lib/actions/generate';
import { getTask } from './lib/actions/get-task';

export const wan = createPiece({
  displayName: 'Wan',
  description: 'Create Wan videos and retrieve their results through Ace Data Cloud.',
  logoUrl: 'https://raw.githubusercontent.com/AceDataCloud/WanDify/171c0e57fe44b129f4b948b19100c557d65f31c0/_assets/icon.png',
  authors: ['Ace Data Cloud'],
  minimumSupportedRelease: '0.94.0',
  auth: aceAuth,
  actions: [generateVideo, getTask],
  triggers: [],
});
