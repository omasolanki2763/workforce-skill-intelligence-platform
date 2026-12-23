const path = require('path');
const fs = require('fs');
const os = require('os');

// We need a real Python script to test the bridge — create a temp one
let tempScript;

beforeAll(() => {
  tempScript = path.join(os.tmpdir(), 'test_gateway.py');
  fs.writeFileSync(
    tempScript,
    `import sys, json
data = json.loads(sys.stdin.read())
print(json.dumps({"success": True, "echo": data}))
`
  );
});

afterAll(() => {
  if (fs.existsSync(tempScript)) fs.unlinkSync(tempScript);
});

describe('pythonBridge', () => {
  let pythonBridge;

  beforeEach(() => {
    jest.resetModules();
    pythonBridge = require('../../../services/pythonBridge');
  });

  it('sends JSON to stdin and parses stdout', async () => {
    const result = await pythonBridge.run(tempScript, { hello: 'world' });
    expect(result.success).toBe(true);
    expect(result.echo.hello).toBe('world');
  }, 15000);

  it('rejects when script does not exist', async () => {
    await expect(
      pythonBridge.run('/non/existent/script.py', {})
    ).rejects.toThrow();
  });

  it('rejects on timeout', async () => {
    const sleepScript = path.join(os.tmpdir(), 'sleep_test.py');
    fs.writeFileSync(sleepScript, 'import time\ntime.sleep(200)\n');
    try {
      await expect(
        pythonBridge.run(sleepScript, {}, { timeoutMs: 300 })
      ).rejects.toThrow('timed out');
    } finally {
      if (fs.existsSync(sleepScript)) fs.unlinkSync(sleepScript);
    }
  });
});

describe('resolvePythonCommand', () => {
  const { resolvePythonCommand } = require('../../../services/pythonBridge');

  it('uses PYTHON_CMD when it is set', () => {
    expect(resolvePythonCommand({ env: { PYTHON_CMD: 'python3.11' }, platform: 'linux' })).toBe('python3.11');
  });

  it('falls back to the py launcher on Windows', () => {
    expect(resolvePythonCommand({ env: {}, platform: 'win32' })).toBe('py');
  });

  it('falls back to python3 on Linux and macOS', () => {
    expect(resolvePythonCommand({ env: {}, platform: 'linux' })).toBe('python3');
    expect(resolvePythonCommand({ env: {}, platform: 'darwin' })).toBe('python3');
  });

  it('ignores an empty PYTHON_CMD', () => {
    expect(resolvePythonCommand({ env: { PYTHON_CMD: '' }, platform: 'linux' })).toBe('python3');
  });
});
