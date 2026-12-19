import { defineConfig, type Plugin, type Connect } from 'vite'
import react from '@vitejs/plugin-react'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'

const base = 'http://127.0.0.1:11439'
const ready = async () =>
  fetch(base + '/api/version', { signal: AbortSignal.timeout(1500) })
    .then((r) => r.ok)
    .catch(() => false)

function localReview(): Plugin {
  let busy = false
  function attach(server: { middlewares: Connect.Server; httpServer: NodeJS.EventEmitter | null }) {
    let service: ReturnType<typeof spawn> | undefined
    const stop = () => service?.kill()
    server.httpServer?.once('close', stop)
    process.once('exit', stop)
    server.middlewares.use('/api/review', async (req, res) => {
      const host = req.headers.host
      if (
        req.method !== 'POST' ||
        !host ||
        !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
        req.headers.origin !== 'http://' + host ||
        req.headers['x-claimsight'] !== 'review'
      ) {
        res.writeHead(403).end('Use the local ClaimSight workspace.')
        return
      }
      if (busy) {
        res.writeHead(409).end('A review is already running. Please wait for it to finish.')
        return
      }
      busy = true
      try {
        const chunks: Buffer[] = []
        let size = 0
        for await (const chunk of req) {
          size += chunk.length
          if (size > 61 * 1024 * 1024) throw Error('Keep the submission under 60 MB.')
          chunks.push(chunk)
        }
        const form = await new Response(Buffer.concat(chunks), {
          headers: { 'Content-Type': req.headers['content-type'] || '' },
        }).formData()
        const files = [form.get('claim'), form.get('estimate'), ...form.getAll('photo')]
        if (
          files.length > 12 ||
          files.some(
            (f) => f !== null && (typeof f === 'string' || !f.size || f.size > 15 * 1024 * 1024),
          )
        )
          throw Error('Choose up to 10 photos and two documents, up to 15 MB each.')
        const inputs = files as (File | null)[]
        const details = JSON.parse(String(form.get('details')))
        if (files.length > 2 && !(await ready())) {
          service = spawn('ollama', ['serve'], {
            stdio: 'ignore',
            env: { ...process.env, OLLAMA_HOST: '127.0.0.1:11439', OLLAMA_NO_CLOUD: '1' },
          })
          let failed = false
          service.on('error', () => {
            failed = true
          })
          for (let i = 0; i < 40 && !failed && !(await ready()); i++) await sleep(500)
        }
        if (res.destroyed) return
        res.writeHead(200, { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' })
        const worker = spawn('.venv/bin/python', ['-u', 'engine/review.py'], {
          stdio: ['pipe', 'pipe', 'ignore'],
          timeout: 15 * 60 * 1000,
        })
        res.on('close', () => worker.kill())
        worker.stdin.on('error', () => worker.kill())
        worker.stdout.pipe(res, { end: false })
        const done = once(worker, 'close').catch(() => [-1])
        worker.stdin.write(JSON.stringify({ details, sizes: inputs.map((f) => f?.size ?? 0) }) + '\n')
        for (const f of inputs) if (f) worker.stdin.write(Buffer.from(await f.arrayBuffer()))
        worker.stdin.end()
        const [code] = await done
        if (code !== 0) throw Error('Analysis stopped. Check the local setup or try a smaller file.')
        res.end()
      } catch (e) {
        if (res.headersSent)
          res.end(
            JSON.stringify({ error: 'The local engine stopped. Run npm run setup and retry.' }) + '\n',
          )
        else res.writeHead(400).end(e instanceof Error ? e.message : 'Invalid evidence.')
      } finally {
        busy = false
      }
    })
  }
  return { name: 'claimsight-local', configureServer: attach, configurePreviewServer: attach }
}
export default defineConfig({
  plugins: [react(), localReview()],
  server: { host: '127.0.0.1', port: 5173, cors: false },
  preview: { host: '127.0.0.1', cors: false },
})
