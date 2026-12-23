const { spawn } = require('child_process');
const path = require('path');

const DEFAULT_TIMEOUT_MS = parseInt(process.env.PYTHON_TIMEOUT_MS, 10) || 60000;

/**
 * Decide which program starts Python.
 * PYTHON_CMD wins when set; otherwise Windows uses the `py` launcher and every
 * other platform uses `python3`, the name Debian, Ubuntu and macOS install.
 * @param {{ env?: object, platform?: string }} [runtime] - injectable for tests
 * @returns {string} the command to pass to child_process.spawn
 */
const resolvePythonCommand = ({ env = process.env, platform = process.platform } = {}) => {
  if (env.PYTHON_CMD) return env.PYTHON_CMD;
  return platform === 'win32' ? 'py' : 'python3';
};

/**
 * Run a Python script with JSON input/output over stdin/stdout.
 * @param {string} scriptAbsPath - Absolute path to the Python script
 * @param {object} inputData - JSON-serializable input object
 * @param {{ timeoutMs?: number }} [options] - per-call override of the timeout
 * @returns {Promise<object>} - Parsed JSON output from the script
 */
const run = (scriptAbsPath, inputData = {}, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) => {
  return new Promise((resolve, reject) => {
    const scriptPath = path.isAbsolute(scriptAbsPath)
      ? scriptAbsPath
      : path.join(__dirname, '..', '..', scriptAbsPath);

    const proc = spawn(resolvePythonCommand(), [scriptPath]);

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      proc.kill('SIGTERM');
      reject(new Error(`Python script timed out after ${timeoutMs / 1000}s: ${scriptPath}`));
    }, timeoutMs);

    proc.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    proc.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    proc.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) return;

      if (stderr) {
        console.error(`[pythonBridge] stderr from ${path.basename(scriptPath)}:\n${stderr}`);
      }

      if (code !== 0) {
        return reject(new Error(`Python script exited with code ${code}: ${stderr || 'no stderr'}`));
      }

      try {
        const result = JSON.parse(stdout);
        resolve(result);
      } catch (parseErr) {
        reject(new Error(`Failed to parse Python output as JSON: ${stdout.substring(0, 200)}`));
      }
    });

    proc.on('error', (err) => {
      clearTimeout(timer);
      reject(new Error(`Failed to start Python process: ${err.message}`));
    });

    // Send input as JSON to stdin
    proc.stdin.write(JSON.stringify(inputData));
    proc.stdin.end();
  });
};

module.exports = { run, resolvePythonCommand };
