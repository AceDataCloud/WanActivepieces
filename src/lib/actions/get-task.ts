import { createAction, Property } from '@activepieces/pieces-framework';
import { aceAuth } from '../auth';
import { getExistingTask } from '../task';

export const getTask = createAction({
  name: 'get_task',
  displayName: 'Get Wan task',
  description: 'Check the status and media for an existing Wan task by its original ID.',
  auth: aceAuth,
  props: {
    taskId: Property.ShortText({ displayName: 'Task ID', required: true }),
  },
  async run({ auth, propsValue }) {
    const id = propsValue.taskId?.trim();
    if (!id) throw new Error('Enter the original task ID.');
    return getExistingTask(auth.secret_text, id);
  },
});
