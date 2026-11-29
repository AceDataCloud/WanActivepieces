import { createAction, Property } from '@activepieces/pieces-framework';
import { aceAuth } from '../auth';
import { post } from '../client';
import { submission } from '../task';

const MODELS = [
  { label: 'Wan 3.0 Video', value: 'wan3.0-video' },
  { label: 'Wan 2.6 Text to Video', value: 'wan2.6-t2v' },
];
const DURATIONS = [5, 10, 15];
const RESOLUTIONS = ['720P', '1080P'];

export const generateVideo = createAction({
  name: 'generate_video',
  displayName: 'Create a Wan video task',
  description: 'Submit one billable text-to-video request. Use Get Wan task to retrieve the video.',
  auth: aceAuth,
  props: {
    prompt: Property.LongText({ displayName: 'Prompt', required: true }),
    model: Property.StaticDropdown({
      displayName: 'Model',
      description: 'Defaults to Wan 3.0 Video.',
      required: false,
      options: { options: MODELS },
    }),
    duration: Property.StaticDropdown({
      displayName: 'Duration',
      description: 'Defaults to five seconds.',
      required: false,
      options: { options: DURATIONS.map((seconds) => ({ label: seconds + ' seconds', value: seconds })) },
    }),
    resolution: Property.StaticDropdown({
      displayName: 'Resolution',
      description: 'Defaults to 720P.',
      required: false,
      options: { options: RESOLUTIONS.map((resolution) => ({ label: resolution, value: resolution })) },
    }),
    audio: Property.Checkbox({
      displayName: 'Generate audio',
      description: 'Generate audio with the video. Defaults to off.',
      required: false,
    }),
  },
  async run({ auth, propsValue }) {
    const prompt = propsValue.prompt?.trim();
    const model = propsValue.model ?? 'wan3.0-video';
    const duration = propsValue.duration ?? 5;
    const resolution = propsValue.resolution ?? '720P';
    if (!prompt) throw new Error('Enter a prompt.');
    if (!MODELS.some((option) => option.value === model)) throw new Error('Choose a supported Wan text-to-video model.');
    if (!DURATIONS.includes(duration)) throw new Error('Choose a supported duration.');
    if (!RESOLUTIONS.includes(resolution)) throw new Error('Choose a supported resolution.');
    return submission(await post(auth.secret_text, '/wan/videos', {
      action: 'text2video',
      async: true,
      model,
      prompt,
      duration,
      resolution,
      audio: propsValue.audio ?? false,
    }));
  },
});
