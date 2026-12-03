const assert = require('node:assert/strict');
const test = require('node:test');
const pkg = require('../package.json');
const piece = require('..').wan;
const transport = require('../dist/src/lib/secure-http').httpClient;
const template = require('../examples/wan-quickstart.json');

const auth = { secret_text: 'offline-fixture' };
const actions = piece.actions();

test('the published entry point exposes matching native actions and a credential-free flow', () => {
  const view = piece.metadata();
  assert.equal(view.displayName, 'Wan');
  assert.equal(view.minimumSupportedRelease, '0.94.0');
  assert.match(JSON.stringify(view.auth), /utm_source=activepieces/);
  const names = [];
  for (let step = template.flows[0].trigger.nextAction; step; step = step.nextAction) {
    const { pieceName, pieceVersion, actionName, input, errorHandlingOptions } = step.settings;
    assert.equal(pieceName, pkg.name);
    assert.equal(pieceVersion, pkg.version);
    assert.equal(input.auth, '');
    assert.equal(errorHandlingOptions.retryOnFailure.value, false);
    names.push(actionName);
  }
  assert.deepEqual(Object.keys(view.actions).sort(), names.sort());
  assert.equal(template.flows[0].trigger.nextAction.nextAction.settings.input.taskId, "{{step_1['output']['task_id']}}");
});

const asset = { video_url: 'https://example.test/asset.mp4', state: 'completed' };
const original = 'sample-task';

test('creation sends one asynchronous request and the lookup retrieves its original task ID', async (t) => {
  const responses = [
    { task_id: original },
    { id: original, finished_at: 1700000000, trace_id: 'sample-trace', request: { secret: 'private' },
      response: JSON.stringify({ success: true, task_id: original, ...asset, supplier: 'private' }) },
  ];
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: responses.shift() }));
  const submission = await actions.generate_video.run({ auth, propsValue: { prompt: '  A quiet lake  ' } });
  assert.deepEqual(submission, { task_id: original, status: 'pending', success: false });
  assert.equal(send.mock.callCount(), 1);
  const [request] = send.mock.calls[0].arguments;
  assert.equal(request.method, 'POST');
  assert.equal(request.url, 'https://api.acedata.cloud/wan/videos');
  assert.equal(request.headers.Authorization, 'Bearer offline-fixture');
  assert.deepEqual(request.body, { action: 'text2video', async: true, model: 'wan3.0-video', prompt: 'A quiet lake', duration: 5, resolution: '720P', audio: false });
  const result = await actions.get_task.run({ auth, propsValue: { taskId: submission.task_id } });
  assert.equal(send.mock.callCount(), 2);
  assert.equal(send.mock.calls[1].arguments[0].url, 'https://api.acedata.cloud/wan/tasks');
  assert.deepEqual(send.mock.calls[1].arguments[0].body, { action: 'retrieve', id: original });
  assert.equal(result.status, 'succeeded');
  assert.equal(result.trace_id, 'sample-trace');
  assert.deepEqual(result.media_urls, ['https://example.test/asset.mp4']);
  assert.doesNotMatch(JSON.stringify(result), /private|supplier|request/);
});

test('lookup treats previews as pending, terminal failures as failed, and rejects other tasks', async (t) => {
  const responses = [
    { id: original, status: 'queued', response: { success: true, ...asset } },
    { id: original, response: { success: true, video_url: 'https://example.test/preview.mp4' } },
    { id: original, response: { success: true, ...asset } },
    { id: original, finished_at: null, response: { success: false, error: 'private' } },
    { id: original, status: 'failed', response: { success: false, error: 'private', ...asset } },
    { id: original, finished_at: 1700000000, response: { success: true } },
    { id: 'other-task', response: { success: true, ...asset } },
    { id: original, response: { task_id: 'other-task', success: true, ...asset } },
  ];
  t.mock.method(transport, 'sendRequest', async () => ({ body: responses.shift() }));
  for (const status of ['pending', 'pending', 'pending', 'pending', 'failed', 'failed']) {
    const result = await actions.get_task.run({ auth, propsValue: { taskId: original } });
    assert.equal(result.status, status);
    assert.equal(result.success, false);
    assert.deepEqual(result.media_urls, []);
    assert.deepEqual(result.result, {});
  }
  for (let n = 0; n < 2; n++) {
    await assert.rejects(actions.get_task.run({ auth, propsValue: { taskId: original } }), /No matching task/);
  }
});

test('invalid inputs never reach the API and a submission without a task ID fails after one request', async (t) => {
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: {} }));
  await assert.rejects(actions.generate_video.run({ auth, propsValue: { prompt: ' ' } }), /Enter a prompt/);
  await assert.rejects(actions.generate_video.run({ auth, propsValue: { prompt: 'A lake', model: 'invalid' } }), /supported/);
  await assert.rejects(actions.get_task.run({ auth, propsValue: { taskId: ' ' } }), /Enter the original task ID/);
  assert.equal(send.mock.callCount(), 0);
  await assert.rejects(actions.generate_video.run({ auth, propsValue: { prompt: 'A lake' } }), /Check request history/);
  assert.equal(send.mock.callCount(), 1);
});
