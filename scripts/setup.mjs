import { spawnSync, spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
const env = { ...process.env, OLLAMA_HOST: '127.0.0.1:11439', OLLAMA_NO_CLOUD: '1' }
function run(cmd, ...args) {
  const result = spawnSync(cmd, args, { stdio: 'inherit', env })
  if (result.status !== 0) throw new Error(`Could not run ${cmd}. See README for prerequisites.`)
}
run(process.env.PYTHON || 'python3.12', '-m', 'venv', '.venv')
run('.venv/bin/python', '-m', 'pip', 'install', '-r', 'requirements.txt')
run('tesseract', '--version')
const ready = () =>
  fetch('http://127.0.0.1:11439/api/version')
    .then((r) => r.ok)
    .catch(() => false)
let service
try {
  if (!(await ready())) {
    service = spawn('ollama', ['serve'], { env, stdio: 'ignore' })
    service.on('error', () => console.error('Install Ollama first.'))
    for (let i = 0; i < 40 && !(await ready()); i++) await sleep(500)
  }
  run('ollama', 'pull', 'qwen3-vl:2b-instruct')
} finally {
  service?.kill()
}
