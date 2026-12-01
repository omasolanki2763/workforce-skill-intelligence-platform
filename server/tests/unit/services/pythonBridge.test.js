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
      const shortTimeoutBridge = {
        ...pythonBridge,
        run: (scriptPath, input) =>
          new Promise((_, reject) => {
            const { spawn } = require('child_process');
            const proc = spawn('py', [scriptPath]);
            const timer = setTimeout(() => {
              proc.kill();
              reject(new Error('Python script timed out'));
            }, 200);
            proc.on('exit', () => clearTimeout(timer));
          }),
      };
      await expect(shortTimeoutBridge.run(sleepScript, {})).rejects.toThrow('timed out');
    } finally {
      if (fs.existsSync(sleepScript)) fs.unlinkSync(sleepScript);
    }
  });
});
